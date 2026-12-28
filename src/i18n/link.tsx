"use client";
import { createNavigation } from "next-intl/navigation";
import { useState, type ComponentProps } from "react";
import { routing } from "./config";

const { Link: Base } = createNavigation(routing);
/** Pages that show the visitor's own data must be read fresh on every visit, so they are never loaded ahead. */
const PERSONAL = /^\/(cart|wishlist|account|assistant|admin|order|checkout|login|register|forgot|reset)(?=[/?#]|$)/;
/** Loads the whole page as soon as the visitor points at, touches or focuses the link, so the click itself is instant. `eager` links load once they are on screen; keep it for the few main ones, as each costs a server render. */
export function Link({ onMouseEnter, onTouchStart, onFocus, prefetch, eager = false, ...p }: ComponentProps<typeof Base> & { eager?: boolean }) {
  const [near, setNear] = useState(false), path = typeof p.href === "string" ? p.href : (p.href.pathname ?? ""), ahead = path.startsWith("/") && !PERSONAL.test(path);
  return <Base {...p} prefetch={prefetch ?? ((near || eager) && ahead)} onMouseEnter={(e) => { setNear(true); onMouseEnter?.(e); }} onTouchStart={(e) => { setNear(true); onTouchStart?.(e); }} onFocus={(e) => { setNear(true); onFocus?.(e); }} />;
}
