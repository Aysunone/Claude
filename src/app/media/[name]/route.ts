import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { UPLOAD_DIR } from "@/server/storage";
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!/^[0-9a-f-]{36}\.webp$/.test(name)) return new Response(null, { status: 404 });
  try { return new Response(new Uint8Array(await readFile(join(UPLOAD_DIR, name))), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" } }); } catch { return new Response(null, { status: 404 }); }
}
