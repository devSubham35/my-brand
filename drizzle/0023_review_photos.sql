ALTER TABLE "reviews" RENAME COLUMN "photo" TO "photos";--> statement-breakpoint
ALTER TABLE reviews ALTER COLUMN photos TYPE bytea[]
  USING CASE WHEN photos IS NULL THEN ARRAY[]::bytea[] ELSE ARRAY[photos] END;
--> statement-breakpoint
ALTER TABLE reviews ALTER COLUMN photos SET DEFAULT ARRAY[]::bytea[], ALTER COLUMN photos SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_photo_limit" CHECK (cardinality("reviews"."photos") <= 3);
