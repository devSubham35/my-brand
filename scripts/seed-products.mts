import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { products } from "../src/db/schema";
import { withVerifiedPostgresSsl } from "../src/lib/postgres-url";

config({ path: ".env.local" });

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required. Run `neon env pull` first.");
}

const pool = new Pool({ connectionString: withVerifiedPostgresSsl(connectionString), max: 1 });
const database = drizzle(pool);

const launchProducts: Array<typeof products.$inferInsert> = [
  {
    slug: "pudina-punch",
    name: "Pudina Makhana",
    description:
      "Cooling mint, a bright squeeze of lime and just enough green chilli to keep every handful lively.",
    imageUrl: "/images/products/pudina-punch.webp",
    pricePaise: 19900,
    packSizeGrams: 70,
    stockQuantity: 42,
    featured: true,
    active: true,
    ingredients: [
      "Makhana (fox nuts)",
      "Mint seasoning",
      "Rock salt",
      "Green chilli",
      "Lime powder",
      "Rice bran oil",
    ],
    nutrition: {
      servingSizeGrams: 35,
      energyKcal: 142,
      proteinGrams: 4.1,
      carbohydratesGrams: 23.8,
      fatGrams: 3.4,
      fiberGrams: 3.2,
    },
  },
  {
    slug: "tandoori-twist",
    name: "Tandoori Twist",
    description:
      "Smoky tandoori masala, tomato tang and a slow chilli warmth inspired by the best roadside dhabas.",
    imageUrl: "/images/products/tandoori-twist.webp",
    pricePaise: 21900,
    packSizeGrams: 70,
    stockQuantity: 28,
    featured: true,
    active: true,
    ingredients: [
      "Makhana (fox nuts)",
      "Tandoori spice blend",
      "Tomato powder",
      "Paprika",
      "Black salt",
      "Rice bran oil",
    ],
    nutrition: {
      servingSizeGrams: 35,
      energyKcal: 148,
      proteinGrams: 4,
      carbohydratesGrams: 24.2,
      fatGrams: 3.7,
      fiberGrams: 3,
    },
  },
  {
    slug: "cheesy-chaat",
    name: "Cheesy Chaat",
    description:
      "Creamy cheddar comfort meets sharp, chatpata masala for a rich snack with a bright finish.",
    imageUrl: "/images/products/cheesy-chaat.webp",
    pricePaise: 22900,
    packSizeGrams: 70,
    stockQuantity: 0,
    featured: true,
    active: true,
    ingredients: [
      "Makhana (fox nuts)",
      "Cheddar cheese seasoning",
      "Chaat masala",
      "Black salt",
      "Lemon powder",
      "Rice bran oil",
    ],
    nutrition: {
      servingSizeGrams: 35,
      energyKcal: 153,
      proteinGrams: 4.4,
      carbohydratesGrams: 23.6,
      fatGrams: 4.2,
      fiberGrams: 2.9,
    },
  },
];

try {
  for (const product of launchProducts) {
    await database
      .insert(products)
      .values(product)
      .onConflictDoUpdate({
        target: products.slug,
        set: {
          name: product.name,
          description: product.description,
          imageUrl: product.imageUrl,
          pricePaise: product.pricePaise,
          packSizeGrams: product.packSizeGrams,
          stockQuantity: product.stockQuantity,
          featured: product.featured,
          active: product.active,
          ingredients: product.ingredients,
          nutrition: product.nutrition,
          updatedAt: new Date(),
        },
      });
  }

  console.log(`Seeded ${launchProducts.length} launch products.`);
} finally {
  await pool.end();
}
