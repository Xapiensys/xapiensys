CREATE TABLE "demo_media" (
	"id" serial PRIMARY KEY NOT NULL,
	"prospect_id" integer NOT NULL,
	"key" varchar(40) NOT NULL,
	"origin" varchar(8) NOT NULL,
	"source_url" text,
	"mime" varchar(20) NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"size" integer NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "demo_media_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "demo_sites" ADD COLUMN "wanted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "demo_sites" ADD COLUMN "domain" varchar(120);--> statement-breakpoint
ALTER TABLE "demo_sites" ADD COLUMN "repo" varchar(160);--> statement-breakpoint
ALTER TABLE "demo_sites" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "demo_sites" ADD COLUMN "case_ok" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "demo_sites" ADD COLUMN "case_summary" text;--> statement-breakpoint
ALTER TABLE "prospects" ADD COLUMN "photos" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "demo_media" ADD CONSTRAINT "demo_media_prospect_id_prospects_id_fk" FOREIGN KEY ("prospect_id") REFERENCES "public"."prospects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "demo_media_prospect_idx" ON "demo_media" USING btree ("prospect_id");