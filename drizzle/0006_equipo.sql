CREATE TABLE "demo_sites" (
	"id" serial PRIMARY KEY NOT NULL,
	"prospect_id" integer NOT NULL,
	"token" varchar(32) NOT NULL,
	"data" jsonb NOT NULL,
	"status" varchar(10) DEFAULT 'borrador' NOT NULL,
	"expires_at" timestamp with time zone,
	"views" integer DEFAULT 0 NOT NULL,
	"last_view_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "demo_sites_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "pitch_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"demo_id" integer NOT NULL,
	"mode" varchar(10) NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"scenes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"total_ms" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prospect_visits" (
	"id" serial PRIMARY KEY NOT NULL,
	"prospect_id" integer NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"outcome" varchar(12) NOT NULL,
	"reason" varchar(12),
	"note" text
);
--> statement-breakpoint
CREATE TABLE "prospects" (
	"id" serial PRIMARY KEY NOT NULL,
	"dedupe_key" varchar(200) NOT NULL,
	"name" text NOT NULL,
	"rubro" varchar(16) NOT NULL,
	"category" text,
	"address" text,
	"district" text,
	"phone" varchar(32),
	"website" text,
	"rating" double precision,
	"reviews" integer,
	"maps_url" text,
	"hours" text[] DEFAULT '{}' NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"score" integer DEFAULT 0 NOT NULL,
	"priority" varchar(1) DEFAULT 'C' NOT NULL,
	"score_parts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"products_fit" text[] DEFAULT '{}' NOT NULL,
	"manual_adjust" integer DEFAULT 0 NOT NULL,
	"status" varchar(12) DEFAULT 'nuevo' NOT NULL,
	"notes" text,
	"route_date" date,
	"route_order" integer,
	"next_action_at" date,
	"lead_id" integer,
	"origin" varchar(10) DEFAULT 'captura' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prospects_dedupe_key_unique" UNIQUE("dedupe_key")
);
--> statement-breakpoint
ALTER TABLE "demo_sites" ADD CONSTRAINT "demo_sites_prospect_id_prospects_id_fk" FOREIGN KEY ("prospect_id") REFERENCES "public"."prospects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pitch_sessions" ADD CONSTRAINT "pitch_sessions_demo_id_demo_sites_id_fk" FOREIGN KEY ("demo_id") REFERENCES "public"."demo_sites"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prospect_visits" ADD CONSTRAINT "prospect_visits_prospect_id_prospects_id_fk" FOREIGN KEY ("prospect_id") REFERENCES "public"."prospects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prospects" ADD CONSTRAINT "prospects_lead_id_contacts_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demo_sites_prospect_idx" ON "demo_sites" USING btree ("prospect_id");--> statement-breakpoint
CREATE INDEX "pitch_sessions_demo_idx" ON "pitch_sessions" USING btree ("demo_id");--> statement-breakpoint
CREATE INDEX "prospect_visits_prospect_idx" ON "prospect_visits" USING btree ("prospect_id");--> statement-breakpoint
CREATE INDEX "prospects_status_idx" ON "prospects" USING btree ("status");--> statement-breakpoint
CREATE INDEX "prospects_priority_idx" ON "prospects" USING btree ("priority","score");--> statement-breakpoint
CREATE INDEX "prospects_route_idx" ON "prospects" USING btree ("route_date");