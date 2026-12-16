import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { UserService } from './user.service';
import { NextAuthGuard } from '../../common/guards/next-auth.guard';
import { CurrentUser } from '../../common/decorators/user.decorator';
import { CreateOnboardingDto } from './user.dto';

@Controller('user')
@UseGuards(NextAuthGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post('onboarding')
  @HttpCode(HttpStatus.OK)
  async completeOnboarding(
    @CurrentUser() user: any,
    @Body() data: CreateOnboardingDto,
  ) {
    await this.userService.completeOnboarding(user.id, data);
    return { success: true };
  }

  @Get('onboarding/check')
  async checkOnboardingStatus(@CurrentUser() user: any) {
    const hasProfile = await this.userService.checkOnboardingStatus(user.id);
    return { hasProfile };
  }

  @Get('profile')
  async getProfile(@CurrentUser() user: any) {
    const profile = await this.userService.getProfile(user.id);
    if (!profile) {
      return { profile: null };
    }
    return { profile };
  }
}
