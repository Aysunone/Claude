import type { Locale } from "@/lib/constants";
import type { Messages as M } from "@/i18n/messages";
declare module "next-intl" { interface AppConfig { Locale: Locale; Messages: M } }
