CREATE TABLE "page_views" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"path" varchar(200) NOT NULL,
	"referrer" varchar(120),
	"device" varchar(8) NOT NULL,
	"visitor" varchar(16) NOT NULL,
	"utm_source" varchar(60)
);
--> statement-breakpoint
CREATE INDEX "page_views_created_at_idx" ON "page_views" USING btree ("created_at");