// DEMO CATALOGUE. Fragrance names and note lists follow commonly published descriptions and have not
// been checked against the houses. Prices, stock, longevity, projection and artwork are illustrative.
export const COUNTRIES = { fr: ["Fransa", "Франция", "France"], it: ["İtaliya", "Италия", "Italy"], us: ["ABŞ", "США", "USA"], uk: ["Böyük Britaniya", "Великобритания", "United Kingdom"], es: ["İspaniya", "Испания", "Spain"], ae: ["BƏƏ", "ОАЭ", "UAE"], om: ["Oman", "Оман", "Oman"], tr: ["Türkiyə", "Турция", "Türkiye"], nl: ["Niderland", "Нидерланды", "Netherlands"], jp: ["Yaponiya", "Япония", "Japan"], se: ["İsveç", "Швеция", "Sweden"] } as const;
const brandRaw = `
Dior|fr|1|Диор
Tom Ford|us|1|Том Форд
Yves Saint Laurent|fr|1|Ив Сен Лоран YSL
Gucci|it|1|Гуччи
Versace|it|1|Версаче
Armani|it|1|Армани Giorgio Armani
Prada|it|0|Прада
Valentino|it|0|Валентино
Givenchy|fr|0|Живанши
Jean Paul Gaultier|fr|0|Жан Поль Готье
Carolina Herrera|us|0|Каролина Эррера
Burberry|uk|0|Бёрберри Барберри
Montale|fr|0|Монталь
Mancera|fr|0|Мансера
Xerjoff|it|1|Ксерджофф
Maison Francis Kurkdjian|fr|1|Мезон Франсис Куркджан MFK
Creed|uk|1|Крид
Amouage|om|1|Амуаж
Lattafa|ae|1|Латтафа
Armaf|ae|0|Армаф
Afnan|ae|0|Афнан
Rasasi|ae|0|Расаси
Nishane|tr|0|Нишане
Parfums de Marly|fr|0|Парфюм де Марли
Byredo|fr|0|Байредо
Lancôme|fr|0|Ланком`;
export const slugify = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const BRANDS = brandRaw.trim().split("\n").map((l) => { const [name, cc, featured, aliases] = l.split("|") as [string, keyof typeof COUNTRIES, string, string]; const [az, ru, en] = COUNTRIES[cc]; return { name, slug: slugify(name), country: { az, ru, en }, featured: featured === "1", aliases }; });

const F = { d: "dark", f: "fresh", l: "floral", w: "woody", o: "oriental", g: "gourmand" } as const, G = { m: "men", w: "women", u: "unisex" } as const;
const A = { f: "fresh", s: "sweet", p: "spicy", w: "woody", l: "floral", o: "oriental" } as const, S = { p: "spring", s: "summer", a: "autumn", w: "winter" } as const;
const O = { d: "daily", o: "office", e: "evening", t: "date", g: "gift", s: "special" } as const, D = { d: "day", n: "night" } as const;
// brand | name | aliases | gender | family | accords | conc | longevity,projection | seasons | day/night | occasions | top | heart | base | size:price[:was]:stock ...
const raw = `
Dior|Sauvage|Саваж Соваж|m|f|fpw|edt|4,4|psaw|dn|doet|bergamot,black-pepper|lavender,sichuan-pepper,geranium|ambroxan,cedar,labdanum|60:189::14 100:249::20
Dior|Miss Dior Blooming Bouquet|Мисс Диор|w|l|lf|edt|3,2|ps|d|dog|mandarin,bergamot|peony,rose|white-musk|50:198::9 100:289:319:6
Dior|Hypnotic Poison|Гипнотик Пуазон|w|d|sop|edt|5,4|aw|n|ets|coconut,plum|jasmine,tuberose,almond|vanilla,sandalwood,musk|50:189::7 100:265::4
Dior|J'adore|Жадор|w|l|lf|edp|4,3|psa|dn|dogs|pear,mandarin,peach|jasmine,ylang,rose|musk,cedar|50:229::11 100:319::8
Tom Ford|Black Orchid|Блэк Орхид Черная орхидея|u|d|osw|edp|5,5|aw|n|ets|truffle,blackcurrant,bergamot|orchid,jasmine,ylang|patchouli,vanilla,incense,sandalwood|50:289::8 100:399:439:5
Tom Ford|Oud Wood|Уд Вуд|u|w|wpo|edp|4,3|aw|dn|oes|cardamom,sichuan-pepper|oud,sandalwood,vetiver|tonka,amber|50:459::5 100:639::3
Tom Ford|Tobacco Vanille|Табако Ваниль|u|g|sop|edp|5,5|aw|n|ets|tobacco,ginger|tonka,vanilla,cacao|benzoin,honey|50:459::4 100:639::0
Yves Saint Laurent|Black Opium|Блэк Опиум Черный опиум|w|g|slo|edp|5,4|aw|n|etg|pink-pepper,pear,orange-blossom|coffee,jasmine,almond|vanilla,patchouli,cedar|30:149::16 50:209::12 90:289:329:9
Yves Saint Laurent|Libre|Либре|w|l|lfs|edp|4,4|psaw|dn|doeg|lavender,mandarin,blackcurrant|jasmine,orange-blossom|vanilla,musk,cedar|30:155::10 50:219::12 90:299::7
Yves Saint Laurent|Y Eau de Parfum|Игрек|m|f|fw|edp|4,4|psa|dn|dot|apple,ginger,bergamot|sage,geranium|amber,cedar,tonka|60:205::9 100:269::11
Yves Saint Laurent|La Nuit de L'Homme|Ла Нюи де Л Ом|m|d|pwo|edt|3,3|aw|n|et|cardamom|lavender,cedar,bergamot|vetiver|60:179::8 100:239::6
Gucci|Bloom|Блум|w|l|l|edp|4,3|ps|d|dog|orange-blossom|jasmine,tuberose,honeysuckle|musk,sandalwood|50:205::10 100:285::7
Gucci|Guilty Pour Homme|Гилти|m|w|wpf|edt|3,3|psa|dn|do|lemon,lavender|orange-blossom,neroli|cedar,patchouli|50:165::9 90:215:245:8
Gucci|Flora Gorgeous Gardenia|Флора Гардения|w|l|lsf|edp|3,3|ps|d|dgt|pear,raspberry|gardenia,jasmine|patchouli,vanilla|50:215::8 100:295::5
Versace|Eros|Эрос|m|f|fso|edt|4,4|sapw|n|et|mint,apple,lemon|tonka,geranium,ambroxan|vanilla,vetiver,oakmoss,cedar|50:109::18 100:149:175:15
Versace|Bright Crystal|Брайт Кристал|w|l|lf|edt|3,2|ps|d|dog|raspberry,mandarin|peony,magnolia|musk,amber|30:79::20 50:109::14 90:145::12
Versace|Dylan Blue|Дилан Блю|m|f|fwp|edt|4,3|ps|dn|do|bergamot,grapefruit,marine|violet,patchouli,black-pepper|incense,musk,tonka|50:105::13 100:139::10
Armani|Acqua di Giò|Аква ди Джио|m|f|f|edt|3,3|ps|d|do|lemon,bergamot,neroli|marine,jasmine,rosemary|cedar,white-musk,patchouli|50:145::12 100:199::16
Armani|Sì|Си|w|l|lso|edp|4,3|psa|dn|doeg|blackcurrant,mandarin|rose,neroli|patchouli,vanilla,ambroxan|30:135::9 50:189::11 100:269::6
Armani|Stronger With You|Стронгер Виз Ю|m|g|spo|edt|4,4|aw|n|tge|cardamom,pink-pepper,violet|sage,cinnamon|vanilla,caramel,guaiac|50:149::10 100:205::9
Prada|Paradoxe|Парадокс|w|l|lo|edp|4,3|psa|dn|dog|neroli,pear,bergamot|jasmine,orange-blossom|amber,musk,vanilla|30:155::8 50:219::7 90:295::4
Prada|L'Homme|Л Ом Прада|m|f|fwl|edt|4,2|ps|d|od|neroli,black-pepper,cardamom|iris,violet,geranium|cedar,amber,patchouli|50:175::7 100:235::9
Valentino|Donna Born in Roma|Борн ин Рома|w|l|lsw|edp|4,4|psaw|dn|detg|blackcurrant,pink-pepper,bergamot|jasmine|vanilla,guaiac|30:149::9 50:209::10 100:289::6
Valentino|Uomo Born in Roma|Уомо Борн ин Рома|m|w|wfs|edt|4,3|psa|dn|dot|violet,marine|sage,ginger|vetiver,cedar|50:159::8 100:219::8
Givenchy|L'Interdit|Интердит|w|d|los|edp|4,4|aw|n|ets|pear,bergamot|tuberose,orange-blossom,jasmine|patchouli,vanilla,ambroxan,vetiver|35:145::7 50:189::9 80:255::5
Givenchy|Gentleman Réserve Privée|Джентльмен Резерв Приве|m|w|wso|edp|4,3|aw|n|eos|bergamot|iris|birch,benzoin,vetiver|60:189::6 100:255::5
Jean Paul Gaultier|Le Male|Ле Маль|m|o|sop|edt|4,4|aw|n|ted|mint,lavender,cardamom|cinnamon,orange-blossom|vanilla,tonka,sandalwood|75:135::13 125:179:199:10
Jean Paul Gaultier|Scandal|Скандал|w|g|slo|edp|4,4|aw|n|et|blood-orange,mandarin|honey,gardenia,jasmine|caramel,patchouli|50:155::8 80:209::7
Carolina Herrera|Good Girl|Гуд Гёрл|w|d|slo|edp|5,4|aw|n|etgs|almond,coffee|tuberose,jasmine|tonka,cacao,vanilla|30:145::12 50:199::9 80:265::8
Carolina Herrera|Bad Boy|Бэд Бой|m|d|pwo|edt|4,4|aw|n|et|black-pepper,bergamot|sage,cedar|tonka,cacao|50:149::7 100:209::9
Burberry|Her|Хёр|w|g|sfl|edp|4,3|psa|dn|dg|raspberry,cherry,blackcurrant|jasmine,violet|musk,amber,vanilla|30:125::11 50:175::9 100:245::6
Burberry|London for Men|Лондон|m|o|pwo|edt|4,3|aw|dn|eo|bergamot,lavender,cinnamon|leather|tobacco,oakmoss,guaiac|50:95::8 100:129::7
Montale|Black Aoud|Блэк Ауд|m|d|owl|edp|5,5|aw|n|es|mandarin|rose|oud,patchouli,musk,labdanum|50:175::6 100:245::5
Montale|Intense Café|Интенс Кафе|u|g|slo|edp|5,4|aw|dn|dte|rose|coffee|vanilla,amber,white-musk|50:175::8 100:245::7
Mancera|Cedrat Boise|Седрат Буаз|u|w|fwp|edp|5,4|psa|dn|dot|lemon,blackcurrant,bergamot|jasmine,patchouli|cedar,leather,sandalwood,oakmoss,vanilla|60:165::8 120:235::9
Mancera|Roses Vanille|Роз Ваниль|w|g|sl|edp|5,4|aw|dn|tge|lemon|rose|vanilla,cedar,white-musk|60:165::7 120:235::6
Xerjoff|Naxos|Наксос|u|o|spo|edp|5,4|aw|dn|ets|lavender,bergamot,lemon|cinnamon,honey,jasmine|tonka,vanilla,tobacco|50:369::3 100:519::3
Xerjoff|Erba Pura|Эрба Пура|u|f|fso|edp|5,5|ps|dn|dt|orange,lemon,bergamot|peach,pineapple|white-musk,amber,vanilla|50:339::4 100:469::4
Maison Francis Kurkdjian|Baccarat Rouge 540|Баккара Руж|u|o|osw|edp|5,5|aw|n|etsg|saffron,jasmine|ambroxan,amber|cedar,oakmoss|35:319::5 70:549::4
Maison Francis Kurkdjian|Gentle Fluidity Silver|Джентл Флюидити|u|f|fwp|edp|4,3|psa|d|od|nutmeg|black-pepper|musk,amber,vetiver|50:339::3 100:519::0
Creed|Aventus|Авентус|m|w|fwp|edp|5,4|psa|dn|doets|pineapple,bergamot,blackcurrant,apple|birch,patchouli,rose,jasmine|musk,oakmoss,ambroxan,vanilla|50:549::4 100:749::3
Creed|Silver Mountain Water|Сильвер Маунтин|u|f|f|edp|3,3|ps|d|do|bergamot,mandarin|blackcurrant|musk,sandalwood|50:529::3 100:719::2
Amouage|Interlude Man|Интерлюд|m|d|opw|edp|5,5|aw|n|es|bergamot,basil,black-pepper|amber,incense,labdanum|leather,oud,patchouli,sandalwood|100:689::3
Amouage|Reflection Man|Рефлекшн|m|l|lwf|edp|4,3|psa|dn|eso|rosemary,pink-pepper|neroli,jasmine,iris,ylang|sandalwood,cedar,vetiver,patchouli|100:669::2
Amouage|Guidance|Гайденс|w|o|slo|edp|5,5|aw|dn|ets|pear,almond,incense|osmanthus,rose,jasmine|sandalwood,amber,vanilla|100:699::3
Lattafa|Khamrah|Хамра Кхамра|u|g|spo|edp|5,5|aw|n|etg|cinnamon,nutmeg,bergamot|praline,tuberose|vanilla,tonka,benzoin,myrrh|100:69:85:24
Lattafa|Yara|Яра|w|g|slf|edp|4,3|psa|d|dgt|orchid,heliotrope,mandarin|caramel,orange|vanilla,musk,sandalwood|100:48::30
Lattafa|Asad|Асад|m|d|pos|edp|5,4|aw|n|et|black-pepper,pineapple,tobacco|coffee,patchouli,iris|vanilla,amber,labdanum,benzoin|100:52::26
Lattafa|Bade'e Al Oud Oud for Glory|Баде Аль Уд|u|d|owp|edp|5,5|aw|n|es|saffron,nutmeg,lavender|oud,patchouli|musk,oud|100:58::18
Lattafa|Ana Abiyedh Rouge|Ана Абьед Руж|u|o|osw|edp|4,4|psaw|dn|dg|pear,bergamot,black-pepper|almond,ambroxan|amber,white-musk,vetiver|60:42::22
Lattafa|Mayar|Маяр|w|l|lfs|edp|4,3|ps|d|dg|lychee,raspberry,violet|rose,peony,jasmine|musk,vanilla|100:46::19
Armaf|Club de Nuit Intense Man|Клуб де Нуи|m|w|wfp|edt|5,4|psa|dn|deo|lemon,pineapple,blackcurrant,apple|birch,jasmine,rose|musk,ambroxan,patchouli,vanilla|105:78::17
Armaf|Club de Nuit Woman|Клуб де Нуи женский|w|l|lfw|edp|4,3|psa|dn|dog|orange,bergamot,grapefruit|rose,jasmine,lychee|patchouli,vanilla,vetiver,musk|105:65::14
Afnan|9PM|9 ПМ Найн Пи Эм|m|o|sop|edp|5,4|aw|n|et|apple,cinnamon,lavender|orange-blossom|vanilla,tonka,amber,patchouli|100:62:74:21
Afnan|Supremacy Not Only Intense|Супремаси|m|w|wfo|extrait|5,4|psa|dn|oed|blackcurrant,bergamot,apple|oakmoss,patchouli,lavender|ambroxan,musk,saffron|150:98::9
Rasasi|Hawas|Хавас|m|f|fsp|edp|5,4|ps|dn|dt|apple,bergamot,lemon,cinnamon|marine,plum,orange-blossom,cardamom|ambroxan,musk,patchouli|100:89::16
Rasasi|La Yuqawam Femme|Ла Юкавам|w|d|olw|edp|5,4|aw|n|esg|saffron,raspberry|rose,jasmine,violet|leather,amber,oud|75:59::12
Nishane|Hacivat|Хадживат|u|w|wf|extrait|5,4|psa|dn|dos|pineapple,grapefruit,bergamot|cedar,patchouli,jasmine|oakmoss|50:349::4 100:499::3
Nishane|Ani|Ани|u|g|spo|extrait|5,4|aw|dn|dte|ginger,bergamot,pink-pepper|cardamom,rose,blackcurrant|vanilla,benzoin,cedar,musk,sandalwood|50:349::4 100:499::2
Parfums de Marly|Delina|Делина|w|l|lfs|edp|5,4|ps|dn|dgs|lychee,bergamot,nutmeg|rose,peony,vanilla|musk,cedar,vetiver,incense|30:299::4 75:489::4
Parfums de Marly|Layton|Лейтон|m|o|spf|edp|5,4|aw|dn|oet|apple,lavender,bergamot|geranium,violet,jasmine|vanilla,cardamom,sandalwood,black-pepper|75:419::4 125:549::3
Byredo|Gypsy Water|Джипси Уотер|u|w|wf|edp|3,2|psa|d|do|bergamot,lemon,black-pepper|incense,iris|amber,vanilla,sandalwood|50:345::3 100:499::3
Lancôme|La Vie Est Belle|Ла Ви Э Бель|w|g|sl|edp|5,4|aw|dn|dgte|blackcurrant,pear|iris,jasmine,orange-blossom|praline,vanilla,patchouli,tonka|30:139::13 50:195::11 100:275:299:8
Lancôme|Idôle|Идоль|w|l|lf|edp|3,3|ps|d|do|pear,bergamot|rose,jasmine|white-musk,vanilla,patchouli|25:119::9 50:185::8 75:235::6`;
const map = <T extends Record<string, string>>(m: T, s: string) => [...s].map((k) => { const v = m[k]; if (!v) throw new Error(`Bad code ${k}`); return v; });
type Variant = { sizeMl: number; price: number; compareAt: number | null; stock: number };
/** Reads the row format above. The last column is turned into sizes by the caller. */
export const parseRows = (rows: string, sizes: (v: string) => Variant[]) => rows.trim().split("\n").map((l, i) => {
  const p = l.split("|"); if (p.length !== 15) throw new Error(`Bad row: ${l}`);
  const [brand, name, aliases, g, f, a, conc, lp, s, d, o, t, h, b, v] = p as [string, string, string, string, string, string, string, string, string, string, string, string, string, string, string];
  const [longevity, projection] = lp.split(",").map(Number) as [number, number];
  return {
    i, brand: slugify(brand), slug: slugify(`${brand} ${name}`), name, aliases, gender: G[g as keyof typeof G], family: F[f as keyof typeof F], accords: map(A, a), concentration: conc as "edp", longevity, projection,
    seasons: map(S, s), dayparts: map(D, d), occasions: map(O, o), top: t.split(","), heart: h.split(","), base: b.split(","),
    variants: sizes(v),
  };
});
export const PRODUCTS = parseRows(raw.replaceAll("osmanthus,", ""), (v) => v.split(" ").map((x) => { const [ml, price, was, stock] = x.split(":"); return { sizeMl: +ml!, price: +price! * 100, compareAt: was ? +was * 100 : null, stock: +stock! }; }));
export const COLLECTIONS: { slug: string; art: string; world: string; title: T3; description: T3; pick: (p: P) => boolean }[] = [
  { slug: "after-dark", art: "col-oud-amber", world: "dark", title: { az: "Gecədən sonra", ru: "После заката", en: "After dark" }, description: { az: "Tünd çiçəklər, dəri, ud və kündür. Axşam geyiminin son detalı.", ru: "Тёмные цветы, кожа, уд и ладан. Последняя деталь вечернего образа.", en: "Dark florals, leather, oud and incense. The last thing you put on before the evening." }, pick: (p: P) => p.family === "dark" || (p.accords.includes("oriental") && p.longevity === 5 && p.dayparts.join() === "night") },
  { slug: "caspian-light", art: "col-floral-atelier", world: "fresh", title: { az: "Xəzər işığı", ru: "Свет Каспия", en: "Caspian light" }, description: { az: "Duzlu hava, sitrus və təmiz müşk. İsti günlər üçün yüngül ətirlər.", ru: "Солёный воздух, цитрусы и чистый мускус. Лёгкие ароматы для жарких дней.", en: "Salt air, citrus and clean musk. Light perfumes for hot days." }, pick: (p: P) => p.family === "fresh" || (p.accords[0] === "fresh" && p.seasons.includes("summer")) },
  { slug: "a-gift-in-bloom", art: "col-discovery-gifts", world: "floral", title: { az: "Çiçəkli hədiyyə", ru: "Подарок в цвету", en: "A gift in bloom" }, description: { az: "Hədiyyə üçün rahat seçilən çiçək ətirləri: qızılgül, pion və jasmin.", ru: "Цветочные ароматы, которые легко дарить: роза, пион и жасмин.", en: "Florals that are easy to give: rose, peony and jasmine." }, pick: (p: P) => p.occasions.includes("gift") && p.accords.includes("floral") },
  { slug: "under-50", art: "editorial-atelier", world: "oriental", title: { az: "50 manata qədər", ru: "До 50 манатов", en: "Under 50 manat" }, description: { az: "30, 50 və 100 ml: hər ölçüsü 50 manatı keçməyən ətirlər.", ru: "30, 50 и 100 мл: любой объём не дороже 50 манатов.", en: "30, 50 and 100 ml: every size at 50 manat or less." }, pick: (p: P) => p.variants.every((v) => v.price <= 5000) },
];
type T3 = { az: string; ru: string; en: string };
type P = (typeof PRODUCTS)[number];
