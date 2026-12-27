ALTER TABLE "products" ADD COLUMN "sample_ingredients" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
UPDATE products AS p
SET ingredients = recipe.ingredients, sample_ingredients = true, updated_at = now()
FROM (VALUES
  ('classic-salted', ARRAY['Popped makhana', 'Sunflower oil', 'Sea salt', 'White pepper']),
  ('cheese-bomb', ARRAY['Popped makhana', 'Sunflower oil', 'Cheddar cheese powder (milk)', 'Onion powder', 'Garlic powder', 'Paprika', 'Salt']),
  ('peri-peri', ARRAY['Popped makhana', 'Sunflower oil', 'Red chilli powder', 'Paprika', 'Garlic powder', 'Onion powder', 'Lemon powder', 'Salt']),
  ('pudina-masala', ARRAY['Popped makhana', 'Sunflower oil', 'Dried mint', 'Roasted cumin', 'Dried mango powder', 'Coriander powder', 'Black salt']),
  ('tangy-tomato', ARRAY['Popped makhana', 'Sunflower oil', 'Tomato powder', 'Sugar', 'Garlic powder', 'Onion powder', 'Red chilli powder', 'Salt'])
) AS recipe(slug, ingredients)
WHERE p.slug = recipe.slug AND cardinality(p.ingredients) = 0;
