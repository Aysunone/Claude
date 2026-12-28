# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Fransua Patrik (`SHOP_NAME` in `src/lib/constants.ts`; "Anbera" survives only in internal names such as the package, database and cookies) is an online perfume shop for Azerbaijan: trilingual storefront, back office at `/admin`, and an AI fragrance consultant. Next.js 16 App Router, React 19, Tailwind 4, Drizzle on PostgreSQL, next-intl.

## Language

Always talk to the user in Azerbaijani only (İstifadəçi ilə yalnız Azərbaycan dilində danış), whatever language the code, docs or tool output are in.

## Commands

First-time setup (Node >= 22): copy `.env.example` to `.env`, then:

```bash
npm run db:local      # embedded PostgreSQL on 127.0.0.1:54329, data in .pgdata; keep it running in its own terminal
npm run db:migrate    # applies ./drizzle, enables pg_trgm and row level security
npm run db:seed       # demo catalogue, for an empty development database only (the shop sells just the list below); add `-- --reset` to replace existing products (truncates them)
npm run db:import-list # the shop's own perfumes and prices (scripts/data/shop-list.ts); safe to repeat, later runs only update prices
npm run admin:create -- you@example.com   # creates or promotes a super admin, prints the password once
npm run dev
```

```bash
npm run typecheck     # there is no linter; this is the static check
npm run build         # production build; `npm start` serves it
npm test              # node:test via tsx, tests/*.test.ts
npx tsx --conditions=react-server --env-file-if-exists=.env --test tests/rules.test.ts                                     # one file
npx tsx --conditions=react-server --env-file-if-exists=.env --test --test-name-pattern="budget forms" tests/rules.test.ts  # one test
npm run db:generate   # after editing src/db/schema.ts, writes a new migration to ./drizzle
npm run jobs:nightly  # expires bonus credit, releases stock held by unpaid card orders; meant to be scheduled daily
```

- `--conditions=react-server` is required for any script or test that reaches `src/server`; without it the `server-only` import throws.
- Tests need `DATABASE_URL` to be set (the db client throws on import without it), but no running database.
- `test:e2e` is declared, but the repo has no Playwright config or specs yet.
- `npm run build` typechecks with `tsconfig.build.json`, which leaves out `scripts` and `tests`; only `npm run typecheck` covers those.
- `npm run typecheck` currently fails in `scripts/enrich.ts` only: it fills note and product columns (`facets`, `launchYear`, `perfumer`) that `src/db/schema.ts` does not have. It has no npm script; do not run it as is.
- `db:import-list` needs a picture at `public/art/scenes/<slug>.webp` for every perfume in the list and stops if one is missing.
- `scripts/reset-local.ts` drops the whole schema. It has no npm script and refuses non-local databases.

## Architecture

**Layers.** Pages in `src/app/[locale]` are server components that query through `src/server/*` or `db` directly. Mutations are server actions in `src/actions`; domain logic and transactions live in `src/server`. `src/lib` is safe to import from client code. Route handlers in `src/app/api` exist only for streaming, speech, search and payment callbacks.

**Server actions.** They return `ActionResult` with an error *key* that the UI translates, never a message. `handle()` in `src/actions/util.ts` does the Zod parsing and error mapping. Admin actions go through the `staff(permission, schema, data, fn)` wrapper in `src/actions/admin.ts`. Admin pages call `requireStaffPage(permission)` themselves, which answers 404 rather than 403. The role matrix is `PERMISSIONS` in `src/lib/constants.ts`.

**Route handlers** lack the CSRF check that server actions have, so state-changing ones must call `sameOrigin(req)`. The payment callback is the exception: it relies on the gateway signature.

**Locales.** `az` is the default and has no URL prefix; `ru` and `en` are prefixed. Import `Link`, `useRouter`, `usePathname` from `@/i18n/routing`, not from `next`. There are no JSON message files: UI copy is `[az, ru, en]` tuples in `src/i18n/store.ts` (storefront) and `src/i18n/admin.ts` (back office), and long-form help and legal text is in `src/i18n/pages.ts`; a missing language fails the typecheck. Only the admin layout sends admin messages to the client. Translatable database text is an `{ az, ru, en }` JSON column (`I18n`).

**`src/proxy.ts`** (Next's middleware) runs the locale routing and sets a per-request nonce CSP. New external origins for scripts, images or fetches must be added there; images for `next/image` also need a pattern in `next.config.ts`. The address alone decides the language: detection and the locale cookie are off in `src/i18n/config.ts`, so `/` is always Azerbaijani.

**Money** is an integer number of qəpik (1/100 AZN) everywhere. Convert with `src/lib/money.ts`. The exception is `Filters.priceMin/priceMax` in `src/server/catalog.ts`, which are whole AZN.

**Ordering is on WhatsApp.** The bag page builds a `wa.me` message from the server-side cart with `waLink` (`src/lib/whatsapp.ts`); the number is `contact.whatsapp` in the settings. On product cards "Sifariş et" leads to `#details` on the product page; the other "Sifariş et" buttons open one shared size dialog (`OrderProvider` in `src/components/product.tsx`) that links straight to `wa.me`; the bag is for several perfumes at once. Nothing is written to `orders` and no stock is held. `/checkout` only redirects to `/cart`. `checkout-form.tsx`, `placeOrderAction` and the order, stock and payment code below are kept but not reachable from the storefront. The bonus programme is off by default (zeros in `defaultSettings.loyalty`) and has no settings form.

**Reviews.** `shop_reviews` is the open form on the home page, `reviews` is per product and needs a delivered order. Both appear only after approval at `/admin/reviews`.

**Orders, stock and bonus** (`src/server/orders.ts`, `pricing.ts`, `bonus.ts`):
- `priceOrder` is pure and is the only place totals are computed. `placeOrder` recomputes from the server-side cart; the browser's total is only compared, and a mismatch gives `price_changed`.
- Order state changes go through the functions in `orders.ts`, which lock rows and write `order_events`. `NEXT_STATUS` covers forward moves only; cancel and refund have their own functions that restore stock and reverse bonus.
- Bonus is an append-only ledger whose balance is the sum of `amount`. Use `credit`/`debit` with an idempotency key inside a transaction, never direct inserts. Bonus is earned once an order is both delivered and paid.
- Payment gateways implement `Gateway` in `payments.ts`. Only a verified callback, applied by `applyGatewayResult`, can mark a card order paid.

**Carts.** One cart row per visitor also owns the wishlist and assistant chats. Guests are identified by a hashed cookie token, and `mergeGuestCart` moves everything to the account on sign-in. `ensureCartId` sets a cookie, so it works only in actions and route handlers; use `findCartId` when rendering.

**Catalogue search.** `searchProducts(filters)` serves listing pages, search and the AI consultant alike. It matches on `products.search_text`, a denormalised column folded by `fold()` so Azerbaijani, Russian and Latin spellings match. Anything that changes a product, its brand or its notes must call `buildSearchText`. `BLOCKED_BRANDS` in `src/lib/constants.ts` lists brands the shop must never carry; `saveBrand` rejects them and a test checks the demo catalogue.

**Settings and caching.** Shop configuration (delivery, loyalty, payments, contact, SEO, AI) lives in the `settings` table, typed by `settingSchemas` in `src/server/settings.ts`; invalid rows fall back to `defaultSettings`. Shared reads use `unstable_cache` with the tags `catalog`, `banners`, `reviews` and `settings`, so writes must revalidate the matching tag (`fresh(...)` in `src/actions/admin.ts`). Admin writes also record an `audit()` entry.

**AI consultant** (`src/server/ai`). `consult()` streams NDJSON events through `/api/assistant`. It runs Claude with tools over the live catalogue (`tools.ts`), and falls back to the rule-based parser in `rules.ts` when there is no API key, the daily token budget is spent, or the call fails. The rules also answer delivery questions (`infoReply`), refusals such as "şirin olmasın" (`notAccords`) and follow-ups such as "daha ucuz". Their patterns run on `fold()`ed text, where Cyrillic "й" comes out as "i". Both paths produce the same result blocks, so changes to filters or output need to work in both. `searchRelaxed` drops filters step by step when nothing matches and reports which ones.

**Optional integrations.** Anthropic, Azure Speech, Epoint, SMTP and Supabase Storage are each switched on by environment variables, and the app must keep working without them.

**Uploads** go through `storeImage` in `src/server/storage.ts`, which re-encodes every file to WebP. They land in `storage/uploads`, served by `src/app/media/[name]`, or in Supabase Storage when it is configured.

**Home page bottle.** `src/lib/photo-turn.ts` turns the bottle of `hero-editorial.jpg` in WebGL and moves its shadow with it. The numbers in it, `hero-plate.jpg` and the rectangle in `hero-bottle.tsx` were fitted to that one photo, so replacing the photo means refitting all of them.

**Static copy for GitHub Pages** (https://aysunone.github.io/Claude/). Pages serves the repository root, so the committed `site/`, `index.html`, `404.html` and `.nojekyll` are the live demo. They are generated: never edit them by hand, change the app or `scripts/static-site` and rebuild. Storefront changes do not reach the demo until then.
- To rebuild, with the database running: `npm run build`, start the server with `SITE_URL=https://aysunone.github.io npx next start -p 3002 -H localhost`, then run `npx tsx --conditions=react-server --env-file-if-exists=.env scripts/static-site/build.ts`. It deletes and rewrites `site/`.
- `build.ts` fetches every storefront page in all three languages and rewrites the HTML with regular expressions tied to the current markup (product cards, pager, language switch, home page assistant section), so changing that markup can break the export. React is stripped; `client.ts` is bundled to `site/site.js` and reimplements the interactive parts over `data.json`.
- Account, admin and assistant pages are left out. Pictures are not copied: pages point at `/Claude/public/art`, so `public/art` must stay committed.

**Styling.** Colour tokens in `src/app/globals.css` use `light-dark()` and are exposed as Tailwind colours, so prefer `bg-surface`, `text-muted` and the like over `dark:` variants. Shared classes such as `btn`, `btn-line`, `field` and `wrap` are defined there too.

