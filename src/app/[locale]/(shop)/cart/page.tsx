import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { FreeDelivery } from "@/components/free-delivery";
import { CartLines } from "@/components/cart-lines";
import { WhatsApp } from "@/components/icons";
import { Empty, PageHead } from "@/components/server-ui";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
import { pageMeta } from "@/lib/seo";
import { waLink } from "@/lib/whatsapp";
import { getCart } from "@/server/cart";
import { priceOrder } from "@/server/pricing";
import { defaultSettings, getSetting } from "@/server/settings";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("cart")]); return pageMeta(l, "/cart", { title: t("title"), noindex: true }); }
export default async function Page() {
  const [t, p, l, lines, contact, loyalty] = await Promise.all([getTranslations("cart"), getTranslations("product"), getLocale(), getCart(), getSetting("contact"), getSetting("loyalty")]);
  if (!lines.length) return <div className="wrap pb-24"><Empty title={t("empty")} body={t("emptyBody")}><Link href="/perfumes" className="btn">{t("browse")}</Link><AskLink /></Empty></div>;
  const q = priceOrder(lines, null, loyalty, { balance: 0, bonus: 0, isMember: false }), ok = lines.every((x) => x.stock >= x.qty), row = "flex justify-between gap-4 py-2 tabular-nums";
  // Orders are agreed in WhatsApp. Prices come from the server, and the list is rebuilt whenever the bag changes.
  const order = [t("waHello"), "", ...lines.map((x, i) => `${i + 1}. ${x.brand} ${x.name}, ${p("ml", { n: x.sizeMl })} × ${x.qty} = ${formatMoney(x.price * x.qty, l)}`), "", t("waTotal", { total: formatMoney(q.itemsTotal, l) })].join("\n");
  return <div className="wrap pb-24"><PageHead title={t("title")} /><div className="grid items-start gap-12 lg:grid-cols-[1fr_24rem] lg:gap-20"><CartLines lines={lines} />
    <aside className="border border-line bg-surface p-7 lg:sticky lg:top-28"><dl><div className={row}><dt>{t("subtotal")}</dt><dd>{formatMoney(q.subtotal, l)}</dd></div>{q.discount > 0 && <div className={`${row} text-wine`}><dt>{t("discount")}</dt><dd>−{formatMoney(q.discount, l)}</dd></div>}<div className={`${row} text-muted`}><dt>{t("delivery")}</dt><dd className="text-right">{t("deliveryLater")}</dd></div><div className={`${row} mt-2 border-t border-line pt-4 font-display text-2xl`}><dt>{t("total")}</dt><dd>{formatMoney(q.itemsTotal, l)}</dd></div></dl><FreeDelivery className="mt-4" />
      {ok ? <><a href={waLink(contact.whatsapp || defaultSettings.contact.whatsapp, order)} target="_blank" rel="noopener" className="btn mt-6 w-full"><WhatsApp />{t("checkout")}</a><p className="mt-3 text-sm text-muted">{t("waNote")}</p></> : <p role="alert" className="mt-6 text-bad">{t("unavailable")}</p>}</aside></div></div>;
}
async function AskLink() { const t = await getTranslations("home"); return <Link href="/assistant" className="btn-line">{t("heroAi")}</Link>; }
