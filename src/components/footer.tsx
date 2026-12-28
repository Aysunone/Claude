import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { hasOffers } from "@/server/catalog";
import { getSetting } from "@/server/settings";
import { waLink } from "@/lib/whatsapp";
import { SHOP_NAME } from "@/lib/constants";
import { Instagram, TikTok, WhatsApp, Wordmark } from "./icons";
export async function Footer() {
  const [t, n, h, l, contact, social, offers] = await Promise.all([getTranslations("info"), getTranslations("nav"), getTranslations("home"), getLocale(), getSetting("contact"), getSetting("social"), hasOffers()]);
  const links = Object.entries(social).filter(([k, v]) => v && k !== "instagram" && k !== "tiktok"), icons = [["Instagram", social.instagram, Instagram], ["TikTok", social.tiktok, TikTok], ["WhatsApp", contact.whatsapp && waLink(contact.whatsapp), WhatsApp]] as const, head = "caps mb-5 font-sans text-[#faf8f4]", col = "space-y-3 text-[.84rem] text-[#e8dfd1]/75 [&_a:hover]:text-[#faf8f4] [&_a]:transition-colors";
  return (
    <footer className="bg-night pb-28 pt-[clamp(4rem,6vw,5.5rem)] text-[#e8dfd1] [--gold:#c5ad82]">
      <div className="wrap"><div className="grid gap-[clamp(2rem,4vw,3.5rem)] border-b border-[#e8dfd1]/15 pb-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div><Wordmark sub={n("tagline")} className="text-[#faf8f4]" /><p className="mt-5 max-w-[21rem] text-[.84rem] leading-[1.75] text-[#e8dfd1]/75">{h("footerCopy")}</p>
          {/* A logo without an address in the settings is shown dimmed and is not a link. */}
          <ul className="mt-7 flex gap-3">{icons.map(([name, href, Icon]) => <li key={name}>{href ? <a href={href} aria-label={name} title={name} rel="noopener" target="_blank" className="grid size-11 place-items-center border border-[#e8dfd1]/30 transition-colors hover:border-[#c5ad82] hover:text-[#c5ad82]"><Icon /></a> : <span role="img" aria-label={name} className="grid size-11 place-items-center border border-[#e8dfd1]/15 opacity-45"><Icon /></span>}</li>)}</ul></div>
        <div><h2 className={head}>{t("shop")}</h2><ul className={col}>{([["allPerfumes", "/perfumes"], ["women", "/women"], ["men", "/men"], ["unisex", "/unisex"], ["best", "/best-sellers"], ["offers", "/offers"], ["brands", "/brands"], ["collections", "/collections"], ["assistant", "/assistant"]] as const).filter(([k]) => k !== "offers" || offers).map(([k, x]) => <li key={k}><Link href={x}>{n(k)}</Link></li>)}</ul></div>
        <div><h2 className={head}>{t("help")}</h2><ul className={col}>{([["contact", "/contact"], ["faq", "/faq"], ["delivery", "/delivery"], ["returns", "/returns"], ["terms", "/terms"], ["privacy", "/privacy"]] as const).map(([k, x]) => <li key={k}><Link href={x}>{t(k)}</Link></li>)}<li><Link href="/account">{n("account")}</Link></li></ul></div>
        <div><h2 className={head}>{t("contact")}</h2><ul className={col}>
          {contact.phone && <li><a href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}>{contact.phone}</a></li>}{contact.email && <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li>}{contact.whatsapp && <li><a href={waLink(contact.whatsapp)} rel="noopener" target="_blank">{t("whatsapp")}</a></li>}{contact.address[l] && <li>{contact.address[l]}</li>}{contact.hours[l] && <li>{contact.hours[l]}</li>}
          {links.map(([k, v]) => <li key={k}><a href={v} rel="noopener" target="_blank" className="capitalize">{k}</a></li>)}{!contact.phone && !contact.email && !contact.whatsapp && !links.length && <li><Link href="/contact">{t("send")}</Link></li>}</ul></div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4 pt-8 text-xs text-[#e8dfd1]/70"><p>© {new Date().getFullYear()} {SHOP_NAME}</p><p className="max-w-[70ch] sm:pr-20">{t("trademark")}</p></div></div>
    </footer>
  );
}
