import assert from "node:assert/strict";
import { test } from "node:test";
import { nameQuery, parseWish } from "@/server/ai/rules";
import { fold, slugify } from "@/lib/text";
const brands = [{ slug: "tom-ford", name: "Tom Ford", aliases: "Том Форд" }, { slug: "dior", name: "Dior", aliases: "Диор" }];
const f = (t: string, prev = {}) => parseWish(t, brands, prev).filters;

test("the brief's own example is understood", () => {
  const r = parseWish("Salam, mən ətir almaq istəyirəm, amma qərarsızam. İş yoldaşım üçün qadın ətri axtarıram. Tünd, ağır ətirləri sevir. Büdcəm 30-60 AZN arasındadır.", brands);
  assert.deepEqual(r.filters.gender, ["women", "unisex"]); assert.deepEqual([r.filters.priceMin, r.filters.priceMax], [30, 60]);
  assert(r.filters.family?.includes("dark") && r.filters.family.includes("oriental")); assert.equal(r.isGift, true); assert.equal(r.filters.brands, undefined);
});
test("same wish in Russian, English and unaccented Azerbaijani", () => {
  for (const t of ["Ищу женский аромат, тёмный и тяжёлый, от 30 до 60 манат", "A dark, heavy perfume for a woman, 30 to 60 AZN", "salam men qadin ucun tund etir axtariram 30-60 azn"]) {
    const r = f(t); assert.deepEqual(r.gender, ["women", "unisex"], t); assert.deepEqual([r.priceMin, r.priceMax], [30, 60], t); assert(r.family?.includes("dark"), t);
  }
});
test("budget forms", () => {
  assert.equal(f("60 AZN-ə qədər").priceMax, 60); assert.equal(f("до 80 манат").priceMax, 80); assert.equal(f("under 100").priceMax, 100); assert.equal(f("100 AZN-dən yuxarı").priceMin, 100); assert.equal(f("от 200").priceMin, 200); assert.equal(f("50 manat").priceMax, 50);
});
test("ordinary words are not mistaken for a recipient", () => { assert.equal(f("mən hər gün üçün təravətli ətir istəyirəm").gender, undefined); assert.deepEqual(f("a fresh scent for men").gender, ["men", "unisex"]); assert.deepEqual(f("something for her").gender, ["women", "unisex"]); });
test("brands and follow-ups", () => {
  assert.deepEqual(f("Том Форд").brands, ["tom-ford"]);
  const first = f("qadın üçün şirin ətir"), next = f("50 AZN-ə qədər", first); assert.deepEqual(next.gender, ["women", "unisex"]); assert.equal(next.priceMax, 50);
  assert.equal(f("kişi üçün", { ...first, priceMax: 50 }).priceMax, undefined);
});
test("refusals, cheaper and longer lasting refine the last wish", () => {
  const first = f("qadın üçün şirin ətir");
  for (const t of ["Şirin olmasın", "Не сладкий", "Not sweet"]) { const r = f(t, first); assert.deepEqual(r.notAccords, ["sweet"], t); assert.equal(r.accords, undefined, t); assert.deepEqual(r.gender, ["women", "unisex"], t); }
  for (const t of ["Daha ucuz", "Подешевле", "Cheaper"]) { const r = parseWish(t, brands, first); assert.equal(r.sort, "price_asc", t); assert.deepEqual(r.filters.accords, ["sweet"], t); }
  for (const t of ["Daha qalıcı", "Более стойкий", "Longer lasting"]) { assert.equal(f(t, first).longevityMin, 4, t); assert.equal(f(t, { longevityMin: 4 }).longevityMin, 5, t); }
});
test("delivery questions and perfume names", () => {
  for (const t of ["Çatdırılma necədir?", "Как работает доставка?", "How does delivery work?"]) { const r = parseWish(t, brands); assert(r.info && !r.understood, t); }
  assert.equal(nameQuery("Salam, Aventus var?"), "aventus");
  for (const t of ["Aventus-a oxşar, amma ucuz", "Похоже на Aventus, но дешевле", "Similar to Aventus but cheaper"]) { const r = parseWish(t, brands); assert(r.alike && r.sort === "price_asc", t); assert.equal(nameQuery(t), "aventus", t); } assert.equal(f("udlu ətir").q, "oud");
});
test("folding joins alphabets", () => { assert.equal(fold("ДИОР"), fold("Dior")); assert.equal(fold("DİOR"), "dior"); assert.equal(slugify("Əlvida, Gecə!"), "elvida-gece"); });
