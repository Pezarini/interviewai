-- Add preferences JSONB column to user_profile.
-- This column was added to schema.prisma without a corresponding migration.
-- Using ADD COLUMN IF NOT EXISTS so this is safe to run on databases that
-- already have the column (e.g., via a prior `prisma db push`).
ALTER TABLE "user_profile"
  ADD COLUMN IF NOT EXISTS "preferences" JSONB;
