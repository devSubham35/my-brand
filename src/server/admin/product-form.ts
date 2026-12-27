import { z } from "zod";
import { productInputSchema } from "./service";

function rupeesToPaise(entry: FormDataEntryValue | null, optional = false): number | undefined {
  if (entry === "" || entry === null) return optional ? undefined : 0;
  const rupees = z.coerce.number().nonnegative().multipleOf(0.01).parse(entry);
  return Math.round(rupees * 100);
}

export function parseProductFormData(formData: FormData) {
  const nutritionValues = ["nutritionServingSizeGrams","nutritionEnergyKcal","nutritionProteinGrams","nutritionCarbohydratesGrams","nutritionFatGrams","nutritionFiberGrams"].map((name)=>formData.get(name));
  const nutrition = nutritionValues.every((item)=>item === "" || item === null) ? undefined : {
    servingSizeGrams:nutritionValues[0],energyKcal:nutritionValues[1],proteinGrams:nutritionValues[2],
    carbohydratesGrams:nutritionValues[3],fatGrams:nutritionValues[4],fiberGrams:nutritionValues[5],
  };
  return productInputSchema.parse({
    name: formData.get("name"), slug: formData.get("slug"), sku: formData.get("sku"),
    description: formData.get("description"),
    pricePaise: rupeesToPaise(formData.get("pricePaise")), compareAtPricePaise: rupeesToPaise(formData.get("compareAtPricePaise"), true),
    packSizeGrams: formData.get("packSizeGrams"), ingredients: formData.get("ingredients"),
    sampleIngredients: formData.has("ingredientMode") ? formData.get("ingredientMode") : undefined,
    benefits: formData.get("benefits") ?? undefined,
    nutrition,
    stockQuantity: formData.get("stockQuantity"), featured: formData.get("featured"), active: formData.get("active"),
  });
}
