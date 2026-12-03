ALTER TABLE "invitations" ADD COLUMN "sms_fallback" boolean DEFAULT true NOT NULL;
--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "whatsapp_status" text;
--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "whatsapp_checked_at" timestamp with time zone;
