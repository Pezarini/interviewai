-- Backend-driven interview engine: role on profile, plan on session, topic on turn.

ALTER TABLE "user_profile"
ADD COLUMN IF NOT EXISTS "role" TEXT;

ALTER TABLE "interview_sessions"
ADD COLUMN IF NOT EXISTS "plan" JSONB;

ALTER TABLE "interview_turns"
ADD COLUMN IF NOT EXISTS "topic_slug" TEXT;
