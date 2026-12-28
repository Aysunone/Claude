"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/constants";
const TAG = { az: "az-AZ", ru: "ru-RU", en: "en-US" } as const;
type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: (e: { error: string }) => void };
const Native = () => (typeof window === "undefined" ? undefined : ((window as never as Record<string, new () => Rec>).SpeechRecognition ?? (window as never as Record<string, new () => Rec>).webkitSpeechRecognition));

/** 16-bit mono WAV at 16 kHz, the format the speech service accepts. */
function wav(chunks: Float32Array[], rate: number) {
  const all = new Float32Array(chunks.reduce((n, c) => n + c.length, 0)); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; }
  const step = rate / 16000, n = Math.floor(all.length / step), b = new DataView(new ArrayBuffer(44 + n * 2)), s = (p: number, t: string) => [...t].forEach((c, i) => b.setUint8(p + i, c.charCodeAt(0)));
  s(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 16000, true); b.setUint32(28, 32000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, all[Math.floor(i * step)]!)) * 32767, true);
  return b.buffer;
}
/** Dictation. Uses the browser's recogniser; without one, records and asks our server to transcribe. */
export function useDictation(locale: Locale, serverSpeech: boolean, onText: (t: string) => void, onFail: (why: "denied" | "unsupported") => void) {
  const [on, setOn] = useState(false), stop = useRef<(() => void) | null>(null), cb = useRef({ onText, onFail });
  cb.current = { onText, onFail };
  useEffect(() => () => stop.current?.(), []);
  const start = useCallback(async () => {
    const R = Native();
    if (R) {
      const r = new R(); r.lang = TAG[locale]; r.interimResults = true; r.continuous = true;
      r.onresult = (e) => cb.current.onText(Array.from(e.results, (x) => x[0]!.transcript).join(" ").replace(/\s+/g, " ").trim());
      r.onend = () => { setOn(false); stop.current = null; }; r.onerror = (e) => { if (["not-allowed", "service-not-allowed"].includes(e.error)) cb.current.onFail("denied"); else if (["network", "language-not-supported"].includes(e.error)) cb.current.onFail("unsupported"); };
      stop.current = () => r.stop(); r.start(); setOn(true); return;
    }
    if (!serverSpeech || !navigator.mediaDevices) { cb.current.onFail("unsupported"); return; }
    let stream: MediaStream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { cb.current.onFail("denied"); return; }
    const ctx = new AudioContext(), src = ctx.createMediaStreamSource(stream), node = ctx.createScriptProcessor(4096, 1, 1), chunks: Float32Array[] = [];
    node.onaudioprocess = (e) => chunks.push(e.inputBuffer.getChannelData(0).slice()); src.connect(node); node.connect(ctx.destination); setOn(true);
    let ended = false; const end = async () => { if (ended) return; ended = true; stop.current = null; stream.getTracks().forEach((t) => t.stop()); node.disconnect(); const rate = ctx.sampleRate; void ctx.close(); setOn(false);
      const r = await fetch(`/api/speech/stt?locale=${locale}`, { method: "POST", headers: { "content-type": "audio/wav" }, body: wav(chunks, rate) }).catch(() => null); if (r?.ok) cb.current.onText((await r.json()).text); else cb.current.onFail("unsupported"); };
    stop.current = end; setTimeout(end, 55_000);
  }, [locale, serverSpeech]);
  return { on, toggle: () => (on ? stop.current?.() : void start()) };
}
/** Reads replies aloud with a device voice for the language, else the server voice if configured. */
export function useSpeech(locale: Locale, serverSpeech: boolean) {
  const [on, setOn] = useState(false), audio = useRef<HTMLAudioElement | null>(null), voices = useRef<SpeechSynthesisVoice[]>([]);
  useEffect(() => { const s = window.speechSynthesis; if (!s) return; const f = () => { voices.current = s.getVoices(); }; f(); s.addEventListener("voiceschanged", f); return () => { s.removeEventListener("voiceschanged", f); s.cancel(); audio.current?.pause(); }; }, []);
  const voice = () => voices.current.find((v) => v.lang.toLowerCase().startsWith(locale)), hush = () => { window.speechSynthesis?.cancel(); audio.current?.pause(); };
  const say = async (text: string) => {
    hush(); const v = voice();
    if (v) { const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; speechSynthesis.speak(u); return; }
    if (!serverSpeech) return;
    const r = await fetch("/api/speech/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 1500), locale }) }).catch(() => null);
    if (r?.ok) { const url = URL.createObjectURL(await r.blob()); audio.current = new Audio(url); audio.current.onended = () => URL.revokeObjectURL(url); void audio.current.play().catch(() => {}); }
  };
  /** False when nothing can speak this language, so the UI can say so instead of staying silent. */
  const toggle = () => { if (on) { hush(); setOn(false); return true; } if (!voice() && !serverSpeech) return false; setOn(true); return true; };
  return { on, toggle, say };
}
