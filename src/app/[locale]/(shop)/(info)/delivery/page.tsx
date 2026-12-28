import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Crumbs, PageHead } from "@/components/server-ui";
import { formatMoney } from "@/lib/money";
import { pageMeta } from "@/lib/seo";
import { getSetting } from "@/server/settings";
export async function generateMetadata(): Promise<Metadata> { const [l, t] = await Promise.all([getLocale(), getTranslations("info")]); return pageMeta(l, "/delivery", { title: t("delivery") }); }
export default async function Page() {
  const [l, t, c, s] = await Promise.all([getLocale(), getTranslations("info"), getTranslations("cart"), getSetting("delivery")]);
  return <div className="wrap pb-24"><PageHead title={t("delivery")}><Crumbs items={[{ name: t("delivery"), href: "/delivery" }]} /></PageHead><ul className="max-w-4xl border-t border-line">{s.methods.filter((m) => m.active).map((m) => <li key={m.id} className="grid gap-2 border-b border-line py-7 sm:grid-cols-[1fr_auto] sm:items-baseline"><div><h2 className="text-3xl">{m.name[l]}</h2>{m.eta[l] && <p className="mt-1 text-muted">{m.eta[l]}</p>}</div><p className="text-lg tabular-nums sm:text-right">{m.fee ? formatMoney(m.fee, l) : c("free")}{m.fee > 0 && m.freeFrom > 0 && <span className="block text-sm text-muted">{t("freeFrom", { amount: formatMoney(m.freeFrom, l) })}</span>}</p></li>)}</ul></div>;
}
