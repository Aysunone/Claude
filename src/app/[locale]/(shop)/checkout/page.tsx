import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/routing";
/** Orders are placed on WhatsApp from the bag. The online form (checkout-form.tsx) is kept but not used. */
export default async function Page() { redirect({ href: "/cart", locale: await getLocale() }); }
