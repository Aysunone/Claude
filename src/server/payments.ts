import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { db, schema } from "@/db/client";
import { eq } from "drizzle-orm";
import { getSetting } from "./settings";
import { orderNumber, type Order } from "./orders";

/** Add a gateway by implementing this and listing it in `gateways`. */
export interface Gateway {
  id: string;
  configured(): boolean;
  /** Returns the hosted payment page. Never reports success: only `verify` can. */
  start(o: Order, paymentId: string, returnUrl: { ok: string; fail: string }): Promise<{ redirect: string; ref: string | null }>;
  /** Checks the callback's signature. Null means it cannot be trusted. */
  verify(form: FormData): { paymentId: string; ok: boolean; amount: number; ref: string | null; raw: unknown } | null;
}
const sign = (data: string, key: string) => createHash("sha1").update(key + data + key).digest("base64");
export const epoint: Gateway = {
  id: "epoint",
  configured: () => !!(process.env.EPOINT_PUBLIC_KEY && process.env.EPOINT_PRIVATE_KEY),
  async start(o, paymentId, url) {
    const data = Buffer.from(JSON.stringify({
      public_key: process.env.EPOINT_PUBLIC_KEY, amount: (o.total / 100).toFixed(2), currency: "AZN", language: o.locale, order_id: paymentId,
      description: orderNumber(o), success_redirect_url: url.ok, error_redirect_url: url.fail,
    })).toString("base64");
    const res = await fetch("https://epoint.az/api/1/request", { method: "POST", body: new URLSearchParams({ data, signature: sign(data, process.env.EPOINT_PRIVATE_KEY!) }), signal: AbortSignal.timeout(15_000) });
    const j = (await res.json()) as { status?: string; redirect_url?: string; transaction?: string };
    if (!res.ok || j.status !== "success" || !j.redirect_url || new URL(j.redirect_url).protocol !== "https:") throw new Error("Epoint rejected the payment request");
    return { redirect: j.redirect_url, ref: j.transaction ?? null };
  },
  verify(form) {
    const data = String(form.get("data") ?? ""), got = Buffer.from(String(form.get("signature") ?? "")), key = process.env.EPOINT_PRIVATE_KEY;
    if (!data || !key) return null;
    const want = Buffer.from(sign(data, key));
    if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
    try {
      const j = JSON.parse(Buffer.from(data, "base64").toString("utf8"));
      return { paymentId: String(j.order_id), ok: j.status === "success", amount: Math.round(Number(j.amount) * 100), ref: j.transaction ? String(j.transaction) : null, raw: { status: j.status, code: j.code, message: j.message, transaction: j.transaction, amount: j.amount } };
    } catch { return null; }
  },
};
export const gateways: Record<string, Gateway> = { epoint };

export async function availablePayments() {
  const s = await getSetting("payments");
  return { cod: s.cod, epoint: s.epoint && epoint.configured() };
}
export async function startPayment(o: Order, key: string) {
  const g = gateways[o.paymentMethod];
  if (!g?.configured()) throw new Error("Gateway is not configured");
  const [p] = await db.insert(schema.payments).values({ orderId: o.id, provider: g.id, amount: o.total, status: "pending" }).returning();
  const back = `${process.env.SITE_URL}${o.locale === "az" ? "" : `/${o.locale}`}/order/${o.id}?key=${encodeURIComponent(key)}`;
  const { redirect, ref } = await g.start(o, p!.id, { ok: back, fail: back });
  if (ref) await db.update(schema.payments).set({ providerRef: ref }).where(eq(schema.payments.id, p!.id));
  return redirect;
}
