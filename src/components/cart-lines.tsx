"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { cartAction } from "@/actions/shop";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import type { CartLine } from "@/server/cart";
import { useError, useToast } from "./ui";
export function CartLines({ lines }: { lines: CartLine[] }) {
  const t = useTranslations("cart"), tp = useTranslations("product"), l = useLocale(), toast = useToast(), err = useError(), [busy, start] = useTransition();
  const set = (id: string, q: number) => start(async () => { const r = await cartAction(id, q, false); if (!r.ok) toast(err(r.error), true); else if (r.limited) toast(t("limited")); });
  const btn = "grid size-11 place-items-center text-lg hover:bg-line/60 disabled:opacity-35";
  return <ul aria-busy={busy} className={`border-t border-line ${busy ? "opacity-60" : ""}`}>{lines.map((x) => (
    <li key={x.variantId} className="grid grid-cols-[6rem_1fr] gap-5 border-b border-line py-6 sm:grid-cols-[7.5rem_1fr_auto]">
      <Link href={`/perfumes/${x.slug}`} tabIndex={-1} aria-hidden="true" className="relative aspect-[3/4] overflow-hidden bg-line">{x.image && <Image src={x.image} alt="" fill sizes="120px" className="object-cover" />}</Link>
      <div><p lang="en" className="eyebrow">{x.brand}</p><h2 className="mt-1 text-2xl"><Link href={`/perfumes/${x.slug}`} className="hover:text-wine">{x.name}</Link></h2><p className="mt-1 text-muted">{tp("ml", { n: x.sizeMl })}</p>{x.stock < x.qty && <p role="alert" className="mt-1 text-bad">{x.stock ? tp("low", { n: x.stock }) : tp("soldOut")}</p>}
        <div className="mt-4 flex items-center gap-4"><div role="group" aria-label={`${t("qty")}: ${x.name}`} className="flex items-center border border-line"><button className={btn} disabled={busy || x.qty <= 1} aria-label={t("less")} onClick={() => set(x.variantId, x.qty - 1)}>−</button><span aria-live="polite" className="w-8 text-center tabular-nums">{x.qty}</span><button className={btn} disabled={busy || x.qty >= Math.min(10, x.stock)} aria-label={t("more")} onClick={() => set(x.variantId, x.qty + 1)}>+</button></div><button className="link min-h-11 text-sm text-muted" disabled={busy} aria-label={`${t("remove")}: ${x.name}`} onClick={() => set(x.variantId, 0)}>{t("remove")}</button></div></div>
      <p className="tabular-nums max-sm:col-start-2 sm:text-right">{formatMoney(x.price * x.qty, l)}{x.compareAt && <s className="ml-2 text-sm text-muted sm:ml-0 sm:block">{formatMoney(x.compareAt * x.qty, l)}</s>}</p>
    </li>))}</ul>;
}
