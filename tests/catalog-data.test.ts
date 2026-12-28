import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { BRANDS, PRODUCTS } from "../scripts/data/catalog";
import { NOTES } from "../scripts/data/notes";
import { LIST, LIST_BRANDS, LIST_NOTES, TOP8 } from "../scripts/data/shop-list";
import { BLOCKED_BRANDS } from "../src/lib/constants";

test("demo catalogue is internally consistent and contains no Chanel", () => {
  const notes = new Set(NOTES.map((n) => n.slug)), brands = new Set(BRANDS.map((b) => b.slug));
  for (const p of PRODUCTS) {
    for (const n of [...p.top, ...p.heart, ...p.base]) assert(notes.has(n), `${p.slug}: unknown note ${n}`);
    assert(brands.has(p.brand), `unknown brand ${p.brand}`);
    for (const v of p.variants) assert(v.price > 0 && v.stock >= 0 && (!v.compareAt || v.compareAt > v.price), p.slug);
  }
  assert.equal(new Set(PRODUCTS.map((p) => p.slug)).size, PRODUCTS.length);
  assert(!/chanel|шанель/i.test(JSON.stringify([BRANDS, PRODUCTS])));
});

test("the shop's list uses known notes and brands, has a picture for each perfume, and no blocked brand", () => {
  const notes = new Set([...NOTES, ...LIST_NOTES].map((n) => n.slug)), brands = new Set([...BRANDS, ...LIST_BRANDS].map((b) => b.slug));
  for (const p of LIST) {
    for (const n of [...p.top, ...p.heart, ...p.base]) assert(notes.has(n), `${p.slug}: unknown note ${n}`);
    assert(brands.has(p.brand) && !BLOCKED_BRANDS.includes(p.brand), p.brand);
    assert.deepEqual(p.variants.map((v) => v.sizeMl), [30, 50, 100]);
    assert(existsSync(`public/art/scenes/${p.slug}.webp`), p.slug);
  }
  assert.equal(new Set(LIST.map((p) => p.slug)).size, LIST.length);
  assert(TOP8.every((s) => LIST.some((p) => p.slug === s)));
});
