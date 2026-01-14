import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateOnboardingDto } from './user.dto';

@Injectable()
export class UserService {
  constructor(private prisma: PrismaService) {}

  async completeOnboarding(userId: string, data: CreateOnboardingDto) {
    // First, ensure user exists (or create if needed)
    const user = await this.prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: {
        id: userId,
        email: '', // Will be updated if we have email info
      },
    });

    // Check if profile exists
    const existingProfile = await this.prisma.userProfile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      // Update existing profile
      return await this.prisma.userProfile.update({
        where: { userId },
        data: {
          professionalArea: data.professional_area,
          currentPosition: data.current_position,
          seniority: data.seniority,
          interviewType: data.interview_type,
          interviewLanguage: data.interview_language,
          objective: data.objective,
        },
      });
    }

    // Create new profile
    return await this.prisma.userProfile.create({
      data: {
        userId,
        professionalArea: data.professional_area,
        currentPosition: data.current_position,
        seniority: data.seniority,
        interviewType: data.interview_type,
        interviewLanguage: data.interview_language,
        objective: data.objective,
      },
    });
  }

  async getProfile(userId: string) {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!profile) {
      return null;
    }

    return profile;
  }

  async checkOnboardingStatus(userId: string): Promise<boolean> {
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
    });
    return profile !== null;
  }
}
