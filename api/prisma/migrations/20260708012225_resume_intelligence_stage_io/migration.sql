-- AlterTable
ALTER TABLE "resume_analysis_stage_runs" ADD COLUMN     "input" JSONB,
ADD COLUMN     "model" TEXT;
