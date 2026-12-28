import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { AccountNav } from "@/components/account-nav";
import { requireUser } from "@/server/auth";
export async function generateMetadata(): Promise<Metadata> { return { title: (await getTranslations("account"))("title"), robots: { index: false } }; }
export default async function Layout({ children }: { children: React.ReactNode }) { const u = await requireUser("/account"); return <div className="wrap grid gap-10 py-12 lg:grid-cols-[13rem_1fr] lg:gap-20 lg:py-16"><AccountNav staff={u.role !== "customer"} /><div className="min-w-0">{children}</div></div>; }
