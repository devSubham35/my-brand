import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { config } from "dotenv";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";
import { Pool } from "pg";

import { getServerEnvironment } from "../src/lib/env/server";
import { maximumProductImages } from "../src/lib/product-images";
import { detectImageContentType } from "../src/server/admin/request-security";

const makhanaBenefits = "Makhana provides carbohydrates that the body uses for energy.\nThe popped seeds contribute plant protein to your daily intake.\nMakhana adds dietary fibre, which helps support regular digestion.";

const catalog = [
  { slug: "classic-salted", ingredients: ["Popped makhana", "Sunflower oil", "Sea salt", "White pepper"], name: "Classic Salted", file: "clasic_salted.webp", description: "A light sprinkle of salt brings out the nutty flavour of each puff.\nThe crisp shell gives way to an airy centre.\nScatter a handful over cucumber raita just before serving to keep the crunch." },
  { slug: "cheese-bomb", ingredients: ["Popped makhana", "Sunflower oil", "Cheddar cheese powder (milk)", "Onion powder", "Garlic powder", "Paprika", "Salt"], name: "Cheese Bomb", file: "cheese_bomb.webp", description: "Bold cheese flavour coats each crisp makhana puff.\nThe savoury finish makes this a good pick for a movie-night snack bowl.\nMix with Classic Salted when you want a gentler cheese flavour." },
  { slug: "peri-peri", ingredients: ["Popped makhana", "Sunflower oil", "Red chilli powder", "Paprika", "Garlic powder", "Onion powder", "Lemon powder", "Salt"], name: "Peri Peri", file: "peri_peri.webp", description: "Peri Peri starts tangy, then builds to a lingering chilli heat.\nThe airy puff gives the seasoning plenty of surface to cling to.\nPair a handful with cool mint yoghurt for a creamy contrast." },
  { slug: "pudina-masala", ingredients: ["Popped makhana", "Sunflower oil", "Dried mint", "Roasted cumin", "Dried mango powder", "Coriander powder", "Black salt"], name: "Pudina Masala", file: "pudina_masala.webp", description: "Cool mint comes through first, followed by a warm masala finish.\nEach puff adds a crisp bite to a bowl of chopped cucumber and onion.\nSqueeze over a little lime just before serving for a quick makhana chaat." },
  { slug: "tangy-tomato", ingredients: ["Popped makhana", "Sunflower oil", "Tomato powder", "Sugar", "Garlic powder", "Onion powder", "Red chilli powder", "Salt"], name: "Tangy Tomato", file: "tangy_tomato.webp", description: "A sweet tomato note gives way to a bright, tangy finish.\nThe crisp puffs make a lively side for a grilled cheese sandwich.\nFor a crunchy soup topping, crumble a few over the bowl at the last minute." },
];

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

const galleries: Record<string, { folder: string; captions: string[] }> = {
  "cheese-bomb": { folder: "cheese-bomb", captions: ["snack feast", "snack showcase", "feast spread", "purple showcase", "cheese explosion"] },
  "peri-peri": { folder: "peri-peri", captions: ["spice explosion", "spice burst", "neon showcase", "snack flat lay", "spice splash"] },
  "pudina-masala": { folder: "pudina", captions: ["mint snack showcase", "snack feast", "mint explosion", "snack flat lay", "snack advertisement"] },
};

async function readImage(file: string, alt: string) {
  const bytes = await readFile(new URL(`../public/brand-assets/${file}`, import.meta.url));
  if (bytes.length > 5 * 1024 * 1024 || detectImageContentType(bytes) !== "image/webp") {
    throw new Error(`Invalid catalog WebP: ${file}`);
  }
  return { bytes, digest: sha256(bytes), alt };
}

const assets = await Promise.all(catalog.map(async (product) => {
  const gallery = galleries[product.slug];
  const photos = await Promise.all([
    readImage(product.file, `BROS MAKHANA ${product.name} 60 g pack`),
    ...(gallery?.captions.map((caption, index) => readImage(
      `products/${gallery.folder}/${gallery.folder}-${index + 1}.webp`,
      `BROS MAKHANA ${product.name} Makhana – ${caption}`,
    )) ?? []),
  ]);
  return { ...product, photos };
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
        `INSERT INTO products (slug, name, description, sku, price_paise, pack_size_grams, active, benefits, ingredients, sample_ingredients)
         VALUES ($1, $2, $3, $4, 0, 60, false, $5, $6, true)
         ON CONFLICT (slug) DO NOTHING`,
        [product.slug, `${product.name} Makhana`, product.description, sku, makhanaBenefits, product.ingredients],
      );
      const { rows: [record] } = await client.query<{ id: string; sku: string | null }>(
        "SELECT id, sku FROM products WHERE slug=$1 FOR UPDATE",
        [product.slug],
      );
      if (record?.sku !== sku) throw new Error("Catalog slug belongs to a different product.");

      const { rows: images } = await client.query<{ object_key: string; is_primary: boolean; position: number }>(
        "SELECT object_key, is_primary, position FROM product_images WHERE product_id=$1 ORDER BY position DESC",
        [record.id],
      );
      let position = (images[0]?.position ?? -1) + 1;
      const existing = new Set(images.map((image) => image.object_key));
      for (const [index, photo] of product.photos.entries()) {
        const objectKey = `products/${record.id}/${index === 0 ? "pack" : "gallery"}-${photo.digest}.webp`;
        if (!existing.has(objectKey)) {
          currentStep = `upload ${photo.alt}`;
          if (existing.size >= maximumProductImages) throw new Error("Product gallery is full.");
          await productFiles.upload(objectKey, photo.bytes, { contentType: "image/webp" });
          await client.query(
            `INSERT INTO product_images (product_id, object_key, alt_text, position, is_primary)
             VALUES ($1, $2, $3, $4, $5)`,
            [record.id, objectKey, photo.alt, position++, index === 0 && !images.some((image) => image.is_primary)],
          );
          existing.add(objectKey);
        }
        currentStep = `verify uploaded ${photo.alt}`;
        const storedFile = await productFiles.download(objectKey);
        if (storedFile.type !== "image/webp" || sha256(new Uint8Array(await storedFile.arrayBuffer())) !== photo.digest) {
          throw new Error("Stored image differs from the source.");
        }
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
