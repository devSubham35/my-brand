CREATE TABLE "admin_codes" (
	"admin_id" uuid NOT NULL,
	"purpose" text NOT NULL,
	"code_hash" text NOT NULL,
	"proof_hash" text,
	"expires_at" timestamp with time zone NOT NULL,
	"resend_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_codes" ADD CONSTRAINT "admin_codes_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "admin_codes_purpose_idx" ON "admin_codes" USING btree ("admin_id","purpose");