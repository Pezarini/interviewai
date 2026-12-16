import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { OnboardingService } from './onboarding.service';
import { NextAuthGuard } from '../../common/guards/next-auth.guard';
import { CurrentUser } from '../../common/decorators/user.decorator';
import { CreateOnboardingDto } from './onboarding.dto';

@Controller('onboarding')
@UseGuards(NextAuthGuard)
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async completeOnboarding(
    @CurrentUser() user: any,
    @Body() data: CreateOnboardingDto,
  ) {
    await this.onboardingService.completeOnboarding(user.id, data);
    return { success: true };
  }

  @Get('check')
  async checkOnboardingStatus(@CurrentUser() user: any) {
    const hasProfile = await this.onboardingService.checkOnboardingStatus(
      user.id,
    );
    return { hasProfile };
  }

  @Get()
  async getOnboardingProfile(@CurrentUser() user: any) {
    const profile = await this.onboardingService.getOnboardingProfile(user.id);

    if (!profile) {
      return { profile: null };
    }

    return { profile };
  }
}
