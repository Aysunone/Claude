import { z } from "zod";
import { SORTS } from "@/lib/constants";
import { filterSchema, searchProducts } from "@/server/catalog";
/** Next page of a result set shown by the assistant. Read-only, same filters as the public catalogue. */
export async function POST(req: Request) {
  const p = z.object({ filters: filterSchema, sort: z.enum(SORTS), page: z.number().int().min(1).max(100) }).safeParse(await req.json().catch(() => null));
  return p.success ? Response.json(await searchProducts(p.data.filters, { sort: p.data.sort, page: p.data.page, perPage: 6 })) : Response.json({ error: "invalid" }, { status: 400 });
}
