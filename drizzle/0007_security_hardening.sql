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
