ALTER TABLE "interview_sessions"
ADD COLUMN IF NOT EXISTS "last_activity_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "interview_turns"
ADD COLUMN IF NOT EXISTS "score_clarity" INTEGER,
ADD COLUMN IF NOT EXISTS "score_depth" INTEGER,
ADD COLUMN IF NOT EXISTS "score_relevance" INTEGER,
ADD COLUMN IF NOT EXISTS "score_structure" INTEGER,
ADD COLUMN IF NOT EXISTS "improvement_tip" TEXT;

UPDATE "interview_sessions"
SET "last_activity_at" = COALESCE("updated_at", "created_at")
WHERE "last_activity_at" IS NULL;
