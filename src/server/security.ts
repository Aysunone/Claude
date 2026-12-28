import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { headers } from "next/headers";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db/client";

const scrypt = (pw: string, salt: Buffer, len: number, o: ScryptOptions) => new Promise<Buffer>((res, rej) => scryptCb(pw, salt, len, o, (e, k) => (e ? rej(e) : res(k))));
const N = 2 ** 16, r = 8, p = 2, maxmem = 128 * 1024 * 1024;

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  return `scrypt$${N}$${r}$${p}$${salt.toString("base64")}$${(await scrypt(pw.normalize("NFKC"), salt, 32, { N, r, p, maxmem })).toString("base64")}`;
}
const DUMMY = `scrypt$${N}$${r}$${p}$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(32).toString("base64")}`;
/** Always does the full hash, so an unknown email takes as long as a wrong password. */
export async function verifyPassword(pw: string, stored: string | undefined) {
  const [, n, rr, pp, salt, key] = (stored ?? DUMMY).split("$") as [string, string, string, string, string, string];
  const want = Buffer.from(key, "base64"), got = await scrypt(pw.normalize("NFKC"), Buffer.from(salt, "base64"), want.length, { N: +n, r: +rr, p: +pp, maxmem });
  return timingSafeEqual(want, got) && stored !== undefined;
}
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export async function clientIp() {
  // The last entry is the one written by the nearest hop, which a client cannot forge past a proxy.
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "unknown";
}
/** Fixed-window limiter in Postgres, so it holds across server instances. Returns false when over the limit. */
export async function rateLimit(name: string, id: string, limit: number, windowSec: number) {
  const now = Math.floor(Date.now() / 1000), start = now - (now % windowSec), key = `${name}:${hashToken(id).slice(0, 32)}`;
  const [row] = await db.insert(schema.rateLimits).values({ key, windowStart: start, count: 1 }).onConflictDoUpdate({
    target: schema.rateLimits.key,
    set: { count: sql`case when ${schema.rateLimits.windowStart} = ${start} then ${schema.rateLimits.count} + 1 else 1 end`, windowStart: start },
  }).returning({ count: schema.rateLimits.count });
  return row!.count <= limit;
}
