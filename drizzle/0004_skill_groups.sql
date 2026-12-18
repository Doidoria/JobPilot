ALTER TABLE "posting_skills" ADD COLUMN "group_no" smallint;--> statement-breakpoint
ALTER TABLE "posting_skills" ADD COLUMN "group_min" smallint;--> statement-breakpoint
ALTER TABLE "posting_skills" ADD CONSTRAINT "posting_skills_group_pair" CHECK (("posting_skills"."group_no" is null) = ("posting_skills"."group_min" is null));--> statement-breakpoint
ALTER TABLE "posting_skills" ADD CONSTRAINT "posting_skills_group_values" CHECK ("posting_skills"."group_no" is null or ("posting_skills"."group_no" >= 1 and "posting_skills"."group_min" >= 1));