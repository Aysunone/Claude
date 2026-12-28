import { getTranslations } from "next-intl/server";
import { Empty } from "@/components/server-ui";
import { Link } from "@/i18n/routing";
export default async function NotFound() { const [t, c] = await Promise.all([getTranslations("errors"), getTranslations("cart")]); return <Empty title={t("notFound")} body={t("notFoundBody")}><Link href="/perfumes" className="btn">{c("browse")}</Link></Empty>; }
