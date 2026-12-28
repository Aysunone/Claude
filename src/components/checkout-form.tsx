"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { placeOrderAction } from "@/actions/shop";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import type { CartLine } from "@/server/cart";
import { priceOrder } from "@/server/pricing";
import type { Settings } from "@/server/settings";
import { Check, Field, Form } from "./ui";
type Props = { formKey: string; lines: CartLine[]; methods: Settings["delivery"]["methods"]; loyalty: Settings["loyalty"]; balance: number; pay: { cod: boolean; epoint: boolean }; user: { firstName: string; lastName: string; email: string; phone: string } | null; addresses: { id: string; label: string; city: string; line: string; note: string; isDefault: boolean }[] };
export function CheckoutForm({ formKey, lines, methods, loyalty, balance, pay, user, addresses }: Props) {
  const t = useTranslations("checkout"), c = useTranslations("cart"), tp = useTranslations("product"), l = useLocale();
  const [mid, setMid] = useState(methods[0]!.id), [useBonus, setUse] = useState(false), first = addresses.find((a) => a.isDefault) ?? addresses[0], [addr, setAddr] = useState(first?.id ?? "");
  const method = methods.find((m) => m.id === mid)!, a = addresses.find((x) => x.id === addr);
  // Shown for information. The server prices the order again and rejects it if this total is out of date.
  const q = priceOrder(lines, method, loyalty, { balance, bonus: useBonus ? balance : 0, isMember: !!user }), row = "flex justify-between gap-4 py-1.5 tabular-nums";
  const option = "flex cursor-pointer items-start gap-3.5 border border-line p-4 transition-colors hover:border-muted has-[:checked]:border-ink has-[:checked]:bg-surface", radio = "mt-1 size-4.5 shrink-0 accent-[var(--wine)]", leg = "mb-5 font-display text-3xl";
  const summary = (
    <aside className="border border-line bg-surface p-7 lg:sticky lg:top-28 lg:row-span-2"><h2 className="mb-5 text-2xl">{t("summary")}</h2><ul className="space-y-3 border-b border-line pb-5">{lines.map((x) => <li key={x.variantId} className="flex justify-between gap-4"><span>{x.brand} {x.name}<span className="block text-sm text-muted">{tp("ml", { n: x.sizeMl })} × {x.qty}</span></span><span className="shrink-0 tabular-nums">{formatMoney(x.price * x.qty, l)}</span></li>)}</ul>
      <dl className="pt-4" aria-live="polite"><div className={row}><dt>{c("subtotal")}</dt><dd>{formatMoney(q.subtotal, l)}</dd></div>{q.discount > 0 && <div className={`${row} text-wine`}><dt>{c("discount")}</dt><dd>−{formatMoney(q.discount, l)}</dd></div>}{q.bonusUsed > 0 && <div className={`${row} text-gold`}><dt>{c("bonus")}</dt><dd>−{formatMoney(q.bonusUsed, l)}</dd></div>}<div className={row}><dt>{c("delivery")}</dt><dd>{q.deliveryFee ? formatMoney(q.deliveryFee, l) : c("free")}</dd></div><div className={`${row} mt-2 border-t border-line pt-4 font-display text-2xl`}><dt>{c("total")}</dt><dd data-testid="total">{formatMoney(q.total, l)}</dd></div></dl>
      {q.bonusEarn > 0 ? <p className="mt-2 text-sm text-gold">{c("willEarn", { bonus: formatMoney(q.bonusEarn, l) })}</p> : !user && loyalty.rateBp > 0 && <Link href="/login?next=/checkout" className="link mt-3 inline-block text-sm">{t("signinBonus")}</Link>}
    </aside>);
  return (
    <Form action={placeOrderAction} submit={t("place")} pending={t("placing")} disabled={!pay.cod && !pay.epoint} className="grid items-start gap-12 lg:grid-cols-[1fr_25rem] lg:gap-x-20 [&>button]:lg:col-start-1 [&>[role=alert]]:lg:col-start-1" button="btn w-full text-lg" after={<p className="text-sm text-muted lg:col-start-1"><Link href="/terms" className="link">{t("terms")}</Link></p>}>
      <input type="hidden" name="key" value={formKey} /><input type="hidden" name="expectedTotal" value={q.total} /><input type="hidden" name="bonus" value={q.bonusUsed} />
      <div className="space-y-14">
        <fieldset><legend className={leg}>{t("contact")}</legend><div className="grid gap-5 sm:grid-cols-2"><Field name="firstName" label={t("firstName")} autoComplete="given-name" defaultValue={user?.firstName} /><Field name="lastName" label={t("lastName")} autoComplete="family-name" defaultValue={user?.lastName} /><Field name="email" type="email" label={t("email")} autoComplete="email" defaultValue={user?.email} /><Field name="phone" type="tel" label={t("phone")} autoComplete="tel" placeholder="+994 50 123 45 67" defaultValue={user?.phone} /></div></fieldset>
        <fieldset><legend className={leg}>{t("delivery")}</legend><div className="grid gap-3">{methods.map((m) => { const free = m.fee === 0 || (m.freeFrom > 0 && q.itemsTotal >= m.freeFrom); return <label key={m.id} className={option}><input type="radio" name="deliveryMethod" value={m.id} checked={mid === m.id} onChange={() => setMid(m.id)} className={radio} /><span className="flex-1">{m.name[l]}<span className="block text-sm text-muted">{m.eta[l]}</span></span><span className="tabular-nums">{free ? c("free") : formatMoney(m.fee, l)}</span></label>; })}</div>
          {method.needsAddress && <div className="mt-6 space-y-5" key={addr}>{addresses.length > 0 && <label className="block"><span className="mb-1.5 block text-sm font-medium">{t("savedAddress")}</span><select className="field" value={addr} onChange={(e) => setAddr(e.target.value)}>{addresses.map((x) => <option key={x.id} value={x.id}>{x.label}: {x.city}, {x.line}</option>)}</select></label>}<div className="grid gap-5 sm:grid-cols-[1fr_2fr]"><Field name="city" label={t("city")} autoComplete="address-level2" defaultValue={a?.city} /><Field name="address" label={t("address")} autoComplete="street-address" defaultValue={a?.line} /></div><Field name="note" label={t("note")} optional={t("optional")} defaultValue={a?.note} /></div>}</fieldset>
        <fieldset><legend className={leg}>{t("payment")}</legend>{!pay.cod && !pay.epoint ? <p role="alert" className="text-bad">{t("noPayment")}</p> : <div className="grid gap-3">{(["cod", "epoint"] as const).filter((k) => pay[k]).map((k, i) => <label key={k} className={option}><input type="radio" name="paymentMethod" value={k} defaultChecked={i === 0} className={radio} /><span>{t(k)}<span className="block text-sm text-muted">{t(`${k}Body`)}</span></span></label>)}</div>}{!pay.epoint && pay.cod && <p className="mt-3 text-sm text-muted">{t("cardOff")}</p>}
          {q.maxBonus > 0 && <div className="mt-6 border border-gold/50 px-4 py-2.5"><Check label={<span>{t("useBonus")}<span className="block text-sm text-muted">{t("bonusHave", { balance: formatMoney(balance, l), max: formatMoney(q.maxBonus, l) })}</span></span>} checked={useBonus} onChange={(e) => setUse(e.target.checked)} /></div>}</fieldset>
      </div>
      {summary}
    </Form>
  );
}
