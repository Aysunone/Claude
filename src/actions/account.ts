"use server";
import { and, eq, gt, isNull, ne, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { z } from "zod";
import { db, schema } from "@/db/client";
import type { ActionResult } from "@/lib/constants";
import { currentUser, endSession, SESSION_COOKIE, startSession } from "@/server/auth";
import { mergeGuestCart } from "@/server/cart";
import { mailConfigured, sendMail } from "@/server/mail";
import { clientIp, hashPassword, hashToken, newToken, rateLimit, verifyPassword } from "@/server/security";
import { email, handle, password, phone, req, text } from "./util";

const { users, sessions, passwordResets, addresses } = schema;
/** Only same-site paths survive, so ?next= cannot send people elsewhere. */
const safeNext = (n: string | undefined) => (n && /^\/(?![/\\])[\w\-/?=&%.]*$/.test(n) ? n : "/account");

export async function registerAction(_: unknown, form: FormData): Promise<ActionResult<{ redirect: string }>> {
  return handle(z.object({ firstName: req(60), lastName: text(60).default(""), email, password, next: z.string().optional() }), form, async (d) => {
    if (!(await rateLimit("register", await clientIp(), 10, 3600))) return { ok: false as const, error: "rate_limited" };
    const [u] = await db.insert(users).values({ email: d.email, firstName: d.firstName, lastName: d.lastName, passwordHash: await hashPassword(d.password), locale: await getLocale() }).onConflictDoNothing().returning({ id: users.id });
    if (!u) return { ok: false as const, error: "email_taken", fields: { email: "email_taken" } };
    await mergeGuestCart(u.id); await startSession(u.id); refresh();
    return { redirect: safeNext(d.next) };
  });
}
export async function loginAction(_: unknown, form: FormData): Promise<ActionResult<{ redirect: string }>> {
  return handle(z.object({ email, password: z.string().min(1, "required").max(200), next: z.string().optional() }), form, async (d) => {
    const okIp = await rateLimit("login-ip", await clientIp(), 40, 900), okMail = await rateLimit("login", d.email, 8, 900);
    if (!okIp || !okMail) return { ok: false as const, error: "rate_limited" };
    const [u] = await db.select().from(users).where(sql`lower(${users.email}) = ${d.email}`);
    if (!(await verifyPassword(d.password, u?.passwordHash)) || !u || u.blocked) return { ok: false as const, error: "credentials" };
    await mergeGuestCart(u.id); await startSession(u.id); refresh();
    return { redirect: safeNext(d.next) };
  });
}
export async function logoutAction() { await endSession(); refresh(); }

export async function forgotAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ email }), form, async (d) => {
    if (!(await rateLimit("forgot", d.email, 3, 3600)) || !(await rateLimit("forgot-ip", await clientIp(), 15, 3600))) return { ok: false as const, error: "rate_limited" };
    if (!mailConfigured() && process.env.NODE_ENV === "production") return { ok: false as const, error: "mail_off" };
    const [u] = await db.select().from(users).where(and(sql`lower(${users.email}) = ${d.email}`, eq(users.blocked, false)));
    if (!u) return;
    const token = newToken(), l = await getLocale(), url = `${process.env.SITE_URL}${l === "az" ? "" : `/${l}`}/reset?token=${token}`;
    await db.insert(passwordResets).values({ tokenHash: hashToken(token), userId: u.id, expiresAt: new Date(Date.now() + 36e5) });
    const m = { az: ["Şifrənin bərpası", `Yeni şifrə təyin etmək üçün linki açın (1 saat etibarlıdır):\n${url}`], ru: ["Восстановление пароля", `Откройте ссылку, чтобы задать новый пароль (действует 1 час):\n${url}`], en: ["Reset your password", `Open this link to set a new password (valid for 1 hour):\n${url}`] }[l] as [string, string];
    // Not awaited: waiting would reveal through timing whether the address has an account.
    void sendMail(u.email, m[0], m[1]);
  });
}
export async function resetAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ token: z.string().min(20).max(100), password }), form, async (d) => {
    if (!(await rateLimit("reset-ip", await clientIp(), 20, 3600))) return { ok: false as const, error: "rate_limited" };
    const passwordHash = await hashPassword(d.password);
    const ok = await db.transaction(async (tx) => {
      const [r] = await tx.update(passwordResets).set({ usedAt: new Date() }).where(and(eq(passwordResets.tokenHash, hashToken(d.token)), isNull(passwordResets.usedAt), gt(passwordResets.expiresAt, new Date()))).returning();
      if (!r) return false;
      await tx.update(users).set({ passwordHash }).where(eq(users.id, r.userId));
      await tx.delete(sessions).where(eq(sessions.userId, r.userId));
      return true;
    });
    if (!ok) return { ok: false as const, error: "token" };
  });
}
const me = async () => { const u = await currentUser(); if (!u) throw new Error("forbidden"); return u; };
export async function profileAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ firstName: req(60), lastName: text(60), phone: z.union([z.literal(""), phone]), notifyOrders: z.literal("on").optional(), notifyOffers: z.literal("on").optional() }), form, async (d) => {
    const u = await me();
    await db.update(users).set({ firstName: d.firstName, lastName: d.lastName, phone: d.phone, notifyOrders: !!d.notifyOrders, notifyOffers: !!d.notifyOffers }).where(eq(users.id, u.id)); refresh();
  });
}
export async function passwordAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ current: z.string().min(1, "required").max(200), password }), form, async (d) => {
    const u = await me();
    if (!(await rateLimit("pw", u.id, 8, 900))) return { ok: false as const, error: "rate_limited" };
    const [row] = await db.select({ h: users.passwordHash }).from(users).where(eq(users.id, u.id));
    if (!(await verifyPassword(d.current, row?.h))) return { ok: false as const, error: "current_password", fields: { current: "current_password" } };
    await db.update(users).set({ passwordHash: await hashPassword(d.password) }).where(eq(users.id, u.id));
    // Signs out every other device.
    await db.delete(sessions).where(and(eq(sessions.userId, u.id), ne(sessions.tokenHash, hashToken((await cookies()).get(SESSION_COOKIE)!.value))));
  });
}
export async function addressAction(_: unknown, form: FormData): Promise<ActionResult> {
  return handle(z.object({ label: req(40), city: req(80), line: req(200), note: text(200).default("") }), form, async (d) => {
    const u = await me(), have = await db.select({ id: addresses.id }).from(addresses).where(eq(addresses.userId, u.id));
    if (have.length >= 10) return { ok: false as const, error: "generic" };
    await db.insert(addresses).values({ ...d, userId: u.id, isDefault: !have.length }); refresh();
  });
}
export async function addressOp(id: string, op: "delete" | "default"): Promise<ActionResult> {
  return handle(z.object({ id: z.uuid(), op: z.enum(["delete", "default"]) }), { id, op }, async (d) => {
    const u = await me(), mine = and(eq(addresses.id, d.id), eq(addresses.userId, u.id));
    if (d.op === "delete") await db.delete(addresses).where(mine);
    else await db.update(addresses).set({ isDefault: sql`${addresses.id} = ${d.id}` }).where(eq(addresses.userId, u.id));
    refresh();
  });
}
