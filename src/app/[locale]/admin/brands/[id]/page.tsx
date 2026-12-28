import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { deleteBrand, saveBrand } from "@/actions/admin";
import { Act } from "@/components/admin";
import { Head, isId, Tri } from "@/components/admin-ui";
import { Check, Field, Form } from "@/components/ui";
import { db, schema } from "@/db/client";
import { requireStaffPage } from "@/server/auth";
export default async function BrandForm({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("catalog");
  const { id } = await params, isNew = id === "new"; if (!isNew && !isId(id)) notFound();
  const t = await getTranslations("admin"), [b] = isNew ? [] : await db.select().from(schema.brands).where(eq(schema.brands.id, id)); if (!isNew && !b) notFound();
  return <><Head title={b?.name ?? t("new")} back={{ href: "/admin/brands", label: t("brands") }}>{b && <Act className="link min-h-11 text-bad" ask={t("deleteSure")} run={deleteBrand.bind(null, b.id)}>{t("delete")}</Act>}</Head>
    <Form action={saveBrand} submit={t("save")} done={t("saved")} button="btn" className="space-y-6"><input type="hidden" name="id" value={b?.id ?? ""} /><div className="grid gap-4 md:grid-cols-2"><Field name="name" label={t("name")} defaultValue={b?.name} /><Field name="slug" label={t("slug")} hint={t("slugHint")} defaultValue={b?.slug} /></div><Field name="aliases" label={t("aliases")} defaultValue={b?.aliases} /><Tri name="country" label={t("country")} value={b?.country} /><Tri name="description" label={t("description")} value={b?.description} area /><Field type="file" name="image" accept="image/jpeg,image/png,image/webp" label={t("image")} /><div><Check name="active" defaultChecked={b?.active ?? true} label={t("active")} /><Check name="featured" defaultChecked={b?.featured} label={t("featured")} /></div></Form></>;
}
