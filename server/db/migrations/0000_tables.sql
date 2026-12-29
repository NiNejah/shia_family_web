CREATE TABLE "host" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"display_name" text NOT NULL,
	"password_hash" text,
	"role" text NOT NULL,
	"language" text NOT NULL,
	"disabled_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "host_name_length" CHECK (char_length("host"."display_name") between 1 and 60),
	CONSTRAINT "host_role_values" CHECK ("host"."role" in ('owner', 'host')),
	CONSTRAINT "host_language_values" CHECK ("host"."language" in ('ar', 'fr', 'en'))
);
--> statement-breakpoint
CREATE TABLE "login_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "login_session_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "setup_token" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp (3) with time zone NOT NULL,
	"used_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "setup_token_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "answer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"player_id" uuid NOT NULL,
	"value" text NOT NULL,
	"received_at" timestamp (3) with time zone NOT NULL,
	"is_correct" boolean,
	"overridden" boolean DEFAULT false NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "answer_once" UNIQUE("round_id","player_id")
);
--> statement-breakpoint
CREATE TABLE "buzz" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"round_id" uuid NOT NULL,
	"player_id" uuid NOT NULL,
	"opening" integer NOT NULL,
	"received_at" timestamp (3) with time zone NOT NULL,
	"delay_ms" double precision NOT NULL,
	"adjusted_at" timestamp (3) with time zone NOT NULL,
	"result" text NOT NULL,
	"verdict" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "buzz_once" UNIQUE("round_id","player_id","opening")
);
--> statement-breakpoint
CREATE TABLE "game_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"sequence" integer NOT NULL,
	"command_id" uuid NOT NULL,
	"actor" text NOT NULL,
	"type" text NOT NULL,
	"data" jsonb NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_event_sequence" UNIQUE("session_id","sequence"),
	CONSTRAINT "game_event_command" UNIQUE("session_id","command_id")
);
--> statement-breakpoint
CREATE TABLE "score_entry" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"player_id" uuid,
	"team_id" uuid,
	"round_id" uuid,
	"points" integer NOT NULL,
	"reason" text NOT NULL,
	"reverses_id" uuid,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "score_entry_reverses_id_unique" UNIQUE("reverses_id"),
	CONSTRAINT "score_entry_one_target" CHECK (num_nonnulls("score_entry"."player_id", "score_entry"."team_id") = 1),
	CONSTRAINT "score_entry_points_range" CHECK ("score_entry"."points" <> 0 and "score_entry"."points" between -1000000 and 1000000)
);
--> statement-breakpoint
CREATE TABLE "game_session" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"host_id" uuid NOT NULL,
	"title" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"room_code" text,
	"locked" boolean DEFAULT false NOT NULL,
	"settings" jsonb NOT NULL,
	"live_state" jsonb,
	"state_version" integer DEFAULT 0 NOT NULL,
	"host_lost_at" timestamp (3) with time zone,
	"started_at" timestamp (3) with time zone,
	"finished_at" timestamp (3) with time zone,
	"end_reason" text,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_session_title_length" CHECK (char_length("game_session"."title") between 1 and 80),
	CONSTRAINT "game_session_room_code_format" CHECK ("game_session"."room_code" ~ '^[0-9]{6}$'),
	CONSTRAINT "game_session_status_values" CHECK ("game_session"."status" in ('draft', 'lobby', 'running', 'paused', 'finished'))
);
--> statement-breakpoint
CREATE TABLE "player" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"team_id" uuid,
	"nickname" text NOT NULL,
	"nickname_key" text NOT NULL,
	"token_hash" text NOT NULL,
	"eligible_from" integer NOT NULL,
	"removed_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "player_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "round" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"question_id" uuid,
	"snapshot" jsonb NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"outcome" text,
	"opened_at" timestamp (3) with time zone,
	"closed_at" timestamp (3) with time zone,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "round_position_unique" UNIQUE("session_id","position")
);
--> statement-breakpoint
CREATE TABLE "team" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "team_name_unique" UNIQUE("session_id","name")
);
--> statement-breakpoint
CREATE TABLE "category" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text,
	"system_key" text,
	"created_by" uuid,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "category_system_key_unique" UNIQUE("system_key"),
	CONSTRAINT "category_name_or_key" CHECK ("category"."name" is not null or "category"."system_key" is not null),
	CONSTRAINT "category_name_length" CHECK (char_length("category"."name") between 1 and 60)
);
--> statement-breakpoint
CREATE TABLE "media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"uploaded_by" uuid NOT NULL,
	"kind" text NOT NULL,
	"storage_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"alt_text" text DEFAULT '' NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "media_storage_name_unique" UNIQUE("storage_name")
);
--> statement-breakpoint
CREATE TABLE "question" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"language" text NOT NULL,
	"type" text NOT NULL,
	"difficulty" text NOT NULL,
	"text" text NOT NULL,
	"choices" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"correct_answer" text NOT NULL,
	"host_notes" text DEFAULT '' NOT NULL,
	"media_id" uuid,
	"duration_seconds" integer DEFAULT 30 NOT NULL,
	"points" integer DEFAULT 10 NOT NULL,
	"deduction" integer DEFAULT 0 NOT NULL,
	"scoring_mode" text DEFAULT 'fixed' NOT NULL,
	"created_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp (3) with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_type_values" CHECK ("question"."type" in ('buzzer', 'choice', 'true_false', 'typed')),
	CONSTRAINT "question_difficulty_values" CHECK ("question"."difficulty" in ('easy', 'medium', 'hard')),
	CONSTRAINT "question_language_values" CHECK ("question"."language" in ('ar', 'fr', 'en')),
	CONSTRAINT "question_text_length" CHECK (char_length("question"."text") between 1 and 500),
	CONSTRAINT "question_notes_length" CHECK (char_length("question"."host_notes") <= 1000),
	CONSTRAINT "question_duration_range" CHECK ("question"."duration_seconds" between 5 and 600),
	CONSTRAINT "question_points_range" CHECK ("question"."points" between 0 and 10000),
	CONSTRAINT "question_deduction_range" CHECK ("question"."deduction" between 0 and 10000),
	CONSTRAINT "question_speed_types" CHECK ("question"."scoring_mode" = 'fixed' or "question"."type" <> 'buzzer')
);
--> statement-breakpoint
ALTER TABLE "login_session" ADD CONSTRAINT "login_session_host_id_host_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."host"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "setup_token" ADD CONSTRAINT "setup_token_host_id_host_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."host"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answer" ADD CONSTRAINT "answer_round_id_round_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."round"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answer" ADD CONSTRAINT "answer_player_id_player_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."player"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "buzz" ADD CONSTRAINT "buzz_round_id_round_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."round"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "buzz" ADD CONSTRAINT "buzz_player_id_player_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."player"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_event" ADD CONSTRAINT "game_event_session_id_game_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_entry" ADD CONSTRAINT "score_entry_session_id_game_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_entry" ADD CONSTRAINT "score_entry_player_id_player_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."player"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_entry" ADD CONSTRAINT "score_entry_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_entry" ADD CONSTRAINT "score_entry_round_id_round_id_fk" FOREIGN KEY ("round_id") REFERENCES "public"."round"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "score_entry" ADD CONSTRAINT "score_entry_reverses_id_fk" FOREIGN KEY ("reverses_id") REFERENCES "public"."score_entry"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_session" ADD CONSTRAINT "game_session_host_id_host_id_fk" FOREIGN KEY ("host_id") REFERENCES "public"."host"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player" ADD CONSTRAINT "player_session_id_game_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player" ADD CONSTRAINT "player_team_id_team_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."team"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round" ADD CONSTRAINT "round_session_id_game_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "round" ADD CONSTRAINT "round_question_id_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."question"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team" ADD CONSTRAINT "team_session_id_game_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."game_session"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "category" ADD CONSTRAINT "category_created_by_host_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."host"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "media" ADD CONSTRAINT "media_uploaded_by_host_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."host"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_author_id_host_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."host"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_category_id_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."category"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_media_id_media_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "host_email_unique" ON "host" USING btree (lower("email"));--> statement-breakpoint
CREATE INDEX "login_session_host" ON "login_session" USING btree ("host_id");--> statement-breakpoint
CREATE INDEX "setup_token_host" ON "setup_token" USING btree ("host_id");--> statement-breakpoint
CREATE INDEX "answer_player" ON "answer" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "buzz_player" ON "buzz" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "score_entry_session" ON "score_entry" USING btree ("session_id");--> statement-breakpoint
CREATE UNIQUE INDEX "game_session_room_code_unique" ON "game_session" USING btree ("room_code") WHERE "game_session"."status" in ('lobby', 'running', 'paused');--> statement-breakpoint
CREATE INDEX "game_session_host" ON "game_session" USING btree ("host_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "player_nickname_unique" ON "player" USING btree ("session_id","nickname_key") WHERE "player"."removed_at" is null;--> statement-breakpoint
CREATE INDEX "player_team" ON "player" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "round_question" ON "round" USING btree ("question_id");--> statement-breakpoint
CREATE UNIQUE INDEX "category_name_unique" ON "category" USING btree (lower("name"));--> statement-breakpoint
CREATE INDEX "question_created" ON "question" USING btree ("created_at","id");--> statement-breakpoint
CREATE INDEX "question_category" ON "question" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "question_author" ON "question" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "question_media" ON "question" USING btree ("media_id");