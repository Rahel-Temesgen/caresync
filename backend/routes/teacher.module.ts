import { Module } from '@nestjs/common';
import { TeacherController } from '../controllers/teacher.controller';
import { TeacherService } from '../services/teacher.service';
import { SchoolAiService } from '../services/school-ai.service';
import { SessionAuthGuard, RolesGuard, CsrfGuard } from '../middleware/auth';

@Module({ controllers: [TeacherController], providers: [TeacherService, SchoolAiService, SessionAuthGuard, RolesGuard, CsrfGuard] })
export class TeacherModule {}
