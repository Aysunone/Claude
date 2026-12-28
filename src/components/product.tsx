"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { cartAction, wishAction } from "@/actions/shop";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { Close, Heart, WhatsApp } from "./icons";
import { useError, useToast } from "./ui";

export function useAddToBag() {
  const t = useTranslations("product"), toast = useToast(), err = useError(), [busy, start] = useTransition();
  return { busy, add: (variantId: string, qty = 1) => start(async () => { const r = await cartAction(variantId, qty, true); if (r.ok) toast(<>{t("added")}<Link href="/cart" className="link font-medium">{t("viewBag")}</Link></>); else toast(err(r.error), true); }) };
}
export function WishButton({ id, saved, className = "", round }: { id: string; saved: boolean; className?: string; round?: boolean }) {
  const t = useTranslations("product"), toast = useToast(), err = useError(), [on, set] = useOptimistic(saved), [, start] = useTransition();
  return <button aria-pressed={on} aria-label={on ? t("wishRemove") : t("wishAdd")} onClick={() => start(async () => { set(!on); const r = await wishAction(id); if (!r.ok) toast(err(r.error), true); })} className={`group/w grid size-11 place-items-center transition-colors hover:text-wine ${on ? "text-wine" : ""} ${className}`}><span className={round ? "grid size-8.5 place-items-center rounded-full border border-line bg-bg/92 transition-colors group-hover/w:border-wine" : ""}><Heart width={round ? 15 : 18} height={round ? 15 : 18} fill={on ? "currentColor" : "none"} /></span></button>;
}
export type OrderItem = { brand: string; name: string; options: { id: string; sizeMl: number; price: number; stock: number }[] };
const OrderCtx = createContext<{ whatsapp: string; open: (i: OrderItem) => void }>({ whatsapp: "", open: () => {} });
/** WhatsApp link with the chosen perfume, size and price already written. */
function useOrderLink() {
  const t = useTranslations("product"), locale = useLocale(), { whatsapp } = useContext(OrderCtx);
  return (brand: string, name: string, sizeMl: number, price: number, qty = 1) => waLink(whatsapp, `${t("waHello")}\n\n${brand} ${name}, ${t("ml", { n: sizeMl })} × ${qty} = ${formatMoney(price * qty, locale)}`);
}
/** Holds the one size dialog that every "Order" button on the page opens. */
export function OrderProvider({ whatsapp, children }: { whatsapp: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), [item, setItem] = useState<OrderItem | null>(null), open = useCallback((i: OrderItem) => { setItem(i); ref.current?.showModal(); }, []), value = useMemo(() => ({ whatsapp, open }), [whatsapp, open]);
  return <OrderCtx value={value}>{children}<dialog ref={ref} aria-labelledby="order-title" onClick={(e) => e.target === e.currentTarget && ref.current?.close()} className="m-auto w-[min(27rem,92vw)] border border-line bg-bg text-ink backdrop:bg-[#1c1b19]/55 open:animate-[fade_.25s]">{item && <SizeChoice key={`${item.brand}${item.name}`} item={item} close={() => ref.current?.close()} />}</dialog></OrderCtx>;
}
function SizeChoice({ item, close }: { item: OrderItem; close: () => void }) {
  const t = useTranslations("product"), n = useTranslations("nav"), locale = useLocale(), link = useOrderLink(), { add, busy } = useAddToBag(), [id, setId] = useState(item.options.find((o) => o.stock > 0)?.id), v = item.options.find((o) => o.id === id);
  return <div className="p-6 sm:p-7"><div className="flex items-start justify-between gap-4"><div><p lang="en" className="eyebrow">{item.brand}</p><h2 id="order-title" className="mt-1 text-3xl">{item.name}</h2></div><button type="button" onClick={close} aria-label={n("close")} className="-mr-2 -mt-2 grid size-11 shrink-0 place-items-center hover:text-wine"><Close /></button></div>
    <fieldset className="mt-6"><legend className="caps mb-3 font-medium! text-muted">{t("chooseSize")}</legend><div className="grid gap-2.5">{item.options.map((o) => (
      <label key={o.id} className={`flex min-h-13 items-center justify-between border px-5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${o.stock ? "cursor-pointer" : "opacity-50"} ${o.id === id ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"}`}><input type="radio" name="order-size" value={o.id} checked={o.id === id} disabled={!o.stock} onChange={() => setId(o.id)} className="sr-only" /><span>{t("ml", { n: o.sizeMl })}</span><span className="font-medium tabular-nums">{o.stock ? formatMoney(o.price, locale) : t("soldOut")}</span></label>))}</div></fieldset>
    {v && <><a href={link(item.brand, item.name, v.sizeMl, v.price)} target="_blank" rel="noopener" onClick={close} className="btn mt-6 w-full"><WhatsApp />{t("order")} · {formatMoney(v.price, locale)}</a><button type="button" disabled={busy} onClick={() => { add(v.id); close(); }} className="link mx-auto mt-4 block min-h-11 text-sm text-muted">{t("addMany")}</button></>}</div>;
}
export function OrderButton({ item, className }: { item: OrderItem; className: string }) {
  const t = useTranslations("product"), { open } = useContext(OrderCtx);
  return <button type="button" aria-haspopup="dialog" aria-label={`${t("order")}: ${item.name}`} onClick={() => open(item)} className={className}>{t("order")}</button>;
}
type V = { id: string; sizeMl: number; price: number; compareAt: number | null; stock: number };
export function BuyBox({ brand, name, variants, rateBp, wish }: { brand: string; name: string; variants: V[]; rateBp: number; wish: React.ReactNode }) {
  const t = useTranslations("product"), c = useTranslations("cart"), locale = useLocale(), [qty, setQty] = useState(1), [id, setId] = useState((variants.find((v) => v.stock > 0) ?? variants[0])?.id), { add, busy } = useAddToBag(), link = useOrderLink(), v = variants.find((x) => x.id === id);
  if (!v) return null;
  const box = "border border-line bg-bg", total = formatMoney(v.price * qty, locale);
  return (
    <div className="space-y-6">
      <p className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1" aria-live="polite"><span className="text-2xl tabular-nums">{formatMoney(v.price, locale)}</span>{v.compareAt && <s className="text-base text-muted">{formatMoney(v.compareAt, locale)}</s>}<span className={`ml-auto text-[.6875rem] uppercase tracking-[.14em] ${v.stock === 0 ? "text-wine" : v.stock <= 5 ? "text-gold" : "text-ok"}`}>{v.stock === 0 ? t("soldOut") : v.stock <= 5 ? t("low", { n: v.stock }) : t("inStock")}</span></p>
      <fieldset><legend className="caps mb-3 font-medium! text-muted">{t("size")}</legend><div className="flex flex-wrap gap-3">{variants.map((x) => (
        <label key={x.id} className={`flex min-h-12 cursor-pointer items-center gap-2.5 border px-5 text-[.84rem] transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${x.id === id ? "border-ink bg-ink text-bg" : "border-line hover:border-ink"} ${x.stock ? "" : "line-through opacity-60"}`}><input type="radio" name="size" value={x.id} checked={x.id === id} onChange={() => { setId(x.id); setQty(1); }} className="sr-only" />{t("ml", { n: x.sizeMl })}<span className="tabular-nums opacity-80">{formatMoney(x.price, locale)}</span></label>))}</div></fieldset>
      <div className="grid grid-cols-[auto_1fr_auto] gap-3 max-sm:grid-cols-[1fr_auto]">
        <div role="group" aria-label={c("qty")} className={`flex h-12.5 items-center ${box}`}><button type="button" aria-label={c("less")} disabled={qty <= 1} onClick={() => setQty(qty - 1)} className="h-full w-11 hover:bg-alt disabled:opacity-35">−</button><span aria-live="polite" className="w-8 text-center tabular-nums max-sm:flex-1">{qty}</span><button type="button" aria-label={c("more")} disabled={qty >= Math.min(10, v.stock)} onClick={() => setQty(qty + 1)} className="h-full w-11 hover:bg-alt disabled:opacity-35">+</button></div>
        {v.stock ? <a href={link(brand, name, v.sizeMl, v.price, qty)} target="_blank" rel="noopener" className="btn h-12.5 px-4 max-sm:order-last max-sm:col-span-2"><WhatsApp />{t("order")} · {total}</a> : <button disabled className="btn h-12.5 px-4 max-sm:order-last max-sm:col-span-2">{t("soldOut")}</button>}<span className="grid size-12.5 place-items-center border border-line">{wish}</span>
      </div>
      {v.stock > 0 && <button type="button" disabled={busy} onClick={() => add(v.id, qty)} className="link min-h-11 text-sm">{t("addMany")}</button>}
      {rateBp > 0 && <p className="text-[.84rem] text-muted">{t("earn", { bonus: formatMoney(Math.floor((v.price * qty * rateBp) / 10000), locale) })}</p>}
    </div>
  );
}
/** Main picture with thumbnails underneath. */
export function Gallery({ images, alt }: { images: string[]; alt: string }) {
  const [on, set] = useState(0);
  return <div className="space-y-4"><div className="relative aspect-[4/5] overflow-hidden border border-line bg-alt">{images.map((src, i) => (i === 0 || i === on) && <Image key={src} src={src} alt={i === on ? alt : ""} fill priority={i === 0} quality={85} sizes="(min-width:1024px) 48vw, 100vw" className={`object-cover transition-opacity duration-500 ${i === on ? "" : "opacity-0"}`} />)}</div>
    {images.length > 1 && <div className="grid grid-cols-3 gap-3.5">{images.map((src, i) => <button key={src} type="button" aria-label={`${alt} ${i + 1}`} aria-pressed={i === on} onClick={() => set(i)} className="relative aspect-[4/3] overflow-hidden border border-line opacity-70 transition hover:opacity-100 aria-pressed:border-ink aria-pressed:opacity-100"><Image src={src} alt="" fill sizes="16vw" className="object-cover" /></button>)}</div>}</div>;
}
