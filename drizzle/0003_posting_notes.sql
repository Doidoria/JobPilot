ALTER TABLE "postings" ADD COLUMN "memo" text;--> statement-breakpoint
ALTER TABLE "postings" ADD COLUMN "interview_on" date;--> statement-breakpoint
ALTER TABLE "postings" ADD CONSTRAINT "postings_memo_len_check" CHECK ("postings"."memo" is null or char_length("postings"."memo") <= 2000);