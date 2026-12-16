ALTER TABLE "interview_feedbacks"
  ALTER COLUMN "overall_score" DROP NOT NULL;

ALTER TABLE "interview_feedbacks"
  ADD COLUMN "score_status" TEXT NOT NULL DEFAULT 'AVAILABLE';
