import { getTranslations } from "next-intl/server";
import { OrderList } from "@/components/order-list";
import { requireUser } from "@/server/auth";
export default async function Page() {
  const u = await requireUser("/account"), t = await getTranslations("account");
  return <><h1 className="h-sec">{t("hello", { name: u.firstName })}</h1>
    <section className="mt-14"><h2 className="mb-5 text-3xl">{t("lastOrder")}</h2><OrderList userId={u.id} limit={3} /></section></>;
}
