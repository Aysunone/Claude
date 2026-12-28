"use client";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/i18n/routing";
import { Close, Spark } from "./icons";
const Assistant = dynamic(() => import("./assistant").then((m) => m.Assistant), { ssr: false });
/** Floating button that opens the consultant over any shop page. The chat code loads on first open. */
export function AdvisorPanel({ serverSpeech }: { serverSpeech: boolean }) {
  const t = useTranslations("ai"), n = useTranslations("nav"), path = usePathname(), dlg = useRef<HTMLDialogElement>(null), [used, setUsed] = useState(false);
  useEffect(() => { dlg.current?.close(); }, [path]);
  if (/^\/(assistant|checkout|login|register|forgot|reset)/.test(path)) return null;
  return (
    <>
      <button onClick={() => { setUsed(true); dlg.current?.showModal(); }} aria-label={t("title")} className="fixed bottom-4 right-4 z-30 flex items-center gap-2.5 border border-[#c5ad82]/55 bg-[#1c1b19] p-4 text-[.7rem] font-medium uppercase tracking-[.14em] text-[#faf8f4] shadow-[0_14px_36px_rgba(28,27,25,.24)] transition duration-200 ease-silk hover:-translate-y-0.5 hover:bg-[#4a1c24] max-sm:rounded-full sm:bottom-7 sm:right-7 sm:px-5 sm:py-3.5"><Spark width={17} height={17} className="text-[#c5ad82]" /><span className="max-sm:hidden">{t("title")}</span></button>
      <dialog ref={dlg} aria-label={t("title")} onClick={(e) => e.target === e.currentTarget && dlg.current?.close()} className="fixed inset-auto bottom-0 right-0 m-0 h-[88dvh] max-h-none w-full max-w-none flex-col overflow-hidden border border-line bg-bg text-ink shadow-[0_24px_64px_rgba(28,27,25,.26)] backdrop:bg-[#1c1b19]/35 open:flex motion-safe:open:animate-[rise_.3s_var(--ease-silk)] sm:bottom-6 sm:right-6 sm:h-[min(86dvh,45rem)] sm:w-[28.500rem]">
        <div className="flex shrink-0 items-center justify-between gap-3 bg-[#1c1b19] px-5 py-3.5 text-[#faf8f4]"><div><h2 className="text-2xl">{t("panelTitle")}</h2><p className="mt-0.5 text-[.65rem] uppercase tracking-[.16em] text-[#c5ad82]">{t("panelSub")}</p></div><button className="grid size-11 place-items-center" aria-label={n("close")} onClick={() => dlg.current?.close()}><Close /></button></div>
        {used && <Assistant compact history={[]} conversation={null} ask={null} serverSpeech={serverSpeech} />}
      </dialog>
    </>
  );
}
