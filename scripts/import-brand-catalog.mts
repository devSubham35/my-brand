import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { Pool } from "pg";

import { getServerEnvironment } from "../src/lib/env/server";
import { detectImageContentType } from "../src/server/admin/request-security";

const catalog = [
  { slug: "classic-salted", name: "Classic Salted", file: "clasic_salted.webp", description: "Classic salted makhana with a simple, savoury flavour." },
  { slug: "cheese-bomb", name: "Cheese Bomb", file: "cheese_bomb.webp", description: "Makhana with a bold, cheesy flavour." },
  { slug: "peri-peri", name: "Peri Peri", file: "peri_peri.webp", description: "Makhana with a punchy, spicy peri peri flavour." },
  { slug: "pudina-masala", name: "Pudina Masala", file: "pudina_masala.webp", description: "Makhana with a cool mint and savoury masala flavour." },
  { slug: "tangy-tomato", name: "Tangy Tomato", file: "tangy_tomato.webp", description: "Makhana with a bright, tangy tomato flavour." },
];

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

const assets = await Promise.all(catalog.map(async (product) => {
  const bytes = await readFile(new URL(`../public/brand-assets/${product.file}`, import.meta.url));
  if (bytes.length > 5 * 1024 * 1024 || detectImageContentType(bytes) !== "image/webp") {
    throw new Error(`Invalid catalog WebP: ${product.file}`);
  }
  return { ...product, bytes, digest: sha256(bytes) };
}));

config({ path: ".env.local", quiet: true });
const environment = getServerEnvironment();
const { DATABASE_URL, NEON_BRANCH } = environment;
const productFiles = new Files({
  adapter: neon({
    bucket: "uploads",
    endpoint: environment.AWS_ENDPOINT_URL_S3,
    region: environment.AWS_REGION,
    accessKeyId: environment.AWS_ACCESS_KEY_ID,
    secretAccessKey: environment.AWS_SECRET_ACCESS_KEY,
  }),
});
const pool = new Pool({ connectionString: DATABASE_URL, max: 1 });
let currentStep = "connect to the catalog";

try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    for (const product of assets) {
      currentStep = `import ${product.name}`;
      const sku = `BROS-${product.slug.toUpperCase()}-60G`;

      // No verified selling price or stock was supplied. Create an inactive draft.
      await client.query(
        `INSERT INTO products (slug, name, description, sku, price_paise, pack_size_grams, active)
         VALUES ($1, $2, $3, $4, 0, 60, false)
         ON CONFLICT (slug) DO NOTHING`,
        [product.slug, `${product.name} Makhana`, product.description, sku],
      );
      const { rows: [record] } = await client.query<{ id: string; sku: string | null }>(
        "SELECT id, sku FROM products WHERE slug=$1 FOR UPDATE",
        [product.slug],
      );
      if (record?.sku !== sku) throw new Error("Catalog slug belongs to a different product.");

      const objectKey = `products/${record.id}/pack-${product.digest}.webp`;
      const { rows: images } = await client.query<{ object_key: string; is_primary: boolean; position: number }>(
        "SELECT object_key, is_primary, position FROM product_images WHERE product_id=$1 ORDER BY position DESC",
        [record.id],
      );
      if (!images.some((image) => image.object_key === objectKey)) {
        if (images.length >= 5) throw new Error("Product gallery is full.");
        await productFiles.upload(objectKey, product.bytes, { contentType: "image/webp" });
        await client.query(
          `INSERT INTO product_images (product_id, object_key, alt_text, position, is_primary)
           VALUES ($1, $2, $3, $4, $5)`,
          [record.id, objectKey, `BROS MAKHANA ${product.name} 60 g pack`,
            (images[0]?.position ?? -1) + 1, !images.some((image) => image.is_primary)],
        );
      }

      currentStep = `verify uploaded ${product.name} image`;
      const storedFile = await productFiles.download(objectKey);
      if (storedFile.type !== "image/webp" || sha256(new Uint8Array(await storedFile.arrayBuffer())) !== product.digest) {
        throw new Error("Stored image differs from the source.");
      }
    }
    currentStep = "commit the catalog import";
    await client.query("COMMIT");
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  console.log(`Imported and verified ${assets.length} product records and images on Neon branch ${NEON_BRANCH}.`);
} catch (error: unknown) {
  console.error(`Could not ${currentStep} (${error instanceof Error ? error.name : "unknown error"}).`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
