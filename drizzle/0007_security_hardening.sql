ALTER TABLE "users" ADD COLUMN "cosmetics_count" integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
UPDATE "users" u SET "cosmetics_count" = (
	SELECT count(*)::int FROM "user_cosmetics" uc WHERE uc."user_id" = u."id"
);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "increment_users_cosmetics_count"() RETURNS trigger AS $$
BEGIN
	UPDATE "users" u
	SET "cosmetics_count" = u."cosmetics_count" + counts.count
	FROM (
		SELECT "user_id", count(*)::int AS count
		FROM new_rows
		GROUP BY "user_id"
	) AS counts
	WHERE u."id" = counts."user_id";
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "decrement_users_cosmetics_count"() RETURNS trigger AS $$
BEGIN
	-- Cascaded deletes (e.g. deleting a user) remove the parent row in the same
	-- command; updating it here would be unnecessary and can conflict with the
	-- outer DELETE. Only maintain the counter for direct cosmetic removals.
	IF pg_trigger_depth() > 1 THEN
		RETURN NULL;
	END IF;

	UPDATE "users" u
	SET "cosmetics_count" = GREATEST(0, u."cosmetics_count" - counts.count)
	FROM (
		SELECT "user_id", count(*)::int AS count
		FROM old_rows
		GROUP BY "user_id"
	) AS counts
	WHERE u."id" = counts."user_id";
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER "user_cosmetics_count_insert_trigger"
AFTER INSERT ON "user_cosmetics"
REFERENCING NEW TABLE AS new_rows
FOR EACH STATEMENT
EXECUTE FUNCTION "increment_users_cosmetics_count"();
--> statement-breakpoint
CREATE TRIGGER "user_cosmetics_count_delete_trigger"
AFTER DELETE ON "user_cosmetics"
REFERENCING OLD TABLE AS old_rows
FOR EACH STATEMENT
EXECUTE FUNCTION "decrement_users_cosmetics_count"();
--> statement-breakpoint
DELETE FROM "friend_requests" a
USING "friend_requests" b
WHERE LEAST(a."sender_id", a."receiver_id") = LEAST(b."sender_id", b."receiver_id")
	AND GREATEST(a."sender_id", a."receiver_id") = GREATEST(b."sender_id", b."receiver_id")
	AND (
		(CASE WHEN a."status" = 'accepted' THEN 1 ELSE 0 END) <
			(CASE WHEN b."status" = 'accepted' THEN 1 ELSE 0 END)
		OR (
			a."status" = b."status"
			AND a.ctid > b.ctid
		)
	);
--> statement-breakpoint
CREATE UNIQUE INDEX "friend_requests_unordered_pair_unique_idx" ON "friend_requests" USING btree (LEAST("sender_id", "receiver_id"), GREATEST("sender_id", "receiver_id"));
--> statement-breakpoint
DROP INDEX IF EXISTS "users_id_idx";
--> statement-breakpoint
DROP INDEX IF EXISTS "users_username_idx";
--> statement-breakpoint
CREATE INDEX "puzzle_scores_user_type_idx" ON "puzzle_scores" USING btree ("user_id", "puzzle_type");
--> statement-breakpoint
CREATE INDEX "activity_events_actor_created_idx" ON "activity_events" USING btree ("actor_user_id", "created_at");
--> statement-breakpoint
CREATE TABLE "discord_onboarding_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"discord_id" text NOT NULL,
	"preferred_account_username" text NOT NULL,
	"discord_display_name" text NOT NULL,
	"discord_avatar_url" text,
	"expires_at" timestamp NOT NULL,
	"used_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "discord_onboarding_sessions_token_hash_unique_idx" ON "discord_onboarding_sessions" USING btree ("token_hash");
--> statement-breakpoint
CREATE INDEX "discord_onboarding_sessions_expires_at_idx" ON "discord_onboarding_sessions" USING btree ("expires_at");
--> statement-breakpoint
CREATE TABLE "puzzle_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"puzzle_type" text NOT NULL,
	"initial_state" text NOT NULL,
	"started_at" timestamp DEFAULT now() NOT NULL,
	"expires_at" timestamp NOT NULL,
	"completed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "puzzle_challenges" ADD CONSTRAINT "puzzle_challenges_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "puzzle_challenges_user_created_idx" ON "puzzle_challenges" USING btree ("user_id", "created_at");
--> statement-breakpoint
CREATE INDEX "puzzle_challenges_expires_at_idx" ON "puzzle_challenges" USING btree ("expires_at");
