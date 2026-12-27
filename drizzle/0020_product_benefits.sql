ALTER TABLE "products" ADD COLUMN "benefits" text DEFAULT '' NOT NULL;
--> statement-breakpoint
UPDATE products AS p
SET description = CASE WHEN p.description = copy.previous THEN copy.description ELSE p.description END,
    benefits = 'Makhana provides carbohydrates that the body uses for energy.
The popped seeds contribute plant protein to your daily intake.
Makhana adds dietary fibre, which helps support regular digestion.',
    updated_at = now()
FROM (VALUES
  ('classic-salted', 'A light sprinkle of salt lets the delicate, nutty taste of makhana come through. Try a handful with masala chai or scatter a few over cucumber raita just before serving.', 'A light sprinkle of salt brings out the nutty flavour of each puff.
The crisp shell gives way to an airy centre.
Scatter a handful over cucumber raita just before serving to keep the crunch.'),
  ('cheese-bomb', 'A bold, savoury cheese flavour coats each crisp puff. Pour a bowl for movie night, or mix in Classic Salted for a milder cheesy crunch.', 'Bold cheese flavour coats each crisp makhana puff.
The savoury finish makes this a good pick for a movie-night snack bowl.
Mix with Classic Salted when you want a gentler cheese flavour.'),
  ('peri-peri', 'A tangy first bite gives way to a lingering chilli kick. Pair this fiery crunch with chilled lime soda or a spoonful of cool mint yoghurt.', 'Peri Peri starts tangy, then builds to a lingering chilli heat.
The airy puff gives the seasoning plenty of surface to cling to.
Pair a handful with cool mint yoghurt for a creamy contrast.'),
  ('pudina-masala', 'Cool mint meets a warm, savoury masala finish. Toss a handful with chopped cucumber, onion and a squeeze of lime for a quick makhana chaat.', 'Cool mint comes through first, followed by a warm masala finish.
Each puff adds a crisp bite to a bowl of chopped cucumber and onion.
Squeeze over a little lime just before serving for a quick makhana chaat.'),
  ('tangy-tomato', 'A sweet tomato note gives way to a bright, tangy finish. Try it with a grilled cheese sandwich or crumble a few puffs over tomato soup.', 'A sweet tomato note gives way to a bright, tangy finish.
The crisp puffs make a lively side for a grilled cheese sandwich.
For a crunchy soup topping, crumble a few over the bowl at the last minute.')
) AS copy(slug, previous, description)
WHERE p.slug = copy.slug;
