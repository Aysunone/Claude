import { getTranslations } from "next-intl/server";
import { saveContact, saveDelivery, savePayments, saveSeo, saveSocial } from "@/actions/admin";
import { Head, Section, Tri } from "@/components/admin-ui";
import { Check, Field, Form } from "@/components/ui";
import { requireStaffPage } from "@/server/auth";
import { gateways } from "@/server/payments";
import { getSetting } from "@/server/settings";
export default async function Site() {
  await requireStaffPage("site");
  const [t, delivery, payments, contact, social, seo] = await Promise.all([getTranslations("admin"), getSetting("delivery"), getSetting("payments"), getSetting("contact"), getSetting("social"), getSetting("seo")]), form = { submit: t("save"), done: t("saved"), button: "btn" }, azn = (q: number) => String(q / 100);
  return (
    <>
      <Head title={t("site")} />
      <div className="space-y-14">
        <Section title={t("delivery")}><Form {...form} action={saveDelivery} className="space-y-10">{delivery.methods.map((m) => <fieldset key={m.id} className="space-y-4 border border-line p-5"><legend className="px-2 font-medium">{m.name.az}</legend><input type="hidden" name="mid" value={m.id} /><Tri name={`${m.id}.name`} label={t("name")} value={m.name} /><Tri name={`${m.id}.eta`} label={t("eta")} value={m.eta} /><div className="grid gap-4 md:grid-cols-2"><Field name={`${m.id}.fee`} inputMode="decimal" label={t("fee")} defaultValue={azn(m.fee)} /><Field name={`${m.id}.freeFrom`} inputMode="decimal" label={t("freeFrom")} defaultValue={azn(m.freeFrom)} /></div><div><Check name={`${m.id}.active`} defaultChecked={m.active} label={t("active")} /><Check name={`${m.id}.needsAddress`} defaultChecked={m.needsAddress} label={t("needsAddress")} /></div></fieldset>)}</Form></Section>
        <Section title={t("payments")}><Form {...form} action={savePayments}><Check name="cod" defaultChecked={payments.cod} label={t("codOn")} /><Check name="epoint" defaultChecked={payments.epoint} label={t("epointOn")} />{!gateways.epoint!.configured() && <p className="text-sm text-muted">{t("epointMissing")}</p>}</Form></Section>
        <Section title={t("contact")}><Form {...form} action={saveContact}><div className="grid gap-4 md:grid-cols-3"><Field name="phone" label={t("phone")} defaultValue={contact.phone} /><Field name="whatsapp" label={t("whatsapp")} defaultValue={contact.whatsapp} /><Field name="email" type="email" label={t("email")} defaultValue={contact.email} /></div><Tri name="address" label={t("address")} value={contact.address} /><Tri name="hours" label={t("hours")} value={contact.hours} /></Form></Section>
        <Section title={t("social")} hint={t("socialHint")}><Form {...form} action={saveSocial}><div className="grid gap-4 md:grid-cols-2">{(["instagram", "tiktok", "facebook", "telegram"] as const).map((k) => <Field key={k} name={k} type="url" label={{ instagram: "Instagram", tiktok: "TikTok", facebook: "Facebook", telegram: "Telegram" }[k]} defaultValue={social[k]} />)}</div></Form></Section>
        <Section title={t("seo")}><Form {...form} action={saveSeo}><Tri name="title" label={t("seoTitle")} value={seo.title} /><Tri name="description" label={t("seoDescription")} value={seo.description} area /></Form></Section>
      </div>
    </>
  );
}
