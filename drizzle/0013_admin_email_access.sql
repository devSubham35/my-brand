CREATE TABLE "admin_sessions" (
	"session_id" text PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"email_otp" boolean NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "admin_email_otp" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;