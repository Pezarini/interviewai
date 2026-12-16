import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { AiModule } from '../ai/ai.module';
import { RiAnalysesController } from './controllers/ri-analyses.controller';
import { RiDocumentsController } from './controllers/ri-documents.controller';
import { RiOpportunitiesController } from './controllers/ri-opportunities.controller';
import { RiRecommendationsController } from './controllers/ri-recommendations.controller';
import { RiVersionsController } from './controllers/ri-versions.controller';
import { ExportService } from './export/export.service';
import { FileParserService } from './parsing/file-parser.service';
import { AnalysisFinalizerService } from './pipeline/analysis-finalizer.service';
import { PipelineOrchestratorService } from './pipeline/pipeline-orchestrator.service';
import { RiLlmService } from './pipeline/ri-llm.service';
import { RiPromptLoaderService } from './pipeline/ri-prompt-loader.service';
import { EvidenceMatchingStage } from './pipeline/stages/evidence-matching.stage';
import { GapDetectionStage } from './pipeline/stages/gap-detection.stage';
import { JobExtractionStage } from './pipeline/stages/job-extraction.stage';
import { RecommendationStage } from './pipeline/stages/recommendation.stage';
import { ResumeExtractionStage } from './pipeline/stages/resume-extraction.stage';
import { AnalysisService } from './services/analysis.service';
import { DocumentService } from './services/document.service';
import { EvidenceInvestigationService } from './services/evidence-investigation.service';
import { FieldSuggestionService } from './services/field-suggestion.service';
import { OpportunityService } from './services/opportunity.service';
import { RecommendationService } from './services/recommendation.service';
import { RewriteService } from './services/rewrite.service';
import { VersionService } from './services/version.service';

/**
 * Resume Intelligence — diagnóstico de candidatura (vaga × currículo).
 *
 * Entregue até aqui: E2-E3 (oportunidade, documentos, criação de análise),
 * E4-E5 (pipeline Fase A completo até READY, com diagnóstico e recomendações),
 * E6 (decisões + rewrite determinístico + versionamento) e E7 (exportação
 * DOCX/PDF on-demand + histórico de versões). Integração com entrevistas (E8)
 * entra na próxima etapa do plano.
 */
@Module({
  imports: [ConfigModule, AiModule],
  controllers: [
    RiOpportunitiesController,
    RiDocumentsController,
    RiAnalysesController,
    RiRecommendationsController,
    RiVersionsController,
  ],
  providers: [
    PrismaService,
    RiPromptLoaderService,
    RiLlmService,
    FileParserService,
    FieldSuggestionService,
    OpportunityService,
    DocumentService,
    AnalysisService,
    RecommendationService,
    EvidenceInvestigationService,
    RewriteService,
    VersionService,
    ExportService,
    JobExtractionStage,
    ResumeExtractionStage,
    EvidenceMatchingStage,
    GapDetectionStage,
    RecommendationStage,
    AnalysisFinalizerService,
    PipelineOrchestratorService,
  ],
  exports: [],
})
export class ResumeIntelligenceModule {}
