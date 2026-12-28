import { desc, eq } from "drizzle-orm";
import { getTranslations } from "next-intl/server";
import { addressAction } from "@/actions/account";
import { AddressButtons } from "@/components/account-nav";
import { Field, Form } from "@/components/ui";
import { db, schema } from "@/db/client";
import { requireUser } from "@/server/auth";
export default async function Page() {
  const u = await requireUser("/account/addresses"), a = schema.addresses, [t, c, rows] = await Promise.all([getTranslations("account"), getTranslations("checkout"), db.select().from(a).where(eq(a.userId, u.id)).orderBy(desc(a.isDefault), a.createdAt)]);
  return <><h1 className="mb-9 text-4xl md:text-5xl">{t("addresses")}</h1>{rows.length ? <ul className="grid gap-4 md:grid-cols-2">{rows.map((x) => <li key={x.id} className="border border-line bg-surface p-6"><h2 className="text-2xl">{x.label}</h2>{x.isDefault && <p className="text-sm text-gold">{t("default")}</p>}<p className="mt-2 text-muted">{x.city}, {x.line}</p>{x.note && <p className="text-muted">{x.note}</p>}<AddressButtons id={x.id} isDefault={x.isDefault} /></li>)}</ul> : <p className="text-muted">{t("noAddress")}</p>}
    {rows.length < 10 && <section className="mt-14 max-w-xl"><h2 className="mb-6 text-3xl">{t("addAddress")}</h2><Form action={addressAction} submit={t("save")} done={t("saved")} resetOnDone button="btn"><div className="grid gap-5 sm:grid-cols-2"><Field name="label" label={t("label")} /><Field name="city" label={c("city")} autoComplete="address-level2" /></div><Field name="line" label={c("address")} autoComplete="street-address" /><Field name="note" label={c("note")} optional={c("optional")} /></Form></section>}</>;
}
