ALTER TABLE "interview_turns"
ADD COLUMN IF NOT EXISTS "main_gap" TEXT,
ADD COLUMN IF NOT EXISTS "suggested_next_intent" TEXT,
ADD COLUMN IF NOT EXISTS "decision_rationale" TEXT;
