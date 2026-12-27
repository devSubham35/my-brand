ALTER TABLE "orders" ADD COLUMN "review_prompted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "reviews" ADD COLUMN "photo" "bytea";