import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { allMessages } from "./messages";
import { routing } from "./routing";
export default getRequestConfig(async ({ requestLocale }) => {
  const r = await requestLocale, locale = hasLocale(routing.locales, r) ? r : routing.defaultLocale;
  return { locale, messages: allMessages(locale), timeZone: "Asia/Baku" };
});
