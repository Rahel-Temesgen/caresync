import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { IsString, MaxLength, MinLength } from 'class-validator';
import { Role } from '@prisma/client';
import { CurrentActor, SessionAuthGuard, RolesGuard, CsrfGuard, Roles, type Actor } from '../middleware/auth';
import { StudentService } from '../services/student.service';
import { SchoolAiService } from '../services/school-ai.service';

class StudentAssistantDto { @IsString() @MinLength(2) @MaxLength(2000) question!: string; }

@Controller('student/me')
@UseGuards(SessionAuthGuard, CsrfGuard, RolesGuard)
@Roles(Role.STUDENT)
export class StudentController {
  constructor(private readonly service: StudentService, private readonly ai: SchoolAiService) {}
  @Get() me(@CurrentActor() a: Actor) { return this.service.me(a); }
  @Get('dashboard') dashboard(@CurrentActor() a: Actor, @Query('date') date?: string) { return this.service.dashboard(a, date); }
  @Get('attendance') attendance(@CurrentActor() a: Actor, @Query('from') from?: string, @Query('to') to?: string) { return this.service.attendance(a, from, to); }
  @Get('assignments') assignments(@CurrentActor() a: Actor) { return this.service.assignments(a); }
  @Get('materials') materials(@CurrentActor() a: Actor) { return this.service.materials(a); }
  @Get('materials/:id/download/:fileName') downloadMaterial(@CurrentActor() a: Actor, @Param('id') id: string, @Param('fileName') fileName: string) { return this.service.downloadMaterial(a, id, fileName); }
  @Get('timetable') timetable(@CurrentActor() a: Actor, @Query('date') date?: string) { return this.service.timetable(a, date); }
  @Get('announcements') announcements(@CurrentActor() a: Actor) { return this.service.announcements(a); }
  @Get('progress') progress(@CurrentActor() a: Actor) { return this.service.progress(a); }
  @Get('notifications') notifications(@CurrentActor() a: Actor) { return this.service.notifications(a); }
  @Patch('notifications/:id/read') read(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.markNotificationRead(a, id); }
  @Get('weekly-report') weekly(@CurrentActor() a: Actor, @Query('weekStart') week?: string) { return this.service.weeklyReport(a, week); }
  @Post('assistant') assistant(@CurrentActor() a: Actor, @Body() dto: StudentAssistantDto) { return this.service.askAssistant(a, dto.question, this.ai); }
}
