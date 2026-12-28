// THE SHOP'S OWN LIST, with the shop's prices. Loaded by scripts/import-list.ts.
// Notes follow commonly published descriptions. Longevity and projection are the shop's 1-5 estimates.
import { COUNTRIES, parseRows, slugify } from "./catalog";

/** Price groups in AZN for 30, 50 and 100 ml, as the shop sent them. */
const PRICES = { a: [45, 70, 130], b: [50, 80, 145], c: [35, 50, 90], d: [50, 70, 130], e: [45, 65, 120], f: [20, 30, 50] } as const;
const SIZES = [30, 50, 100] as const;

const brandRaw = `
Louis Vuitton|fr|1|Луи Виттон LV
Essential Parfums|fr|0|Эссеншл Парфюмс
Marc-Antoine Barrois|fr|0|Марк Антуан Барруа Marc Anthony
Escentric Molecules|uk|0|Эсцентрик Молекулс Molecules
Bvlgari|it|1|Булгари Bulgari
Sospiro|it|0|Соспиро
Bond No. 9|us|0|Бонд
Maison Crivelli|fr|0|Мезон Кривелли
Matiere Premiere|fr|0|Матьер Премьер
Nasomatto|nl|0|Насоматто
Roja|uk|0|Рожа Roja Dove
Vertus|fr|0|Вертус
Rabanne|fr|0|Рабан Paco Rabanne
Ricardo Veron|tr|0|Рикардо Верон
Kilian|fr|0|Килиан By Kilian
Shiseido|jp|0|Шисейдо
Orto Parisi|nl|0|Орто Паризи
Tiziana Terenzi|it|0|Тициана Терензи Tiziano Terenze
Hermès|fr|1|Гермес Эрмес
Ralph Lauren|us|0|Ральф Лорен Polo
Oriflame|se|0|Орифлейм
Azzaro|fr|0|Аззаро
Antonio Banderas|es|0|Антонио Бандерас
Rémy Latour|fr|0|Реми Латур
Dolce & Gabbana|it|0|Дольче Габбана DG
Dunhill|uk|0|Данхилл
Victoria's Secret|us|0|Виктория Сикрет
Lanvin|fr|0|Ланвин
Trussardi|it|0|Труссарди`;
export const LIST_BRANDS = brandRaw.trim().split("\n").map((l) => { const [name, cc, featured, aliases] = l.split("|") as [string, keyof typeof COUNTRIES, string, string]; const [az, ru, en] = COUNTRIES[cc]; return { name, slug: slugify(name), country: { az, ru, en }, featured: featured === "1", aliases }; });

/** slug | az | ru | en | swatch. Notes the demo catalogue did not have. */
const noteRaw = `
passionfruit|marakuya|маракуйя|passion fruit|#e0a030
lime|laym|лайм|lime|#a9c64a
yuzu|yuzu|юдзу|yuzu|#e6cf4a
petitgrain|petitqreyn|петитгрейн|petitgrain|#a3b06a
melon|yemiş|дыня|melon|#efc98a
cucumber|xiyar|огурец|cucumber|#a8c88a
strawberry|çiyələk|клубника|strawberry|#d9414e
pomegranate|nar|гранат|pomegranate|#a3243b
cranberry|mərcangilə|клюква|cranberry|#b02a3c
rhubarb|rəvənd|ревень|rhubarb|#d0727a
fruits|meyvə notları|фруктовые ноты|fruity notes|#e08a5a
hazelnut|fındıq|фундук|hazelnut|#9c6b3f
black-tea|qara çay|чёрный чай|black tea|#6b3d22
green-tea|yaşıl çay|зелёный чай|green tea|#9bb07a
osmanthus|osmantus|османтус|osmanthus|#e9b25a
lily-of-the-valley|inciçiçəyi|ландыш|lily of the valley|#e9efdf
freesia|freziya|фрезия|freesia|#e9d5e6
lilac|yasəmən|сирень|lilac|#b79ccf
linden|cökə çiçəyi|липовый цвет|linden blossom|#dfd98a
mimosa|mimoza|мимоза|mimosa|#efd05a
lotus|lotus|лотос|lotus|#e7bfd0
frangipani|plumeriya|франжипани|frangipani|#f5e3b8
immortelle|ölməzçiçək|бессмертник|immortelle|#d2a23c
floral-notes|çiçək notları|цветочные ноты|floral notes|#e3a9bd
coriander|keşniş|кориандр|coriander|#9aa05c
juniper|ardıc|можжевельник|juniper|#5f7a80
thyme|kəklikotu|тимьян|thyme|#7d8f5e
bay-leaf|dəfnə yarpağı|лавровый лист|bay leaf|#6f7d45
spices|ədviyyatlar|специи|spices|#a5532b
cannabis|kannabis notu|нота каннабиса|cannabis accord|#5d7a45
green-notes|yaşıl notlar|зелёные ноты|green notes|#86a55c
cognac|konyak|коньяк|cognac|#a85a22
oak|palıd|дуб|oak|#8a6238
pine|şam ağacı|сосна|pine|#4f6f52
cashmeran|kaşmir ağacı|кашемировое дерево|cashmere wood|#b99a80
woody-notes|odunsu notlar|древесные ноты|woody notes|#8f6a45
marshmallow|zefir|маршмеллоу|marshmallow|#f3dfe0`;
export const LIST_NOTES = noteRaw.trim().split("\n").map((l) => { const [slug, az, ru, en, color] = l.split("|") as [string, string, string, string, string]; return { slug, name: { az, ru, en }, color }; });

// brand | name | aliases | gender | family | accords | conc | longevity,projection | seasons | day/night | occasions | top | heart | base | price group
const raw = `
Creed|Aventus|Авентус|m|w|fwp|edp|5,4|psa|dn|doets|pineapple,bergamot,blackcurrant,apple|birch,patchouli,rose|musk,oakmoss,ambroxan,vanilla|a
Louis Vuitton|L'Immensité|Лиммансите Limmensite|m|f|fpw|edp|4,4|psa|dn|doe|grapefruit,ginger,bergamot|sage,geranium|ambroxan,amber,labdanum|a
Louis Vuitton|Afternoon Swim|Афтенун Свим|u|f|f|edp|3,3|ps|d|do|mandarin,orange,bergamot|ginger|ambroxan|a
Louis Vuitton|Imagination|Имаджинейшн Immagination|m|f|fpw|edp|4,4|ps|dn|dots|bergamot,orange,lemon|neroli,ginger,cinnamon|black-tea,ambroxan,guaiac,incense|a
Louis Vuitton|Stellar Times|Стеллар Таймс|u|o|osl|edp|5,4|aw|n|ets|orange-blossom|amber|woody-notes|a
Louis Vuitton|Ambre Levant|Амбр Леван Ambre Levante|u|o|opw|edp|5,4|aw|n|es|mandarin,cinnamon|incense|amber,oud,labdanum|a
Essential Parfums|Bois Impérial|Буа Империаль|u|w|wfp|edp|5,4|psa|dn|doe|grapefruit,basil,sichuan-pepper|vetiver|patchouli,ambroxan|a
Marc-Antoine Barrois|Ganymede|Ганимед|u|w|wpf|edp|5,4|psaw|dn|does|saffron,mandarin|osmanthus,immortelle,violet|suede,musk,cedar,patchouli|a
Marc-Antoine Barrois|Tilia|Тилия|u|l|lfw|edp|5,4|ps|dn|dog|linden,jasmine|orange-blossom,heliotrope,vetiver|ambroxan,woody-notes|a
Afnan|Tribute Blue|Трибьют Tribut|u|w|wpo|edp|4,4|psa|dn|doe|bergamot,nutmeg|amber,cashmeran|musk,vetiver,incense|a
Escentric Molecules|Molecule 02|Молекула 02 Molecules 2|u|w|wo|edt|4,3|psaw|dn|do|ambroxan|ambroxan|ambroxan|a
Xerjoff|More Than Words|Мор Зэн Вордс|u|d|ows|edp|5,5|aw|n|es|fruits|floral-notes,oud|amber,incense,labdanum,woody-notes|a
Xerjoff|Naxos|Наксос|u|o|spo|edp|5,4|aw|dn|ets|lavender,bergamot,lemon|cinnamon,honey,cashmeran,jasmine|tobacco,vanilla,tonka|a
Bvlgari|Eau Parfumée au Thé Noir|Те Нуар Ou The Noir|u|w|wpo|edc|3,2|aw|dn|doe|rose,bergamot|black-tea,magnolia,tobacco|oud,leather,patchouli|a
Sospiro|Erba Pura|Эрба Пура|u|f|fso|edp|5,5|ps|dn|dt|orange,bergamot,lemon|fruits|white-musk,amber,vanilla|a
Bond No. 9|Lafayette Street|Лафайет Стрит|u|w|wsf|edp|5,4|psaw|dn|det|bergamot,coriander,floral-notes|apple,ambroxan,vanilla|tonka,woody-notes,amber|a
Amouage|Guidance|Гайденс Amouge|w|o|slo|edp|5,5|aw|dn|ets|pear,hazelnut,incense|osmanthus,rose,saffron,jasmine|sandalwood,vanilla,amber,labdanum|a
Maison Crivelli|Oud Maracujá|Уд Маракуйя|u|d|ops|extrait|5,5|aw|n|ets|passionfruit,saffron,rose|oud,benzoin,patchouli|leather,amber,vanilla,labdanum|a
Parfums de Marly|Delina|Делина|w|l|lfs|edp|5,4|ps|dn|dgs|lychee,rhubarb,bergamot,nutmeg|rose,peony,musk,vanilla|cashmeran,incense,cedar,vetiver|a
Parfums de Marly|Valaya|Валая|w|l|lf|edp|4,4|ps|dn|dog|peach,bergamot,mandarin|orange-blossom,lily-of-the-valley,vetiver|musk,ambroxan,vanilla|a
Parfums de Marly|Layton|Лейтон|m|o|spf|edp|5,4|aw|dn|oet|apple,lavender,bergamot,mandarin|geranium,violet,jasmine|vanilla,cardamom,sandalwood,black-pepper|a
Yves Saint Laurent|Tuxedo|Такседо|u|w|wpo|edp|5,4|aw|n|eos|violet,coriander,bergamot|rose,black-pepper,lily-of-the-valley|patchouli,vanilla,amber|a
Matiere Premiere|Vanilla Powder|Ванилла Паудер Powder Vanil|u|g|swo|edp|5,4|aw|dn|dte|coconut,heliotrope|vanilla|white-musk,guaiac|a
Nasomatto|Black Afgano|Блэк Афгано|u|d|owp|extrait|5,5|aw|n|es|cannabis,green-notes,saffron|tobacco,coffee,woody-notes|oud,incense,amber,musk|a
Roja|Elysium Pour Homme|Элизиум Eliysium|m|f|fwp|edp|4,4|psa|dn|dos|grapefruit,lemon,bergamot,lime|vetiver,juniper,blackcurrant,apple|amber,leather,vanilla,benzoin|a
Bvlgari|Le Gemme Tygar|Тайгар Tyger Tiger|m|f|fpw|edp|5,4|psa|dn|does|grapefruit|ginger|ambroxan,musk,patchouli,vetiver|b
Bvlgari|Le Gemme Gyan|Гиан|m|w|wlp|edp|5,4|psa|dn|oes|bergamot,orange|jasmine,sichuan-pepper|patchouli,cedar,incense|b
Vertus|Sole Patchouli|Соле Пачули Vertus Patchouli|u|w|ws|edp|5,4|aw|dn|deo|green-notes,iris|patchouli,mimosa|patchouli,marshmallow|b
Bvlgari|Le Gemme Empyr|Эмпир|m|o|opw|edp|5,4|aw|n|oes|ginger|ginger|sandalwood,labdanum|b
Montale|Intense Café|Интенс Кафе|u|g|slo|edp|5,4|aw|dn|dte|floral-notes|coffee,rose|vanilla,amber,white-musk|c
Yves Saint Laurent|Libre|Либре|w|l|lfs|edp|4,4|psaw|dn|doeg|lavender,mandarin,blackcurrant,petitgrain|lavender,orange-blossom,jasmine|vanilla,musk,cedar,amber|c
Givenchy|Irresistible|Ирресистибл|w|l|lf|edp|4,3|ps|dn|dog|pear|rose,iris|musk,cedar|c
Givenchy|L'Interdit|Интердит|w|d|los|edp|4,4|aw|n|ets|pear,bergamot|tuberose,orange-blossom,jasmine|patchouli,vanilla,ambroxan,vetiver|c
Rabanne|Million Gold|Миллион Голд Millon|m|w|wpf|edp|4,4|aw|n|et|mandarin|spices|sandalwood,cedar|c
Tom Ford|Black Orchid|Блэк Орхид Черная орхидея|u|d|osw|edp|5,5|aw|n|ets|truffle,gardenia,blackcurrant,bergamot|orchid,lotus,spices|cacao,patchouli,vanilla,incense|c
Tom Ford|Lost Cherry|Лост Черри|u|g|slo|edp|4,4|aw|n|etg|almond,cherry|plum,rose,jasmine|vanilla,tonka,cinnamon,benzoin|c
Burberry|Her|Хёр|w|g|sfl|edp|4,3|psa|dn|dg|strawberry,raspberry,cherry,blackcurrant|violet,jasmine|musk,vanilla,cashmeran,amber|c
Burberry|Hero|Хиро|m|w|wpf|edt|4,3|psa|dn|do|bergamot|juniper,black-pepper|cedar|c
Lattafa|Teriaq Intense|Терьяк Интенс|u|o|spo|edp|5,5|aw|n|ets|bergamot,saffron|plum,cinnamon|tonka,amber,benzoin|c
Ricardo Veron|Ricardo Veron|Рикардо Верон|m|f|fw|edp|3,3|ps|d|do|bergamot,lemon,grapefruit|lavender,geranium|white-musk,woody-notes|c
Kilian|Angels' Share|Энджелс Шер Angel Shair|u|g|spo|edp|5,4|aw|n|etgs|cognac|cinnamon,tonka,oak|vanilla,praline,sandalwood,almond|c
Armani|Stronger With You Intensely|Стронгер Виз Ю Интенс|m|g|spo|edp|5,4|aw|n|tge|pink-pepper,juniper,violet|caramel,cinnamon,lavender,sage|vanilla,amber,tonka,suede|c
Armani|My Way|Май Вэй|w|l|lsf|edp|4,3|psa|dn|dog|orange-blossom,bergamot|tuberose,jasmine|vanilla,white-musk,cedar|c
Armani|Power of You|Пауэр оф Ю|w|l|lsf|edp|4,4|psa|dn|dtg|passionfruit,orange,lemon|frangipani|vanilla,benzoin,labdanum|c
Shiseido|Ginza|Гинза|w|l|lwf|edp|4,3|psa|dn|dog|pomegranate,pink-pepper|orchid,freesia,magnolia,jasmine|sandalwood,patchouli|c
Tom Ford|Tobacco Vanille|Табако Ваниль|u|g|sop|edp|5,5|aw|n|ets|tobacco,spices|vanilla,cacao,tonka|fruits,woody-notes|c
Orto Parisi|Megamare|Мегамаре Orta Paris|u|f|fw|extrait|5,5|psa|dn|de|bergamot,lemon|marine|musk,ambroxan,cedar|d
Tiziana Terenzi|Gumin|Гумин|u|f|fwl|extrait|5,5|psa|dn|de|mandarin,orange,pineapple,bergamot|amber,violet,jasmine,rose|musk,sandalwood,birch,oud|e
Tiziana Terenzi|Andromeda|Андромеда|u|o|sol|extrait|5,4|psaw|dn|etg|ylang,jasmine,bergamot|peach,heliotrope,violet,rose|cashmeran,amber,vanilla,tonka|e
Tiziana Terenzi|Kirkè|Кирке|u|g|sfo|extrait|5,5|psaw|dn|dets|passionfruit,peach,pear,raspberry|lily-of-the-valley|musk,sandalwood,vanilla,patchouli|e
Hermès|Terre d'Hermès|Терр Д Эрмес|m|w|wfp|edt|4,3|psa|dn|do|orange,grapefruit|black-pepper,geranium|vetiver,cedar,patchouli,benzoin|f
Ralph Lauren|Polo Blue|Поло Блю|m|f|f|edt|3,3|ps|d|do|cucumber,melon,mandarin|basil,sage,geranium|suede,woody-notes,musk|f
Oriflame|Eclat Sport|Эклат Спорт|m|w|wpf|edt|3,3|psa|d|do|pink-pepper,bergamot,mandarin|spices|patchouli,tonka,cedar,musk|f
Azzaro|Chrome|Хром Xrom|m|f|fw|edt|3,3|ps|d|do|lemon,rosemary,bergamot,neroli|jasmine,oakmoss,coriander|musk,cedar,sandalwood,tonka|f
Antonio Banderas|Blue Seduction|Блю Седакшн|m|f|fp|edt|2,2|ps|d|do|melon,bergamot,mint,blackcurrant|marine,apple,cardamom,nutmeg|woody-notes,amber|f
Armani|Acqua di Giò|Аква ди Джио Agua|m|f|f|edt|3,3|ps|d|do|lemon,bergamot,neroli|marine,jasmine,rosemary|cedar,white-musk,patchouli|f
Carolina Herrera|212 VIP Men|212 ВИП Мен|m|o|pow|edt|4,4|aw|n|et|passionfruit,lime,black-pepper,ginger|mint,spices|amber,leather,woody-notes|f
Rémy Latour|Cigar|Сигар Sigar|m|w|wps|edt|4,3|aw|dn|de|plum,pineapple,bergamot,pear|bay-leaf,geranium,jasmine|tobacco,patchouli,sandalwood,cedar|f
Dolce & Gabbana|The One for Men|Зе Уан|m|o|opw|edt|3,3|aw|n|eto|grapefruit,coriander,basil|ginger,cardamom,orange-blossom|amber,tobacco,cedar|f
Dunhill|Desire|Дизайр Dunhil|m|o|sow|edt|4,3|aw|n|et|apple,lemon,bergamot,orange-blossom|rose,patchouli|vanilla,musk,labdanum|f
Victoria's Secret|Bombshell|Бомбшелл Bombshel|w|l|lf|edp|3,3|ps|d|dg|passionfruit|peony,orchid|pine|f
Armani|Sì|Си|w|l|lso|edp|4,3|psa|dn|doeg|blackcurrant|rose,freesia|vanilla,patchouli,ambroxan|f
Lancôme|La Vie Est Belle|Ла Ви Э Бель|w|g|sl|edp|5,4|aw|dn|dgte|blackcurrant,pear|iris,jasmine,orange-blossom|praline,vanilla,patchouli,tonka|f
Givenchy|Ange ou Démon Le Secret|Анж у Демон Angel Demon|w|l|lf|edp|4,3|psa|dn|dog|green-tea,cranberry,lemon|peony,jasmine|woody-notes,patchouli|f
Lanvin|Éclat d'Arpège|Эклат Арпеж|w|l|lf|edp|4,3|ps|d|dog|lilac,petitgrain|green-tea,peach,peony,osmanthus|musk,cedar,amber|f
Lanvin|Marry Me!|Мэрри Ми|w|l|lf|edp|3,3|ps|d|dg|orange,peach,freesia|jasmine,magnolia,rose|musk,cedar,amber|f
Trussardi|Donna|Донна|w|l|lfs|edp|4,3|psa|dn|dog|yuzu,lemon,fruits|jasmine,orange-blossom,lotus|vanilla,sandalwood,patchouli,cedar|f`;
export const LIST = parseRows(raw, (group) => {
  const prices = PRICES[group as keyof typeof PRICES]; if (!prices) throw new Error(`Bad price group ${group}`);
  // The shop sent no stock figures, so every size starts as available.
  return SIZES.map((sizeMl, i) => ({ sizeMl, price: prices[i]! * 100, compareAt: null, stock: 100 }));
});
/** Home page row: the best known perfumes of the list. */
export const TOP8 = ["creed-aventus", "yves-saint-laurent-libre", "tom-ford-black-orchid", "lancome-la-vie-est-belle", "armani-acqua-di-gio", "parfums-de-marly-delina", "louis-vuitton-imagination", "tom-ford-tobacco-vanille"];
