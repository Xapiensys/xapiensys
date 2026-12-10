CREATE TABLE "agenda_picks" (
	"idea_id" varchar(40) PRIMARY KEY NOT NULL,
	"canal" varchar(16) NOT NULL,
	"dia" date NOT NULL,
	"estado" varchar(12) NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	"hecho" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "agenda_picks_dia_idx" ON "agenda_picks" USING btree ("dia");