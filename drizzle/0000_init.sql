CREATE TABLE "expense_shares" (
	"expense_id" uuid NOT NULL,
	"group_id" uuid NOT NULL,
	"member_no" smallint NOT NULL,
	"amount" bigint NOT NULL,
	CONSTRAINT "expense_shares_expense_id_member_no_pk" PRIMARY KEY("expense_id","member_no"),
	CONSTRAINT "expense_shares_amount" CHECK ("expense_shares"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "expense_voids" (
	"expense_id" uuid PRIMARY KEY NOT NULL,
	"group_id" uuid NOT NULL,
	"author_no" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "expenses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"amount" bigint NOT NULL,
	"payer_no" smallint NOT NULL,
	"split_mode" text NOT NULL,
	"author_no" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"replaces_id" uuid,
	"key" uuid NOT NULL,
	CONSTRAINT "expenses_replaces_id_unique" UNIQUE("replaces_id"),
	CONSTRAINT "expenses_id_group" UNIQUE("id","group_id"),
	CONSTRAINT "expenses_key" UNIQUE("group_id","key"),
	CONSTRAINT "expenses_title_length" CHECK (char_length("expenses"."title") between 1 and 100),
	CONSTRAINT "expenses_category" CHECK ("expenses"."category" in ('food', 'transport', 'lodging', 'fun', 'shopping', 'other')),
	CONSTRAINT "expenses_amount" CHECK ("expenses"."amount" between 1 and 1000000000),
	CONSTRAINT "expenses_split_mode" CHECK ("expenses"."split_mode" in ('equal', 'manual'))
);
--> statement-breakpoint
CREATE TABLE "groups" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"amount_step" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "groups_name_length" CHECK (char_length("groups"."name") between 1 and 100),
	CONSTRAINT "groups_amount_step" CHECK ("groups"."amount_step" in (1, 100))
);
--> statement-breakpoint
CREATE TABLE "invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"token" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"max_joins" integer NOT NULL,
	"joins" integer DEFAULT 0 NOT NULL,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "invites_token_unique" UNIQUE("token"),
	CONSTRAINT "invites_joins" CHECK ("invites"."joins" between 0 and "invites"."max_joins")
);
--> statement-breakpoint
CREATE TABLE "login_failures" (
	"key" text PRIMARY KEY NOT NULL,
	"failures" integer NOT NULL,
	"window_start" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"group_id" uuid NOT NULL,
	"member_no" smallint NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"is_creator" boolean NOT NULL,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memberships_group_id_member_no_pk" PRIMARY KEY("group_id","member_no"),
	CONSTRAINT "memberships_user_once" UNIQUE("user_id","group_id"),
	CONSTRAINT "memberships_member_no" CHECK ("memberships"."member_no" between 1 and 20)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transfer_voids" (
	"transfer_id" uuid PRIMARY KEY NOT NULL,
	"group_id" uuid NOT NULL,
	"author_no" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transfers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"from_no" smallint NOT NULL,
	"to_no" smallint NOT NULL,
	"amount" bigint NOT NULL,
	"author_no" smallint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"key" uuid NOT NULL,
	CONSTRAINT "transfers_id_group" UNIQUE("id","group_id"),
	CONSTRAINT "transfers_key" UNIQUE("group_id","key"),
	CONSTRAINT "transfers_amount" CHECK ("transfers"."amount" between 1 and 3000000000000),
	CONSTRAINT "transfers_two_sides" CHECK ("transfers"."from_no" <> "transfers"."to_no"),
	CONSTRAINT "transfers_author_side" CHECK ("transfers"."author_no" in ("transfers"."from_no", "transfers"."to_no"))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_email_lower" CHECK ("users"."email" = lower("users"."email")),
	CONSTRAINT "users_name_length" CHECK (char_length("users"."name") between 1 and 50)
);
--> statement-breakpoint
ALTER TABLE "expense_shares" ADD CONSTRAINT "expense_shares_expense" FOREIGN KEY ("expense_id","group_id") REFERENCES "public"."expenses"("id","group_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_shares" ADD CONSTRAINT "expense_shares_member" FOREIGN KEY ("group_id","member_no") REFERENCES "public"."memberships"("group_id","member_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_voids" ADD CONSTRAINT "expense_voids_expense" FOREIGN KEY ("expense_id","group_id") REFERENCES "public"."expenses"("id","group_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense_voids" ADD CONSTRAINT "expense_voids_author" FOREIGN KEY ("group_id","author_no") REFERENCES "public"."memberships"("group_id","member_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_payer" FOREIGN KEY ("group_id","payer_no") REFERENCES "public"."memberships"("group_id","member_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_author" FOREIGN KEY ("group_id","author_no") REFERENCES "public"."memberships"("group_id","member_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_replaces" FOREIGN KEY ("replaces_id","group_id") REFERENCES "public"."expenses"("id","group_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invites" ADD CONSTRAINT "invites_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_voids" ADD CONSTRAINT "transfer_voids_transfer" FOREIGN KEY ("transfer_id","group_id") REFERENCES "public"."transfers"("id","group_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfer_voids" ADD CONSTRAINT "transfer_voids_author" FOREIGN KEY ("group_id","author_no") REFERENCES "public"."memberships"("group_id","member_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_from" FOREIGN KEY ("group_id","from_no") REFERENCES "public"."memberships"("group_id","member_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transfers" ADD CONSTRAINT "transfers_to" FOREIGN KEY ("group_id","to_no") REFERENCES "public"."memberships"("group_id","member_no") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "expense_shares_group" ON "expense_shares" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "expense_voids_group" ON "expense_voids" USING btree ("group_id");--> statement-breakpoint
CREATE UNIQUE INDEX "invites_one_live" ON "invites" USING btree ("group_id") WHERE "invites"."revoked_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "memberships_one_creator" ON "memberships" USING btree ("group_id") WHERE "memberships"."is_creator";--> statement-breakpoint
CREATE INDEX "sessions_user" ON "sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transfer_voids_group" ON "transfer_voids" USING btree ("group_id");