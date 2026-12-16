import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOnboardingDto } from './onboarding.dto';

@Injectable()
export class OnboardingService {
  constructor(private prisma: PrismaService) {}

  async completeOnboarding(
    userId: string,
    data: CreateOnboardingDto,
  ): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const existingProfile = await this.prisma.userProfile.findUnique({
      where: { userId },
    });

    const profileData = {
      professionalArea: data.professional_area ?? 'tecnologia',
      currentPosition: data.current_position ?? '',
      role: data.role ?? null,
      seniority: data.seniority,
      interviewType: data.interview_type,
      interviewLanguage: data.interview_language ?? 'pt',
      objective: data.objective,
      preferences:
        data.preferences === undefined
          ? Prisma.DbNull
          : (data.preferences as Prisma.InputJsonValue),
    };

    if (existingProfile) {
      return await this.prisma.userProfile.update({
        where: { userId },
        data: profileData,
      });
    }

    return await this.prisma.userProfile.create({
      data: {
        userId,
        ...profileData,
      },
    });
  }

  async checkOnboardingStatus(userId: string): Promise<boolean> {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
    });

    return profile !== null;
  }

  async getOnboardingProfile(userId: string): Promise<any | null> {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            createdAt: true,
          },
        },
      },
    });

    return profile;
  }
}
