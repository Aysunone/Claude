import { defineRouting } from "next-intl/routing";
import { LOCALES } from "@/lib/constants";
/** Azerbaijani lives at the root; Russian and English get a prefix. The address alone decides the language: a remembered choice used to send visitors from "/" to another language. */
export const routing = defineRouting({ locales: LOCALES, defaultLocale: "az", localePrefix: "as-needed", localeDetection: false, localeCookie: false, alternateLinks: false });
