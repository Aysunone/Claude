"use client";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState, useTransition } from "react";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { FAMILIES, FAMILY_ART, LOCALES, SHOP_NAME } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import type { Card } from "@/server/catalog";
import { Bag, Chevron, Close, Heart, Menu, Search, Theme, User, Wordmark } from "./icons";

const MAIN = [["brands", "/brands"], ["collections", "/collections"], ["offers", "/offers"]] as const;
const SHOP = [["allPerfumes", "/perfumes"], ["women", "/women"], ["men", "/men"], ["unisex", "/unisex"], ["best", "/best-sellers"], ["offers", "/offers"]] as const;
const icon = "relative grid size-11 place-items-center transition-colors hover:text-wine max-sm:w-10";
const navLink = "relative py-2 after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-right after:scale-x-0 after:bg-wine after:transition-transform after:duration-[380ms] after:ease-silk hover:text-ink hover:after:origin-left hover:after:scale-x-100 aria-[current]:text-ink aria-[current]:after:scale-x-100";

export function LocaleSwitch({ className = "" }: { className?: string }) { return <Suspense><Switch className={className} /></Suspense>; }
function Switch({ className }: { className: string }) {
  const t = useTranslations("nav"), locale = useLocale(), path = usePathname(), router = useRouter(), sp = useSearchParams(), [busy, go] = useTransition();
  return (
    <div role="group" aria-label={t("language")} className={`flex items-center text-[.6875rem] font-medium tracking-[.1em] ${busy ? "opacity-60" : ""} ${className}`}>
      {LOCALES.map((l) => (
        <button key={l} lang={l} aria-pressed={l === locale} onClick={() => go(() => router.replace(`${path}${sp.size ? `?${sp}` : ""}`, { locale: l, scroll: false }))}
          className={`min-h-11 px-1.5 uppercase transition-colors ${l === locale ? "text-ink underline decoration-wine underline-offset-8" : "text-muted hover:text-ink"}`}>{l}</button>
      ))}
    </div>
  );
}
export function ThemeToggle() {
  const t = useTranslations("nav");
  const flip = () => {
    const el = document.documentElement, dark = el.dataset.theme ? el.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches, next = dark ? "light" : "dark";
    const apply = () => { el.dataset.theme = next; document.cookie = `anb_theme=${next};path=/;max-age=31536000;samesite=lax`; };
    if (document.startViewTransition) document.startViewTransition(apply); else apply();
  };
  return <button onClick={flip} aria-label={t("theme")} title={t("theme")} className={icon}><Theme /></button>;
}
export function Header({ offers, cartCount, wishCount, userName }: { offers: boolean; cartCount: number; wishCount: number; userName: string | null }) {
  const main = MAIN.filter(([k]) => k !== "offers" || offers), shop = SHOP.filter(([k]) => k !== "offers" || offers);
  const t = useTranslations("nav"), tf = useTranslations("family"), path = usePathname(), menu = useRef<HTMLDialogElement>(null), search = useRef<HTMLDialogElement>(null), [mega, setMega] = useState(false);
  useEffect(() => { menu.current?.close(); search.current?.close(); setMega(false); }, [path]);
  const count = (n: number) => n > 0 && <span className="absolute right-0.5 top-0.5 grid min-w-4.5 place-items-center rounded-full bg-[#4a1c24] px-1 text-[.65rem] font-medium leading-4.5 text-[#faf8f4]">{n}</span>;
  return (
    <header className="glass sticky top-0 z-40 border-b border-line" onKeyDown={(e) => e.key === "Escape" && setMega(false)} onMouseLeave={() => setMega(false)}>
      <div className="wrap grid h-19 grid-cols-[1fr_auto_1fr] items-center gap-3 xl:gap-6">
        <div className="flex items-center">
          <button className={`${icon} -ml-2.5 xl:hidden`} aria-label={t("menu")} onClick={() => menu.current?.showModal()}><Menu /></button>
          <nav aria-label={t("menu")} className="hidden items-center gap-[clamp(.8rem,1.25vw,1.2rem)] whitespace-nowrap text-[.6875rem] font-medium uppercase tracking-[.09em] text-soft xl:flex">
            <span className="flex items-center" onMouseEnter={() => setMega(true)}><Link eager href="/perfumes" onClick={() => setMega(false)} aria-current={path === "/perfumes" ? "page" : undefined} className={navLink}>{t("perfumes")}</Link><button aria-label={t("byFamily")} aria-expanded={mega} aria-controls="mega" onClick={() => setMega(!mega)} className="grid h-9 w-6 place-items-center hover:text-ink"><Chevron width={12} height={12} className={`transition-transform ${mega ? "rotate-180" : ""}`} /></button></span>
            {main.map(([k, href]) => <Link eager key={k} href={href} onMouseEnter={() => setMega(false)} aria-current={path === href ? "page" : undefined} className={navLink}>{t(k)}</Link>)}
          </nav>
        </div>
        <Link eager href="/" aria-label={SHOP_NAME}><Wordmark sub={t("tagline")} small="max-sm:hidden" /></Link>
        <div className="flex items-center justify-end">
          <LocaleSwitch className="mr-2 hidden lg:flex" />
          <button className={icon} aria-label={t("search")} onClick={() => search.current?.showModal()}><Search /></button>
          <span className="hidden sm:block"><ThemeToggle /></span>
          <Link href="/account" className={`${icon} hidden sm:grid`} aria-label={userName ? `${t("account")}: ${userName}` : t("login")}><User />{userName && <span className="absolute bottom-2 right-2 size-1.5 rounded-full bg-gold" />}</Link>
          <Link href="/wishlist" className={`${icon} max-[359px]:hidden`} aria-label={`${t("wishlist")}: ${wishCount}`}><Heart />{count(wishCount)}</Link>
          <Link href="/cart" className={`${icon} -mr-2`} aria-label={`${t("cart")}: ${cartCount}`}><Bag />{count(cartCount)}</Link>
        </div>
      </div>
      <div id="mega" hidden={!mega} className="absolute inset-x-0 top-full border-b border-line bg-bg shadow-xl shadow-black/5 max-xl:hidden">
        <div className="wrap grid grid-cols-[14rem_1fr] gap-12 py-10 motion-safe:animate-[fade_.3s]">
          <ul className="space-y-1">{shop.map(([k, href]) => <li key={k}><Link eager href={href} onClick={() => setMega(false)} className="block py-1.5 font-display text-xl hover:text-wine">{t(k)}</Link></li>)}</ul>
          <div><p className="eyebrow mb-4">{t("byFamily")}</p>
            <ul className="grid grid-cols-6 gap-3">{FAMILIES.map((f) => <li key={f}><Link href={`/perfumes?family=${f}`} onClick={() => setMega(false)} className="group block"><span className="relative block aspect-[3/4] overflow-hidden border border-line/70 bg-alt">
              {mega && <Image src={FAMILY_ART[f]} alt="" fill sizes="200px" className="object-cover transition-transform duration-[640ms] ease-silk group-hover:scale-[1.045]" />}</span><span className="mt-2.5 block font-display text-lg group-hover:text-wine">{tf(f)}</span></Link></li>)}</ul></div>
        </div>
      </div>
      <dialog ref={menu} className="sheet w-[min(26rem,92vw)] overflow-y-auto p-6" aria-label={t("menu")} onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="mb-6 flex items-center justify-between"><LocaleSwitch /><div className="flex"><ThemeToggle /><button className={icon} aria-label={t("close")} onClick={() => menu.current?.close()}><Close /></button></div></div>
        <nav aria-label={t("menu")}><ul>{([["home", "/"], ...shop, ["brands", "/brands"], ["collections", "/collections"], ["assistant", "/assistant"]] as const).map(([k, href]) => <li key={k} className="border-b border-line"><Link eager href={href} onClick={() => menu.current?.close()} className="block py-3 font-display text-2xl">{t(k)}</Link></li>)}</ul>
          <ul className="mt-6 grid grid-cols-2 gap-x-4">{([["wishlist", "/wishlist"], ["cart", "/cart"], [userName ? "account" : "login", "/account"]] as const).map(([k, href]) => <li key={k}><Link href={href} onClick={() => menu.current?.close()} className="block py-2.5 text-muted">{t(k)}</Link></li>)}</ul></nav>
      </dialog>
      <SearchDialog ref={search} />
    </header>
  );
}
function SearchDialog({ ref }: { ref: React.RefObject<HTMLDialogElement | null> }) {
  const t = useTranslations("nav"), locale = useLocale(), router = useRouter(), [q, setQ] = useState(""), [res, setRes] = useState<{ items: Card[]; brands: { slug: string; name: string }[] } | null>(null);
  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return; }
    const c = new AbortController(), id = setTimeout(() => fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: c.signal }).then((r) => (r.ok ? r.json() : null)).then(setRes).catch(() => {}), 180);
    return () => { clearTimeout(id); c.abort(); };
  }, [q]);
  const close = () => ref.current?.close();
  return (
    <dialog ref={ref} aria-label={t("search")} onClick={(e) => e.target === e.currentTarget && close()} className="m-0 max-h-none w-full max-w-none bg-bg text-ink backdrop:bg-[#1c1b19]/45 open:animate-[fade_.25s]">
      <div className="wrap py-6">
        <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { router.push(`/perfumes?q=${encodeURIComponent(q.trim())}`); close(); } }} className="flex items-center gap-3 border-b border-ink">
          <Search className="shrink-0" /><input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} aria-label={t("search")} placeholder={t("searchHint")} className="min-w-0 flex-1 bg-transparent py-4 font-display text-2xl outline-none placeholder:text-muted sm:text-3xl [&::-webkit-search-cancel-button]:hidden" />
          <button type="button" className={icon} onClick={close} aria-label={t("close")}><Close /></button>
        </form>
        <div aria-live="polite" className="min-h-24 py-6">
          {res && !res.items.length && !res.brands.length && <p className="text-muted">{t("noSuggest")}</p>}
          {!!res?.brands.length && <p className="mb-5 flex flex-wrap gap-x-6 gap-y-2">{res.brands.map((b) => <Link key={b.slug} href={`/brands/${b.slug}`} onClick={close} className="link font-display text-xl">{b.name}</Link>)}</p>}
          {!!res?.items.length && <><ul className="grid gap-x-8 gap-y-2 md:grid-cols-2">{res.items.map((p) => <li key={p.id}><Link href={`/perfumes/${p.slug}`} onClick={close} className="flex items-center gap-4 py-2 hover:text-wine">
            <span className="relative h-20 w-15 shrink-0 overflow-hidden bg-alt">{p.image && <Image src={p.image} alt="" fill sizes="64px" className="object-cover" />}</span><span className="min-w-0 flex-1"><span lang="en" className="eyebrow block">{p.brand}</span><span className="block truncate font-display text-lg">{p.name}</span></span><span className="tabular-nums">{formatMoney(p.price, locale)}</span></Link></li>)}</ul>
            <Link href={`/perfumes?q=${encodeURIComponent(q)}`} onClick={close} className="more mt-6">{t("seeAll")}</Link></>}
        </div>
      </div>
    </dialog>
  );
}
