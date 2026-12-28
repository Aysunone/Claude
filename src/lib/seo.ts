import type { Metadata } from "next";
import { LOCALES, SHOP_NAME, type Locale } from "./constants";
export const localePath = (l: Locale, path: string) => `${l === "az" ? "" : `/${l}`}${path === "/" ? (l === "az" ? "/" : "") : path}`;
/** Title, canonical URL and hreflang links for one page. `path` has no locale prefix. */
export function pageMeta(l: Locale, path: string, m: { title?: string; description?: string; image?: string | null; noindex?: boolean } = {}): Metadata {
  return {
    title: m.title, description: m.description,
    alternates: { canonical: localePath(l, path), languages: { ...Object.fromEntries(LOCALES.map((x) => [x, localePath(x, path)])), "x-default": localePath("az", path) } },
    openGraph: { siteName: SHOP_NAME, title: m.title, description: m.description, url: localePath(l, path), images: m.image ? [{ url: m.image }] : [{ url: "/art/hero-editorial.jpg" }] },
    robots: m.noindex ? { index: false, follow: true } : undefined,
  };
}
