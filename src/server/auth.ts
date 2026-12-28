import "server-only";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { db, schema } from "@/db/client";
import { can, type Permission } from "@/lib/constants";
import { hashToken, newToken } from "./security";

export const SESSION_COOKIE = "anb_session";
const DAYS = 30;
export const cookieOptions = (days: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: (process.env.SITE_URL ?? "").startsWith("https://"), path: "/", maxAge: days * 86400 });

export const currentUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [row] = await db.select({ user: schema.users }).from(schema.sessions).innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.tokenHash, hashToken(token)), gt(schema.sessions.expiresAt, new Date()), eq(schema.users.blocked, false)));
  if (!row) return null;
  const { passwordHash: _, ...user } = row.user;
  return user;
});
export type SessionUser = NonNullable<Awaited<ReturnType<typeof currentUser>>>;

export async function startSession(userId: string) {
  const token = newToken();
  await db.insert(schema.sessions).values({ tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + DAYS * 864e5) });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(DAYS));
}
export async function endSession() {
  const jar = await cookies(), token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.delete(schema.sessions).where(eq(schema.sessions.tokenHash, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}
/** For pages: sends visitors to sign in. */
export async function requireUser(next: string) {
  const user = await currentUser();
  if (!user) { const l = await getLocale(); redirect(`${l === "az" ? "" : `/${l}`}/login?next=${encodeURIComponent(next)}`); }
  return user;
}
export class Forbidden extends Error { constructor() { super("forbidden"); } }
/** For admin pages. Staff areas answer 404 to everyone without the right role, so they are not advertised. */
export async function requireStaffPage(p: Permission) {
  const user = await currentUser();
  if (!user || !can(user.role, p)) notFound();
  return user;
}
/** For admin actions and routes. Every one of them calls this; the UI hiding a button is not protection. */
export async function requireStaff(p: Permission) {
  const user = await currentUser();
  if (!user || !can(user.role, p)) throw new Forbidden();
  return user;
}
export async function audit(actorId: string, action: string, entity: string, entityId?: string | null, data?: unknown) {
  await db.insert(schema.auditLogs).values({ actorId, action, entity, entityId: entityId ?? null, data: data ?? null });
}
