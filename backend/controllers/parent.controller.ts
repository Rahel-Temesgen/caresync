import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { CurrentActor, SessionAuthGuard, RolesGuard, CsrfGuard, Roles, type Actor } from '../middleware/auth';
import { ParentService } from '../services/parent.service';

class RecommendationDto {
  @IsIn(['OPEN', 'IN_PROGRESS', 'COMPLETED']) status!: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
class StartConversationDto {
  @IsUUID() studentId!: string;
  @IsUUID() teacherId!: string;
  @IsString() @MinLength(1) @MaxLength(5000) message!: string;
}
class MessageDto { @IsString() @MinLength(1) @MaxLength(5000) body!: string; }
class FeedbackDto { @IsUUID() studentId!: string; @IsOptional() @IsUUID() teacherId?: string; @IsString() @MinLength(2) @MaxLength(160) subject!: string; @IsString() @MinLength(1) @MaxLength(5000) message!: string; }

@Controller('parent/me')
@UseGuards(SessionAuthGuard, CsrfGuard, RolesGuard)
@Roles(Role.PARENT)
export class ParentController {
  constructor(private readonly service: ParentService) {}
  @Get('children') children(@CurrentActor() a: Actor) { return this.service.children(a); }
  @Get('children/:studentId/teachers') teachers(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.teachersForChild(a, id); }
  @Get('children/:studentId/dashboard') dashboard(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.dashboard(a, id); }
  @Get('children/:studentId/attendance') attendance(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.attendance(a, id); }
  @Get('children/:studentId/assignments') assignments(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.assignments(a, id); }
  @Get('children/:studentId/behavior-reports') behavior(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.behavior(a, id); }
  @Get('children/:studentId/recommendations') recommendations(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.recommendations(a, id); }
  @Patch('recommendations/:id') complete(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: RecommendationDto) { return this.service.completeRecommendation(a, id, dto.status, dto.note); }
  @Get('children/:studentId/arrival-departure') movements(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.movements(a, id); }
  @Get('children/:studentId/fees') fees(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.fees(a, id); }
  @Get('children/:studentId/star-of-week') star(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.starOfWeek(a, id); }
  @Get('children/:studentId/weekly-report') weeklyReport(@CurrentActor() a: Actor, @Param('studentId') id: string) { return this.service.weeklyReport(a, id); }
  @Get('notifications') notifications(@CurrentActor() a: Actor) { return this.service.notifications(a); }
  @Patch('notifications/:id/read') read(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.markNotificationRead(a, id); }
  @Get('conversations') conversations(@CurrentActor() a: Actor) { return this.service.conversations(a); }
  @Get('feedback') feedback(@CurrentActor() a: Actor) { return this.service.feedback(a); }
  @Post('feedback') submitFeedback(@CurrentActor() a: Actor, @Body() dto: FeedbackDto) { return this.service.submitFeedback(a, dto); }
  @Post('conversations') start(@CurrentActor() a: Actor, @Body() dto: StartConversationDto) { return this.service.startConversation(a, dto.studentId, dto.teacherId, dto.message); }
  @Get('conversations/:id/messages') messages(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.messages(a, id); }
  @Post('conversations/:id/messages') send(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: MessageDto) { return this.service.sendMessage(a, id, dto.body); }
}
