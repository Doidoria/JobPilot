CREATE TYPE "public"."work_style" AS ENUM('ONSITE', 'HYBRID', 'REMOTE');--> statement-breakpoint
ALTER TABLE "postings" ADD COLUMN "location" text;--> statement-breakpoint
ALTER TABLE "postings" ADD COLUMN "work_style" "work_style";--> statement-breakpoint
ALTER TABLE "postings" ADD COLUMN "employment_note" text;--> statement-breakpoint
ALTER TABLE "postings" ADD COLUMN "career_note" text;--> statement-breakpoint
ALTER TABLE "postings" ADD COLUMN "hiring_steps" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "postings" ADD COLUMN "documents" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "postings" ADD COLUMN "extra_preferences" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "postings" ADD CONSTRAINT "postings_location_len_check" CHECK ("postings"."location" is null or char_length("postings"."location") <= 50);--> statement-breakpoint
ALTER TABLE "postings" ADD CONSTRAINT "postings_employment_note_len_check" CHECK ("postings"."employment_note" is null or char_length("postings"."employment_note") <= 200);--> statement-breakpoint
ALTER TABLE "postings" ADD CONSTRAINT "postings_career_note_len_check" CHECK ("postings"."career_note" is null or char_length("postings"."career_note") <= 200);