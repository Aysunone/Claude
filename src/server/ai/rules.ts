// Built-in consultant. Reads budget, recipient, mood and occasion from Azerbaijani, Russian or English
// text with plain rules. Used when no AI key is set, the daily limit is spent, or the provider fails.
import type { Locale } from "@/lib/constants";
import { formatMoney } from "@/lib/money";
import { fold } from "@/lib/text";
import type { Card, Filters, Sort } from "../catalog";

type Rule = [RegExp, (f: Filters) => void];
const add = <T,>(a: T[] | undefined, ...v: T[]) => [...new Set([...(a ?? []), ...v])];
// Patterns run on folded text: "qadın" is "qadin", "женщина" is "jenscina" and so on.
// Folding also turns Azerbaijani "mən" (I) and "hər" (every) into "men" and "her", so those two English
// words only count inside a phrase such as "for men".
const rules: Rule[] = [
  [/\b(qadin\w*|xanim\w*|qiz\w*|ana(ma|m|si)?|bacim?|sevgilim|jen\w+|devus\w+|mam\w+|podrug\w+|womens?|woman|for her|she|female|wife|girlfriend|mother|mom|sister)\b/, (f) => { f.gender = add(f.gender, "women", "unisex"); }],
  [/\b(kisi\w*|oglan\w*|ata(ma|m)?|qardas\w*|er(im|ime)|muj\w+|paren\w+|pap[aeyu]|brat\w*|mens|for (?:young |older )?men|men (?:perfume|fragrance|scent|cologne)\w*|man|him|male|husband|boyfriend|father|dad|brother)\b/, (f) => { f.gender = add(f.gender, "men", "unisex"); }],
  [/\b(uniseks\w*|unisex)\b/, (f) => { f.gender = ["unisex"]; }],
  [/\b(tund\w*|agir\w*|sirli\w*|qaranliq|temn\w+|tyaj\w+|zagadoc\w+|dark|heavy|intense|mysterious)\b/, (f) => { f.family = add(f.family, "dark", "oriental", "gourmand"); f.longevityMin = 4; }],
  [/\b(guclu\w*|qalici\w*|uzunomurlu|silni\w+|sto[iy]k\w+|nasiscen\w+|strong|lasting|longlasting)\b/, (f) => { f.longevityMin = 4; }],
  [/\b(teze\w*|serin\w*|yungul\w*|temiz\w*|svej\w+|legk\w+|cist\w+|fresh|light|clean|citrus|sitrus\w*|tsitrus\w*)\b/, (f) => { f.accords = add(f.accords, "fresh"); }],
  [/\b(sirin\w*|sladk\w+|sweet|vanil\w*)\b/, (f) => { f.accords = add(f.accords, "sweet"); }],
  [/\b(edviy\w*|istiot\w*|pryan\w+|ostr\w+|spicy|spice)\b/, (f) => { f.accords = add(f.accords, "spicy"); }],
  [/\b(odunsu\w*|agac\w*|drevesn\w+|woody|wood)\b/, (f) => { f.accords = add(f.accords, "woody"); }],
  [/\b(cicek\w*|gul|qizilgul|tsvet\w+|floral|flower\w*|rose)\b/, (f) => { f.accords = add(f.accords, "floral"); }],
  [/\b(serq\w*|vostoc\w+|oriental|eastern)\b/, (f) => { f.accords = add(f.accords, "oriental"); }],
  [/\b(yay\w*|let(o|om|a|niy|nie)|summer)\b/, (f) => { f.season = add(f.season, "summer"); }],
  [/\b(qis(da|in|i|liq)?|zim\w+|winter)\b/, (f) => { f.season = add(f.season, "winter"); }],
  [/\b(yaz(da|in|liq)?|vesn\w+|spring)\b/, (f) => { f.season = add(f.season, "spring"); }],
  [/\b(payiz\w*|osen\w*|autumn|fall)\b/, (f) => { f.season = add(f.season, "autumn"); }],
  [/\b(ofis\w*|ise getmek|rabot[aeuy]|office)\b/, (f) => { f.occasion = add(f.occasion, "office"); }],
  [/\b(gorus\w*|romantik\w*|svidan\w+|date|romantic)\b/, (f) => { f.occasion = add(f.occasion, "date"); }],
  [/\b(axsam\w*|gece\w*|vecer\w*|noc\w*|evening|night|party)\b/, (f) => { f.daypart = add(f.daypart, "night"); }],
  [/\b(gundelik\w*|her gun|povsednev\w+|kajd\w+ den|daily|everyday)\b/, (f) => { f.occasion = add(f.occasion, "daily"); }],
  [/\b(endirim\w*|aksiya\w*|skidk\w+|sale|discount\w*|offers?)\b/, (f) => { f.onSale = true; }],
];
/** Characters that can be refused, as in "şirin olmasın", "не сладкий" or "not sweet". */
const refusable = { sweet: "sirin\\w*|sladk\\w+|sweet\\w*|vanil\\w*", fresh: "teze\\w*|teravetli\\w*|svej\\w+|fresh|sitrus\\w*|citrus\\w*|tsitrus\\w*", spicy: "edviy\\w*|pryan\\w+|ostr\\w+|spicy", woody: "odunsu\\w*|drevesn\\w+|woody", floral: "cicek\\w*|tsvet\\w+|floral|flower\\w*", oriental: "serq\\w*|vostoc\\w+|oriental" } as const;
const refusals = Object.entries(refusable).map(([k, w]) => [k as keyof typeof refusable, new RegExp(`\\b(?:${w})(?: \\w+)? (?:olmasin|olmayan|sevmir\\w*|istemir\\w*|deyil)\\b|\\b(?:ne|bez|not|no|without|isn t|less)(?: (?:too|very|so|ocen|slisk\\w+|tako[iy]|takie))? (?:${w})\\b`, "g")] as const);
const CHEAPER = /\b(ucuz\w*|munasib qiymet\w*|desev\w+|podesev\w+|nedorog\w+|cheap\w*|affordable|less expensive)\b/, LONGER = /\b(daha (?:cox )?(?:qalici|davamli)\w*|bolee sto[iy]k\w+|sto[iy]c\w+|longer lasting|last longer)\b/;
const INFO = /\b(catdir\w*|metro\w*|kuryer\w*|poct\w*|nece sifaris|sifaris (?:nece|ver|et)\w*|odenis\w*|unvan\w*|elaqe\w*|telefon\w*|nomre\w*|dostav\w+|kurer\w*|zakazat|oformit\w*|oplat\w+|adres\w*|kontakt\w*|deliver\w*|shipping|courier|how (?:do i|to) order|payment|pay|address|contact|phone)\b/;
const ALIKE = /\b(oxsar\w*|benzer\w*|kimi|poxoj\w+|pohoj\w+|vrode|similar|like|alternative)\b/;
const THANKS = /\b(tesekkur\w*|sag ?ol\w*|cox sag|spasibo|blagodar\w+|thanks|thank you)\b/;
/** Notes people ask for by name. They are looked up in the catalogue text. */
const noteWords: [RegExp, string][] = [[/\b(ud|oud|udlu)\b/, "oud"], [/\b(tutun\w*|tabac\w*|tabak\w*|tobacco)\b/, "tobacco"], [/\b(qehve\w*|kofe\w*|coffee)\b/, "coffee"], [/\b(deri|koj[aieu]\w*|leather)\b/, "leather"], [/\b(albali\w*|visn\w+|cherry)\b/, "cherry"], [/\b(yasemen\w*|jasmin\w*|jasmine)\b/, "jasmine"]];
/** What is left of a message once small talk is taken out: a perfume's name, if the customer typed one. */
export const nameQuery = (text: string) => fold(text).split(" ").filter((w) => w.length > 1 && !/^(salam|men|mene|bu|var|varmi|yoxdur|nece|necedir|necenedir|nedir|ne|qiymet\w*|haqqinda|etir\w*|etri\w*|parfum\w*|duxi|lazimdir|isteyir\w*|axtarir\w*|zehmet|olmasa|kimi|oxsar\w*|benzer\w*|ucun|ve|ile|est|li|u|vas|skolko|stoit|tsena|poxoj\w+|pohoj\w+|vrode|na|kak|no|amma|lakin|daha|but|alternative|ucuz\w*|desev\w+|podesev\w+|cheap\w*|a|aromat\w*|privet|zdravstvu[iy]te|do|you|have|is|the|how|much|price|of|like|similar|to|perfume\w*|scent|hello|hi)$/.test(w)).slice(0, 5).join(" ");
export function parseWish(text: string, brands: { slug: string; name: string; aliases: string }[], prev: Filters = {}): { filters: Filters; understood: boolean; isGift: boolean; sort?: Sort; info: boolean; thanks: boolean; alike: boolean } {
  const whole = ` ${fold(text)} `, f: Filters = {};
  let t = whole;
  // What is refused is taken out first, so "not sweet" is not read as "sweet".
  for (const [k, re] of refusals) t = t.replace(re, () => { f.notAccords = add(f.notAccords, k); return " "; });
  for (const [re, fn] of rules) if (re.test(t)) fn(f);
  if (f.gender && f.gender.includes("men") && f.gender.includes("women")) delete f.gender;
  // Budget, on lightly normalised text so ranges and separators survive.
  const raw = text.toLowerCase().replace(/(\d)[\s.](?=\d{3}\b)/g, "$1"), cur = "(?:azn|manat\\p{L}*|₼|ман\\p{L}*|м\\.)";
  const range = raw.match(new RegExp(`(\\d{1,5})\\s*(?:azn|₼)?\\s*(?:-|–|—|to|do|до|və|and|ilə|и)\\s*(\\d{1,5})(?!\\s*(?:ml|мл))`, "u"));
  const max = raw.match(new RegExp(`(?:до|under|below|up to|max\\p{L}*|не дороже|не больше|ən çox)\\s*(\\d{1,5})`, "u")) ?? raw.match(new RegExp(`(\\d{1,5})\\s*${cur}?\\s*(?:-?\\p{L}{0,3}\\s+)?(?:qədər|qeder|az|aşağı|max)(?!\\p{L})`, "u"));
  const min = raw.match(/(?:от|from|over|above|дороже|more than|ən azı)\s*(\d{1,5})/u) ?? raw.match(/(\d{1,5})\s*(?:azn|manat\p{L}*|₼)?\s*(?:-?\p{L}{0,3}\s+)?(?:çox|yuxarı|artıq)(?!\p{L})/u);
  const single = raw.match(new RegExp(`(\\d{1,5})\\s*${cur}`, "u"));
  if (range && +range[1]! < +range[2]! && +range[2]! >= 10) { f.priceMin = +range[1]!; f.priceMax = +range[2]!; }
  else if (max) f.priceMax = +max[1]!;
  else if (min) f.priceMin = +min[1]!;
  else if (single) f.priceMax = +single[1]!;
  const b = brands.filter((x) => [x.name, ...x.aliases.split(" ")].some((n) => { const w = fold(n); return w.length >= 3 && t.includes(` ${w}`) && !["parfum", "maison", "mezon", "van", "jan"].includes(w); }));
  if (b.length) f.brands = b.map((x) => x.slug);
  const note = noteWords.find(([re]) => re.test(t)); if (note && !b.length) f.q = note[1];
  if (LONGER.test(t)) f.longevityMin = Math.min(5, Math.max(4, (prev.longevityMin ?? 3) + 1));
  const cheaper = CHEAPER.test(t);
  const isGift = /\b(hediyye\w*|podar\w+|gift|present|is yoldas\w*|kolleg\w+|colleague)\b/.test(t), understood = cheaper || Object.keys(f).length > 0;
  // A short follow-up such as "cheaper than 50" refines the previous wish; a new recipient starts over.
  const keep = understood && !f.gender ? prev : {};
  const filters: Filters = { ...keep, ...f, inStock: true };
  if (f.accords && keep.notAccords) filters.notAccords = keep.notAccords.filter((a) => !f.accords!.includes(a));
  if (f.notAccords && keep.accords) filters.accords = keep.accords.filter((a) => !f.notAccords!.includes(a));
  for (const k of ["accords", "notAccords"] as const) if (!filters[k]?.length) delete filters[k];
  return { filters, understood, isGift, sort: cheaper ? "price_asc" : undefined, info: INFO.test(whole), thanks: THANKS.test(whole), alike: ALIKE.test(whole) };
}
const T = {
  hello: { az: "Kimin üçün seçirik, hansı qoxuları sevir və büdcəniz nə qədərdir? Məsələn: “Qadın üçün, şirin və qalıcı, 60 AZN-ə qədər”.", ru: "Для кого выбираем, какие ароматы нравятся и какой бюджет? Например: «Для женщины, сладкий и стойкий, до 60 AZN».", en: "Who is it for, which scents do they like, and what is your budget? For example: “For a woman, sweet and long-lasting, under 60 AZN”." },
  found: { az: (n: number) => `Kataloqda istəyinizə uyğun ${n} ətir var. Hər birinin yanında niyə uyğun gəldiyini yazmışam.`, ru: (n: number) => `Нашлось подходящих ароматов: ${n}. Рядом с каждым указано, почему он подходит.`, en: (n: number) => `I found ${n} ${n === 1 ? "perfume" : "perfumes"} that fit. Each one says why it matches.` },
  gift: { az: " Hədiyyə üçün daha çox bəyənilən, sakit qoxu istəyirsinizsə, yazın.", ru: " Если для подарка нужен более спокойный, универсальный аромат, напишите.", en: " If you would like something softer and safer for a gift, tell me." },
  relaxed: { az: (n: number) => `Bütün şərtlərə tam uyğun ətir tapılmadı. Bəzi şərtləri yumşaldanda ${n} yaxın seçim var:`, ru: (n: number) => `Точного совпадения по всем условиям нет. Если смягчить часть условий, есть близкие варианты: ${n}.`, en: (n: number) => `Nothing matches every wish exactly. Loosening some of them gives ${n} close ${n === 1 ? "option" : "options"}:` },
  best: { az: (n: string, x: number, p: string) => ` Mən ${n} ilə başlayardım: qalıcılığı 5-dən ${x}, qiyməti ${p}-dən.`, ru: (n: string, x: number, p: string) => ` Я бы начал с ${n}: стойкость ${x} из 5, цена от ${p}.`, en: (n: string, x: number, p: string) => ` I would start with ${n}: longevity ${x} out of 5, from ${p}.` },
  thanks: { az: "Buyurun! Başqa ətir axtarsanız, yazın.", ru: "Пожалуйста! Если понадобится другой аромат, пишите.", en: "You are welcome! Write any time you need another perfume." },
  order: { az: "Ətirin yanındakı “Sifariş et” düyməsini basın və ölçünü seçin. WhatsApp hazır mesajla açılacaq, çatdırılma və ödənişi orada dəqiqləşdiririk.", ru: "Нажмите «Заказать» у аромата и выберите объём. WhatsApp откроется с готовым сообщением, доставку и оплату уточним там.", en: "Press “Order” next to a perfume and choose the size. WhatsApp opens with the message ready, and we settle delivery and payment there." },
  freeFrom: { az: (p: string) => `${p}-dən yuxarı pulsuz`, ru: (p: string) => `бесплатно от ${p}`, en: (p: string) => `free from ${p}` },
  none: { az: "Hazırda stokda uyğun ətir yoxdur. Büdcəni və ya qoxu növünü dəyişsək, yenidən baxaram.", ru: "Сейчас в наличии нет подходящих ароматов. Измените бюджет или тип аромата, и я посмотрю снова.", en: "Nothing suitable is in stock right now. Change the budget or the style and I will look again." },
} as const;
type Info = { delivery: { name: string; eta: string; fee: string; free_from: string | null }[]; contact: { whatsapp: string | null } };
export const thanksReply = (l: Locale) => T.thanks[l];
/** Delivery, ordering and contact, from the shop's settings. */
export const infoReply = (l: Locale, s: Info) => [T.order[l], ...s.delivery.map((d) => `${d.name}: ${d.fee}${d.eta ? `, ${d.eta}` : ""}${d.free_from ? ` (${T.freeFrom[l](d.free_from)})` : ""}`), s.contact.whatsapp ? `WhatsApp: ${s.contact.whatsapp}` : ""].filter(Boolean).join("\n");
/** "Like X": the same family for the same wearer, without X itself; cheaper than X when asked. */
export const alikeFilters = (c: Card, cheaper: boolean): Filters => ({ notId: c.id, family: [c.family], gender: c.gender === "unisex" ? undefined : [c.gender as "men", "unisex"], priceMax: cheaper ? c.price / 100 - 1 : undefined, inStock: true });
export function reply(l: Locale, r: { total: number; relaxed: string[]; items?: Card[] } | null, isGift: boolean) {
  if (!r) return T.hello[l];
  if (!r.total) return T.none[l];
  const top = r.items?.[0], best = top ? T.best[l](`${top.brand} ${top.name}`, top.longevity, formatMoney(top.price, l)) : "";
  return r.relaxed.length ? T.relaxed[l](r.total).replace(/:$/, ".") + best : T.found[l](r.total) + best + (isGift ? T.gift[l] : "");
}
