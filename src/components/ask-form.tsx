"use client";
import { useState } from "react";
import { useRouter } from "@/i18n/routing";
import { Arrow } from "./icons";
export function AskForm({ placeholder, send, label, examples, examplesLabel }: { placeholder: string; send: string; label: string; examples: string[]; examplesLabel: string }) {
  const [v, set] = useState(""), router = useRouter(), ask = (q: string) => router.push(`/assistant?ask=${encodeURIComponent(q.slice(0, 500))}`);
  return <div className="bg-[#faf8f4] p-6 text-[#1c1b19] shadow-[0_24px_64px_rgba(0,0,0,.35)] md:p-9">
    <form onSubmit={(e) => { e.preventDefault(); ask(v.trim() || placeholder); }}>
      <textarea value={v} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form!.requestSubmit(); } }} rows={3} maxLength={500} aria-label={label} placeholder={placeholder} className="w-full resize-none border border-[#b9ad9b] bg-white px-4 py-3.5 text-base leading-relaxed outline-none placeholder:text-[#6d665c] focus:border-[#1c1b19]" />
      <button className="btn mt-3 w-full bg-[#4a1c24] text-[#faf8f4] hover:bg-[#33121a]!">{send}<Arrow /></button>
    </form>
    <p className="caps mt-7 text-[#6d665c]">{examplesLabel}</p>
    <ul className="mt-3 flex flex-wrap gap-2">{examples.map((x) => <li key={x}><button type="button" onClick={() => ask(x)} className="min-h-11 border border-[#ddd4c6] bg-white px-3.5 py-2 text-left text-sm transition-colors hover:border-[#4a1c24] hover:text-[#4a1c24]">{x}</button></li>)}</ul>
  </div>;
}
