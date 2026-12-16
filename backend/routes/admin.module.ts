import { Module } from '@nestjs/common';
import { AdminController } from '../controllers/admin.controller';
import { AdminService } from '../services/admin.service';
import { SessionAuthGuard, RolesGuard, CsrfGuard } from '../middleware/auth';

@Module({ controllers: [AdminController], providers: [AdminService, SessionAuthGuard, RolesGuard, CsrfGuard] })
export class AdminModule {}
