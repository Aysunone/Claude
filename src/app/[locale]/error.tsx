"use client";
import { useTranslations } from "next-intl";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) { const t = useTranslations("errors"); return <div role="alert" className="wrap grid place-items-center py-32 text-center"><h1 className="text-4xl">{t("crash")}</h1><button className="btn mt-7" onClick={reset}>{t("retry")}</button></div>; }
