import { z } from "zod";

import { pool } from "@/db";
import { productFiles } from "@/lib/storage";

export const runtime = "nodejs";

async function downloadImage(key: string) {
  const file = await productFiles.download(key);
  return { bytes: await file.arrayBuffer(), type: file.type };
}

// Each upload gets a unique key. Share the source across responsive sizes in dev.
const originals = new Map<string, ReturnType<typeof downloadImage>>();

function getOriginal(key: string) {
  if (process.env.NODE_ENV !== "development") return downloadImage(key);
  const cached = originals.get(key);
  if (cached) return cached;

  const oldest = originals.keys().next().value;
  if (originals.size >= 32 && oldest) originals.delete(oldest);
  const request = downloadImage(key);
  originals.set(key, request);
  const forget = () => {
    if (originals.get(key) === request) originals.delete(key);
  };
  request.then(({ bytes }) => {
    if (bytes.byteLength > 1024 * 1024) forget();
  }, forget);
  return request;
}

function imageNotFound() {
  return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
}

export async function GET(
  _request: Request,
  context: RouteContext<"/api/product-images/[imageId]">,
) {
  const parsed = z.object({ imageId: z.uuid() }).safeParse(await context.params);
  if (!parsed.success) return imageNotFound();

  const { rows } = await pool.query<{ object_key: string }>(
    `SELECT i.object_key FROM product_images i JOIN products p ON p.id=i.product_id
      WHERE i.id=$1 AND p.active=true`,
    [parsed.data.imageId],
  );
  if (!rows[0]) return imageNotFound();

  try {
    const file = await getOriginal(rows[0].object_key);
    return new Response(file.bytes, {
      headers: {
        "content-type": file.type || "application/octet-stream",
        "cache-control": "public, max-age=3600, stale-while-revalidate=86400",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return imageNotFound();
  }
}
