import { Module } from '@nestjs/common';
import { AuthController } from '../controllers/auth.controller';
import { AuthService } from '../services/auth.service';
import { SessionAuthGuard, RolesGuard, CsrfGuard } from '../middleware/auth';

@Module({ controllers: [AuthController], providers: [AuthService, SessionAuthGuard, RolesGuard, CsrfGuard] })
export class AuthModule {}
