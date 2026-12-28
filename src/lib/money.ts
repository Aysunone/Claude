/** Amounts are integer qəpik everywhere; only this file turns them into text. */
export function formatMoney(q: number, locale = "az") {
  const n = new Intl.NumberFormat(locale === "en" ? "en-GB" : locale === "ru" ? "ru-RU" : "az-AZ", { minimumFractionDigits: q % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(q / 100);
  return `${n} AZN`;
}
export const toQepik = (azn: number) => Math.round(azn * 100);
