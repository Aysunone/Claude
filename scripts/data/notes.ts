/** slug: az | ru | en | swatch */
const raw = `
bergamot|berqamot|бергамот|bergamot|#c9c24a
lemon|limon|лимон|lemon|#e9d84f
grapefruit|qreypfrut|грейпфрут|grapefruit|#e8926a
mandarin|mandarin|мандарин|mandarin|#ec9a3c
orange|portağal|апельсин|orange|#e8872d
blood-orange|qırmızı portağal|красный апельсин|blood orange|#c8472c
neroli|neroli|нероли|neroli|#efe3b4
orange-blossom|portağal çiçəyi|цветок апельсина|orange blossom|#f3ead0
pineapple|ananas|ананас|pineapple|#e3c14c
apple|alma|яблоко|apple|#9dbb55
pear|armud|груша|pear|#c3c873
peach|şaftalı|персик|peach|#f0b088
blackcurrant|qara qarağat|чёрная смородина|blackcurrant|#4a2a48
raspberry|moruq|малина|raspberry|#b8345a
cherry|albalı|вишня|cherry|#7d1428
plum|gavalı|слива|plum|#5b2c4e
lychee|liçi|личи|lychee|#eebdbd
coconut|kokos|кокос|coconut|#f1e9da
almond|badam|миндаль|almond|#cfa677
marine|dəniz notları|морские ноты|marine notes|#5d9db5
mint|nanə|мята|mint|#7dbd9a
lavender|lavanda|лаванда|lavender|#9485bb
sage|adaçayı|шалфей|sage|#93a182
geranium|ətirşah|герань|geranium|#c0668a
rosemary|rozmarin|розмарин|rosemary|#6f8a6c
basil|reyhan|базилик|basil|#5f8a4a
black-pepper|qara istiot|чёрный перец|black pepper|#3a3330
pink-pepper|çəhrayı istiot|розовый перец|pink pepper|#d77a78
sichuan-pepper|siçuan istiotu|сычуаньский перец|Sichuan pepper|#8f3d33
cardamom|hil|кардамон|cardamom|#a5a874
cinnamon|darçın|корица|cinnamon|#9a5328
saffron|zəfəran|шафран|saffron|#c9501c
nutmeg|muskat qozu|мускатный орех|nutmeg|#8d6340
ginger|zəncəfil|имбирь|ginger|#d5ad66
rose|qızılgül|роза|rose|#c23b5a
jasmine|jasmin|жасмин|jasmine|#f4efd9
tuberose|tuberoza|тубероза|tuberose|#f3e6dc
iris|iris|ирис|iris|#8f86b8
violet|bənövşə|фиалка|violet|#6d5196
peony|pion|пион|peony|#eba6b6
magnolia|maqnoliya|магнолия|magnolia|#f1d9da
gardenia|qardeniya|гардения|gardenia|#f5efdf
ylang|ilanq-ilanq|иланг-иланг|ylang-ylang|#e4cd63
orchid|orxideya|орхидея|orchid|#7a3f70
honeysuckle|doqquzdon|жимолость|honeysuckle|#f0d79a
heliotrope|heliotrop|гелиотроп|heliotrope|#9d7fb5
truffle|trüfel|трюфель|truffle|#3b2b22
coffee|qəhvə|кофе|coffee|#4a2c1c
cacao|kakao|какао|cacao|#5a3320
caramel|karamel|карамель|caramel|#bf7a34
honey|bal|мёд|honey|#dda02f
praline|pralin|пралине|praline|#a56f42
vanilla|vanil|ваниль|vanilla|#ead3a0
tonka|tonka paxlası|бобы тонка|tonka bean|#7b5334
tobacco|tütün|табак|tobacco|#70481f
rum|rom|ром|rum|#8a4a1d
leather|dəri|кожа|leather|#5a3526
suede|zamşa|замша|suede|#a9845f
oud|ud ağacı|уд|oud|#3c2418
sandalwood|səndəl ağacı|сандал|sandalwood|#c39a6b
cedar|sidr|кедр|cedar|#a1693d
vetiver|vetiver|ветивер|vetiver|#7d7a4c
patchouli|paçuli|пачули|patchouli|#55452f
oakmoss|palıd mamırı|дубовый мох|oakmoss|#5d6844
guaiac|qvayak ağacı|гваяк|guaiac wood|#75513a
birch|tozağacı|берёза|birch|#b9ab95
incense|kündür|ладан|incense|#8b8177
amber|ənbər|амбра|amber|#cf8a2e
ambroxan|ambroksan|амброксан|ambroxan|#bfae91
musk|müşk|мускус|musk|#e4dcd0
white-musk|ağ müşk|белый мускус|white musk|#f3efe8
benzoin|benzoy|бензоин|benzoin|#b0713a
labdanum|labdanum|лабданум|labdanum|#6d4420
myrrh|mirra|мирра|myrrh|#7f4a2a`;
export const NOTES = raw.trim().split("\n").map((l) => { const [slug, az, ru, en, color] = l.split("|") as [string, string, string, string, string]; return { slug, name: { az, ru, en }, color }; });
