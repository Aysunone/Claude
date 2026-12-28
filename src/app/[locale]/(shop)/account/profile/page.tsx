import { getTranslations } from "next-intl/server";
import { passwordAction, profileAction } from "@/actions/account";
import { Check, Field, Form } from "@/components/ui";
import { requireUser } from "@/server/auth";
export default async function Page() {
  const u = await requireUser("/account/profile"), [t, c] = await Promise.all([getTranslations("account"), getTranslations("checkout")]);
  return <div className="max-w-xl"><h1 className="mb-9 text-4xl md:text-5xl">{t("profile")}</h1><Form action={profileAction} submit={t("save")} done={t("saved")} button="btn"><div className="grid gap-5 sm:grid-cols-2"><Field name="firstName" label={c("firstName")} defaultValue={u.firstName} autoComplete="given-name" /><Field name="lastName" label={c("lastName")} defaultValue={u.lastName} autoComplete="family-name" /></div><Field name="email" label={c("email")} defaultValue={u.email} disabled /><Field name="phone" type="tel" label={c("phone")} defaultValue={u.phone} placeholder="+994 50 123 45 67" autoComplete="tel" /><fieldset><legend className="mb-1 mt-3 font-display text-2xl">{t("notifications")}</legend><Check name="notifyOrders" label={t("notifyOrders")} defaultChecked={u.notifyOrders} /><Check name="notifyOffers" label={t("notifyOffers")} defaultChecked={u.notifyOffers} /></fieldset></Form>
    <section className="mt-16"><h2 className="mb-6 text-3xl">{t("changePassword")}</h2><Form action={passwordAction} submit={t("changePassword")} done={t("saved")} resetOnDone button="btn-line"><Field name="current" type="password" autoComplete="current-password" label={t("currentPassword")} /><Field name="password" type="password" autoComplete="new-password" label={t("newPassword")} hint={t("passwordHint")} /></Form></section></div>;
}
