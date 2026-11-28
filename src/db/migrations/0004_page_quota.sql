-- Pro page pool (site-wide, per month) and per-batch usage log for /api/jobs/start.
CREATE TABLE IF NOT EXISTS "page_quota" (
	"month" text PRIMARY KEY NOT NULL,
	"pro_pages" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "page_usage" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text,
	"plan" text NOT NULL,
	"pages" integer NOT NULL,
	"job_ids" text NOT NULL,
	"month" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
