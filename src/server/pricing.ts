// Pure order arithmetic. No I/O, so it is unit tested directly.
import type { Settings } from "./settings";

export type PriceLine = { price: number; compareAt: number | null; qty: number };
type Method = Settings["delivery"]["methods"][number];
export type Quote = { subtotal: number; discount: number; itemsTotal: number; deliveryFee: number; bonusUsed: number; maxBonus: number; total: number; bonusEarn: number };

export function priceOrder(lines: PriceLine[], method: Method | null, loyalty: Settings["loyalty"], opts: { balance: number; bonus: number; isMember: boolean }): Quote {
  let subtotal = 0, itemsTotal = 0, eligible = 0;
  for (const l of lines) {
    subtotal += (l.compareAt ?? l.price) * l.qty; itemsTotal += l.price * l.qty;
    if (loyalty.earnOnDiscounted || !l.compareAt) eligible += l.price * l.qty;
  }
  const deliveryFee = method && itemsTotal > 0 && !(method.freeFrom > 0 && itemsTotal >= method.freeFrom) ? method.fee : 0;
  const maxBonus = opts.isMember ? Math.max(0, Math.min(opts.balance, Math.floor((itemsTotal * loyalty.maxRedeemPct) / 100))) : 0;
  const bonusUsed = Math.max(0, Math.min(Math.trunc(opts.bonus) || 0, maxBonus));
  // Money covered by bonus earns nothing, otherwise credit would breed credit.
  const paidEligible = itemsTotal ? Math.floor((eligible * (itemsTotal - bonusUsed)) / itemsTotal) : 0;
  return {
    subtotal, itemsTotal, discount: subtotal - itemsTotal, deliveryFee, bonusUsed, maxBonus,
    total: itemsTotal - bonusUsed + deliveryFee, bonusEarn: opts.isMember ? Math.floor((paidEligible * loyalty.rateBp) / 10000) : 0,
  };
}
