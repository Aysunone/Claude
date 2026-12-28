import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { Mark } from "./icons";

/** Structured data. `<` is escaped so catalogue text can never close the script tag. */
export async function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" nonce={(await headers()).get("x-nonce") ?? undefined} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
export async function Crumbs({ items, className = "" }: { items: { name: string; href: string }[]; className?: string }) {
  const t = await getTranslations("nav"), all = [{ name: t("home"), href: "/" }, ...items];
  return (
    <nav aria-label={t("breadcrumb")} className={`text-xs ${className}`}>
      <ol className="flex flex-wrap gap-x-2">{all.map((c, i) => <li key={c.href} className="flex gap-2">{i > 0 && <span aria-hidden="true" className="opacity-50">/</span>}{i < all.length - 1 ? <Link href={c.href} className="opacity-75 hover:opacity-100 hover:underline">{c.name}</Link> : <span aria-current="page">{c.name}</span>}</li>)}</ol>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${process.env.SITE_URL}${c.href}` })) }} />
    </nav>
  );
}
export const PageHead = ({ title, lead, eyebrow, children }: { title: ReactNode; lead?: ReactNode; eyebrow?: ReactNode; children?: ReactNode }) => <header className="band mb-10 pb-10 pt-7 md:mb-14 md:pb-12">{children}{eyebrow && <p className="eyebrow mt-8 md:mt-12">{eyebrow}</p>}<h1 className={`h-sec ${eyebrow ? "mt-3" : "mt-8 md:mt-12"}`}>{title}</h1>{lead && <p className="mt-3 max-w-[56ch] text-muted">{lead}</p>}</header>;
export const Empty = ({ title, body, children }: { title: string; body?: string; children?: ReactNode }) => <div className="flex flex-col items-center px-4 py-24 text-center"><Mark width={64} height={64} className="mb-6 text-gold" /><h2 className="text-3xl">{title}</h2>{body && <p className="mt-3 max-w-[46ch] text-muted">{body}</p>}{children && <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div>}</div>;
