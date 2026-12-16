CREATE TABLE "pitch_photos" (
	"id" serial PRIMARY KEY NOT NULL,
	"prospect_id" integer NOT NULL,
	"key" varchar(32) NOT NULL,
	"mime" varchar(20) NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"data" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pitch_photos_key_unique" UNIQUE("key")
);
--> statement-breakpoint
ALTER TABLE "pitch_photos" ADD CONSTRAINT "pitch_photos_prospect_id_prospects_id_fk" FOREIGN KEY ("prospect_id") REFERENCES "public"."prospects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pitch_photos_prospect_idx" ON "pitch_photos" USING btree ("prospect_id","position");