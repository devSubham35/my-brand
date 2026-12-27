ALTER TABLE "orders" ADD COLUMN "customer_seen_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "review_invite_seen_at" timestamp with time zone;