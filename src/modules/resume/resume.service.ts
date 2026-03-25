import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, UserProfile } from '@prisma/client';
import { randomUUID } from 'crypto';
import { PDFParse } from 'pdf-parse';
import { AiService } from '../ai/ai.service';
import { GeneratedResumeProfile } from '../ai/ai.types';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class ResumeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
  ) {}

  async getResumeProfile(userId: string) {
    const rows = await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
      SELECT *
      FROM "user_resume_profiles"
      WHERE "user_id" = ${userId}
      LIMIT 1
    `);

    if (!rows[0]) {
      throw new NotFoundException('Resume not found');
    }

    return this.mapResume(rows[0]);
  }

  async getResumeContext(userId: string): Promise<GeneratedResumeProfile | null> {
    const rows = await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
      SELECT *
      FROM "user_resume_profiles"
      WHERE "user_id" = ${userId}
      LIMIT 1
    `);

    if (!rows[0]) {
      return null;
    }

    return {
      summary: rows[0].summary,
      structuredData: rows[0].structured_data,
    };
  }

  async uploadResume(userId: string, file?: any) {
    if (!file) {
      throw new BadRequestException('Resume file is required');
    }

    if (file.mimetype !== 'application/pdf') {
      throw new BadRequestException('Only PDF resumes are supported');
    }

    const profile = await this.prisma.userProfile.findUnique({ where: { userId } });
    if (!profile) {
      throw new BadRequestException('Complete onboarding before uploading a resume');
    }

    const rawText = await this.extractPdfText(file.buffer);
    if (!rawText.trim()) {
      throw new BadRequestException('Could not extract text from the PDF');
    }

    const generatedProfile = await this.aiService.generateResumeProfile(rawText, profile);
    const existingRows = await this.prisma.$queryRaw<Array<any>>(Prisma.sql`
      SELECT "id"
      FROM "user_resume_profiles"
      WHERE "user_id" = ${userId}
      LIMIT 1
    `);

    const resumeId = existingRows[0]?.id || randomUUID();

    await this.prisma.$executeRaw(Prisma.sql`
      INSERT INTO "user_resume_profiles"
        ("id", "user_id", "file_name", "raw_text", "summary", "structured_data", "parsing_status", "created_at", "updated_at")
      VALUES
        (
          ${resumeId},
          ${userId},
          ${file.originalname},
          ${rawText},
          ${generatedProfile.summary},
          ${JSON.stringify(generatedProfile.structuredData)}::jsonb,
          'completed',
          NOW(),
          NOW()
        )
      ON CONFLICT ("user_id") DO UPDATE SET
        "file_name" = EXCLUDED."file_name",
        "raw_text" = EXCLUDED."raw_text",
        "summary" = EXCLUDED."summary",
        "structured_data" = EXCLUDED."structured_data",
        "parsing_status" = EXCLUDED."parsing_status",
        "updated_at" = NOW()
    `);

    return this.getResumeProfile(userId);
  }

  private async extractPdfText(buffer: Buffer): Promise<string> {
    const parser = new PDFParse({ data: buffer });
    try {
      const data = await parser.getText();
      return data.text.replace(/\s+/g, ' ').trim();
    } finally {
      await parser.destroy();
    }
  }

  private mapResume(row: any) {
    return {
      id: row.id,
      userId: row.user_id,
      fileName: row.file_name,
      summary: row.summary,
      structuredData: row.structured_data,
      parsingStatus: row.parsing_status,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
