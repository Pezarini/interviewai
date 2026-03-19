import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/user.decorator';
import { NextAuthGuard } from '../../common/guards/next-auth.guard';
import { CreateInterviewDto } from './dto/create-interview.dto';
import { SubmitInterviewAnswerDto } from './dto/submit-interview-answer.dto';
import { InterviewsService } from './interviews.service';

@Controller('interviews')
@UseGuards(NextAuthGuard)
export class InterviewsController {
  constructor(private readonly interviewsService: InterviewsService) {}

  @Get('active')
  async getActiveInterview(@CurrentUser() user: { id: string }): Promise<any> {
    return this.interviewsService.getActiveSession(user.id);
  }

  @Post()
  async createInterview(
    @CurrentUser() user: { id: string },
    @Body() body: CreateInterviewDto,
  ): Promise<any> {
    return this.interviewsService.createSession(
      user.id,
      body.mode,
      body.interviewType,
    );
  }

  @Get()
  async listInterviews(@CurrentUser() user: { id: string }): Promise<any> {
    return this.interviewsService.listSessions(user.id);
  }

  @Get(':id')
  async getInterview(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ): Promise<any> {
    return this.interviewsService.getSession(user.id, id);
  }

  @Post(':id/start')
  async startInterview(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ): Promise<any> {
    return this.interviewsService.startSession(user.id, id);
  }

  @Post(':id/answer')
  async submitAnswer(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
    @Body() body: SubmitInterviewAnswerDto,
  ): Promise<any> {
    return this.interviewsService.submitAnswer(user.id, id, body.answer);
  }

  @Post(':id/finish')
  async finishInterview(
    @CurrentUser() user: { id: string },
    @Param('id') id: string,
  ): Promise<any> {
    return this.interviewsService.finishSession(user.id, id);
  }
}
