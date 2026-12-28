import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { AdminNav } from "@/components/admin";
import { allMessages } from "@/i18n/messages";
import { can, type Permission } from "@/lib/constants";
import { requireStaffPage } from "@/server/auth";
export async function generateMetadata(): Promise<Metadata> { const t = await getTranslations("admin"); return { title: t("title"), robots: { index: false, follow: false } }; }
const nav = [["overview", "/admin", "overview"], ["orders", "/admin/orders", "orders"], ["products", "/admin/products", "catalog"], ["brands", "/admin/brands", "catalog"], ["collections", "/admin/collections", "catalog"], ["customers", "/admin/customers", "customers"], ["reviews", "/admin/reviews", "catalog"], ["messages", "/admin/messages", "messages"], ["banners", "/admin/banners", "site"], ["site", "/admin/site", "site"], ["ai", "/admin/ai", "ai"], ["audit", "/admin/audit", "audit"]] as const satisfies [string, string, Permission][];
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await requireStaffPage("overview"), l = await getLocale();
  return <NextIntlClientProvider messages={allMessages(l)}><div className="lg:grid lg:grid-cols-[15rem_1fr]"><AdminNav items={nav.filter((n) => can(me.role, n[2])).map(([key, href]) => ({ key, href }))} /><main id="main" className="min-w-0 px-5 py-8 lg:px-12 lg:py-10">{children}</main></div></NextIntlClientProvider>;
}
