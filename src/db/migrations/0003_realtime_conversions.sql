-- Neon Realtime rejects live queries on tables with row-level security
-- ("unsupported query: row security"), and the dashboard's conversion
-- history is a live query. Authorization for that query is enforced in the
-- sealed query itself (WHERE user_id = <verified session user>).
--
-- The RLS policies existed only for Data API access through the
-- "authenticated" role, which the app does not use. Revoke that role's
-- access too, so turning RLS off cannot expose other users' rows.
DROP POLICY IF EXISTS "conversions_select_own" ON "conversions";--> statement-breakpoint
DROP POLICY IF EXISTS "conversions_insert_own" ON "conversions";--> statement-breakpoint
DROP POLICY IF EXISTS "conversions_update_own" ON "conversions";--> statement-breakpoint
ALTER TABLE "conversions" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON TABLE "conversions" FROM authenticated;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "conversions_user_id_created_at_idx" ON "conversions" ("user_id", "created_at" DESC);
