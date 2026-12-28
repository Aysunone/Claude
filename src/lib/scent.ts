/** Fine-grained scent characters. A note's first facet also picks its picture. */
export const FACETS = ["citrus", "fruity", "green", "aromatic", "marine", "floral", "whiteFloral", "rose", "powdery", "freshSpicy", "warmSpicy", "sweet", "vanilla", "coffee", "tobacco", "leather", "woody", "oud", "earthy", "amber", "balsamic", "musky"] as const;
export type Facet = (typeof FACETS)[number];
export const FACET_COLOR: Record<Facet, string> = {
  citrus: "#e3c83c", fruity: "#d9614c", green: "#6f9a52", aromatic: "#7d9a8c", marine: "#5d9db5", floral: "#dd8fae", whiteFloral: "#e6d9b0", rose: "#c23b5a", powdery: "#b9a7c9", freshSpicy: "#93a748", warmSpicy: "#b4532a",
  sweet: "#d9824f", vanilla: "#e2c17c", coffee: "#5a3524", tobacco: "#8a5f2c", leather: "#6b3f2c", woody: "#a1693d", oud: "#46291b", earthy: "#6d6a4a", amber: "#cf8a2e", balsamic: "#8f5a35", musky: "#c9b9a6",
};
type NoteFacets = Record<string, { facets: string[] } | undefined>;
/** Main accords, strongest first, as a share of the strongest one. Worked out from the listed notes: middle and base notes last longer, so they count for more. */
export function mainAccords(p: { topNotes: string[]; heartNotes: string[]; baseNotes: string[] }, notes: NoteFacets, max = 7): { facet: Facet; pct: number }[] {
  const sum = new Map<Facet, number>();
  for (const [tier, w] of [[p.topNotes, 0.75], [p.heartNotes, 1], [p.baseNotes, 1]] as const)
    for (const n of tier) (notes[n]?.facets ?? []).forEach((f, i) => { if ((FACETS as readonly string[]).includes(f)) sum.set(f as Facet, (sum.get(f as Facet) ?? 0) + w / (i + 1)); });
  const all = [...sum].sort((a, b) => b[1] - a[1]), top = all[0]?.[1] ?? 1;
  return all.map(([facet, v]) => ({ facet, pct: Math.round((v / top) * 100) })).filter((a) => a.pct >= 20).slice(0, max);
}
/** Dark or light text, whichever reads better on the colour. */
export const inkOn = (hex: string) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? "#2a2420" : "#fbf6ec"; };
