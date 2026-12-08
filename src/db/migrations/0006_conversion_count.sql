-- profiles.conversion_count is now kept by the server: raised when jobs start
-- (/api/jobs/start), lowered when a failed job is refunded. It was never
-- updated before, so fill it once from the conversions logged in page_usage
-- (never lowering it). The app_flags row records that this ran; /api/jobs/*
-- applies the same on first use, so it runs only once either way.
CREATE TABLE IF NOT EXISTS "app_flags" (
	"name" text PRIMARY KEY NOT NULL,
	"done_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
WITH flag AS (
  INSERT INTO "app_flags" ("name") VALUES ('0006_conversion_count') ON CONFLICT ("name") DO NOTHING RETURNING "name"),
used AS (
  SELECT "user_id", SUM(array_length(string_to_array("job_ids", ','), 1))::int AS n
  FROM "page_usage" WHERE "user_id" IS NOT NULL AND "job_ids" <> '' GROUP BY "user_id")
INSERT INTO "profiles" ("id", "conversion_count", "updated_at")
SELECT used."user_id", used.n, now() FROM used, flag
ON CONFLICT ("id") DO UPDATE
  SET "conversion_count" = GREATEST(COALESCE("profiles"."conversion_count", 0), EXCLUDED."conversion_count"), "updated_at" = now();
