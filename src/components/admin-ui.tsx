import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { LOCALES, type OrderStatus } from "@/lib/constants";
import type { I18n } from "@/db/schema";
import { Field } from "./ui";

export const PAGE = 25;
export type Search = Promise<Record<string, string | string[] | undefined>>;
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
export const pageOf = (v: string | string[] | undefined) => Math.min(10_000, Math.max(1, Math.trunc(Number(one(v))) || 1));
export const isId = (v: string) => /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v);
/** User text inside LIKE: % and _ are matched literally. */
export const like = (v: string) => `%${v.replace(/[\\%_]/g, "\\$&")}%`;

export const Head = ({ title, children, back }: { title: ReactNode; children?: ReactNode; back?: { href: string; label: string } }) => <header className="mb-8">{back && <Link href={back.href} className="link text-sm text-muted">{back.label}</Link>}<div className="mt-1 flex flex-wrap items-center justify-between gap-4"><h1 className="text-4xl">{title}</h1>{children && <div className="flex flex-wrap gap-3">{children}</div>}</div></header>;
export const Table = ({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: string | false }) => empty ? <p className="border-t border-line py-10 text-muted">{empty}</p> : <div className="overflow-x-auto"><table className="w-full border-collapse text-left tabular-nums [&_td]:border-t [&_td]:border-line [&_td]:py-3 [&_td]:pr-6 [&_td]:align-middle [&_th]:whitespace-nowrap [&_th]:pb-3 [&_th]:pr-6 [&_th]:text-sm [&_th]:font-medium [&_th]:text-muted"><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
export const Section = ({ title, children, hint }: { title: ReactNode; children: ReactNode; hint?: ReactNode }) => <section className="border-t border-line pt-6"><h2 className="text-2xl">{title}</h2>{hint && <p className="mt-2 max-w-[70ch] text-muted">{hint}</p>}<div className="mt-5">{children}</div></section>;
export const Tri = ({ name, label, value, area }: { name: string; label: string; value?: I18n | null; area?: boolean }) => <div className="grid gap-4 md:grid-cols-3">{LOCALES.map((l) => <Field key={l} name={`${name}.${l}`} label={`${label} (${l.toUpperCase()})`} defaultValue={value?.[l] ?? ""} area={area} lang={l} />)}</div>;
const tone = { pending: "border-gold", confirmed: "border-gold", packed: "border-gold", shipped: "border-gold", delivered: "border-ok text-ok", cancelled: "border-line text-muted", refunded: "border-line text-muted" };
export async function Status({ s }: { s: OrderStatus }) { const t = await getTranslations("status"); return <span className={`inline-block whitespace-nowrap border px-2.5 py-0.5 text-sm ${tone[s]}`}>{t(s)}</span>; }
export async function Finder({ q, children }: { q: string; children?: ReactNode }) {
  const t = await getTranslations("admin");
  return <form role="search" className="mb-6 flex flex-wrap items-end gap-3"><input type="search" name="q" defaultValue={q} aria-label={t("search")} placeholder={t("search")} className="field max-w-xs" />{children}<button className="btn-line">{t("search")}</button></form>;
}
export async function Pager({ page, total, path, query }: { page: number; total: number; path: string; query: Record<string, string> }) {
  const t = await getTranslations("admin"), last = Math.max(1, Math.ceil(total / PAGE)), to = (n: number) => `${path}?${new URLSearchParams({ ...Object.fromEntries(Object.entries(query).filter(([, v]) => v)), page: String(n) })}`;
  if (last < 2) return null;
  return <nav className="mt-6 flex items-center gap-5" aria-label={t("next")}>{page > 1 && <Link className="link py-2" href={to(page - 1)}>{t("prev")}</Link>}<span className="tabular-nums text-muted">{page} / {last}</span>{page < last && <Link className="link py-2" href={to(page + 1)}>{t("next")}</Link>}</nav>;
}
/** One series, so one colour, no legend; the title names it. Values are also available as a table. */
export function Bars({ rows, title, format, table }: { rows: { label: string; full: string; value: number }[]; title: string; format: (n: number) => string; table: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1), p = 10 ** Math.floor(Math.log10(max)), step = [0.5, 1, 2, 2.5, 5].map((m) => m * p).find((s) => max / s <= 4) ?? 5 * p, top = Math.ceil(max / step) * step, ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  return (
    <figure>
      <figcaption className="font-medium">{title}</figcaption>
      <div className="mt-6 flex gap-3">
        <div aria-hidden="true" className="relative h-56 w-14 shrink-0 text-right text-xs tabular-nums text-muted">{ticks.map((v) => <span key={v} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(v / top) * 100}%` }}>{format(v)}</span>)}</div>
        <div className="min-w-0 flex-1">
          <div className="relative h-56">
            {ticks.map((v) => <div key={v} className="absolute inset-x-0 border-t border-line" style={{ bottom: `${(v / top) * 100}%` }} />)}
            <ul className="absolute inset-0 flex">{rows.map((r) => <li key={r.full} tabIndex={0} aria-label={`${r.full}: ${format(r.value)}`} className="group relative flex flex-1 items-end justify-center">{r.value > 0 && <span className="block w-3/5 max-w-6 rounded-t bg-gold transition-[filter] group-hover:brightness-110" style={{ height: `${Math.max((r.value / top) * 100, 1)}%` }} />}<span className="pointer-events-none absolute z-10 whitespace-nowrap bg-ink px-3 py-2 text-sm text-bg opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" style={{ bottom: `calc(${(r.value / top) * 100}% + 8px)` }}><b className="font-medium">{format(r.value)}</b><br />{r.full}</span></li>)}</ul>
          </div>
          <div aria-hidden="true" className="mt-2 flex text-center text-xs text-muted">{rows.map((r) => <span key={r.full} className="flex-1 truncate">{r.label}</span>)}</div>
        </div>
      </div>
      <details className="mt-4 text-sm"><summary className="link w-fit text-muted">{table}</summary><table className="mt-3 tabular-nums"><tbody>{rows.map((r) => <tr key={r.full}><th scope="row" className="pr-8 text-left font-normal text-muted">{r.full}</th><td className="text-right">{format(r.value)}</td></tr>)}</tbody></table></details>
    </figure>
  );
}
