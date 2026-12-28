// Adds note descriptions, facets and launch details to an existing catalogue. Only fills what is empty, so edits made in the admin stay.
import { and, eq, isNull, sql } from "drizzle-orm";
import { db, schema } from "../src/db/client";
import { NOTE_DETAILS, ORIGIN } from "./data/note-details";
const { notes, products } = schema; let n = 0, p = 0;
await db.transaction(async (tx) => {
  for (const [slug, d] of Object.entries(NOTE_DETAILS)) n += (await tx.update(notes).set(d).where(and(eq(notes.slug, slug), sql`cardinality(${notes.facets}) = 0`))).rowCount ?? 0;
  for (const [slug, d] of Object.entries(ORIGIN)) p += (await tx.update(products).set(d).where(and(eq(products.slug, slug), eq(products.isDemo, true), isNull(products.launchYear), eq(products.perfumer, "")))).rowCount ?? 0;
});
console.log(`Filled ${n} notes and ${p} perfumes. A running site shows them within 5 minutes.`);
process.exit(0);
