-- Replaces the flat feedback columns with a single structured `report` JSONB
-- payload. `overall_score` is kept for fast history listing.
ALTER TABLE "interview_feedbacks" DROP COLUMN "strengths";
ALTER TABLE "interview_feedbacks" DROP COLUMN "weaknesses";
ALTER TABLE "interview_feedbacks" DROP COLUMN "recommendations";
ALTER TABLE "interview_feedbacks" DROP COLUMN "detailed_analysis";

ALTER TABLE "interview_feedbacks" ADD COLUMN "report" JSONB NOT NULL DEFAULT '{}';
ALTER TABLE "interview_feedbacks" ALTER COLUMN "report" DROP DEFAULT;
