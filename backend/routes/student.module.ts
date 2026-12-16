import { Module } from '@nestjs/common';
import { StudentController } from '../controllers/student.controller';
import { StudentService } from '../services/student.service';
import { SchoolAiService } from '../services/school-ai.service';
import { SessionAuthGuard, RolesGuard, CsrfGuard } from '../middleware/auth';

@Module({ controllers: [StudentController], providers: [StudentService, SchoolAiService, SessionAuthGuard, RolesGuard, CsrfGuard] })
export class StudentModule {}
