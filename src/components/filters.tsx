"use client";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "@/i18n/routing";
import { ACCORDS, CONCENTRATIONS, DAYPARTS, FAMILIES, GENDERS, OCCASIONS, SEASONS, SORTS } from "@/lib/constants";
import { Close } from "./icons";

const KEYS = ["brand", "gender", "family", "accord", "season", "time", "occasion", "type", "min", "max", "lasting", "rating", "stock", "sale"];
/** Filters live in the URL, so results can be shared, reloaded and reached with the back button. */
export function CatalogShell({ brands, total, hide = [], children }: { children: React.ReactNode;  brands: { slug: string; name: string }[]; total: number; hide?: string[] }) {
  const t = useTranslations("catalog"), tn = useTranslations("nav"), tg = useTranslations("gender"), tf = useTranslations("family"), ta = useTranslations("accord"), ts = useTranslations("season"), td = useTranslations("daypart"), to = useTranslations("occasion"), tc = useTranslations("conc"), tsort = useTranslations("sort");
  const sp = useSearchParams(), path = usePathname(), router = useRouter(), dlg = useRef<HTMLDialogElement>(null), [busy, start] = useTransition(), [bq, setBq] = useState("");
  const set = (k: string, v: string | null) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); n.delete("page"); start(() => router.replace(`${path}${n.size ? `?${n}` : ""}`, { scroll: false })); };
  const list = (k: string) => sp.get(k)?.split(",").filter(Boolean) ?? [], toggle = (k: string, v: string) => { const l = list(k); set(k, (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]).join(",") || null); };
  const label: Record<string, (v: string) => string> = { brand: (v) => brands.find((b) => b.slug === v)?.name ?? v, gender: (v) => tg(v as "men"), family: (v) => tf(v as "dark"), accord: (v) => ta(v as "fresh"), season: (v) => ts(v as "spring"), time: (v) => td(v as "day"), occasion: (v) => to(v as "gift"), type: (v) => tc(v as "edp") };
  const active: { k: string; v: string; text: string }[] = KEYS.filter((k) => !hide.includes(k)).flatMap((k) => label[k] ? list(k).map((v) => ({ k, v, text: label[k]!(v) })) : sp.get(k) ? [{ k, v: "", text: k === "min" ? `${t("from")} ${sp.get(k)} AZN` : k === "max" ? `${t("to")} ${sp.get(k)} AZN` : k === "lasting" ? `${t("lasting")} ${sp.get(k)}+` : k === "rating" ? `${t("rating")} ${sp.get(k)}+` : t(k as "stock") }] : []);
  const row = "flex min-h-8 cursor-pointer items-center gap-2.5 text-[.84rem] text-soft hover:text-ink max-lg:min-h-10", tick = "size-3.5 accent-[#4a1c24] max-lg:size-4.5";
  const group = ({ k, title, values, children }: { k: string; title: string; values?: readonly string[]; children?: React.ReactNode }) => hide.includes(k) ? null : (
    <fieldset key={k} className="border-b border-line py-6 first:pt-0"><legend className="caps float-left mb-3 w-full">{title}</legend><div className="clear-both">{children ?? <div className="space-y-0.5">{values!.map((v) => <label key={v} className={row}><input type="checkbox" className={tick} checked={list(k).includes(v)} onChange={() => toggle(k, v)} />{label[k]!(v)}</label>)}</div>}</div></fieldset>);
  const pickOne = (k: string, opts: [string, string][]) => <select aria-label={t(k as "rating")} className="field" value={sp.get(k) ?? ""} onChange={(e) => set(k, e.target.value || null)}><option value="">{t("any")}</option>{opts.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>;
  const clear = () => start(() => router.replace(`${path}${sp.get("q") ? `?q=${encodeURIComponent(sp.get("q")!)}` : ""}`, { scroll: false }));
  const panel = (
    <>
          {group({ k: "gender", title: t("gender"), values: GENDERS })}{group({ k: "family", title: t("family"), values: FAMILIES })}
          {group({ k: "price", title: t("price"), children: <><form className="grid grid-cols-[1fr_1fr] gap-3" onBlur={(e) => { const f = new FormData(e.currentTarget), n = new URLSearchParams(sp); for (const k of ["min", "max"]) { const v = Number(f.get(k)); if (v > 0) n.set(k, String(Math.round(v))); else n.delete(k); } if (n.toString() !== sp.toString()) { n.delete("page"); start(() => router.replace(`${path}?${n}`, { scroll: false })); } }} onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement).blur(); }}>{(["min", "max"] as const).map((k) => <label key={k} className="text-sm">{t(k === "min" ? "from" : "to")}<input key={sp.get(k)} name={k} type="number" min="0" inputMode="numeric" defaultValue={sp.get(k) ?? ""} className="field mt-1" /></label>)}<button className="sr-only">OK</button></form></> })}
          {group({ k: "brand", title: t("brand"), children: <><input type="search" value={bq} onChange={(e) => setBq(e.target.value)} aria-label={`${tn("search")}: ${t("brand")}`} placeholder={tn("search")} className="field mb-3" /><ul className="max-h-60 overflow-y-auto">{brands.filter((b) => b.name.toLowerCase().includes(bq.toLowerCase())).map((b) => <li key={b.slug}><label className={row}><input type="checkbox" className={tick} checked={list("brand").includes(b.slug)} onChange={() => toggle("brand", b.slug)} />{b.name}</label></li>)}</ul></> })}
          {group({ k: "accord", title: t("accord"), values: ACCORDS })}{group({ k: "occasion", title: t("occasion"), values: OCCASIONS })}{group({ k: "season", title: t("season"), values: SEASONS })}{group({ k: "time", title: t("time"), values: DAYPARTS })}{group({ k: "type", title: t("type"), values: CONCENTRATIONS })}
          {group({ k: "lasting", title: t("lasting"), children: <>{pickOne("lasting", ["3", "4", "5"].map((n) => [n, t("lastingMin", { n })]))}</> })}{group({ k: "rating", title: t("rating"), children: <>{pickOne("rating", ["3", "4"].map((n) => [n, t("ratingMin", { n })]))}</> })}
          <div className="py-6">{(["stock", "sale"] as const).filter((k) => !hide.includes(k)).map((k) => <label key={k} className={row}><input type="checkbox" className={tick} checked={sp.get(k) === "1"} onChange={(e) => set(k, e.target.checked ? "1" : null)} />{t(k)}</label>)}</div>
    </>
  );
  return (
    <div className="grid items-start gap-[clamp(2rem,4vw,3.5rem)] lg:grid-cols-[15.500rem_minmax(0,1fr)]">
      <aside aria-label={t("filters")} className="max-lg:hidden">{panel}{active.length > 0 && <button className="more text-wine" onClick={clear}>{t("clear")} ({active.length})</button>}</aside>
      <div className="min-w-0">
        <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-line pb-5">
          <p className="text-[.84rem] text-muted" role="status">{t("count", { n: total })}</p>
          <div className="flex min-w-0 flex-1 flex-wrap gap-2 max-md:order-last max-md:basis-full max-md:empty:hidden">{active.map((a) => <button key={a.k + a.v} onClick={() => (a.v ? toggle(a.k, a.v) : set(a.k, null))} className="flex min-h-8 items-center gap-1.5 border border-line bg-alt px-3 text-xs hover:border-ink" aria-label={`${tn("close")}: ${a.text}`}>{a.text}<Close width={12} height={12} /></button>)}</div>
          <button className="btn-line ml-auto min-h-11 px-4 py-2 lg:hidden" onClick={() => dlg.current?.showModal()}>{t("filters")}{active.length > 0 && ` (${active.length})`}</button>
          <label><span className="sr-only">{t("sort")}</span><select className="field min-h-11 w-auto py-1.5" value={sp.get("sort") ?? "popular"} onChange={(e) => set("sort", e.target.value === "popular" ? null : e.target.value)}>{SORTS.map((s) => <option key={s} value={s}>{tsort(s)}</option>)}</select></label>
        </div>
        <div aria-busy={busy} className={`transition-opacity ${busy ? "opacity-50" : ""}`}>{children}</div>
      </div>
      <dialog ref={dlg} aria-label={t("filters")} onClick={(e) => e.target === e.currentTarget && dlg.current?.close()} className="sheet w-[min(24rem,92vw)] open:grid grid-rows-[auto_1fr_auto]">
        <div className="flex items-center justify-between border-b border-line px-6 py-4"><h2 className="text-2xl">{t("filters")}</h2><button aria-label={tn("close")} className="grid size-11 place-items-center" onClick={() => dlg.current?.close()}><Close /></button></div>
        <div className="overflow-y-auto px-6 py-6">{panel}</div>
        <div className="grid grid-cols-2 gap-3 border-t border-line p-5"><button className="btn-line px-3" onClick={clear}>{t("clear")}</button><button className="btn px-3" onClick={() => dlg.current?.close()}>{t("show", { n: total })}</button></div>
      </dialog>
    </div>
  );
}
