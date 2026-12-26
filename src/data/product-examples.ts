import type { NutritionFacts } from "@/db/schema";

// Fictional label data for local previews only. Never import into the catalog.
export const productExamples: Partial<Record<string, { ingredients: string[]; nutrition: NutritionFacts }>> = {
  "classic-salted": {
    ingredients: ["Makhana", "sunflower oil", "salt"],
    nutrition: { servingSizeGrams: 30, energyKcal: 123, proteinGrams: 3, carbohydratesGrams: 21, fatGrams: 3, fiberGrams: 2 },
  },
  "cheese-bomb": {
    ingredients: ["Makhana", "sunflower oil", "cheddar cheese powder (milk)", "onion powder", "salt"],
    nutrition: { servingSizeGrams: 30, energyKcal: 137, proteinGrams: 3.5, carbohydratesGrams: 19.5, fatGrams: 5, fiberGrams: 1.8 },
  },
  "peri-peri": {
    ingredients: ["Makhana", "sunflower oil", "red chilli", "garlic powder", "paprika", "salt", "lemon powder"],
    nutrition: { servingSizeGrams: 30, energyKcal: 130, proteinGrams: 3, carbohydratesGrams: 20.5, fatGrams: 4, fiberGrams: 2.1 },
  },
  "pudina-masala": {
    ingredients: ["Makhana", "sunflower oil", "dried mint", "cumin", "black salt", "dried mango powder"],
    nutrition: { servingSizeGrams: 30, energyKcal: 126, proteinGrams: 3, carbohydratesGrams: 20.5, fatGrams: 3.5, fiberGrams: 2.2 },
  },
  "tangy-tomato": {
    ingredients: ["Makhana", "sunflower oil", "tomato powder", "sugar", "salt", "garlic powder", "red chilli"],
    nutrition: { servingSizeGrams: 30, energyKcal: 132, proteinGrams: 2.8, carbohydratesGrams: 21.2, fatGrams: 4, fiberGrams: 1.9 },
  },
};
