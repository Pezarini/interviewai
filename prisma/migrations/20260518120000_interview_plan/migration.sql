ALTER TABLE "interview_sessions"
ADD COLUMN IF NOT EXISTS "plan" JSONB;
