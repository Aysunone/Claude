"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import type { Card } from "@/server/catalog";
import type { ChatEvent } from "@/server/ai/consultant";
import type { ResultBlock } from "@/server/ai/tools";
import { Mark, Mic, Send, Sound } from "./icons";
import { OrderButton } from "./product";
import { useToast } from "./ui";
import { useDictation, useSpeech } from "./use-voice";

export type Msg = { role: "user" | "assistant"; text: string; blocks: ResultBlock[]; engine?: string; live?: "thinking" | "searching"; failed?: string };
/** Reasons come from the catalogue row and the filters, not from generated text. */
function useReasons() {
  const w = useTranslations("why"), tf = useTranslations("family"), ta = useTranslations("accord"), tg = useTranslations("gender"), ts = useTranslations("season"), to = useTranslations("occasion");
  return (c: Card, f: Extract<ResultBlock, { kind: "results" }>) => {
    const q = f.filters, r: { t: string; bad?: boolean }[] = [], azn = c.price / 100;
    if (!c.inStock) r.push({ t: w("out"), bad: true });
    if (f.relaxed.includes("priceMax")) r.push({ t: w("over"), bad: true }); else if (f.relaxed.includes("priceMin")) r.push({ t: w("under") }); else if (q.priceMax != null && azn <= q.priceMax) r.push({ t: w("budget") });
    if (q.gender) r.push({ t: w("gender", { v: tg(c.gender as "men") }) });
    if (q.family?.includes(c.family)) r.push({ t: tf(c.family) });
    c.accords.filter((a) => q.accords?.includes(a as "fresh")).forEach((a) => r.push({ t: ta(a as "fresh") }));
    if (q.longevityMin && c.longevity >= q.longevityMin) r.push({ t: w("lasting", { n: c.longevity }) });
    c.seasons.filter((s) => q.season?.includes(s as "summer")).forEach((s) => r.push({ t: ts(s as "summer") })); c.occasions.filter((s) => q.occasion?.includes(s as "gift")).forEach((s) => r.push({ t: to(s as "gift") }));
    if (q.onSale && c.compareAt) r.push({ t: w("sale") });
    return r.slice(0, 5);
  };
}
const NoteLine = ({ c }: { c: Card }) => { const tf = useTranslations("family"), ta = useTranslations("accord"), tc = useTranslations("conc"); return <>{tf(c.family)}: {c.accords.map((a) => ta(a as "fresh").toLowerCase()).join(", ")}. {tc(c.concentration as "edp")}</>; };
function Results({ b, compact }: { b: Extract<ResultBlock, { kind: "results" }>; compact?: boolean }) {
  const t = useTranslations("ai"), tp = useTranslations("product"), l = useLocale(), why = useReasons(), [items, set] = useState(b.items), [page, setPage] = useState(1), [busy, setBusy] = useState(false);
  const more = async () => { setBusy(true); const r = await fetch("/api/assistant/more", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ filters: b.filters, sort: b.sort, page: page + 1 }) }).catch(() => null); if (r?.ok) { const d = (await r.json()) as { items: Card[] }; set((x) => [...x, ...d.items.filter((i) => !x.some((y) => y.id === i.id))]); setPage(page + 1); } setBusy(false); };
  return <section className="mt-5"><h3 className="mb-3 font-sans text-sm text-muted">{b.relaxed.length ? t("close", { n: b.total }) : t("matches", { n: b.total })}</h3><ul className={`grid gap-3 ${compact ? "" : "sm:grid-cols-2"}`}>{items.map((c) => <li key={c.id} className="rise grid grid-cols-[6.5rem_1fr] border border-line bg-surface transition-colors hover:border-wine">
    <Link href={`/perfumes/${c.slug}`} tabIndex={-1} aria-hidden="true" className="relative min-h-40 overflow-hidden bg-alt">{c.image && <Image src={c.image} alt="" fill sizes="112px" className="object-cover" />}</Link>
    <div className="flex min-w-0 flex-col p-4"><p lang="en" className="eyebrow">{c.brand}</p><h4 className="mt-1 font-display text-xl leading-tight"><Link href={`/perfumes/${c.slug}`} className="hover:text-wine">{c.name}</Link></h4><p className="mt-1 text-sm text-muted"><NoteLine c={c} /></p><p className="mt-2 flex flex-wrap gap-x-2.5 text-sm">{why(c, b).map((r) => <span key={r.t} className={r.bad ? "text-bad" : "text-ok"}>{r.bad ? "!" : "✓"} {r.t}</span>)}</p>
      <div className="mt-auto flex items-end justify-between gap-2 pt-3"><span className="tabular-nums">{formatMoney(c.price, l)}<span className="block text-xs text-muted">{tp("ml", { n: c.sizeMl })}{c.compareAt && <s className="ml-1.5">{formatMoney(c.compareAt, l)}</s>}</span></span>{c.inStock && <OrderButton item={{ brand: c.brand, name: c.name, options: c.options }} className="min-h-10 border border-ink px-3 text-[.65rem] font-medium uppercase tracking-[.12em] hover:bg-ink hover:text-bg" />}</div></div></li>)}</ul>
    {items.length < b.total && <button className="btn-line mt-4 w-full" disabled={busy} onClick={more}>{t("more")} ({b.total - items.length})</button>}</section>;
}
function Compare({ items }: { items: Card[] }) {
  const p = useTranslations("product"), ta = useTranslations("accord"), ts = useTranslations("season"), to = useTranslations("occasion"), l = useLocale();
  const rows: [string, (c: Card) => string][] = [["", (c) => formatMoney(c.price, l)], [p("character"), (c) => c.accords.map((a) => ta(a as "fresh")).join(", ")], [p("longevity"), (c) => p("outOf", { n: c.longevity })], [p("projection"), (c) => p("outOf", { n: c.projection })], [p("seasons"), (c) => c.seasons.map((a) => ts(a as "summer")).join(", ")], [p("occasions"), (c) => c.occasions.map((a) => to(a as "gift")).join(", ")]];
  return <div className="mt-5 overflow-x-auto bg-surface"><table className="w-full text-left text-sm"><thead><tr><td />{items.map((c) => <th key={c.id} scope="col" className="min-w-36 p-3 align-bottom font-normal"><span className="relative mb-2 block h-28 w-24 overflow-hidden">{c.image && <Image src={c.image} alt="" fill sizes="96px" className="object-cover" />}</span><span className="text-muted">{c.brand}</span><Link href={`/perfumes/${c.slug}`} className="block font-display text-lg hover:text-wine">{c.name}</Link></th>)}</tr></thead><tbody>{rows.map(([k, f]) => <tr key={k} className="border-t border-line align-top"><th scope="row" className="p-3 font-normal text-muted">{k}</th>{items.map((c) => <td key={c.id} className="p-3">{f(c)}</td>)}</tr>)}</tbody></table></div>;
}
export function Assistant({ history, conversation, ask, serverSpeech, compact }: { compact?: boolean; history: Msg[]; conversation: string | null; ask: string | null; serverSpeech: boolean }) {
  const t = useTranslations("ai"), locale = useLocale(), toast = useToast(), [msgs, setMsgs] = useState<Msg[]>(history), [text, setText] = useState(""), [busy, setBusy] = useState(false), conv = useRef(conversation), log = useRef<HTMLDivElement>(null), end = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), base = useRef("");
  const voice = useSpeech(locale, serverSpeech), mic = useDictation(locale, serverSpeech, (v) => setText(`${base.current}${v}`.slice(0, 1000)), (w) => toast(t(w === "denied" ? "micDenied" : "noVoice"), true));
  const patch = (f: (m: Msg) => Msg) => setMsgs((l) => [...l.slice(0, -1), f(l.at(-1)!)]);
  const send = async (raw: string) => {
    const message = raw.trim(); if (!message || busy) return;
    if (mic.on) mic.toggle();
    setBusy(true); setText(""); setMsgs((l) => [...l, { role: "user", text: message, blocks: [] }, { role: "assistant", text: "", blocks: [], live: "thinking" }]);
    let said = "";
    try {
      const r = await fetch("/api/assistant", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message, conversationId: conv.current, locale }) });
      if (!r.ok || !r.body) { const code = (await r.json().catch(() => ({}))).error; throw new Error(code === "limit" ? "limit" : code === "off" ? "off" : "error"); }
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = "", ok = false;
      for (;;) {
        const { value, done } = await reader.read(); if (done) break;
        const lines = (buf += value).split("\n"); buf = lines.pop()!;
        for (const x of lines) { const e = JSON.parse(x) as ChatEvent | { t: "id"; v: string };
          if (e.t === "id") conv.current = e.v; else if (e.t === "text") { said += e.v; patch((m) => ({ ...m, text: m.text + e.v })); } else if (e.t === "block") patch((m) => ({ ...m, blocks: [...m.blocks, e.v] })); else if (e.t === "status") patch((m) => ({ ...m, live: e.v })); else if (e.t === "done") { ok = true; patch((m) => ({ ...m, live: undefined, engine: e.engine })); } else throw new Error("error"); }
      }
      if (!ok) throw new Error("error");
      if (voice.on) void voice.say(said);
    } catch (e) { const k = (e as Error).message; patch((m) => ({ ...m, live: undefined, failed: k === "limit" || k === "off" ? k : "error" })); }
    setBusy(false);
  };
  const sent = useRef(false);
  useEffect(() => { if (ask && !sent.current) { sent.current = true; window.history.replaceState(null, "", location.pathname); void send(ask); } });
  useEffect(() => { if (msgs.length <= history.length) return; if (compact) log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); else end.current?.scrollIntoView({ block: "end", behavior: "smooth" }); }, [msgs, history.length, compact]);
  return (
    <div ref={log} className={compact ? "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-5" : "mx-auto flex min-h-[calc(100svh-8rem)] w-full max-w-4xl flex-col px-5"}>
      <header className={`flex items-center justify-between gap-4 border-b border-line ${compact ? "py-1" : "py-6"}`}>{compact ? <span className="text-xs text-muted">{t("privacy")}</span> : <h1 className="h-sec">{t("title")}</h1>}<div className="flex items-center gap-2"><button aria-pressed={voice.on} aria-label={t(voice.on ? "speakOff" : "speak")} title={t(voice.on ? "speakOff" : "speak")} onClick={() => { if (!voice.toggle()) toast(t("noSpeech"), true); }} className="grid size-11 place-items-center border border-transparent aria-pressed:border-gold aria-pressed:text-gold"><Sound /></button>{msgs.length > 0 && <button className="link min-h-11 text-sm" disabled={busy} onClick={() => { conv.current = null; setMsgs([]); box.current?.focus(); }}>{t("reset")}</button>}</div></header>
      <div className={`flex-1 ${compact ? "space-y-6 py-5" : "space-y-10 py-10"}`} role="log" aria-live="polite" aria-busy={busy}>
        <div className="flex gap-4">{!compact && <Mark className="mt-1 shrink-0 text-gold" />}<p className="max-w-[54ch] border border-line bg-alt px-4.5 py-3.5">{t("intro")}</p></div>
        {!msgs.length && <ul className={`grid gap-2.5 ${compact ? "" : "sm:grid-cols-2 sm:pl-11"}`}>{(["ex1", "ex2", "ex3", "ex4"] as const).map((k) => <li key={k}><button onClick={() => send(t(k))} className="h-full w-full border border-line px-4 py-3 text-left text-[.84rem] text-soft transition-colors hover:border-ink hover:text-ink">{t(k)}</button></li>)}</ul>}
        {msgs.map((m, i) => m.role === "user" ? <p key={i} className="ml-auto w-fit max-w-[85%] whitespace-pre-line bg-ink px-4.5 py-3 text-[.875rem] text-bg">{m.text}</p> : (
          <div key={i} className="flex gap-4">{!compact && <Mark className={`mt-1 shrink-0 text-gold ${m.live ? "motion-safe:animate-pulse" : ""}`} />}<div className="min-w-0 flex-1">{m.text && <p className="max-w-[62ch] whitespace-pre-line border border-line bg-alt px-4.5 py-3.5">{m.text.trim()}</p>}{m.live && !m.text && <p className="text-muted">{t(m.live)}…</p>}
            {m.blocks.map((b, j) => b.kind === "compare" ? <Compare key={j} items={b.items} /> : b.total > 0 && <Results key={j} b={b} compact={compact} />)}
            {m.failed && <p role="alert" className="mt-2 text-bad">{t(m.failed as "error")}</p>}{m.engine === "builtin" && <p className="mt-3 text-xs text-muted">{t("builtin")}</p>}</div></div>))}
        {msgs.length > 0 && !busy && <div className={compact ? "" : "sm:pl-11"}><p className="mb-2 text-xs text-muted">{t("next")}</p><ul className="flex flex-wrap gap-2">{(["more1", "more2", "more3", "more4"] as const).map((k) => <li key={k}><button onClick={() => send(t(k))} className="min-h-10 border border-line px-3.5 text-[.8rem] text-soft transition-colors hover:border-ink hover:text-ink">{t(k)}</button></li>)}</ul></div>}
        <div ref={end} className="scroll-mb-40" />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} className="glass sticky bottom-0 -mx-5 border-t border-line px-5 pb-4 pt-3">
        {mic.on && <p role="status" className="mb-2 flex items-center gap-2 text-sm text-wine"><span className="size-2.5 rounded-full bg-wine motion-safe:animate-pulse" />{t("listening")}</p>}
        <div className="flex items-end gap-2 border border-line bg-surface p-1.5 focus-within:border-gold"><textarea ref={box} value={text} maxLength={1000} rows={1} aria-label={t("placeholder")} placeholder={t("placeholder")} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(text); } }} className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-3 py-2.5 outline-none placeholder:text-muted" />
          <button type="button" aria-pressed={mic.on} aria-label={t(mic.on ? "stopMic" : "mic")} title={t(mic.on ? "stopMic" : "mic")} onClick={() => { base.current = text ? `${text.trimEnd()} ` : ""; mic.toggle(); }} className="grid size-11 shrink-0 place-items-center hover:text-wine aria-pressed:bg-[#4a1c24] aria-pressed:text-white"><Mic /></button>
          <button aria-label={t("send")} disabled={busy || !text.trim()} className="grid size-11 shrink-0 place-items-center bg-accent text-on-accent disabled:opacity-40"><Send /></button></div>
        {!compact && <p className="mt-2 text-xs text-muted">{t("privacy")}</p>}
      </form>
    </div>
  );
}
