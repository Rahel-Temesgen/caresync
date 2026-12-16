import { BadRequestException, Body, Controller, Get, Param, Post, Query, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { IsArray, IsBoolean, IsDateString, IsIn, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CurrentActor, SessionAuthGuard, RolesGuard, CsrfGuard, Roles, type Actor } from '../middleware/auth';
import { TeacherService } from '../services/teacher.service';
import { SchoolAiService } from '../services/school-ai.service';

class AssignmentDto {
  @IsUUID() teachingAssignmentId!: string;
  @IsString() @MinLength(2) @MaxLength(180) title!: string;
  @IsString() @MinLength(1) @MaxLength(10000) instructions!: string;
  @IsIn(['HOMEWORK', 'CLASSWORK', 'PROJECT']) type!: 'HOMEWORK' | 'CLASSWORK' | 'PROJECT';
  @IsOptional() @IsDateString() dueAt?: string;
}
class MaterialDto {
  @IsUUID() teachingAssignmentId!: string;
  @IsString() @MinLength(2) @MaxLength(180) title!: string;
  @IsOptional() @IsString() @MaxLength(4000) description?: string;
  @IsIn(['DOCUMENT', 'VIDEO', 'LINK', 'WORKSHEET']) type!: 'DOCUMENT' | 'VIDEO' | 'LINK' | 'WORKSHEET';
}
type UploadedMaterialFile = { originalname: string; mimetype: string; buffer: Buffer; size: number };
class AttendanceItemDto {
  @IsUUID() studentId!: string;
  @IsIn(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED']) status!: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED';
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
class AttendanceDto {
  @IsDateString() date!: string;
  @IsArray() @ValidateNested({ each: true }) @Type(() => AttendanceItemDto) items!: AttendanceItemDto[];
}
class AssessmentDto {
  @IsUUID() teachingAssignmentId!: string;
  @IsUUID() termId!: string;
  @IsString() @MinLength(2) @MaxLength(180) title!: string;
  @IsIn(['QUIZ', 'TEST', 'PROJECT', 'ORAL']) type!: 'QUIZ' | 'TEST' | 'PROJECT' | 'ORAL';
  @IsNumber() @Min(0.01) @Max(10000) maxScore!: number;
  @IsDateString() assessedAt!: string;
}
class GradeDto { @IsUUID() assessmentId!: string; @IsUUID() studentId!: string; @IsNumber() @Min(0) score!: number; @IsOptional() @IsString() @MaxLength(500) comment?: string; }
class AnnouncementDto { @IsUUID() classSectionId!: string; @IsString() @MinLength(2) @MaxLength(180) title!: string; @IsString() @MinLength(1) @MaxLength(10000) body!: string; }
class RecommendationDto { @IsUUID() studentId!: string; @IsString() @MinLength(2) @MaxLength(160) title!: string; @IsString() @MinLength(1) @MaxLength(4000) details!: string; @IsOptional() @IsDateString() dueAt?: string; }
class SkillAssessmentDto { @IsUUID() studentId!: string; @IsIn(['READING', 'WRITING', 'LISTENING', 'SPEAKING']) skill!: 'READING' | 'WRITING' | 'LISTENING' | 'SPEAKING'; @IsNumber() @Min(0) @Max(100) scorePercent!: number; @IsString() @MinLength(1) @MaxLength(60) level!: string; @IsOptional() @IsString() @MaxLength(500) feedback?: string; @IsDateString() assessedAt!: string; }
class BehaviorDto { @IsUUID() studentId!: string; @IsIn(['POSITIVE', 'NEUTRAL', 'NEEDS_SUPPORT']) severity!: 'POSITIVE' | 'NEUTRAL' | 'NEEDS_SUPPORT'; @IsString() @MinLength(2) @MaxLength(140) title!: string; @IsString() @MinLength(1) @MaxLength(4000) details!: string; @IsOptional() @IsBoolean() parentVisible = false; }
class WeeklyReportDto { @IsUUID() studentId!: string; @IsDateString() weekStart!: string; @IsString() @MinLength(1) @MaxLength(5000) summary!: string; }
class MessageDto { @IsString() @MinLength(1) @MaxLength(5000) body!: string; }
class TeacherStatusDto { @IsDateString() date!: string; @IsOptional() @IsIn(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED']) status: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED' = 'PRESENT'; @IsOptional() @IsString() @MaxLength(300) note?: string; }
class ActivityDto { @IsUUID() studentId!: string; @IsString() @MinLength(2) @MaxLength(160) title!: string; @IsString() @MinLength(2) @MaxLength(80) category!: string; @IsDateString() occurredAt!: string; @IsOptional() @IsString() @MaxLength(500) note?: string; }
class AiFeedbackDto { @IsUUID() studentId!: string; @IsOptional() @IsString() @MaxLength(1000) focus?: string; }

@Controller('teacher/me')
@UseGuards(SessionAuthGuard, CsrfGuard, RolesGuard)
@Roles(Role.TEACHER)
export class TeacherController {
  constructor(private readonly service: TeacherService, private readonly ai: SchoolAiService) {}
  @Get('classes') classes(@CurrentActor() a: Actor) { return this.service.classes(a); }
  @Get('teaching-assignments') teachingAssignments(@CurrentActor() a: Actor) { return this.service.teachingAssignments(a); }
  @Get('classes/:id/students') students(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.students(a, id); }
  @Get('timetable') timetable(@CurrentActor() a: Actor) { return this.service.timetable(a); }
  @Get('attendance') teacherAttendance(@CurrentActor() a: Actor, @Query('date') date?: string) { return this.service.teacherAttendance(a, date); }
  @Post('attendance') saveTeacherAttendance(@CurrentActor() a: Actor, @Body() dto: TeacherStatusDto) { return this.service.setTeacherAttendance(a, dto.date, dto.status, dto.note); }
  @Get('activities') activities(@CurrentActor() a: Actor) { return this.service.activities(a); }
  @Post('activities') createActivity(@CurrentActor() a: Actor, @Body() dto: ActivityDto) { return this.service.createActivity(a, dto); }
  @Get('assignments') assignments(@CurrentActor() a: Actor) { return this.service.assignments(a); }
  @Post('assignments') createAssignment(@CurrentActor() a: Actor, @Body() dto: AssignmentDto) { return this.service.createAssignment(a, dto); }
  @Get('materials') materials(@CurrentActor() a: Actor) { return this.service.materials(a); }
  @Post('materials')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 25 * 1024 * 1024 } }))
  createMaterial(@CurrentActor() a: Actor, @Body() dto: MaterialDto, @UploadedFile() file?: UploadedMaterialFile) {
    if (!file) throw new BadRequestException('Choose a learning file to upload.');
    return this.service.createMaterial(a, dto, file);
  }
  @Get('classes/:id/attendance') attendance(@CurrentActor() a: Actor, @Param('id') id: string, @Query('date') date?: string) { return this.service.attendance(a, id, date); }
  @Get('classes/:id/attendance-calendar') attendanceCalendar(@CurrentActor() a: Actor, @Param('id') id: string, @Query('from') from: string, @Query('to') to: string) { return this.service.attendanceCalendar(a, id, from, to); }
  @Post('classes/:id/attendance') saveAttendance(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: AttendanceDto) { return this.service.saveAttendance(a, id, dto.date, dto.items); }
  @Get('assessments') assessments(@CurrentActor() a: Actor) { return this.service.assessments(a); }
  @Post('assessments') createAssessment(@CurrentActor() a: Actor, @Body() dto: AssessmentDto) { return this.service.createAssessment(a, dto); }
  @Post('grades') grade(@CurrentActor() a: Actor, @Body() dto: GradeDto) { return this.service.saveGrade(a, dto.assessmentId, dto.studentId, dto.score, dto.comment); }
  @Get('announcements') announcements(@CurrentActor() a: Actor) { return this.service.announcements(a); }
  @Post('announcements') createAnnouncement(@CurrentActor() a: Actor, @Body() dto: AnnouncementDto) { return this.service.createAnnouncement(a, dto); }
  @Post('recommendations') recommendation(@CurrentActor() a: Actor, @Body() dto: RecommendationDto) { return this.service.createRecommendation(a, dto); }
  @Post('skills') skill(@CurrentActor() a: Actor, @Body() dto: SkillAssessmentDto) { return this.service.createSkillAssessment(a, dto); }
  @Get('classes/:id/behavior-reports') behavior(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.behaviorReports(a, id); }
  @Post('behavior-reports') behaviorCreate(@CurrentActor() a: Actor, @Body() dto: BehaviorDto) { return this.service.createBehaviorReport(a, dto); }
  @Post('weekly-reports') weeklyReport(@CurrentActor() a: Actor, @Body() dto: WeeklyReportDto) { return this.service.createWeeklyReport(a, dto); }
  @Get('conversations') conversations(@CurrentActor() a: Actor) { return this.service.conversations(a); }
  @Get('conversations/:id/messages') messages(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.messages(a, id); }
  @Post('conversations/:id/messages') send(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: MessageDto) { return this.service.sendMessage(a, id, dto.body); }
  @Get('reports') report(@CurrentActor() a: Actor) { return this.service.report(a); }
  @Post('ai-feedback') aiFeedback(@CurrentActor() a: Actor, @Body() dto: AiFeedbackDto) { return this.service.generateProgressFeedback(a, dto.studentId, dto.focus, this.ai); }
}
