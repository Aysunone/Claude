"use client";
import { useMessages, useTranslations } from "next-intl";
import { useId, useState, useTransition, type ComponentProps, type ReactNode } from "react";
import { imageOp, setRole } from "@/actions/admin";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { ROLES, SHOP_NAME, type ActionResult, type Role } from "@/lib/constants";
import type { Messages } from "@/i18n/messages";
import { Mark } from "./icons";
import { useError, useToast } from "./ui";

export function AdminNav({ items }: { items: { key: keyof Messages["admin"]; href: string }[] }) {
  const t = useTranslations("admin"), p = usePathname();
  return (
    <div className="flex items-center gap-6 border-line max-lg:border-b max-lg:px-5 max-lg:py-2 lg:sticky lg:top-0 lg:h-dvh lg:flex-col lg:items-stretch lg:overflow-y-auto lg:border-r lg:px-6 lg:py-8">
      <Link href="/admin" className="flex shrink-0 items-center gap-2.5 font-display text-2xl"><Mark width={24} height={24} className="text-gold" /><span className="max-sm:sr-only">{SHOP_NAME}</span></Link>
      <nav aria-label={t("title")} className="min-w-0 flex-1 overflow-x-auto lg:mt-6">
        <ul className="flex gap-5 lg:block">{items.map((i) => { const on = i.href === "/admin" ? p === i.href : p.startsWith(i.href); return <li key={i.key}><Link href={i.href} aria-current={on ? "page" : undefined} className="block whitespace-nowrap py-2.5 text-muted decoration-gold decoration-2 underline-offset-8 hover:text-ink aria-[current]:text-ink aria-[current]:underline">{t(i.key)}</Link></li>; })}</ul>
      </nav>
      <Link href="/" className="link shrink-0 py-2 text-sm">{t("toShop")}</Link>
    </div>
  );
}
/** Button that runs a server action, asking first when `ask` is set. */
export function Act({ run, ask, children, className = "btn-line", done }: { run: () => Promise<ActionResult<{ redirect?: string }>>; ask?: string; children: ReactNode; className?: string; done?: string }) {
  const [busy, go] = useTransition(), toast = useToast(), err = useError(), router = useRouter();
  return <button type="button" className={className} disabled={busy} onClick={() => { if (ask && !confirm(ask)) return; go(async () => { const r = await run(); if (!r.ok) return toast(err(r.error), true); if (done) toast(done); if (r.redirect) router.push(r.redirect); }); }}>{children}</button>;
}
export function Select({ label, options, ...p }: { label: string; options: { v: string; l: string }[] } & ComponentProps<"select">) {
  const id = useId();
  return <div><label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label><select id={id} {...p} className="field">{options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select></div>;
}
/** Many-to-many picker: chosen items become removable chips, each backed by a hidden input. */
export function Picker({ label, name, options, value }: { label: string; name: string; options: { v: string; l: string }[]; value: string[] }) {
  const [on, set] = useState(value), id = useId(), t = useTranslations("admin"), c = useTranslations("cart"), name_ = (v: string) => options.find((o) => o.v === v)?.l ?? v;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <select id={id} className="field" value="" onChange={(e) => e.target.value && set([...on, e.target.value])}><option value="">{t("add")}</option>{options.filter((o) => !on.includes(o.v)).map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
      <ul className="mt-2 flex flex-wrap gap-2">{on.map((v) => <li key={v}><input type="hidden" name={name} value={v} /><button type="button" onClick={() => set(on.filter((x) => x !== v))} aria-label={`${c("remove")}: ${name_(v)}`} className="flex min-h-9 items-center gap-2 border border-line px-3 text-sm hover:border-bad">{name_(v)}<span aria-hidden="true">×</span></button></li>)}</ul>
    </div>
  );
}
type Row = { id?: string; sizeMl: string; price: string; compareAt: string; stock: string; stockWas?: number; k: string };
export function Variants({ initial }: { initial: Omit<Row, "k">[] }) {
  const t = useTranslations("admin"), c = useTranslations("cart"), [rows, set] = useState<Row[]>(() => (initial.length ? initial : [{ sizeMl: "", price: "", compareAt: "", stock: "0" }]).map((r, i) => ({ ...r, k: r.id ?? `n${i}` })));
  const upd = (k: string, f: keyof Row, v: string) => set((l) => l.map((r) => (r.k === k ? { ...r, [f]: v } : r)));
  const cols = [["sizeMl", "sizeMl", "numeric"], ["price", "priceAzn", "decimal"], ["compareAt", "wasAzn", "decimal"], ["stock", "stock", "numeric"]] as const;
  return (
    <div>
      <input type="hidden" name="variants" value={JSON.stringify(rows.filter((r) => r.sizeMl || r.price).map(({ k: _, ...r }) => r))} />
      <ul className="space-y-4">{rows.map((r) => <li key={r.k} className="grid grid-cols-2 items-end gap-3 border-b border-line pb-4 md:grid-cols-[repeat(4,1fr)_auto]">{cols.map(([f, l, m]) => <label key={f} className="text-sm font-medium">{t(l)}<input className="field mt-1.5 font-normal" inputMode={m} value={r[f]} onChange={(e) => upd(r.k, f, e.target.value)} /></label>)}<button type="button" className="link min-h-12 text-sm text-muted" onClick={() => set((l) => l.filter((x) => x.k !== r.k))}>{c("remove")}</button></li>)}</ul>
      <button type="button" className="btn-line mt-4" onClick={() => set((l) => [...l, { k: crypto.randomUUID(), sizeMl: "", price: "", compareAt: "", stock: "0" }])}>{t("addSize")}</button>
    </div>
  );
}
export function ImageOps({ id, first }: { id: string; first: boolean }) {
  const t = useTranslations("admin");
  return <div className="mt-2 flex gap-4 text-sm">{!first && <Act className="link min-h-9" run={() => imageOp(id, "first")}>{t("makeFirst")}</Act>}<Act className="link min-h-9 text-muted" ask={t("deleteSure")} run={() => imageOp(id, "delete")}>{t("delete")}</Act></div>;
}
export function RoleSelect({ uid, role }: { uid: string; role: Role }) {
  const t = useTranslations("admin"), names = (useMessages() as Messages).role, [v, set] = useState(role);
  return <div className="space-y-3"><Select label={t("role")} value={v} onChange={(e) => set(e.target.value as Role)} options={ROLES.map((r) => ({ v: r, l: names[r] }))} />{v !== role && <Act run={() => setRole(uid, v)} done={t("roleSaved")}>{t("apply")}</Act>}</div>;
}
