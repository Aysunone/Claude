const map: Record<string, string> = {
  ə: "e", ı: "i", ø: "o", ß: "ss",
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "j", з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "c", ш: "s", щ: "s", ъ: "", ы: "i", ь: "", э: "e", ю: "yu", я: "ya",
};
/** Folds Azerbaijani, Russian and accented Latin to one plain alphabet so "Диор", "dior" and "DİOR" match. */
export const fold = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[əıøßа-яё]/g, (c) => map[c] ?? c).replace(/['’`]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
export const slugify = (s: string) => fold(s).replaceAll(" ", "-").slice(0, 90);
/** Escapes LIKE wildcards in user input. */
export const likeEscape = (s: string) => s.replace(/[\\%_]/g, "\\$&");
