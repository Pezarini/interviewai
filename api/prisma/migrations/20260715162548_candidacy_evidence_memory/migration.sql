-- AlterTable
ALTER TABLE "resume_analyses" ADD COLUMN     "evidence_memory" JSONB;

-- AlterTable
ALTER TABLE "resume_recommendations" ADD COLUMN     "evidence_id" TEXT,
ADD COLUMN     "requirement_id" TEXT;
