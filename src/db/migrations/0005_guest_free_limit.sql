-- Free conversions are enforced on the server:
--  - signed-out visitors are counted per hashed IP (page_usage.guest_key) over 24 hours;
--  - free_allowance fixes each account's allowance (guest conversions from its IP
--    in the 24 hours before sign-up are subtracted);
--  - accounts' conversions from before page_usage existed are copied in as
--    'legacy-' rows so they count towards the account's free conversions.
-- IF NOT EXISTS / ON CONFLICT: /api/jobs/* also applies this on first use.
ALTER TABLE "page_usage" ADD COLUMN IF NOT EXISTS "guest_key" text;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "page_usage_guest_key_created_at_idx" ON "page_usage" USING btree ("guest_key","created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "page_usage_user_id_idx" ON "page_usage" USING btree ("user_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "free_allowance" (
	"user_id" text PRIMARY KEY NOT NULL,
	"guest_used" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
INSERT INTO "page_usage" ("id", "user_id", "guest_key", "plan", "pages", "job_ids", "month", "created_at")
SELECT 'legacy-' || c."id", c."user_id", NULL, 'free', 0, 'legacy-' || c."id",
       to_char(COALESCE(c."created_at", 'epoch'::timestamp), 'YYYY-MM'), COALESCE(c."created_at", 'epoch'::timestamp)
FROM "conversions" c
WHERE c."user_id" IS NOT NULL AND c."status" <> 'failed'
  AND COALESCE(c."created_at", 'epoch'::timestamp) < COALESCE(
    (SELECT min("created_at") FROM "page_usage" WHERE "id" NOT LIKE 'legacy-%'),
    now() - interval '10 minutes')
ON CONFLICT ("id") DO NOTHING;
