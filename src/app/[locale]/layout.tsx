import type { Metadata, Viewport } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { Cormorant_Garamond, Inter } from "next/font/google";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { Toaster } from "@/components/ui";
import { storeMessages } from "@/i18n/messages";
import { routing } from "@/i18n/routing";
import { SHOP_NAME } from "@/lib/constants";
import { getSetting } from "@/server/settings";
import "../globals.css";

// `subsets` only picks what is preloaded; Cyrillic files still load by themselves on Russian pages.
const display = Cormorant_Garamond({ subsets: ["latin", "latin-ext"], variable: "--font-serif-display", display: "swap", weight: ["400", "500"], style: ["normal", "italic"] });
const text = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-text", display: "swap" });
type P = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale } = await params, l = hasLocale(routing.locales, locale) ? locale : "az", seo = await getSetting("seo");
  return {
    metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"), title: { default: seo.title[l], template: `%s | ${SHOP_NAME}` }, description: seo.description[l], applicationName: SHOP_NAME,
    openGraph: { siteName: SHOP_NAME, type: "website", locale: { az: "az_AZ", ru: "ru_RU", en: "en_GB" }[l], images: [{ url: "/art/hero-editorial.jpg", width: 1344, height: 756 }] }, twitter: { card: "summary_large_image" },
  };
}
export const viewport: Viewport = { themeColor: "#faf8f4" };

export default async function RootLayout({ children, params }: P & { children: React.ReactNode }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const theme = (await cookies()).get("anb_theme")?.value;
  return (
    <html lang={locale} data-theme={theme === "dark" ? "dark" : "light"} className={`${display.variable} ${text.variable}`} suppressHydrationWarning>
      <body><NextIntlClientProvider messages={storeMessages(locale)}><Toaster>{children}</Toaster></NextIntlClientProvider></body>
    </html>
  );
}
