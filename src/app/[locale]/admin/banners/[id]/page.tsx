import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { deleteBanner, saveBanner } from "@/actions/admin";
import { Act, Select } from "@/components/admin";
import { Head, isId, Tri } from "@/components/admin-ui";
import { Check, Field, Form } from "@/components/ui";
import { db, schema } from "@/db/client";
import { requireStaffPage } from "@/server/auth";
export default async function BannerForm({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("site");
  const { id } = await params, isNew = id === "new"; if (!isNew && !isId(id)) notFound();
  const [t, l] = await Promise.all([getTranslations("admin"), getLocale()]), [b] = isNew ? [] : await db.select().from(schema.banners).where(eq(schema.banners.id, id)); if (!isNew && !b) notFound();
  return <><Head title={b?.title[l] ?? t("new")} back={{ href: "/admin/banners", label: t("banners") }}>{b && <Act className="link min-h-11 text-bad" ask={t("deleteSure")} run={deleteBanner.bind(null, b.id)}>{t("delete")}</Act>}</Head>
    <Form action={saveBanner} submit={t("save")} button="btn" className="space-y-6"><input type="hidden" name="id" value={b?.id ?? ""} /><div className="grid gap-4 md:grid-cols-3"><Select name="placement" label={t("placement")} defaultValue={b?.placement ?? "promo"} options={(["promo", "hero"] as const).map((v) => ({ v, l: t(v) }))} /><Field name="href" label={t("link")} defaultValue={b?.href ?? "/offers"} /><Field name="position" type="number" label={t("position")} defaultValue={b?.position ?? 0} /></div><Tri name="title" label={t("titleField")} value={b?.title} /><Tri name="body" label={t("description")} value={b?.body} area /><Tri name="cta" label={t("cta")} value={b?.cta} /><Field type="file" name="image" accept="image/jpeg,image/png,image/webp" label={t("image")} /><Check name="active" defaultChecked={b?.active ?? true} label={t("active")} /></Form></>;
}
