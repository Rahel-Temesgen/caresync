import { Module } from '@nestjs/common';
import { PrismaModule } from '../database/prisma.module';
import { AuthModule } from '../routes/auth.module';
import { StudentModule } from '../routes/student.module';
import { ParentModule } from '../routes/parent.module';
import { TeacherModule } from '../routes/teacher.module';
import { AdminModule } from '../routes/admin.module';

@Module({ imports: [PrismaModule, AuthModule, StudentModule, ParentModule, TeacherModule, AdminModule] })
export class AppModule {}
