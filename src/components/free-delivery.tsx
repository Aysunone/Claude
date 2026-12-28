import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { getSetting } from "@/server/settings";
import { Truck } from "./icons";
/** "Metro delivery: free". Follows the delivery settings, so it goes away when the method is switched off or gets a fee. */
export async function FreeDelivery({ className = "" }: { className?: string }) {
  const [l, t, { methods }] = await Promise.all([getLocale(), getTranslations("cart"), getSetting("delivery")]), m = methods.find((x) => x.id === "metro" && x.active && !x.fee);
  return m ? <p className={`flex items-center gap-2.5 text-sm ${className}`}><Truck className="shrink-0 text-gold" /><Link href="/delivery" className="link">{m.name[l]}: <strong className="font-semibold">{t("free").toLocaleLowerCase(l)}</strong></Link></p> : null;
}
