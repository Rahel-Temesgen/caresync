import { Module } from '@nestjs/common';
import { ParentController } from '../controllers/parent.controller';
import { ParentService } from '../services/parent.service';
import { SessionAuthGuard, RolesGuard, CsrfGuard } from '../middleware/auth';

@Module({ controllers: [ParentController], providers: [ParentService, SessionAuthGuard, RolesGuard, CsrfGuard] })
export class ParentModule {}
