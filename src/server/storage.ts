import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import sharp from "sharp";

export const UPLOAD_DIR = resolve("storage/uploads");
const MAX_BYTES = 8 * 1024 * 1024;
/** Decodes and re-encodes every upload. What is stored is never the bytes the browser sent, and metadata is dropped. */
export async function storeImage(file: File): Promise<string> {
  if (file.size > MAX_BYTES || !file.size) throw new Error("file_size");
  let out: Buffer;
  try {
    const img = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 40_000_000, failOn: "error" }), { format } = await img.metadata();
    if (!["jpeg", "png", "webp", "heif"].includes(format ?? "")) throw new Error();
    out = await img.rotate().resize(2000, 2000, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer();
  } catch { throw new Error("file_type"); }
  const name = `${randomUUID()}.webp`, { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, SUPABASE_BUCKET: bucket = "media" } = process.env;
  if (url && key) {
    const r = await fetch(`${url}/storage/v1/object/${bucket}/${name}`, { method: "POST", headers: { authorization: `Bearer ${key}`, "content-type": "image/webp", "cache-control": "max-age=31536000" }, body: new Uint8Array(out) });
    if (!r.ok) throw new Error("storage");
    return `${url}/storage/v1/object/public/${bucket}/${name}`;
  }
  await mkdir(UPLOAD_DIR, { recursive: true }); await writeFile(join(UPLOAD_DIR, name), out);
  return `/media/${name}`;
}
