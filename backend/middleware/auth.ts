import { CanActivate, createParamDecorator, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { PrismaService } from '../database/prisma.module';

export type Actor = { id: string; role: Role; displayName: string; studentId?: string; parentId?: string; teacherId?: string };
export type AuthenticatedRequest = Request & { actor?: Actor; sessionToken?: string; sessionCookieName?: string; csrfCookieName?: string };

export const CurrentActor = createParamDecorator((_data: unknown, ctx: ExecutionContext): Actor => {
  const actor = ctx.switchToHttp().getRequest<AuthenticatedRequest>().actor;
  if (!actor) throw new UnauthorizedException();
  return actor;
});

const ROLE_KEY = 'caresync:roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLE_KEY, roles);

export function portalRoleFromHeader(value?: string): Role | undefined {
  const role = value?.toUpperCase();
  return role && Object.values(Role).includes(role as Role) ? role as Role : undefined;
}

export function portalCookieNames(role: Role) {
  const suffix = role.toLowerCase();
  const sessionBase = process.env.SESSION_COOKIE_NAME || 'caresync.sid';
  return { session: `${sessionBase}.${suffix}`, csrf: `caresync.csrf.${suffix}` };
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const requestedRole = portalRoleFromHeader(req.get('x-caresync-portal'));
    const legacySessionName = process.env.SESSION_COOKIE_NAME || 'caresync.sid';
    const portalNames = requestedRole ? portalCookieNames(requestedRole) : undefined;
    const portalToken = portalNames ? req.cookies?.[portalNames.session] : undefined;
    const name = portalToken ? portalNames!.session : legacySessionName;
    const token = portalToken || req.cookies?.[legacySessionName];
    if (typeof token !== 'string' || token.length < 32) throw new UnauthorizedException('Sign in to continue.');
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: { user: { include: { student: true, parent: true, teacher: true } } },
    });
    if (!session || session.revokedAt || session.expiresAt <= new Date() || !session.user.isActive) {
      throw new UnauthorizedException('Your session has expired. Sign in again.');
    }
    if (requestedRole && session.user.role !== requestedRole) throw new UnauthorizedException('Sign in to this portal with a matching account.');
    req.sessionToken = token;
    req.sessionCookieName = name;
    req.csrfCookieName = portalToken && portalNames ? portalNames.csrf : 'caresync.csrf';
    req.actor = {
      id: session.user.id,
      role: session.user.role,
      displayName: session.user.displayName,
      studentId: session.user.student?.id,
      parentId: session.user.parent?.id,
      teacherId: session.user.teacher?.id,
    };
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(context: ExecutionContext) {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLE_KEY, [context.getHandler(), context.getClass()]);
    if (!roles?.length) return true;
    const actor = context.switchToHttp().getRequest<AuthenticatedRequest>().actor;
    if (!actor || !roles.includes(actor.role)) throw new ForbiddenException('This account cannot access this resource.');
    return true;
  }
}

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
    const cookieToken = req.cookies?.[req.csrfCookieName || 'caresync.csrf'];
    const headerToken = req.get('x-csrf-token');
    if (typeof cookieToken !== 'string' || typeof headerToken !== 'string') throw new ForbiddenException('Missing CSRF token.');
    const left = Buffer.from(cookieToken);
    const right = Buffer.from(headerToken);
    if (left.length !== right.length || !timingSafeEqual(left, right)) throw new ForbiddenException('Invalid CSRF token.');
    return true;
  }
}
