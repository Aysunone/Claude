import type { Facet } from "../../src/lib/scent";
/** slug | facets, strongest first | az | ru | en. Written for this shop. */
const raw = `
bergamot|citrus,freshSpicy|Parlaq, bir az acı sitrus. Ətirə ilk saniyədə təravət verir və tez uçur.|Яркий, чуть горьковатый цитрус. Даёт свежесть с первой секунды и быстро улетает.|A bright, slightly bitter citrus. It lifts the first seconds of a perfume and fades quickly.
lemon|citrus|Turş, təmiz və enerjili. Təzə kəsilmiş limon qabığını xatırladır.|Кислый, чистый и бодрый. Напоминает только что срезанную цедру.|Sharp, clean and lively, like freshly cut peel.
grapefruit|citrus,fruity|Şirəli və acıtəhər sitrus. Ətrə idmansayağı təravət qatır.|Сочный цитрус с горчинкой. Придаёт спортивную свежесть.|A juicy citrus with a bitter edge that feels sporty and fresh.
mandarin|citrus,sweet|Limondan yumşaq və şirin sitrus. Açılışı mehriban və günəşli edir.|Мягче и слаще лимона. Делает начало тёплым и солнечным.|Softer and sweeter than lemon, it makes the opening warm and sunny.
orange|citrus,sweet|Şirin, şirəli və tanış qoxu. Ətrə sevincli ovqat verir.|Сладкий, сочный, знакомый запах. Добавляет радостное настроение.|Sweet, juicy and familiar, with a cheerful mood.
blood-orange|citrus,fruity|Adi portağaldan tünd, moruğa çalan sitrus.|Темнее обычного апельсина, с ягодным оттенком.|Deeper than ordinary orange, with a berry-like tint.
neroli|whiteFloral,citrus|Acı portağal çiçəyindən buxarla alınan yağ. Təmiz, yaşıl və işıqlıdır.|Масло цветов горького апельсина, полученное паром. Чистое, зелёное, светлое.|Oil steam-distilled from bitter orange blossom: clean, green and luminous.
orange-blossom|whiteFloral,sweet|Ballı ağ çiçək. Həm təmizlik, həm də incə cazibə hissi yaradır.|Медовый белый цветок. Одновременно чистый и чувственный.|A honeyed white flower, clean and sensual at once.
pineapple|fruity,sweet|Turşməzə tropik meyvə. Müasir kişi ətirlərində tez-tez açılışda gəlir.|Кисло-сладкий тропический фрукт. Часто открывает современные мужские ароматы.|A tangy tropical fruit, common in the opening of modern masculine perfumes.
apple|fruity,green|Xırtıldayan, sulu və təzə. Ətri yüngül və gənc göstərir.|Хрустящее, сочное и свежее. Делает аромат лёгким и молодым.|Crisp, watery and fresh. It keeps a perfume light and youthful.
pear|fruity,sweet|Zərif, sulu və bir az şirin. Çiçəklərin yanında yumşaq səslənir.|Нежная, водянистая, чуть сладкая. Мягко звучит рядом с цветами.|Delicate, watery and lightly sweet. It sits softly beside flowers.
peach|fruity,sweet|Məxməri, yetişmiş meyvə. Dəridə isti və yumşaq hiss yaradır.|Бархатистый спелый фрукт. Создаёт тёплое, мягкое ощущение на коже.|A velvety ripe fruit that feels warm and soft on skin.
blackcurrant|fruity,green|Turş giləmeyvə ilə yaşıl yarpağın qarışığı. Açılışa xarakter verir.|Кислая ягода с зеленью листа. Придаёт началу характер.|A tart berry with a green, leafy side that gives the opening character.
raspberry|fruity,sweet|Şirəli və parlaq giləmeyvə. Qızılgüllə çox yaraşır.|Сочная яркая ягода. Прекрасно сочетается с розой.|A juicy, vivid berry that pairs beautifully with rose.
cherry|fruity,sweet|Tünd, bir az badama çalan meyvə. Likör kimi zəngin ola bilir.|Тёмный фрукт с миндальным оттенком, порой насыщенный, как ликёр.|A dark fruit with an almond hint, sometimes as rich as liqueur.
plum|fruity,sweet|Tünd və mürəbbəyə bənzər meyvə. Şərq ətirlərinə dərinlik qatır.|Тёмный фрукт, похожий на варенье. Добавляет глубину восточным ароматам.|A dark, jammy fruit that deepens oriental perfumes.
lychee|fruity,rose|Sulu, şəffaf və qızılgülə çalan tropik meyvə.|Сочный прозрачный тропический фрукт с розовым оттенком.|A watery, translucent tropical fruit with a rosy side.
coconut|sweet,fruity|Südlü və qaymaqlı. Yay, dəniz və günəş kremi təəssüratı yaradır.|Молочный и сливочный. Напоминает о лете, море и креме для загара.|Milky and creamy, bringing to mind summer, sea and sun cream.
almond|sweet,powdery|Marsipana bənzər, bir az acı şirinlik. Ətri yumşaq və rahat edir.|Марципановая сладость с горчинкой. Делает аромат мягким и уютным.|A marzipan sweetness with a bitter edge, soft and comforting.
marine|marine,freshSpicy|Duzlu hava və su təəssüratı. Təbiətdən alınmır, laboratoriyada yaradılır.|Впечатление солёного воздуха и воды. Создаётся в лаборатории, а не добывается из природы.|An impression of salt air and water, created in the laboratory rather than extracted.
mint|aromatic,green|Soyuq və iti təravət. Ətrin əvvəlinə sərin nəfəs qatır.|Холодная острая свежесть. Добавляет прохладу в начало аромата.|A cold, sharp freshness that cools the opening.
lavender|aromatic,floral|Otlu, təmiz və sakitləşdirici. Klassik kişi ətirlərinin dayağıdır.|Травянистая, чистая, успокаивающая. Опора классических мужских ароматов.|Herbal, clean and calming. A pillar of classic masculine perfumery.
sage|aromatic,green|Quru, otlu və bir az duzlu. Ətrə təbii sakitlik verir.|Сухой, травяной, слегка солоноватый. Придаёт природное спокойствие.|Dry, herbal and faintly salty, with a natural calm.
geranium|rose,green|Qızılgülə bənzəyir, amma daha yaşıl və nanəlidir.|Похожа на розу, но зеленее и с мятным оттенком.|Close to rose, but greener and slightly minty.
rosemary|aromatic,green|İynəyarpaqlı ot qoxusu. Təmiz və oyadıcıdır.|Травяной запах с хвойным оттенком. Чистый и бодрящий.|A herb with a pine-like side, clean and awakening.
basil|aromatic,green|Yaşıl, ədviyyatlı və təzə. Bostandan yenicə dərilmiş reyhan kimi.|Зелёный, пряный и свежий, как только что сорванный с грядки.|Green, spicy and fresh, as if just picked.
black-pepper|freshSpicy,woody|Quru və iti. Ətrə qığılcım və hərəkət verir.|Сухой и острый. Даёт аромату искру и движение.|Dry and sharp. It gives a perfume spark and movement.
pink-pepper|freshSpicy,rose|Yumşaq, parlaq və bir az meyvəli ədviyyat. Çiçəkləri canlandırır.|Мягкая, яркая, чуть фруктовая пряность. Оживляет цветы.|A soft, bright, slightly fruity spice that enlivens flowers.
sichuan-pepper|freshSpicy,citrus|Sitrusa çalan, dildə karıxma hissini xatırladan ədviyyat.|Пряность с цитрусовым оттенком и лёгким покалыванием.|A citrusy spice with a tingling feel.
cardamom|freshSpicy,aromatic|Sərin və ətirli ədviyyat. Çaya atılan hil kimi tanış və zərif.|Прохладная ароматная пряность, знакомая по чаю.|A cool, fragrant spice, familiar from tea.
cinnamon|warmSpicy,sweet|İsti, şirin və ədviyyatlı. Soyuq havada xüsusilə gözəl açılır.|Тёплая, сладкая и пряная. Особенно хороша в холод.|Warm, sweet and spicy. It shines in cold weather.
saffron|warmSpicy,leather|Quru, dəriyə çalan və qiymətli ədviyyat. Ud və qızılgüllə klassik üçlük yaradır.|Сухая драгоценная пряность с кожаным оттенком. С удом и розой образует классическое трио.|A dry, precious spice with a leathery side. With oud and rose it forms a classic trio.
nutmeg|warmSpicy,woody|İsti, odunsu və bir az tozlu ədviyyat.|Тёплая, древесная, чуть пыльная пряность.|A warm, woody, slightly dusty spice.
ginger|freshSpicy,citrus|Həm sərin, həm yandırıcı. Limona yaxın təravəti var.|Одновременно свежий и жгучий, близок к лимону.|Fresh and fiery at once, with a lemony brightness.
rose|rose,floral|Ətirçiliyin əsas çiçəyi. Təzə və şehli də, tünd və ballı da ola bilir.|Главный цветок парфюмерии. Бывает свежей и росистой или тёмной и медовой.|Perfumery's central flower. It can be fresh and dewy, or dark and honeyed.
jasmine|whiteFloral,floral|Zəngin, isti ağ çiçək. Ətrə həcm və cazibə verir.|Богатый тёплый белый цветок. Придаёт объём и чувственность.|A rich, warm white flower that adds volume and sensuality.
tuberose|whiteFloral,sweet|Qaymaqlı, güclü və gecə açılan çiçək. Uzaqdan hiss olunur.|Сливочный, мощный ночной цветок. Слышен издалека.|A creamy, powerful night-blooming flower that carries far.
iris|powdery,floral|Çiçəyindən yox, kökündən alınır. Pudralı, sərin və zərifdir.|Получают из корня, а не из цветка. Пудровый, прохладный, изысканный.|Taken from the root, not the flower. Powdery, cool and refined.
violet|powdery,floral|Pudralı və bir az şirin çiçək. Köhnə kosmetika qutusunu xatırladır.|Пудровый, чуть сладкий цветок. Напоминает старинную пудреницу.|A powdery, lightly sweet flower, like a vintage make-up box.
peony|floral,rose|Yüngül, sulu və təzə. Qızılgülün daha havadar bacısı kimidir.|Лёгкий, водянистый, свежий. Более воздушная сестра розы.|Light, watery and fresh, like an airier sister of rose.
magnolia|floral,citrus|Limonlu təravəti olan qaymaqlı çiçək.|Сливочный цветок с лимонной свежестью.|A creamy flower with a lemony freshness.
gardenia|whiteFloral,green|Dolğun, südlü ağ çiçək. Adətən başqa qoxulardan qurulur, çünki yağını almaq çətindir.|Плотный молочный белый цветок. Обычно его воссоздают, так как масло трудно получить.|A full, milky white flower, usually recreated because its oil is hard to extract.
ylang|whiteFloral,sweet|Tropik sarı çiçək. Banan və kremə çalan isti şirinliyi var.|Тропический жёлтый цветок с тёплой сладостью банана и крема.|A tropical yellow flower with a warm, banana-and-cream sweetness.
orchid|floral,vanilla|Tünd, vanilə çalan çiçək təəssüratı. Ətrə sirli hava verir.|Впечатление тёмного цветка с ванильным оттенком. Добавляет таинственность.|An impression of a dark flower with a vanilla tint, adding mystery.
honeysuckle|floral,sweet|Ballı, yaz axşamını xatırladan yumşaq çiçək.|Медовый мягкий цветок, напоминает летний вечер.|A honeyed, gentle flower that recalls a summer evening.
heliotrope|powdery,vanilla|Badam, vanil və pudra arasında yumşaq çiçək.|Мягкий цветок между миндалём, ванилью и пудрой.|A soft flower between almond, vanilla and powder.
truffle|earthy,sweet|Torpaq və göbələk qoxulu, qeyri-adi dərin not.|Необычная глубокая нота земли и грибов.|An unusual, deep note of earth and mushroom.
coffee|coffee,sweet|Qovrulmuş, acı və isti. Vanillə birlikdə axşam ovqatı yaradır.|Обжаренный, горький и тёплый. С ванилью создаёт вечернее настроение.|Roasted, bitter and warm. With vanilla it sets an evening mood.
cacao|coffee,sweet|Quru və tünd şokolad tozu. Şirinliyi acılıqla tarazlayır.|Сухой порошок тёмного шоколада. Уравновешивает сладость горечью.|Dry dark chocolate powder that balances sweetness with bitterness.
caramel|sweet,vanilla|Yanmış şəkər və kərə yağı. Açıq-aşkar iştahaçandır.|Жжёный сахар и масло. Откровенно аппетитная нота.|Burnt sugar and butter, openly mouth-watering.
honey|sweet,floral|Qalın, isti və çiçəkli şirinlik. Tütünlə çox yaxşı uyuşur.|Густая тёплая цветочная сладость. Отлично сочетается с табаком.|A thick, warm, flowery sweetness that suits tobacco well.
praline|sweet,vanilla|Qovrulmuş fındıq və karamel. Rahat, desert ovqatlı not.|Жареный орех с карамелью. Уютная десертная нота.|Roasted nuts and caramel, a cosy dessert note.
vanilla|vanilla,sweet|İsti, şirin və sakitləşdirici. Bazada uzun qalır və kəskin notları yumşaldır.|Тёплая, сладкая, успокаивающая. Долго держится в базе и смягчает резкие ноты.|Warm, sweet and calming. It lingers in the base and rounds off sharp notes.
tonka|vanilla,warmSpicy|Vanil, badam və quru otun qarışığını xatırladan paxla.|Бобы с запахом ванили, миндаля и сухого сена.|A bean that smells of vanilla, almond and dry hay.
tobacco|tobacco,sweet|Siqaret tüstüsü deyil, ballı quru yarpaq qoxusu. İsti və dərindir.|Не дым, а медовый сухой лист. Тёплый и глубокий.|Not smoke but honeyed dry leaf, warm and deep.
rum|sweet,warmSpicy|Tünd şəkər və ədviyyatlı isti içki təəssüratı.|Впечатление тёмного сахара и пряного тёплого напитка.|An impression of dark sugar and a warm spiced drink.
leather|leather,woody|Yeni dəri gödəkçə və ya yəhər kimi. Quru, tüstülü və iradəlidir.|Как новая куртка или седло. Сухая, дымная, волевая.|Like a new jacket or saddle: dry, smoky and assertive.
suede|leather,powdery|Dərinin yumşaq, məxməri halı.|Мягкая, бархатистая версия кожи.|The soft, velvety side of leather.
oud|oud,balsamic|Aquilaria ağacı kiflə yoluxanda yaranan qiymətli qatran. Tünd, tüstülü və çox qalıcıdır.|Драгоценная смола, которая образуется в дереве аквилария при заражении грибком. Тёмный, дымный, очень стойкий.|A precious resin formed when the aquilaria tree is infected by a mould. Dark, smoky and very long-lasting.
sandalwood|woody,musky|Südlü, yumşaq və hamar odun. Dəriyə yaxın, isti iz buraxır.|Молочная, мягкая, гладкая древесина. Оставляет тёплый след у кожи.|A milky, soft, smooth wood that leaves a warm trail close to the skin.
cedar|woody|Quru və təmiz odun. Yenicə yonulmuş karandaşı xatırladır.|Сухая чистая древесина. Напоминает только что заточенный карандаш.|A dry, clean wood, like a freshly sharpened pencil.
vetiver|woody,earthy|Tropik otun kökü. Torpaqlı, tüstülü və sərindir.|Корень тропической травы. Землистый, дымный и прохладный.|The root of a tropical grass: earthy, smoky and cool.
patchouli|earthy,woody|Nəm torpaq və tünd odun. Ətri dərinləşdirir və uzun saxlayır.|Влажная земля и тёмное дерево. Углубляет аромат и продлевает его.|Damp earth and dark wood. It deepens a perfume and helps it last.
oakmoss|earthy,green|Meşə döşəməsi, nəm və yaşıl. Klassik şipr ətirlərinin əsasıdır.|Лесная подстилка, влажная и зелёная. Основа классических шипров.|Forest floor, damp and green. The base of classic chypre perfumes.
guaiac|woody,balsamic|Tüstülü, bir az şirin odun. Sakit tonqal kimi.|Дымное, чуть сладкое дерево, как тихий костёр.|A smoky, slightly sweet wood, like a quiet campfire.
birch|woody,leather|Tüstülü və qatranlı. Ətrə dəri təəssüratı verir.|Дымная и дегтярная. Создаёт впечатление кожи.|Smoky and tarry, giving an impression of leather.
incense|balsamic,woody|Yandırılan qatranın sərin tüstüsü. Sakit və təntənəlidir.|Прохладный дым горящей смолы. Спокойный и торжественный.|The cool smoke of burning resin, calm and solemn.
amber|amber,vanilla|Tək bir maddə deyil, vanil və qatranlardan qurulan isti akkord. Dəridə qızılı istilik verir.|Не одно вещество, а тёплый аккорд из ванили и смол. Золотистое тепло на коже.|Not one material but a warm blend of vanilla and resins, golden on the skin.
ambroxan|amber,musky|Boz ənbəri əvəz edən müasir molekul. Təmiz, duzlu-isti və çox qalıcıdır.|Современная молекула, замена серой амбры. Чистая, солоновато-тёплая, очень стойкая.|A modern molecule that stands in for ambergris: clean, salty-warm and very long-lasting.
musk|musky,powdery|İsti dəri və təmiz parça hissi. Ətri yumşaldır və saatlarla saxlayır. Bu gün demək olar həmişə sintetikdir.|Ощущение тёплой кожи и чистой ткани. Смягчает аромат и держит его часами. Сегодня почти всегда синтетический.|The feel of warm skin and clean fabric. It softens a perfume and holds it for hours. Today it is almost always synthetic.
white-musk|musky,powdery|Müşkün ən təmiz halı: yeni yuyulmuş ağ köynək kimi. Heyvani çaları yoxdur.|Самый чистый мускус: как свежевыстиранная белая рубашка. Без животного оттенка.|The cleanest musk, like a freshly washed white shirt, with no animal side.
benzoin|balsamic,vanilla|Vanilə çalan şirin qatran. Bazaya yumşaq istilik verir.|Сладкая смола с ванильным оттенком. Даёт базе мягкое тепло.|A sweet resin with a vanilla tint that gives the base a soft warmth.
labdanum|amber,balsamic|Aralıq dənizi kolunun qatranı. Qalın, isti və dəriyə çalandır.|Смола средиземноморского кустарника. Густая, тёплая, с кожаным оттенком.|The resin of a Mediterranean shrub: thick, warm and slightly leathery.
myrrh|balsamic,warmSpicy|Qədim qatran. Acı-şirin, dərman otlarına yaxın və dərindir.|Древняя смола. Горько-сладкая, чуть лекарственная, глубокая.|An ancient resin, bittersweet, slightly medicinal and deep.`;
export const NOTE_DETAILS = Object.fromEntries(raw.trim().split("\n").map((l) => { const [slug, facets, az, ru, en] = l.split("|") as [string, string, string, string, string]; return [slug, { facets: facets.split(",") as Facet[], description: { az, ru, en } }]; }));

/** Launch year and perfumers as commonly published, not verified by the houses. Uncertain ones are left out. */
const origin = `
dior-sauvage|2015|François Demachy
dior-hypnotic-poison|1998|Annick Menardo
dior-jadore|1999|Calice Becker
tom-ford-black-orchid|2006|
tom-ford-oud-wood|2007|Richard Herpin
tom-ford-tobacco-vanille|2007|Olivier Gillotin
yves-saint-laurent-black-opium|2014|Nathalie Lorson, Marie Salamagne, Olivier Cresp, Honorine Blanc
yves-saint-laurent-libre|2019|Anne Flipo, Carlos Benaïm
yves-saint-laurent-y-eau-de-parfum|2018|Dominique Ropion
yves-saint-laurent-la-nuit-de-lhomme|2009|Anne Flipo, Pierre Wargnye, Dominique Ropion
gucci-bloom|2017|Alberto Morillas
gucci-guilty-pour-homme|2011|Jacques Huclier
versace-eros|2012|Aurélien Guichard
versace-bright-crystal|2006|Alberto Morillas
versace-dylan-blue|2016|Alberto Morillas
armani-acqua-di-gio|1996|Alberto Morillas
armani-si|2013|Christine Nagel
prada-paradoxe|2022|
prada-lhomme|2016|Daniela Andrier
givenchy-linterdit|2018|Dominique Ropion, Anne Flipo, Fanny Bal
jean-paul-gaultier-le-male|1995|Francis Kurkdjian
carolina-herrera-good-girl|2016|Louise Turner
burberry-her|2018|Francis Kurkdjian
maison-francis-kurkdjian-baccarat-rouge-540|2015|Francis Kurkdjian
creed-aventus|2010|
amouage-interlude-man|2012|Pierre Negrin
nishane-hacivat|2017|Jorge Lee
parfums-de-marly-delina|2017|Quentin Bisch
byredo-gypsy-water|2008|Jérôme Epinette
lancome-la-vie-est-belle|2012|Olivier Polge, Dominique Ropion, Anne Flipo`;
export const ORIGIN = Object.fromEntries(origin.trim().split("\n").map((l) => { const [slug, year, perfumer] = l.split("|") as [string, string, string]; return [slug, { launchYear: Number(year), perfumer }]; }));
