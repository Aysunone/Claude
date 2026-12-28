"use client";
import "./globals.css";
export default function GlobalError({ reset }: { reset: () => void }) { return <html lang="az"><body className="grid min-h-screen place-items-center bg-[#100b0b]! font-[Georgia,serif]! text-[#f2e9d9]!"><main className="text-center"><h1 className="text-3xl">Səhifə açılmadı</h1><button onClick={reset} className="mt-6 border px-6 py-3">Yenidən cəhd et</button></main></body></html>; }
