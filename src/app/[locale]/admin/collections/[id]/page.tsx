import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { deleteCollection, saveCollection } from "@/actions/admin";
import { Act, Picker } from "@/components/admin";
import { Head, isId, Tri } from "@/components/admin-ui";
import { Check, Field, Form } from "@/components/ui";
import { db, schema } from "@/db/client";
import { requireStaffPage } from "@/server/auth";
export default async function CollectionForm({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("catalog");
  const { id } = await params, isNew = id === "new"; if (!isNew && !isId(id)) notFound();
  const { products: p, brands: b, collections: ct, collectionProducts: cp } = schema;
  const [t, l, [c], on, all] = await Promise.all([getTranslations("admin"), getLocale(), isNew ? [] : db.select().from(ct).where(eq(ct.id, id)), isNew ? [] : db.select({ id: cp.productId }).from(cp).where(eq(cp.collectionId, id)), db.select({ v: p.id, name: p.name, brand: b.name }).from(p).innerJoin(b, eq(b.id, p.brandId)).orderBy(asc(b.name), asc(p.name))]); if (!isNew && !c) notFound();
  return <><Head title={c?.title[l] ?? t("new")} back={{ href: "/admin/collections", label: t("collections") }}>{c && <Act className="link min-h-11 text-bad" ask={t("deleteSure")} run={deleteCollection.bind(null, c.id)}>{t("delete")}</Act>}</Head>
    <Form action={saveCollection} submit={t("save")} done={t("saved")} button="btn" className="space-y-6"><input type="hidden" name="id" value={c?.id ?? ""} /><Tri name="title" label={t("titleField")} value={c?.title} /><Tri name="description" label={t("description")} value={c?.description} area /><div className="grid gap-4 md:grid-cols-3"><Field name="slug" label={t("slug")} hint={t("slugHint")} defaultValue={c?.slug} /><Field name="position" type="number" label={t("position")} defaultValue={c?.position ?? 0} /><Field type="file" name="image" accept="image/jpeg,image/png,image/webp" label={t("image")} /></div><Picker name="products" label={t("perfumesIn")} value={on.map((x) => x.id)} options={all.map((x) => ({ v: x.v, l: `${x.brand} ${x.name}` }))} /><Check name="active" defaultChecked={c?.active ?? true} label={t("active")} /></Form></>;
}
