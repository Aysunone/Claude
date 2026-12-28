import { asc, eq } from "drizzle-orm";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { deleteProduct, saveNote, saveProduct, uploadImages } from "@/actions/admin";
import { Act, ImageOps, Picker, Select, Variants } from "@/components/admin";
import { Head, isId, Section, Tri } from "@/components/admin-ui";
import { Check, Field, Form } from "@/components/ui";
import { db, schema } from "@/db/client";
import { ACCORDS, CONCENTRATIONS, DAYPARTS, FAMILIES, GENDERS, OCCASIONS, SEASONS } from "@/lib/constants";
import { requireStaffPage } from "@/server/auth";
export default async function ProductForm({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("catalog");
  const { id } = await params, isNew = id === "new"; if (!isNew && !isId(id)) notFound();
  const { products: pt, variants: vt, productImages: im, brands, notes } = schema;
  const [t, l, tg, tf, tc, ta, ts, td, to, tp, [p], vs, images, brandList, noteList] = await Promise.all([getTranslations("admin"), getLocale(), getTranslations("gender"), getTranslations("family"), getTranslations("conc"), getTranslations("accord"), getTranslations("season"), getTranslations("daypart"), getTranslations("occasion"), getTranslations("product"),
    isNew ? [] : db.select().from(pt).where(eq(pt.id, id)), isNew ? [] : db.select().from(vt).where(eq(vt.productId, id)).orderBy(asc(vt.sizeMl)), isNew ? [] : db.select().from(im).where(eq(im.productId, id)).orderBy(asc(im.position)), db.select().from(brands).orderBy(asc(brands.name)), db.select().from(notes)]);
  if (!isNew && !p) notFound();
  const noteOpts = noteList.map((n) => ({ v: n.slug, l: n.name[l] })).sort((a, b) => a.l.localeCompare(b.l, l)), azn = (q: number) => String(q / 100), scale = [1, 2, 3, 4, 5].map((n) => ({ v: String(n), l: `${n} / 5` }));
  const checks = (name: string, label: string, all: readonly string[], on: string[] | undefined, tr: (k: never) => string) => <fieldset><legend className="text-sm font-medium">{label}</legend><div className="mt-1 flex flex-wrap gap-x-6">{all.map((v) => <Check key={v} name={name} value={v} defaultChecked={on?.includes(v)} label={tr(v as never)} />)}</div></fieldset>;
  return (
    <>
      <Head title={p?.name ?? t("new")} back={{ href: "/admin/products", label: t("products") }}>{p && <Act className="link min-h-11 text-bad" ask={t("deleteSure")} run={deleteProduct.bind(null, p.id)}>{t("delete")}</Act>}</Head>
      <Form key={p?.updatedAt.toISOString() ?? "new"} action={saveProduct} submit={t("save")} done={t("saved")} button="btn" className="space-y-10">
        <input type="hidden" name="id" value={p?.id ?? ""} />
        <div className="space-y-5">
          <div className="grid gap-4 md:grid-cols-3"><Field name="name" label={t("name")} defaultValue={p?.name} /><Select name="brandId" label={t("brand")} defaultValue={p?.brandId} options={brandList.map((b) => ({ v: b.id, l: b.name }))} /><Field name="slug" label={t("slug")} defaultValue={p?.slug} hint={t("slugHint")} /></div>
          <Field name="aliases" label={t("aliases")} defaultValue={p?.aliases} />
          <Tri name="description" label={t("description")} value={p?.description} area />
        </div>
        <Section title={t("sizes")}><Variants key={vs.map((v) => `${v.id}${v.stock}`).join()} initial={vs.map((v) => ({ id: v.id, sizeMl: String(v.sizeMl), price: azn(v.price), compareAt: v.compareAt ? azn(v.compareAt) : "", stock: String(v.stock), stockWas: v.stock }))} /></Section>
        <Section title={t("traits")}><div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"><Select name="gender" label={tp("for")} defaultValue={p?.gender} options={GENDERS.map((v) => ({ v, l: tg(v) }))} /><Select name="family" label={tp("family")} defaultValue={p?.family} options={FAMILIES.map((v) => ({ v, l: tf(v) }))} /><Select name="concentration" label={tp("concentration")} defaultValue={p?.concentration ?? "edp"} options={CONCENTRATIONS.map((v) => ({ v, l: tc(v) }))} /><Select name="longevity" label={tp("longevity")} defaultValue={String(p?.longevity ?? 3)} options={scale} /><Select name="projection" label={tp("projection")} defaultValue={String(p?.projection ?? 3)} options={scale} /></div>
          {checks("accords", t("accords"), ACCORDS, p?.accords, ta)}{checks("seasons", tp("seasons"), SEASONS, p?.seasons, ts)}{checks("dayparts", tp("time"), DAYPARTS, p?.dayparts, td)}{checks("occasions", tp("occasions"), OCCASIONS, p?.occasions, to)}
        </div></Section>
        <Section title={t("notes")}><div className="grid gap-6 md:grid-cols-3"><Picker name="topNotes" label={tp("top")} options={noteOpts} value={p?.topNotes ?? []} /><Picker name="heartNotes" label={tp("heart")} options={noteOpts} value={p?.heartNotes ?? []} /><Picker name="baseNotes" label={tp("base")} options={noteOpts} value={p?.baseNotes ?? []} /></div></Section>
        <div><Check name="active" defaultChecked={p?.active ?? true} label={t("active")} /><Check name="featured" defaultChecked={p?.featured} label={t("featured")} /><Check name="isDemo" defaultChecked={p?.isDemo} label={t("isDemo")} /></div>
      </Form>
      <div className="mt-14 space-y-14">
        <Section title={t("images")}>{p ? <>
          <ul className="mb-6 flex flex-wrap gap-5">{images.map((x, i) => <li key={x.id}><Image src={x.url} alt="" width={160} height={200} className="h-50 w-40 bg-line object-cover" /><ImageOps id={x.id} first={i === 0} /></li>)}</ul>
          <Form action={uploadImages} submit={t("add")} button="btn-line" resetOnDone className="max-w-lg space-y-4"><input type="hidden" name="id" value={p.id} /><Field type="file" name="files" multiple accept="image/jpeg,image/png,image/webp" label={t("upload")} /></Form>
        </> : <p className="text-muted">{t("saveFirst")}</p>}</Section>
        <Section title={t("addNote")}><Form action={saveNote} submit={t("add")} button="btn-line" resetOnDone done={t("saved")}><Tri name="name" label={t("name")} /><Field type="color" name="color" label={t("color")} defaultValue="#b08d57" style={{ width: "6rem", padding: 4 }} /></Form></Section>
      </div>
    </>
  );
}
