// Saves the storefront as plain HTML in ./site for GitHub Pages, which cannot run Next.js.
// Needs the database and a production server started with SITE_URL set to ORIGIN below:
//   SITE_URL=https://aysunone.github.io npx next start -p 3002 -H localhost
// No account, admin or assistant page is saved. Pictures are used straight from ./public/art in the same repository.
import { build } from "esbuild";
import { eq } from "drizzle-orm";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { db, schema } from "@/db/client";
import { LOCALES } from "@/lib/constants";
import { waLink } from "@/lib/whatsapp";
import { searchProducts, type Card } from "@/server/catalog";
import { defaultSettings } from "@/server/settings";

const SERVER = process.env.STATIC_FROM ?? "http://localhost:3002", ORIGIN = "https://aysunone.github.io", REPO = "/Claude", BASE = `${REPO}/site`, ART = `${REPO}/public/art`, OUT = "site";
const every = async (sort: "popular" | "newest") => { const all: Card[] = []; for (let page = 1; ; page++) { const r = await searchProducts({}, { sort, page, perPage: 60 }); all.push(...r.items); if (page >= r.pages) return all; } };
const [popular, newest, texts, brands, collections, contact] = await Promise.all([every("popular"), every("newest"), db.select({ id: schema.products.id, text: schema.products.searchText }).from(schema.products), db.select({ slug: schema.brands.slug, name: schema.brands.name, aliases: schema.brands.aliases }).from(schema.brands).where(eq(schema.brands.active, true)), db.select({ slug: schema.collections.slug }).from(schema.collections).where(eq(schema.collections.active, true)), db.select({ v: schema.settings.value }).from(schema.settings).where(eq(schema.settings.key, "contact"))]);
const whatsapp = (contact[0]?.v as { whatsapp?: string } | undefined)?.whatsapp || defaultSettings.contact.whatsapp, order = new Map(newest.map((p, i) => [p.id, i])), text = new Map(texts.map((x) => [x.id, x.text]));
await writeFile("scripts/static-site/data.json", JSON.stringify({ items: popular.map((p) => ({ ...p, text: text.get(p.id), fresh: order.get(p.id) })), brands, whatsapp }));

const get = async (p: string, status = 200) => { const r = await fetch(SERVER + p, { headers: { "accept-language": "az" } }); if (r.status !== status) throw new Error(`${p}: ${r.status}`); return r.text(); };
const decode = (s: string) => s.replaceAll("&amp;", "&").replaceAll("&#x27;", "'").replaceAll("&quot;", '"'), encode = (s: string) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
/** Site address to its place in the copy. */
function move(href: string) {
  const [, p = "/", rest = ""] = href.match(/^([^?#]*)(.*)$/)!;
  if (p.startsWith("/art/")) return ART + p.slice(4);
  if (p.startsWith("/_next/static/")) return `${BASE}/assets/${p.slice(14)}`;
  if (/\.\w+$/.test(p)) return BASE + p;
  const lang = p.match(/^\/(ru|en)(?=\/|$)/)?.[0] ?? "";
  if (p === `${lang}/assistant`) { const ask = new URLSearchParams(rest).get("ask"); return ask ? waLink(whatsapp, ask) : `${BASE}${lang}/#ask`; }
  return `${BASE}${p.replace(/\/$/, "")}/${rest}`;
}
const CARD = /<li><article [\s\S]*?<\/article><\/li>/g;
function convert(html: string, page: string) {
  const at = page.replace(/^\/(ru|en)(?=\/|$)/, "") || "/", now = page.match(/^\/(ru|en)(?=\/|$)/)?.[1] ?? "az";
  const langs = (cls: string) => `<div role="group" class="flex items-center text-[.6875rem] font-medium tracking-[.1em] ${cls}">${LOCALES.map((l) => `<a data-locale lang="${l}" href="${move((l === "az" ? "" : `/${l}`) + at)}" ${l === now ? 'aria-current="true"' : ""} class="flex min-h-11 items-center px-1.5 uppercase transition-colors ${l === now ? "text-ink underline decoration-wine underline-offset-8" : "text-muted hover:text-ink"}">${l}</a>`).join("")}</div>`;
  let n = 0;
  html = html.replace(/<script(?![^>]*ld\+json)[^>]*>[\s\S]*?<\/script>/g, "").replace(/<div hidden id="S:\w+"><div role="group"[\s\S]*?<\/div><\/div>/g, "").replace(/<!--\$\?--><template id="B:\w+"><\/template>[\s\S]*?<!--\/\$-->/g, () => langs(n++ ? "" : "mr-2 hidden lg:flex"));
  if (n !== 2) throw new Error(`${page}: ${n} language switches`);
  html = html.replace(/<link rel="preload"[^>]*>/g, "").replace(/ nonce="[^"]*"/g, "").replace(/ (?:srcSet|imageSrcSet)="[^"]*"/g, "").replace(/<img [^>]*>/g, (t) => t.replace(/ sizes="[^"]*"/, "")).replace(/\/_next\/image\?url=([^&"]+)&amp;w=\d+&amp;q=\d+/g, (_, u: string) => decodeURIComponent(u));
  // Account pages need the server, so nothing links to them.
  html = html.replace(/<li(?: class="[^"]*")?><a [^>]*href="(?:\/ru|\/en)?\/account"[^>]*>[\s\S]*?<\/a><\/li>/g, "").replace(/<a [^>]*href="(?:\/ru|\/en)?\/account"[^>]*>[\s\S]*?<\/a>/g, "");
  html = html.replace(/ (href|src)="(\/(?!\/)[^"]*)"/g, (_, a: string, u: string) => ` ${a}="${encode(move(decode(u)))}"`).replace(new RegExp(`${ORIGIN}((?:/(?!Claude/)[^"\\s<\\\\]*)?)(?=["\\s<\\\\])`, "g"), (_, u: string) => ORIGIN + move(u || "/"));
  html = html.replace('<section class="relative isolate overflow-hidden bg-[#1c1b19] text-[#faf8f4]">', '<section id="ask" class="relative isolate scroll-mt-19 overflow-hidden bg-[#1c1b19] text-[#faf8f4]">');
  return html.replace("</head>", `<script>try{var t=localStorage.getItem("fp_theme");if(t)document.documentElement.dataset.theme=t}catch(e){}</script><script defer src="${BASE}/site.js?v=${version}"></script></head>`);
}
await rm(OUT, { recursive: true, force: true }); await mkdir(OUT);
const js = await build({ entryPoints: ["scripts/static-site/client.ts"], bundle: true, minify: true, format: "iife", target: "es2022", define: { BASE: JSON.stringify(BASE), ART: JSON.stringify(ART), "process.env.NODE_ENV": '"production"' }, outfile: `${OUT}/site.js`, tsconfig: "tsconfig.json", metafile: true });
const version = Date.now().toString(36), save = async (file: string, body: string | Buffer) => { const f = join(OUT, file); await mkdir(dirname(f), { recursive: true }); await writeFile(f, body); };
const lists = ["/perfumes", "/men", "/women", "/unisex", "/new", "/best-sellers", "/offers", ...brands.map((b) => `/brands/${b.slug}`), ...collections.map((c) => `/collections/${c.slug}`)];
const pages = ["/", ...lists, "/brands", "/collections", "/contact", "/faq", "/delivery", "/returns", "/terms", "/privacy", "/cart", "/wishlist", ...popular.map((p) => `/perfumes/${p.slug}`)].flatMap((p) => LOCALES.map((l) => ({ p, url: l === "az" ? p : `/${l}${p === "/" ? "" : p}` })));
const assets = new Set<string>(), queue = [...pages];
const collect = (html: string) => { for (const m of html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+\.css|\/[\w-]+\.(?:svg|png|ico)[^"]*)"/g)) assets.add(decode(m[1]!).split("?")[0]!); };
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let x = queue.shift(); x; x = queue.shift()) {
    let html = await get(x.url); collect(html);
    if (lists.includes(x.p)) {
      // Lists hold every perfume at once; site.js filters them.
      const pager = html.match(/<nav [^>]*class="mt-16[^"]*"[\s\S]*?<\/nav>/)?.[0], last = Number(pager?.match(/page=(\d+)/) ? pager.match(/(\d+)\D*<\/span>/)?.[1] : 1), more = (await Promise.all(Array.from({ length: Math.max(0, last - 1) }, (_, i) => get(`${x.url}?page=${i + 2}`)))).flatMap((h) => h.match(CARD) ?? []);
      if (pager) html = html.replace(pager, ""); const own = html.match(CARD) ?? [], end = own.length ? html.lastIndexOf(own.at(-1)!) + own.at(-1)!.length : 0;
      if (more.length) html = html.slice(0, end) + more.join("") + html.slice(end);
    }
    await save(`${x.url}/index.html`, convert(html, x.url));
  }
}));
// The real 404 page is drawn in the browser by React, so its copy is the empty wishlist page with other words.
const nf = convert(await get("/wishlist"), "/").replace(/<main([^>]*)>[\s\S]*<\/main>/, (_, a: string) => `<main${a}><div class="wrap flex flex-col items-center px-4 py-24 text-center"><h1 class="text-3xl">Səhifə tapılmadı</h1><a href="${BASE}/" class="btn mt-8">Ana səhifə</a></div></main>`);
await writeFile("404.html", nf.replace(/<title>[^<]*<\/title>/, "<title>404 | Fransua Patrik</title>"));
for (const a of assets) {
  const r = await fetch(SERVER + a); if (!r.ok) throw new Error(`${a}: ${r.status}`); const body = Buffer.from(await r.arrayBuffer()), to = a.replace(/^\/_next\/static\//, "assets/"); await save(to, body);
  if (a.endsWith(".css")) for (const f of new Set([...body.toString().matchAll(/url\(["']?(\.\.\/media\/[^)"']+)/g)].map((m) => m[1]!))) await cp(join(".next/static", f.slice(3)), join(OUT, "assets", f.slice(3)));
}
// GitHub Pages serves the repository root, so the short address forwards to ./site.
await writeFile("index.html", `<!DOCTYPE html><html lang="az"><head><meta charset="utf-8"><title>Fransua Patrik</title><meta http-equiv="refresh" content="0; url=site/"><link rel="canonical" href="${ORIGIN}${BASE}/"></head><body><a href="site/">Fransua Patrik</a></body></html>\n`);
await writeFile(".nojekyll", "");
console.log(`${pages.length} pages, ${popular.length} perfumes, site.js ${Math.round(Object.values(js.metafile.outputs)[0]!.bytes / 1024)} KB, assets ${assets.size}`);
process.exit(0);
