import { sql } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { unstable_cache } from "next/cache";
import { db, schema } from "@/db/client";
import { AdvisorPanel } from "@/components/advisor-panel";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { WhatsApp } from "@/components/icons";
import { OrderProvider } from "@/components/product";
import { Link } from "@/i18n/routing";
import { waLink } from "@/lib/whatsapp";
import { currentUser } from "@/server/auth";
import { getCart, wishlistIds } from "@/server/cart";
import { hasOffers } from "@/server/catalog";
import { defaultSettings, getSetting } from "@/server/settings";
import { speechConfigured } from "@/server/speech";
const strip = unstable_cache(async () => {
  const [demo, banners] = await Promise.all([db.execute(sql`select exists(select 1 from products where is_demo and active) as d`), db.select().from(schema.banners).where(sql`placement = 'hero' and active`).orderBy(schema.banners.position).limit(1)]);
  return { demo: (demo.rows[0] as { d: boolean }).d, banner: banners[0] ?? null };
}, ["strip"], { tags: ["catalog", "banners"], revalidate: 300 });
export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [t, i, l, user, cart, wish, s, ai, contact, offers] = await Promise.all([getTranslations("nav"), getTranslations("info"), getLocale(), currentUser(), getCart(), wishlistIds(), strip(), getSetting("ai"), getSetting("contact"), hasOffers()]);
  const whatsapp = contact.whatsapp || defaultSettings.contact.whatsapp;
  return (
    <OrderProvider whatsapp={whatsapp}>
      <a href="#main" className="btn fixed left-4 top-2 z-50 -translate-y-24 focus:translate-y-0">{t("skip")}</a>
      {s.demo && <p className="bg-night px-4 py-2.5 text-center text-[.6875rem] uppercase leading-snug tracking-[.14em] text-[#e8dfd1]">{i("demoBar")}</p>}
      {s.banner && <p className="bg-[#4a1c24] px-4 py-2.5 text-center text-xs text-[#faf8f4]"><Link href={s.banner.href} className="link">{s.banner.title[l]}</Link></p>}
      <Header offers={offers} cartCount={cart.reduce((n, c) => n + c.qty, 0)} wishCount={wish.length} userName={user?.firstName ?? null} />
      <main id="main" className="min-h-[60vh]">{children}</main>
      <Footer />
      <a href={waLink(whatsapp, i("waAsk"))} target="_blank" rel="noopener" aria-label={i("whatsapp")} title={i("whatsapp")} className={`fixed right-4 z-30 grid size-13 place-items-center rounded-full bg-[#1f8f4e] text-white shadow-[0_14px_36px_rgba(28,27,25,.24)] transition duration-200 ease-silk hover:-translate-y-0.5 hover:bg-[#187540] sm:right-7 ${ai.enabled ? "bottom-20 sm:bottom-22" : "bottom-4 sm:bottom-7"}`}><WhatsApp width={24} height={24} /></a>
      {ai.enabled && <AdvisorPanel serverSpeech={speechConfigured()} />}
    </OrderProvider>
  );
}
