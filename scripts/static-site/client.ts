// Browser code of the static copy (see build.ts). It stands in for React and the server: bag and wishlist live in
// localStorage, search and filters run over the product list bundled in data.json, and forms open WhatsApp.
import { createTranslator } from "use-intl/core";
import { store } from "@/i18n/store";
import { ACCORDS, CONCENTRATIONS, DAYPARTS, FAMILIES, FAMILY_ART, GENDERS, LOCALES, OCCASIONS, SEASONS, type Locale } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { turnPhoto } from "@/lib/photo-turn";
import { fold } from "@/lib/text";
import { waLink } from "@/lib/whatsapp";
import { nameQuery, parseWish, reply, thanksReply } from "@/server/ai/rules";
import type { Card, Filters } from "@/server/catalog";
import raw from "./data.json";

type Item = Card & { text: string; fresh: number };
declare const BASE: string, ART: string;
const { items, brands, whatsapp } = raw as unknown as { items: Item[]; brands: { slug: string; name: string; aliases: string }[]; whatsapp: string };
const here = location.pathname.slice(BASE.length).split("/").filter(Boolean), first = here[0] as Locale;
const locale: Locale = LOCALES.includes(first) && first !== "az" ? first : "az", path = locale === "az" ? here : here.slice(1);
const li = LOCALES.indexOf(locale);
const messages = Object.fromEntries(Object.entries(store).map(([n, e]) => [n, Object.fromEntries(Object.entries(e).map(([k, v]) => [k, (v as readonly string[])[li]]))]));
const tr = createTranslator({ locale, messages: messages as never }) as unknown as (key: string, values?: Record<string, string | number>) => string;
const url = (p: string, q = "") => `${BASE}${locale === "az" ? "" : `/${locale}`}${p === "/" ? "" : p}/${q}`;
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s), $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const esc = (s: string | number) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (n: number) => formatMoney(n, locale), bySlug = new Map(items.map((p) => [p.slug, p])), art = (s: string | null) => (s ? s.replace(/^\/art/, ART) : "");
const slugOf = (el: Element | null) => el?.getAttribute("href")?.match(/\/perfumes\/([^/?#]+)/)?.[1] ?? "";
const button = (label: string, root: ParentNode = document) => $$<HTMLButtonElement>("button", root).filter((b) => b.getAttribute("aria-label") === label);

/* ---------------------------------------------------------- saved data */
const read = <T,>(k: string, d: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? "null") as T) ?? d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: lasts for this page only */ } };
let bag = read<Record<string, number>>("fp_bag", {}), wish = read<string[]>("fp_wish", []);
const variant = (id: string) => { for (const p of items) { const o = p.options.find((x) => x.id === id); if (o) return { p, o }; } };
const lines = () => Object.entries(bag).flatMap(([id, qty]) => { const v = variant(id); return v ? [{ ...v, qty }] : []; });
function toast(html: string) {
  const box = $("div[role=status].pointer-events-none"), el = document.createElement("div");
  el.className = "rise pointer-events-auto flex items-center gap-4 px-5 py-3.5 shadow-xl shadow-black/20 bg-ink text-bg"; el.innerHTML = html; box?.append(el); setTimeout(() => el.remove(), 5000);
}
function counts() {
  for (const [p, k, n] of [["/cart", "cart", lines().reduce((a, x) => a + x.qty, 0)], ["/wishlist", "wishlist", wish.length]] as const) for (const a of $$<HTMLAnchorElement>("header a[aria-label]")) {
    if (a.getAttribute("href") !== url(p)) continue;
    a.setAttribute("aria-label", `${tr(`nav.${k}`)}: ${n}`); $("span", a)?.remove();
    if (n) a.insertAdjacentHTML("beforeend", `<span class="absolute right-0.5 top-0.5 grid min-w-4.5 place-items-center rounded-full bg-[#4a1c24] px-1 text-[.65rem] font-medium leading-4.5 text-[#faf8f4]">${n}</span>`);
  }
}
function addToBag(id: string, qty: number) {
  const v = variant(id); if (!v) return;
  bag[id] = Math.min(10, v.o.stock, (bag[id] ?? 0) + qty); write("fp_bag", bag); counts();
  toast(`${esc(tr("product.added"))}<a href="${url("/cart")}" class="link font-medium">${esc(tr("product.viewBag"))}</a>`);
}

/* -------------------------------------------------------------- header */
function dialogs() {
  for (const d of $$<HTMLDialogElement>("dialog")) { d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); for (const b of button(tr("nav.close"), d)) b.addEventListener("click", () => d.close()); }
  const opens = (label: string) => { const d = $$<HTMLDialogElement>("header dialog").find((x) => x.getAttribute("aria-label") === label); for (const b of button(label, $("header")!)) if (!b.closest("dialog")) b.addEventListener("click", () => { d?.showModal(); $<HTMLInputElement>("input", d)?.focus(); }); return d; };
  opens(tr("nav.menu")); const search = opens(tr("nav.search"));
  for (const b of button(tr("nav.theme"))) b.addEventListener("click", () => { const el = document.documentElement, next = el.dataset.theme === "dark" ? "light" : "dark", go = () => { el.dataset.theme = next; try { localStorage.setItem("fp_theme", next); } catch { /* not saved */ } }; if (document.startViewTransition) document.startViewTransition(go); else go(); });
  const mega = $("#mega"), toggle = $<HTMLButtonElement>("button[aria-controls=mega]"), header = $("header");
  const show = (on: boolean) => {
    if (!mega || !toggle) return;
    mega.hidden = !on; toggle.setAttribute("aria-expanded", String(on)); $("svg", toggle)?.classList.toggle("rotate-180", on);
    if (on) for (const a of $$<HTMLAnchorElement>("a[href*='family=']", mega)) { const f = new URL(a.href).searchParams.get("family") as keyof typeof FAMILY_ART, box = $("span", a); if (box && !$("img", box)) box.innerHTML = `<img src="${art(FAMILY_ART[f])}" alt="" class="absolute inset-0 size-full object-cover transition-transform duration-[640ms] ease-silk group-hover:scale-[1.045]">`; }
  };
  toggle?.parentElement?.addEventListener("mouseenter", () => show(true)); toggle?.addEventListener("click", () => show(mega!.hidden)); header?.addEventListener("mouseleave", () => show(false));
  for (const a of toggle?.closest("nav")?.children ?? []) if (a !== toggle?.parentElement) a.addEventListener("mouseenter", () => show(false));
  addEventListener("keydown", (e) => { if (e.key === "Escape") show(false); });
  if (search) searchBox(search);
  // The chat needs a server. Its button leads to the wish form on the home page, which answers from the product list.
  for (const b of button(tr("ai.title"))) b.addEventListener("click", () => { location.href = `${url("/")}#ask`; });
  for (const a of $$<HTMLAnchorElement>("a[data-locale]")) a.addEventListener("click", () => { a.href = a.pathname + location.search; });
}
function searchBox(d: HTMLDialogElement) {
  const input = $<HTMLInputElement>("input", d)!, out = $("[aria-live]", d)!;
  $("form", d)!.addEventListener("submit", (e) => { e.preventDefault(); if (input.value.trim()) location.href = url("/perfumes", `?q=${encodeURIComponent(input.value.trim())}`); });
  input.addEventListener("input", () => {
    const q = input.value; if (fold(q).length < 2) { out.innerHTML = ""; return; }
    const found = items.filter((p) => matches(p, { q })).slice(0, 6), houses = brands.filter((b) => fold(`${b.name} ${b.aliases}`).includes(fold(q))).slice(0, 4);
    out.innerHTML = !found.length && !houses.length ? `<p class="text-muted">${esc(tr("nav.noSuggest"))}</p>`
      : (houses.length ? `<p class="mb-5 flex flex-wrap gap-x-6 gap-y-2">${houses.map((b) => `<a href="${url(`/brands/${b.slug}`)}" class="link font-display text-xl">${esc(b.name)}</a>`).join("")}</p>` : "")
      + (found.length ? `<ul class="grid gap-x-8 gap-y-2 md:grid-cols-2">${found.map((p) => `<li><a href="${url(`/perfumes/${p.slug}`)}" class="flex items-center gap-4 py-2 hover:text-wine"><span class="relative h-20 w-15 shrink-0 overflow-hidden bg-alt"><img src="${art(p.image)}" alt="" class="absolute inset-0 size-full object-cover"></span><span class="min-w-0 flex-1"><span lang="en" class="eyebrow block">${esc(p.brand)}</span><span class="block truncate font-display text-lg">${esc(p.name)}</span></span><span class="tabular-nums">${esc(money(p.price))}</span></a></li>`).join("")}</ul><a href="${url("/perfumes", `?q=${encodeURIComponent(q)}`)}" class="more mt-6">${esc(tr("nav.seeAll"))}</a>` : "");
  });
}

/* ------------------------------------------------------------ filtering */
function near(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1]! + 1, row[j]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; }
  return row[b.length]! <= max;
}
function matches(p: Item, f: Filters) {
  const any = (want: readonly string[] | undefined, has: readonly string[]) => !want?.length || want.some((x) => has.includes(x));
  return fold(f.q ?? "").split(" ").filter(Boolean).slice(0, 8).every((w) => p.text.includes(w) || (w.length >= 4 && p.text.split(" ").some((t) => near(w, t, w.length >= 7 ? 2 : 1))))
    && any(f.brands, [p.brandSlug]) && any(f.gender, [p.gender]) && any(f.family, [p.family]) && any(f.accords, p.accords) && !(f.notAccords ?? []).some((a) => p.accords.includes(a)) && any(f.season, p.seasons) && any(f.daypart, p.dayparts) && any(f.occasion, p.occasions) && any(f.concentration, [p.concentration])
    && (!f.longevityMin || p.longevity >= f.longevityMin) && (!f.ratingMin || (p.ratingCount > 0 && p.rating >= f.ratingMin)) && (!f.onSale || p.compareAt != null)
    && p.options.some((o) => (f.priceMin == null || o.price >= f.priceMin * 100) && (f.priceMax == null || o.price <= f.priceMax * 100) && (!f.inStock || o.stock > 0));
}
/** URL parameter, its field in Filters and, for lists, the allowed values in the order the page shows them. */
const LISTS = [["gender", "gender", GENDERS, "gender"], ["family", "family", FAMILIES, "family"], ["accord", "accords", ACCORDS, "accord"], ["occasion", "occasion", OCCASIONS, "occasion"], ["season", "season", SEASONS, "season"], ["time", "daypart", DAYPARTS, "daypart"], ["type", "concentration", CONCENTRATIONS, "conc"], ["not", "notAccords", ACCORDS, ""]] as const;
const NUMS = [["min", "priceMin"], ["max", "priceMax"], ["lasting", "longevityMin"], ["rating", "ratingMin"]] as const, FLAGS = [["stock", "inStock"], ["sale", "onSale"]] as const;
function fromUrl(sp: URLSearchParams): Filters {
  const f: Record<string, unknown> = { q: sp.get("q") || undefined, brands: sp.get("brand")?.split(",") };
  for (const [k, field, allowed] of LISTS) f[field] = sp.get(k)?.split(",").filter((x) => (allowed as readonly string[]).includes(x));
  for (const [k, field] of NUMS) if (Number(sp.get(k)) > 0) f[field] = Number(sp.get(k));
  for (const [k, field] of FLAGS) f[field] = sp.get(k) === "1" || undefined;
  return f as Filters;
}
function toUrl(f: Filters) {
  const sp = new URLSearchParams(), g = f as Record<string, unknown>;
  if (f.q) sp.set("q", f.q); if (f.brands?.length) sp.set("brand", f.brands.join(","));
  for (const [k, field] of LISTS) if ((g[field] as string[] | undefined)?.length) sp.set(k, (g[field] as string[]).join(","));
  for (const [k, field] of NUMS) if (g[field] != null) sp.set(k, String(g[field]));
  if (f.onSale) sp.set("sale", "1");
  return sp;
}
/** Reads a typed wish the way the shop's rule-based consultant does, dropping conditions one by one when nothing fits. */
function consult(ask: string) {
  const w = parseWish(ask, brands);
  if (!w.understood) { const q = nameQuery(ask); if (q && items.some((p) => matches(p, { q }))) return { sp: new URLSearchParams({ q }), text: "" }; return { sp: new URLSearchParams(), text: w.thanks ? thanksReply(locale) : reply(locale, null, false) }; }
  const f = { ...w.filters } as Record<string, unknown>, relaxed: string[] = [];
  for (const k of ["season", "daypart", "occasion", "longevityMin", "q", "family", "accords", "notAccords", "gender", "priceMin", "priceMax", "brands", "onSale"]) { if (items.some((p) => matches(p, f as Filters))) break; if (f[k] != null) { delete f[k]; relaxed.push(k); } }
  const found = items.filter((p) => matches(p, f as Filters)), sp = toUrl(f as Filters);
  if (w.sort) { sp.set("sort", w.sort); found.sort((a, b) => a.price - b.price); }
  return { sp, text: reply(locale, { total: found.length, relaxed, items: found }, w.isGift) };
}
function catalog() {
  const aside = $("main aside"), grid = $("main aside ~ div ul.grid"); if (!aside || !grid) return;
  const body = grid.parentElement!, dlg = $<HTMLDialogElement>("main dialog")!, panels = [aside, dlg], cards = [...grid.children].flatMap((el) => { const p = bySlug.get(slugOf($("article a", el))); return p ? [{ el: el as HTMLElement, p }] : []; });
  let sp = new URLSearchParams(location.search); const h1 = $("main h1")!, lead = $("main header p.mt-3"), ask = sp.get("ask");
  if (ask) { const r = consult(ask); sp = r.sp; h1.textContent = `“${ask}”`; if (lead && r.text) lead.textContent = r.text; }
  else if (path[0] === "perfumes" && sp.get("q")) h1.textContent = tr("catalog.resultsFor", { q: sp.get("q")!.slice(0, 80) });
  else if (path[0] === "perfumes" && (FAMILIES as readonly string[]).includes(sp.get("family") ?? "")) { h1.textContent = tr(`family.${sp.get("family")}`); if (lead) lead.textContent = tr(`familyLine.${sp.get("family")}`); }
  const empty = document.createElement("div"); empty.hidden = true; empty.className = "flex-col items-center px-4 py-24 text-center"; empty.innerHTML = `<h2 class="text-3xl">${esc(tr("catalog.empty"))}</h2><p class="mt-3 text-muted">${esc(tr("catalog.emptyBody"))}</p><button type="button" class="btn-line mt-8">${esc(tr("catalog.clear"))}</button>`; body.append(empty);
  const list = (k: string) => sp.get(k)?.split(",").filter(Boolean) ?? [], put = (k: string, v: string | null) => { if (v) sp.set(k, v); else sp.delete(k); draw(); }, flip = (k: string, v: string) => { const l = list(k); put(k, (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]).join(",")); }, clear = () => { const q = sp.get("q"); sp = new URLSearchParams(q ? { q } : {}); draw(); };
  const name = (k: string, v: string) => { if (k === "brand") return brands.find((b) => b.slug === v)?.name ?? v; const ns = LISTS.find((x) => x[0] === k)![3]; return ns ? tr(`${ns}.${v}`) : `− ${tr(`accord.${v}`)}`; };
  const sync: (() => void)[] = [];
  for (const root of panels) {
    for (const set of $$("fieldset", root)) {
      const title = $("legend", set)!.textContent, l = LISTS.find(([k]) => k !== "not" && tr(`catalog.${k}`) === title), boxes = $$<HTMLInputElement>("input[type=checkbox]", set), pick = $<HTMLSelectElement>("select", set), form = $<HTMLFormElement>("form", set);
      const bind = (k: string, values: string[]) => boxes.forEach((b, i) => { b.addEventListener("change", () => flip(k, values[i]!)); sync.push(() => { b.checked = list(k).includes(values[i]!); }); });
      if (l) bind(l[0], [...l[2]]);
      else if (title === tr("catalog.brand")) {
        bind("brand", boxes.map((b) => brands.find((x) => x.name === b.parentElement!.textContent)?.slug ?? ""));
        $<HTMLInputElement>("input[type=search]", set)?.addEventListener("input", (e) => { const q = fold((e.target as HTMLInputElement).value); for (const b of boxes) b.closest("li")!.hidden = !fold(b.parentElement!.textContent!).includes(q); });
      } else if (pick) { const k = title === tr("catalog.lasting") ? "lasting" : "rating"; pick.addEventListener("change", () => put(k, pick.value)); sync.push(() => { pick.value = sp.get(k) ?? ""; }); }
      else if (form) { const ins = $$<HTMLInputElement>("input", form); for (const i of ins) { i.addEventListener("change", () => put(i.name, Number(i.value) > 0 ? String(Math.round(Number(i.value))) : null)); sync.push(() => { i.value = sp.get(i.name) ?? ""; }); } form.addEventListener("submit", (e) => { e.preventDefault(); (document.activeElement as HTMLElement).blur(); }); }
    }
    for (const b of $$<HTMLInputElement>("input[type=checkbox]", root)) { const k = b.closest("fieldset") ? undefined : (["stock", "sale"] as const).find((x) => tr(`catalog.${x}`) === b.parentElement!.textContent); if (k) { b.addEventListener("change", () => put(k, b.checked ? "1" : null)); sync.push(() => { b.checked = sp.get(k) === "1"; }); } }
  }
  const bar = body.previousElementSibling!, status = $("[role=status]", bar)!, chips = status.nextElementSibling!, open = $<HTMLButtonElement>("button.btn-line", bar)!, sort = $<HTMLSelectElement>("select", bar)!, wipe = document.createElement("button"), [wipe2, show] = $$<HTMLButtonElement>(":scope > div:last-child button", dlg);
  wipe.className = "more text-wine"; aside.append(wipe); for (const b of [wipe, wipe2!, $("button", empty)!]) b.addEventListener("click", clear);
  open.addEventListener("click", () => dlg.showModal()); show!.addEventListener("click", () => dlg.close()); sort.addEventListener("change", () => put("sort", sort.value === "popular" ? null : sort.value));
  const usual = path[0] === "new" ? "newest" : "popular";
  function draw() {
    const f = fromUrl(sp), order = sp.get("sort") ?? usual, hit = cards.filter((c) => matches(c.p, f)), by: Record<string, (a: Item, b: Item) => number> = { newest: (a, b) => a.fresh - b.fresh, price_asc: (a, b) => a.price - b.price, price_desc: (a, b) => b.price - a.price, rating: (a, b) => b.rating - a.rating };
    const sorted = by[order] ? [...hit].sort((a, b) => Number(b.p.inStock) - Number(a.p.inStock) || by[order]!(a.p, b.p)) : hit;
    grid!.replaceChildren(...sorted.map((c) => c.el)); empty.hidden = hit.length > 0; empty.classList.toggle("flex", !hit.length);
    status.textContent = tr("catalog.count", { n: hit.length }); show!.textContent = tr("catalog.show", { n: hit.length }); sort.value = order;
    const on = [...["brand", ...LISTS.map((l) => l[0])].flatMap((k) => list(k).map((v) => ({ k, v, text: name(k, v) }))), ...["min", "max", "lasting", "rating", "stock", "sale"].filter((k) => sp.get(k)).map((k) => ({ k, v: "", text: k === "min" ? `${tr("catalog.from")} ${sp.get(k)} AZN` : k === "max" ? `${tr("catalog.to")} ${sp.get(k)} AZN` : k === "lasting" || k === "rating" ? `${tr(`catalog.${k}`)} ${sp.get(k)}+` : tr(`catalog.${k}`) }))];
    chips.replaceChildren(...on.map((a) => { const b = document.createElement("button"); b.className = "flex min-h-8 items-center gap-1.5 border border-line bg-alt px-3 text-xs hover:border-ink"; b.textContent = `${a.text} ×`; b.addEventListener("click", () => (a.v ? flip(a.k, a.v) : put(a.k, null))); return b; }));
    wipe.hidden = !on.length; wipe.textContent = `${tr("catalog.clear")} (${on.length})`; open.textContent = `${tr("catalog.filters")}${on.length ? ` (${on.length})` : ""}`;
    for (const s of sync) s(); history.replaceState(null, "", `${location.pathname}${sp.size ? `?${sp}` : ""}${location.hash}`);
  }
  draw();
}

/* -------------------------------------------------------------- product */
function hearts(root: ParentNode = document) {
  for (const b of $$<HTMLButtonElement>("button.group\\/w", root)) {
    const slug = slugOf($("a[href*='/perfumes/']", b.closest("article") ?? document.createElement("i"))) || path[1] || "", paint = () => { const on = wish.includes(slug); b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", tr(on ? "product.wishRemove" : "product.wishAdd")); b.classList.toggle("text-wine", on); $("svg", b)?.setAttribute("fill", on ? "currentColor" : "none"); };
    paint(); b.addEventListener("click", () => { wish = wish.includes(slug) ? wish.filter((x) => x !== slug) : [slug, ...wish]; write("fp_wish", wish); paint(); counts(); if (path[0] === "wishlist") void wishlist(); });
  }
}
function buyBox() {
  const radios = $$<HTMLInputElement>("input[name=size]"), p = bySlug.get(path[1] ?? ""), box = radios[0]?.closest(".space-y-6"), order = box && $<HTMLAnchorElement>("a.btn", box); if (!box || !p || !order) return;
  const price = $("p[aria-live] > span", box)!, stock = $("p[aria-live] > span.ml-auto", box)!, group = $("[role=group]", box)!, [less, more] = $$<HTMLButtonElement>("button", group), shown = $("span", group)!, add = $$<HTMLButtonElement>("button.link", box)[0], icon = $("svg", order)!;
  let id = radios.find((r) => r.checked)?.value ?? radios[0]!.value, qty = 1;
  const draw = () => {
    const o = p.options.find((x) => x.id === id)!; price.textContent = money(o.price); shown.textContent = String(qty); less!.disabled = qty <= 1; more!.disabled = qty >= Math.min(10, o.stock);
    stock.textContent = o.stock === 0 ? tr("product.soldOut") : o.stock <= 5 ? tr("product.low", { n: o.stock }) : tr("product.inStock"); stock.className = `ml-auto text-[.6875rem] uppercase tracking-[.14em] ${o.stock === 0 ? "text-wine" : o.stock <= 5 ? "text-gold" : "text-ok"}`;
    for (const r of radios) { r.checked = r.value === id; for (const [c, on] of [["border-ink", true], ["bg-ink", true], ["text-bg", true], ["border-line", false], ["hover:border-ink", false]] as const) r.parentElement!.classList.toggle(c, r.checked === on); }
    if (add) add.hidden = !o.stock;
    if (o.stock) { order.href = waLink(whatsapp, `${tr("product.waHello")}\n\n${p.brand} ${p.name}, ${tr("product.ml", { n: o.sizeMl })} × ${qty} = ${money(o.price * qty)}`); order.replaceChildren(icon, `${tr("product.order")} · ${money(o.price * qty)}`); } else { order.removeAttribute("href"); order.textContent = tr("product.soldOut"); }
  };
  for (const r of radios) r.addEventListener("change", () => { id = r.value; qty = 1; draw(); });
  less!.addEventListener("click", () => { qty--; draw(); }); more!.addEventListener("click", () => { qty++; draw(); }); add?.addEventListener("click", () => addToBag(id, qty)); draw();
}

/* ---------------------------------------------------- bag and wishlist */
let emptyBag = "", emptyWish = "";
function cart() {
  const main = $("main")!; emptyBag ||= main.innerHTML; const all = lines(); counts();
  if (!all.length) { main.innerHTML = emptyBag; return; }
  const total = all.reduce((a, x) => a + x.o.price * x.qty, 0), t = (k: string, v?: Record<string, string>) => esc(tr(`cart.${k}`, v)), btn = "grid size-11 place-items-center text-lg hover:bg-line/60 disabled:opacity-35", row = "flex justify-between gap-4 py-2 tabular-nums", ok = all.every((x) => x.o.stock >= x.qty);
  const order = [tr("cart.waHello"), "", ...all.map((x, i) => `${i + 1}. ${x.p.brand} ${x.p.name}, ${tr("product.ml", { n: x.o.sizeMl })} × ${x.qty} = ${money(x.o.price * x.qty)}`), "", tr("cart.waTotal", { total: money(total) })].join("\n");
  main.innerHTML = `<div class="wrap pb-24"><header class="band mb-10 pb-10 pt-7 md:mb-14 md:pb-12"><h1 class="h-sec mt-8 md:mt-12">${t("title")}</h1></header><div class="grid items-start gap-12 lg:grid-cols-[1fr_24rem] lg:gap-20"><ul class="border-t border-line">${all.map((x) => `<li data-id="${esc(x.o.id)}" class="grid grid-cols-[6rem_1fr] gap-5 border-b border-line py-6 sm:grid-cols-[7.5rem_1fr_auto]"><a href="${url(`/perfumes/${x.p.slug}`)}" tabindex="-1" aria-hidden="true" class="relative aspect-[3/4] overflow-hidden bg-line"><img src="${art(x.p.image)}" alt="" class="absolute inset-0 size-full object-cover"></a><div><p lang="en" class="eyebrow">${esc(x.p.brand)}</p><h2 class="mt-1 text-2xl"><a href="${url(`/perfumes/${x.p.slug}`)}" class="hover:text-wine">${esc(x.p.name)}</a></h2><p class="mt-1 text-muted">${esc(tr("product.ml", { n: x.o.sizeMl }))}</p><div class="mt-4 flex items-center gap-4"><div role="group" aria-label="${t("qty")}" class="flex items-center border border-line"><button class="${btn}" data-d="-1" aria-label="${t("less")}" ${x.qty <= 1 ? "disabled" : ""}>−</button><span aria-live="polite" class="w-8 text-center tabular-nums">${x.qty}</span><button class="${btn}" data-d="1" aria-label="${t("more")}" ${x.qty >= Math.min(10, x.o.stock) ? "disabled" : ""}>+</button></div><button class="link min-h-11 text-sm text-muted" data-d="0">${t("remove")}</button></div></div><p class="tabular-nums max-sm:col-start-2 sm:text-right">${esc(money(x.o.price * x.qty))}</p></li>`).join("")}</ul>
    <aside class="border border-line bg-surface p-7 lg:sticky lg:top-28"><dl><div class="${row}"><dt>${t("subtotal")}</dt><dd>${esc(money(total))}</dd></div><div class="${row} text-muted"><dt>${t("delivery")}</dt><dd class="text-right">${t("deliveryLater")}</dd></div><div class="${row} mt-2 border-t border-line pt-4 font-display text-2xl"><dt>${t("total")}</dt><dd>${esc(money(total))}</dd></div></dl>${ok ? `<a href="${esc(waLink(whatsapp, order))}" target="_blank" rel="noopener" class="btn mt-6 w-full">${t("checkout")}</a><p class="mt-3 text-sm text-muted">${t("waNote")}</p>` : `<p role="alert" class="mt-6 text-bad">${t("unavailable")}</p>`}</aside></div></div>`;
  for (const b of $$<HTMLButtonElement>("[data-d]", main)) b.addEventListener("click", () => { const id = b.closest<HTMLElement>("[data-id]")!.dataset.id!, d = Number(b.dataset.d); if (d) bag[id] = (bag[id] ?? 0) + d; else delete bag[id]; write("fp_bag", bag); cart(); });
}
async function wishlist() {
  const wrap = $("main > div")!; emptyWish ||= wrap.innerHTML; if (!wish.length) { wrap.innerHTML = emptyWish; return; }
  const doc = new DOMParser().parseFromString(await (await fetch(url("/perfumes"))).text(), "text/html"), found = $$("main li", doc).filter((el) => wish.includes(slugOf($("article a", el))));
  const ul = document.createElement("ul"); ul.className = "grid grid-cols-2 gap-x-4 gap-y-9 md:gap-x-[clamp(1.25rem,2.2vw,2rem)] md:grid-cols-3 lg:grid-cols-4"; ul.append(...found.map((el) => document.adoptNode(el))); wrap.replaceChildren($("header", wrap)!, ul); hearts(ul);
}

/* ---------------------------------------------------------------- forms */
function forms() {
  const ask = $<HTMLFormElement>("#ask form");
  if (ask) {
    const area = $<HTMLTextAreaElement>("textarea", ask)!, go = (q: string) => { location.href = url("/perfumes", `?ask=${encodeURIComponent(q.slice(0, 500))}`); };
    ask.addEventListener("submit", (e) => { e.preventDefault(); go(area.value.trim() || area.placeholder); }); area.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask.requestSubmit(); } });
    for (const b of $$("ul button", ask.parentElement!)) b.addEventListener("click", () => go(b.textContent!));
  }
  // Reviews and messages have no server to go to, so they are sent to the shop on WhatsApp.
  for (const form of $$<HTMLFormElement>("main form")) {
    const text = $<HTMLTextAreaElement>("textarea[name=body]", form), send = $<HTMLButtonElement>("button.btn", form); if (!text || !send) continue;
    const stars = $$<HTMLInputElement>("input[name=rating]", form), name = $<HTMLInputElement>("input[name=name]", form); form.noValidate = false; text.required = true; if (name) name.required = true; for (const s of stars) s.required = true;
    send.textContent += " (WhatsApp)";
    for (const s of stars) s.addEventListener("change", () => stars.forEach((x, i) => $("svg", x.parentElement!)?.setAttribute("fill", i < Number(s.value) ? "currentColor" : "none")));
    form.addEventListener("submit", (e) => { e.preventDefault(); const d = new FormData(form); d.delete("website"); const label = (k: string) => (k === "rating" ? tr("home.reviewRating") : $(`label[for="${CSS.escape($(`[name=${k}]`, form)!.id)}"]`, form)?.textContent ?? k); window.open(waLink(whatsapp, [...d].filter(([, v]) => v).map(([k, v]) => `${label(k)}: ${String(v)}${k === "rating" ? "/5" : ""}`).join("\n")), "_blank", "noopener"); });
  }
}
function hero() {
  const box = $$("main section div[aria-hidden]").find((d) => d.className.includes("44.6429%")), photo = box?.parentElement?.querySelector("img"); if (!box || !photo || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas"), plate = new Image(); canvas.className = "size-full animate-[fade_.3s]"; plate.src = `${ART}/hero-plate.jpg`; box.append(canvas); canvas.addEventListener("webglcontextlost", () => canvas.remove());
  Promise.all([photo.decode(), plate.decode()]).then(() => turnPhoto(canvas, photo, plate, { x: 600, y: 90, w: 744, h: 610 }, 18)).catch(() => canvas.remove());
}
dialogs(); counts(); catalog(); hearts(); buyBox(); forms(); hero();
if (path[0] === "cart") cart(); if (path[0] === "wishlist") void wishlist();
