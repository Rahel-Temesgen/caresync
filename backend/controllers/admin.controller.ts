import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseFilters, UseGuards } from '@nestjs/common';
import { RelationshipType, Role } from '@prisma/client';
import { IsArray, IsBoolean, IsDateString, IsEmail, IsEnum, IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CurrentActor, SessionAuthGuard, RolesGuard, CsrfGuard, Roles, type Actor } from '../middleware/auth';
import { AdminService } from '../services/admin.service';
import { AdminPrismaExceptionFilter } from '../filters/admin-prisma-exception.filter';

class StudentDto {
  @IsString() @MinLength(1) @MaxLength(40) studentNumber!: string;
  @IsString() @MinLength(1) @MaxLength(80) firstName!: string;
  @IsString() @MinLength(1) @MaxLength(80) lastName!: string;
  @IsOptional() @IsString() @MaxLength(80) preferredName?: string;
  @IsOptional() @IsString() @MaxLength(500) profileNote?: string;
  @IsOptional() @IsDateString() dateOfBirth?: string;
  @IsOptional() @IsUUID() classSectionId?: string;
  @IsOptional() @IsUUID() academicYearId?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() @MinLength(10) @MaxLength(128) password?: string;
}
class StudentPatchDto {
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) firstName?: string;
  @IsOptional() @IsString() @MinLength(1) @MaxLength(80) lastName?: string;
  @IsOptional() @IsString() @MaxLength(80) preferredName?: string;
  @IsOptional() @IsDateString() dateOfBirth?: string;
  @IsOptional() @IsString() @MaxLength(500) profileNote?: string;
  @IsOptional() @IsString() @MaxLength(40) studentNumber?: string;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() @MinLength(10) @MaxLength(128) password?: string;
}
class ClassDto { @IsString() @MinLength(1) @MaxLength(100) name!: string; @IsInt() @Min(1) @Max(13) gradeLevel!: number; @IsString() @MinLength(1) @MaxLength(20) sectionCode!: string; }
class ClassPatchDto { @IsOptional() @IsString() @MinLength(1) @MaxLength(100) name?: string; @IsOptional() @IsInt() @Min(1) @Max(13) gradeLevel?: number; @IsOptional() @IsString() @MinLength(1) @MaxLength(20) sectionCode?: string; @IsOptional() @IsBoolean() isActive?: boolean; }
class TermDto { @IsString() @MinLength(1) @MaxLength(80) name!: string; @IsDateString() startDate!: string; @IsDateString() endDate!: string; }
class YearDto { @IsString() @MinLength(1) @MaxLength(80) name!: string; @IsDateString() startDate!: string; @IsDateString() endDate!: string; @IsArray() @ValidateNested({ each: true }) @Type(() => TermDto) terms!: TermDto[]; }
class SubjectDto { @IsString() @MinLength(1) @MaxLength(24) code!: string; @IsString() @MinLength(1) @MaxLength(100) name!: string; }
class SubjectPatchDto { @IsOptional() @IsString() @MinLength(1) @MaxLength(24) code?: string; @IsOptional() @IsString() @MinLength(1) @MaxLength(100) name?: string; @IsOptional() @IsBoolean() isActive?: boolean; }
class ParentDto { @IsEmail() email!: string; @IsString() @MinLength(10) @MaxLength(128) password!: string; @IsString() @MinLength(2) @MaxLength(160) displayName!: string; @IsOptional() @IsString() @MaxLength(40) phone?: string; }
class ParentPatchDto { @IsOptional() @IsEmail() email?: string; @IsOptional() @IsString() @MinLength(2) @MaxLength(160) displayName?: string; @IsOptional() @IsString() @MaxLength(40) phone?: string; @IsOptional() @IsString() @MinLength(10) @MaxLength(128) password?: string; @IsOptional() @IsBoolean() isActive?: boolean; }
class TeacherDto { @IsEmail() email!: string; @IsString() @MinLength(10) @MaxLength(128) password!: string; @IsString() @MinLength(2) @MaxLength(160) displayName!: string; @IsString() @MinLength(1) @MaxLength(40) employeeNumber!: string; @IsOptional() @IsString() @MaxLength(80) title?: string; }
class TeacherPatchDto { @IsOptional() @IsEmail() email?: string; @IsOptional() @IsString() @MinLength(2) @MaxLength(160) displayName?: string; @IsOptional() @IsString() @MinLength(1) @MaxLength(40) employeeNumber?: string; @IsOptional() @IsString() @MaxLength(80) title?: string; @IsOptional() @IsString() @MinLength(10) @MaxLength(128) password?: string; @IsOptional() @IsBoolean() isActive?: boolean; }
class AdministratorDto { @IsEmail() email!: string; @IsString() @MinLength(10) @MaxLength(128) password!: string; @IsString() @MinLength(2) @MaxLength(160) displayName!: string; }
class AdministratorPatchDto { @IsOptional() @IsEmail() email?: string; @IsOptional() @IsString() @MinLength(10) @MaxLength(128) password?: string; @IsOptional() @IsString() @MinLength(2) @MaxLength(160) displayName?: string; @IsOptional() @IsBoolean() isActive?: boolean; }
class ParentStudentDto { @IsUUID() parentId!: string; @IsUUID() studentId!: string; @IsEnum(RelationshipType) relationship!: RelationshipType; @IsOptional() @IsBoolean() isPrimaryContact?: boolean; }
class TeachingLinkDto { @IsUUID() teacherId!: string; @IsUUID() classSectionId!: string; @IsUUID() subjectId!: string; @IsUUID() academicYearId!: string; @IsOptional() @IsUUID() termId?: string; }
class StudentAccountDto { @IsEmail() email!: string; @IsString() @MinLength(10) @MaxLength(128) temporaryPassword!: string; }
class EnrollmentDto { @IsUUID() classSectionId!: string; @IsUUID() academicYearId!: string; }
class AnnouncementDto {
  @IsString() @MinLength(2) @MaxLength(180) title!: string;
  @IsString() @MinLength(1) @MaxLength(10000) body!: string;
  @IsIn(['SCHOOL', 'CLASS', 'ROLE']) audience!: 'SCHOOL' | 'CLASS' | 'ROLE';
  @IsOptional() @IsIn(['STUDENT', 'PARENT', 'TEACHER', 'ADMIN']) audienceRole?: 'STUDENT' | 'PARENT' | 'TEACHER' | 'ADMIN';
  @IsOptional() @IsUUID() classSectionId?: string;
  @IsOptional() @IsDateString() expiresAt?: string;
}
class MovementDto { @IsUUID() studentId!: string; @IsIn(['ARRIVAL', 'DEPARTURE']) type!: 'ARRIVAL' | 'DEPARTURE'; @IsDateString() occurredAt!: string; @IsOptional() @IsString() @MaxLength(250) note?: string; }
class FeeTypeDto { @IsString() @MinLength(2) @MaxLength(120) name!: string; @IsOptional() @IsString() @MaxLength(300) description?: string; }
class ChargeDto { @IsUUID() studentId!: string; @IsUUID() feeTypeId!: string; @IsNumber() @Min(0.01) @Max(100000000) amount!: number; @IsDateString() dueAt!: string; }
class AllocationDto { @IsUUID() chargeId!: string; @IsNumber() @Min(0.01) @Max(100000000) amount!: number; }
class PaymentDto { @IsUUID() parentId!: string; @IsNumber() @Min(0.01) @Max(100000000) amount!: number; @IsDateString() paidAt!: string; @IsString() @MinLength(4) @MaxLength(80) reference!: string; @IsString() @MinLength(2) @MaxLength(40) method!: string; @IsArray() @ValidateNested({ each: true }) @Type(() => AllocationDto) allocations!: AllocationDto[]; }
class FeedbackStatusDto { @IsIn(['OPEN', 'RESOLVED']) status!: 'OPEN' | 'RESOLVED'; }
class TeacherAttendancePatchDto { @IsIn(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED']) status!: 'PRESENT' | 'LATE' | 'ABSENT' | 'EXCUSED'; @IsOptional() @IsString() @MaxLength(300) note?: string; }
class ActivityDto { @IsUUID() studentId!: string; @IsString() @MinLength(2) @MaxLength(160) title!: string; @IsString() @MinLength(2) @MaxLength(80) category!: string; @IsDateString() occurredAt!: string; @IsOptional() @IsString() @MaxLength(500) note?: string; }

@Controller('admin')
@UseFilters(AdminPrismaExceptionFilter)
@UseGuards(SessionAuthGuard, CsrfGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private readonly service: AdminService) {}
  @Get('students') students(@Query('search') search?: string) { return this.service.students(search); }
  @Post('students') createStudent(@CurrentActor() a: Actor, @Body() dto: StudentDto) { return this.service.createStudent(a, dto); }
  @Patch('students/:id') updateStudent(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: StudentPatchDto) { return this.service.updateStudent(a, id, dto); }
  @Delete('students/:id') deleteStudent(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.deleteStudent(a, id); }
  @Post('students/:id/enrollment') enrollStudent(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: EnrollmentDto) { return this.service.enrollStudent(a, id, dto); }
  @Get('parents') parents() { return this.service.parents(); }
  @Post('parents') createParent(@CurrentActor() a: Actor, @Body() dto: ParentDto) { return this.service.createParent(a, dto); }
  @Patch('parents/:id') updateParent(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: ParentPatchDto) { return this.service.updateParent(a, id, dto); }
  @Delete('parents/:id') deleteParent(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.deleteParent(a, id); }
  @Get('teachers') teachers() { return this.service.teachers(); }
  @Post('teachers') createTeacher(@CurrentActor() a: Actor, @Body() dto: TeacherDto) { return this.service.createTeacher(a, dto); }
  @Patch('teachers/:id') updateTeacher(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: TeacherPatchDto) { return this.service.updateTeacher(a, id, dto); }
  @Delete('teachers/:id') deleteTeacher(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.deleteTeacher(a, id); }
  @Get('administrators') administrators() { return this.service.administrators(); }
  @Post('administrators') createAdministrator(@CurrentActor() a: Actor, @Body() dto: AdministratorDto) { return this.service.createAdministrator(a, dto); }
  @Patch('administrators/:id') updateAdministrator(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: AdministratorPatchDto) { return this.service.updateAdministrator(a, id, dto); }
  @Delete('administrators/:id') deleteAdministrator(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.deleteAdministrator(a, id); }
  @Get('parent-students') parentStudentLinks() { return this.service.parentStudentLinks(); }
  @Post('parent-students') linkParentStudent(@CurrentActor() a: Actor, @Body() dto: ParentStudentDto) { return this.service.linkParentStudent(a, dto); }
  @Delete('parent-students/:id') unlinkParentStudent(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.unlinkParentStudent(a, id); }
  @Get('classes') classes() { return this.service.classes(); }
  @Post('classes') createClass(@CurrentActor() a: Actor, @Body() dto: ClassDto) { return this.service.createClass(a, dto); }
  @Patch('classes/:id') updateClass(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: ClassPatchDto) { return this.service.updateClass(a, id, dto); }
  @Delete('classes/:id') deleteClass(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.deleteClass(a, id); }
  @Get('academic-years') years() { return this.service.years(); }
  @Post('academic-years') createYear(@CurrentActor() a: Actor, @Body() dto: YearDto) { return this.service.createYear(a, dto); }
  @Get('subjects') subjects() { return this.service.subjects(); }
  @Post('subjects') createSubject(@CurrentActor() a: Actor, @Body() dto: SubjectDto) { return this.service.createSubject(a, dto); }
  @Patch('subjects/:id') updateSubject(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: SubjectPatchDto) { return this.service.updateSubject(a, id, dto); }
  @Delete('subjects/:id') deleteSubject(@CurrentActor() a: Actor, @Param('id') id: string) { return this.service.deleteSubject(a, id); }
  @Post('teacher-assignments') assignTeacher(@CurrentActor() a: Actor, @Body() dto: TeachingLinkDto) { return this.service.assignTeacher(a, dto); }
  @Get('student-accounts') accounts() { return this.service.studentAccounts(); }
  @Patch('student-accounts/:studentId') setAccount(@CurrentActor() a: Actor, @Param('studentId') id: string, @Body() dto: StudentAccountDto) { return this.service.setStudentAccount(a, id, dto.email, dto.temporaryPassword); }
  @Get('announcements') announcements() { return this.service.announcements(); }
  @Post('announcements') createAnnouncement(@CurrentActor() a: Actor, @Body() dto: AnnouncementDto) { return this.service.createAnnouncement(a, dto); }
  @Get('school-structure') structure() { return this.service.schoolStructure(); }
  @Get('reports') reports() { return this.service.reports(); }
  @Get('students/:id/arrival-departure') movements(@Param('id') id: string) { return this.service.movements(id); }
  @Post('arrival-departure') recordMovement(@CurrentActor() a: Actor, @Body() dto: MovementDto) { return this.service.recordMovement(a, dto); }
  @Get('fees') feeLedger() { return this.service.feeLedger(); }
  @Get('parent-feedback') feedback() { return this.service.parentFeedback(); }
  @Patch('parent-feedback/:id') resolveFeedback(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: FeedbackStatusDto) { return this.service.resolveParentFeedback(a, id, dto.status); }
  @Get('teacher-attendance') teacherAttendance(@Query('date') date?: string) { return this.service.teacherAttendance(date); }
  @Patch('teacher-attendance/:id') updateTeacherAttendance(@CurrentActor() a: Actor, @Param('id') id: string, @Body() dto: TeacherAttendancePatchDto) { return this.service.updateTeacherAttendance(a, id, dto.status, dto.note); }
  @Get('student-activities') studentActivities() { return this.service.studentActivities(); }
  @Get('teacher-activities') teacherActivities() { return this.service.teacherActivityLogs(); }
  @Post('student-activities') createStudentActivity(@CurrentActor() a: Actor, @Body() dto: ActivityDto) { return this.service.createStudentActivity(a, dto); }
  @Post('fee-types') createFeeType(@CurrentActor() a: Actor, @Body() dto: FeeTypeDto) { return this.service.createFeeType(a, dto.name, dto.description); }
  @Post('charges') createCharge(@CurrentActor() a: Actor, @Body() dto: ChargeDto) { return this.service.createCharge(a, dto); }
  @Post('payments') recordPayment(@CurrentActor() a: Actor, @Body() dto: PaymentDto) { return this.service.recordPayment(a, dto); }
}
