import { getTranslations } from "next-intl/server";
import { OrderList } from "@/components/order-list";
import { requireUser } from "@/server/auth";
export default async function Page() { const u = await requireUser("/account/orders"), t = await getTranslations("account"); return <><h1 className="mb-9 text-4xl md:text-5xl">{t("orders")}</h1><OrderList userId={u.id} /></>; }
