CREATE TABLE "razorpay_webhook_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" text NOT NULL,
	"event_type" text NOT NULL,
	"payload_sha256" text NOT NULL,
	"razorpay_order_id" text,
	"razorpay_payment_id" text,
	"processing_status" text DEFAULT 'processing' NOT NULL,
	"processing_message" text,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "razorpay_webhook_events_status_check" CHECK ("razorpay_webhook_events"."processing_status" IN ('processing', 'processed', 'ignored'))
);
--> statement-breakpoint
ALTER TABLE "inventory_reservations" ADD COLUMN "consumed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "provider_status" text;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "currency" text DEFAULT 'INR' NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "refunded_amount_paise" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "signature_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "paid_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "failed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "refunded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "requires_review" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "review_reason" text;--> statement-breakpoint
CREATE UNIQUE INDEX "razorpay_webhook_events_event_id_idx" ON "razorpay_webhook_events" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "razorpay_webhook_events_payment_id_idx" ON "razorpay_webhook_events" USING btree ("razorpay_payment_id");--> statement-breakpoint
CREATE INDEX "razorpay_webhook_events_order_id_idx" ON "razorpay_webhook_events" USING btree ("razorpay_order_id");--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_refunded_amount_paise_check" CHECK ("payments"."refunded_amount_paise" >= 0);--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_currency_check" CHECK ("payments"."currency" = 'INR');