import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import type { ActionResult } from "@/lib/constants";
export const text = (max: number) => z.string().trim().max(max, "too_long");
export const req = (max: number) => z.string().trim().min(1, "required").max(max, "too_long");
export const email = z.string().trim().toLowerCase().pipe(z.email("email").max(200, "too_long"));
export const password = z.string().min(10, "password").max(200, "too_long");
/** Accepts local and international forms, stores one: +994501234567. */
export const phone = z.string().trim().transform((v) => { const d = v.replace(/[\s()-]/g, ""); return /^0\d{9}$/.test(d) ? `+994${d.slice(1)}` : /^994\d{9}$/.test(d) ? `+${d}` : d; }).pipe(z.string().regex(/^\+\d{9,15}$/, "phone"));
const codes = new Set(["required", "too_long", "email", "phone", "password"]);
export function fieldErrors(e: z.ZodError): Record<string, string> { return Object.fromEntries(e.issues.map((i) => [i.path.join("."), codes.has(i.message) ? i.message : "required"])); }
/** Parses a form, runs the handler, and turns every failure into a message key. Nothing internal leaks out. */
export async function handle<S extends z.ZodType, T extends object>(schema: S, form: FormData | object, fn: (d: z.output<S>) => Promise<T | { ok: false; error: string; fields?: Record<string, string> } | void>): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(form instanceof FormData ? Object.fromEntries([...form.entries()].filter(([k]) => !k.startsWith("$ACTION"))) : form);
  if (!parsed.success) return { ok: false, error: "invalid", fields: fieldErrors(parsed.error) };
  try { const r = await fn(parsed.data); return r && "ok" in r ? (r as ActionResult<T>) : ({ ok: true, ...(r ?? {}) } as ActionResult<T>); }
  catch (e) {
    unstable_rethrow(e);
    if (e instanceof Error && /^(forbidden)$/.test(e.message)) return { ok: false, error: "forbidden" };
    console.error("Action failed:", e); return { ok: false, error: "generic" };
  }
}
