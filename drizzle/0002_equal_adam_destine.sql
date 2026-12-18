ALTER TABLE "products" ADD COLUMN "pack_size_grams" integer DEFAULT 70 NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "ingredients" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "nutrition" jsonb;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "featured" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_pack_size_check" CHECK ("products"."pack_size_grams" > 0);