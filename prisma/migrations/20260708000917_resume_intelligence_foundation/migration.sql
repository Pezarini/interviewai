-- CreateEnum
CREATE TYPE "RiAnalysisStatus" AS ENUM ('PENDING', 'RUNNING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "RiStage" AS ENUM ('JOB_EXTRACTION', 'RESUME_EXTRACTION', 'EVIDENCE_MATCHING', 'GAP_DETECTION', 'RECOMMENDATION', 'RESUME_REWRITE', 'INTERVIEW_CONTEXT');

-- CreateEnum
CREATE TYPE "RiStageStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "RiRecommendationDecision" AS ENUM ('PENDING', 'ACCEPTED', 'EDITED', 'IGNORED');

-- CreateEnum
CREATE TYPE "RiVersionSource" AS ENUM ('ORIGINAL', 'STRENGTHENED');

-- AlterTable
ALTER TABLE "interview_sessions" ADD COLUMN     "resume_analysis_id" TEXT;

-- AlterTable
ALTER TABLE "user_profile" ALTER COLUMN "professional_area" DROP NOT NULL,
ALTER COLUMN "current_position" DROP NOT NULL,
ALTER COLUMN "interview_language" DROP NOT NULL;

-- CreateTable
CREATE TABLE "job_opportunities" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "raw_description" TEXT NOT NULL,
    "company" TEXT,
    "role_title" TEXT,
    "seniority" TEXT,
    "work_model" TEXT,
    "location" TEXT,
    "extracted_data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resume_documents" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "raw_text" TEXT NOT NULL,
    "structured_data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resume_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resume_analyses" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "job_opportunity_id" TEXT NOT NULL,
    "resume_document_id" TEXT NOT NULL,
    "status" "RiAnalysisStatus" NOT NULL DEFAULT 'PENDING',
    "fit_score" INTEGER,
    "fit_label" TEXT,
    "diagnosis" JSONB,
    "failed_stage" "RiStage",
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "resume_analyses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resume_analysis_stage_runs" (
    "id" TEXT NOT NULL,
    "analysis_id" TEXT NOT NULL,
    "stage" "RiStage" NOT NULL,
    "status" "RiStageStatus" NOT NULL DEFAULT 'PENDING',
    "attempt" INTEGER NOT NULL DEFAULT 0,
    "output" JSONB,
    "error_message" TEXT,
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "resume_analysis_stage_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resume_recommendations" (
    "id" TEXT NOT NULL,
    "analysis_id" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "problem" TEXT NOT NULL,
    "job_excerpt" TEXT NOT NULL,
    "resume_excerpt" TEXT,
    "evidence_found" BOOLEAN NOT NULL,
    "suggestion" TEXT NOT NULL,
    "suggested_text" TEXT NOT NULL,
    "target_section" TEXT NOT NULL,
    "target_item_id" TEXT,
    "impact" TEXT NOT NULL,
    "decision" "RiRecommendationDecision" NOT NULL DEFAULT 'PENDING',
    "edited_text" TEXT,
    "decided_at" TIMESTAMP(3),

    CONSTRAINT "resume_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resume_versions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "resume_document_id" TEXT NOT NULL,
    "created_from_analysis_id" TEXT,
    "version_number" INTEGER NOT NULL,
    "source" "RiVersionSource" NOT NULL,
    "content" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resume_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "job_opportunities_user_id_created_at_idx" ON "job_opportunities"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "resume_documents_user_id_created_at_idx" ON "resume_documents"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "resume_analyses_user_id_created_at_idx" ON "resume_analyses"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "resume_analysis_stage_runs_analysis_id_stage_key" ON "resume_analysis_stage_runs"("analysis_id", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "resume_recommendations_analysis_id_order_key" ON "resume_recommendations"("analysis_id", "order");

-- CreateIndex
CREATE UNIQUE INDEX "resume_versions_resume_document_id_version_number_key" ON "resume_versions"("resume_document_id", "version_number");

-- CreateIndex
CREATE INDEX "interview_sessions_resume_analysis_id_idx" ON "interview_sessions"("resume_analysis_id");

-- AddForeignKey
ALTER TABLE "interview_sessions" ADD CONSTRAINT "interview_sessions_resume_analysis_id_fkey" FOREIGN KEY ("resume_analysis_id") REFERENCES "resume_analyses"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_opportunities" ADD CONSTRAINT "job_opportunities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_documents" ADD CONSTRAINT "resume_documents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_analyses" ADD CONSTRAINT "resume_analyses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_analyses" ADD CONSTRAINT "resume_analyses_job_opportunity_id_fkey" FOREIGN KEY ("job_opportunity_id") REFERENCES "job_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_analyses" ADD CONSTRAINT "resume_analyses_resume_document_id_fkey" FOREIGN KEY ("resume_document_id") REFERENCES "resume_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_analysis_stage_runs" ADD CONSTRAINT "resume_analysis_stage_runs_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "resume_analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_recommendations" ADD CONSTRAINT "resume_recommendations_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "resume_analyses"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_versions" ADD CONSTRAINT "resume_versions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_versions" ADD CONSTRAINT "resume_versions_resume_document_id_fkey" FOREIGN KEY ("resume_document_id") REFERENCES "resume_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resume_versions" ADD CONSTRAINT "resume_versions_created_from_analysis_id_fkey" FOREIGN KEY ("created_from_analysis_id") REFERENCES "resume_analyses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
