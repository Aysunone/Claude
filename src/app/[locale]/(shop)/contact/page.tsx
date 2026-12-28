import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { contactAction } from "@/actions/shop";
import { Crumbs, PageHead } from "@/components/server-ui";
import { Field, Form } from "@/components/ui";
import { pageMeta } from "@/lib/seo";
import { getSetting } from "@/server/settings";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("info")]); return pageMeta(l, "/contact", { title: t("contact"), description: t("contactLead") }); }
export default async function Page() {
  const [t, c, l, s] = await Promise.all([getTranslations("info"), getTranslations("checkout"), getLocale(), getSetting("contact")]);
  return <div className="wrap pb-24"><PageHead title={t("contact")} lead={t("contactLead")}><Crumbs items={[{ name: t("contact"), href: "/contact" }]} /></PageHead><div className="grid gap-14 lg:grid-cols-[1.3fr_1fr] lg:gap-24">
    <Form action={contactAction} submit={t("send")} done={t("sent")} resetOnDone button="btn"><div className="grid gap-5 sm:grid-cols-2"><Field name="name" label={t("name")} autoComplete="name" /><Field name="email" type="email" label={c("email")} autoComplete="email" /></div><Field name="phone" type="tel" label={c("phone")} optional={c("optional")} autoComplete="tel" /><Field area name="body" label={t("message")} maxLength={3000} /></Form>
    <div className="space-y-3 text-lg">{s.phone && <p><a className="link" href={`tel:${s.phone.replace(/[^\d+]/g, "")}`}>{s.phone}</a></p>}{s.email && <p><a className="link" href={`mailto:${s.email}`}>{s.email}</a></p>}{s.address[l] && <p>{s.address[l]}</p>}{s.hours[l] && <p className="text-muted">{s.hours[l]}</p>}{s.whatsapp && <p className="pt-3"><a className="btn" href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noopener">{t("whatsapp")}</a></p>}{!s.phone && !s.address[l] && <p className="text-muted">{t("noContact")}</p>}</div></div></div>;
}
