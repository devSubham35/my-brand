ALTER TABLE "admins" ADD COLUMN "invitation_hash" text;--> statement-breakpoint
ALTER TABLE "admins" ADD COLUMN "invitation_expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "admins" ADD CONSTRAINT "admins_invitation_hash_unique" UNIQUE("invitation_hash");