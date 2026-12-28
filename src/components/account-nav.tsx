"use client";
import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { addressOp, logoutAction } from "@/actions/account";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { useError, useToast } from "./ui";
export function AccountNav({ staff }: { staff: boolean }) {
  const t = useTranslations("account"), n = useTranslations("nav"), p = usePathname(), r = useRouter(), [busy, go] = useTransition(), cls = "block whitespace-nowrap py-2.5 text-muted hover:text-ink aria-[current]:text-ink aria-[current]:underline decoration-gold decoration-2 underline-offset-8";
  return <nav aria-label={t("title")} className="overflow-x-auto max-lg:border-b max-lg:border-line"><ul className="flex gap-6 lg:block">{(["overview", "orders", "addresses", "profile"] as const).map((k) => { const h = k === "overview" ? "/account" : `/account/${k}`; return <li key={k}><Link href={h} aria-current={p === h ? "page" : undefined} className={cls}>{t(k)}</Link></li>; })}<li><Link href="/wishlist" className={cls}>{n("wishlist")}</Link></li>{staff && <li><Link href="/admin" className={cls}>{n("admin")}</Link></li>}<li><button disabled={busy} onClick={() => go(async () => { await logoutAction(); r.push("/"); })} className={cls}>{t("logout")}</button></li></ul></nav>;
}
export function AddressButtons({ id, isDefault }: { id: string; isDefault: boolean }) { const t = useTranslations("account"), c = useTranslations("cart"), [busy, go] = useTransition(), toast = useToast(), err = useError(), run = (op: "delete" | "default") => go(async () => { const r = await addressOp(id, op); if (!r.ok) toast(err(r.error), true); }); return <div className="mt-4 flex gap-5 text-sm">{!isDefault && <button className="link min-h-10" disabled={busy} onClick={() => run("default")}>{t("makeDefault")}</button>}<button className="link min-h-10 text-muted" disabled={busy} onClick={() => run("delete")}>{c("remove")}</button></div>; }
