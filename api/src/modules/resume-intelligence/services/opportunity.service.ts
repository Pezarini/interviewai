import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';
import { CreateOpportunityDto } from '../dto/create-opportunity.dto';
import { UpdateOpportunityDto } from '../dto/update-opportunity.dto';

const OPPORTUNITY_SELECT = {
  id: true,
  company: true,
  roleTitle: true,
  seniority: true,
  workModel: true,
  location: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class OpportunityService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateOpportunityDto) {
    return this.prisma.jobOpportunity.create({
      data: {
        userId,
        rawDescription: dto.description,
        company: dto.company ?? null,
        roleTitle: dto.roleTitle ?? null,
        seniority: dto.seniority ?? null,
        workModel: dto.workModel ?? null,
        location: dto.location ?? null,
      },
      select: OPPORTUNITY_SELECT,
    });
  }

  async list(userId: string) {
    return this.prisma.jobOpportunity.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: OPPORTUNITY_SELECT,
    });
  }

  async update(userId: string, id: string, dto: UpdateOpportunityDto) {
    const existing = await this.prisma.jobOpportunity.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Opportunity not found');
    }

    return this.prisma.jobOpportunity.update({
      where: { id },
      data: {
        ...(dto.company !== undefined && { company: dto.company }),
        ...(dto.roleTitle !== undefined && { roleTitle: dto.roleTitle }),
        ...(dto.seniority !== undefined && { seniority: dto.seniority }),
        ...(dto.workModel !== undefined && { workModel: dto.workModel }),
        ...(dto.location !== undefined && { location: dto.location }),
      },
      select: OPPORTUNITY_SELECT,
    });
  }
}
