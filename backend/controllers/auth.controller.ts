import { Body, Controller, ForbiddenException, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { Role } from '@prisma/client';
import type { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { CurrentActor, SessionAuthGuard, CsrfGuard, RolesGuard, portalCookieNames, portalRoleFromHeader, type Actor, type AuthenticatedRequest } from '../middleware/auth';

class LoginDto {
  @IsEmail() email!: string;
  @IsString() @MinLength(8) password!: string;
}
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('admin-bootstrap')
  async adminBootstrap() { return { allowed: await this.auth.adminBootstrapAvailable() }; }

  @Post('login')
  @HttpCode(200)
  async login(@Body() body: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const result = await this.auth.login(body.email, body.password);
    this.writeCookies(res, result.token, result.csrfToken, result.expiresAt, result.user.role, Boolean(portalRoleFromHeader(req.get('x-caresync-portal'))));
    return { user: result.user, csrfToken: result.csrfToken, expiresAt: result.expiresAt };
  }

  @Post('register')
  @HttpCode(403)
  registerDisabled(): never {
    throw new ForbiddenException('CareSync accounts are created and managed by school administrators.');
  }

  @UseGuards(SessionAuthGuard, CsrfGuard, RolesGuard)
  @Get('me')
  me(@CurrentActor() actor: Actor) { return { user: actor }; }

  @UseGuards(SessionAuthGuard, CsrfGuard, RolesGuard)
  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: AuthenticatedRequest, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.sessionToken);
    const options = this.cookieOptions();
    res.clearCookie(req.sessionCookieName || process.env.SESSION_COOKIE_NAME || 'caresync.sid', options);
    res.clearCookie(req.csrfCookieName || 'caresync.csrf', { ...options, httpOnly: false });
    return { ok: true };
  }

  private writeCookies(res: Response, token: string, csrf: string, expiresAt: Date, role: Role, portalClient: boolean) {
    const options = { ...this.cookieOptions(), expires: expiresAt };
    const names = portalClient ? portalCookieNames(role) : { session: process.env.SESSION_COOKIE_NAME || 'caresync.sid', csrf: 'caresync.csrf' };
    res.cookie(names.session, token, { ...options, httpOnly: true });
    res.cookie(names.csrf, csrf, { ...options, httpOnly: false });
  }

  private cookieOptions() {
    return { secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}) };
  }
}
