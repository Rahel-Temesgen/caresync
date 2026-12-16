import { ConflictException, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.module';
import { randomBytes, createHash } from 'node:crypto';
import * as argon2 from 'argon2';
import { Role } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async adminBootstrapAvailable() {
    return Boolean(process.env.ADMIN_BOOTSTRAP_SECRET) && await this.prisma.user.count({ where: { role: Role.ADMIN, isActive: true } }) === 0;
  }

  async register(input: { email: string; password: string; displayName: string; role: Role; firstName?: string; lastName?: string; bootstrapSecret?: string }) {
    const email = input.email.trim().toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email }, select: { id: true } })) throw new ConflictException('An account with this email already exists.');
    if (input.role === Role.ADMIN) {
      const configured = process.env.ADMIN_BOOTSTRAP_SECRET;
      if (!await this.adminBootstrapAvailable() || !configured || input.bootstrapSecret !== configured) {
        throw new ForbiddenException('Administrator accounts must be created by an existing administrator.');
      }
    }
    const school = await this.prisma.school.findFirst({ orderBy: { createdAt: 'asc' } }) ?? await this.prisma.school.create({ data: { name: 'CareSync School' } });
    const name = input.displayName.trim();
    const parts = name.split(/\s+/);
    const firstName = input.firstName?.trim() || parts[0] || 'New';
    const lastName = input.lastName?.trim() || parts.slice(1).join(' ') || 'Member';
    const passwordHash = await argon2.hash(input.password);
    const user = await this.prisma.user.create({ data: {
      email, passwordHash, role: input.role, displayName: name,
      ...(input.role === Role.STUDENT ? { student: { create: { schoolId: school.id, studentNumber: `REG-${randomBytes(6).toString('hex').toUpperCase()}`, firstName, lastName } } } : {}),
      ...(input.role === Role.PARENT ? { parent: { create: { schoolId: school.id } } } : {}),
      ...(input.role === Role.TEACHER ? { teacher: { create: { schoolId: school.id, employeeNumber: `PENDING-${randomBytes(5).toString('hex').toUpperCase()}` } } } : {}),
    }, include: { student: true, parent: true, teacher: true } });
    return this.createSession(user);
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { student: true, parent: true, teacher: true },
    });
    if (!user || !user.isActive || !(await argon2.verify(user.passwordHash, password))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }
    return this.createSession(user);
  }

  private async createSession(user: { id: string; role: Role; displayName: string; student?: { id: string } | null; parent?: { id: string } | null; teacher?: { id: string } | null }) {
    const hours = Math.min(Math.max(Number(process.env.SESSION_TTL_HOURS) || 12, 1), 72);
    const expiresAt = new Date(Date.now() + hours * 60 * 60 * 1000);
    const token = randomBytes(32).toString('base64url');
    const csrfToken = randomBytes(24).toString('base64url');
    await this.prisma.session.create({ data: {
      userId: user.id,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      expiresAt,
    } });
    return {
      token,
      csrfToken,
      expiresAt,
      user: {
        id: user.id, role: user.role, displayName: user.displayName,
        studentId: user.student?.id, parentId: user.parent?.id, teacherId: user.teacher?.id,
      },
    };
  }

  async logout(token?: string) {
    if (!token) return;
    const tokenHash = createHash('sha256').update(token).digest('hex');
    await this.prisma.session.updateMany({ where: { tokenHash, revokedAt: null }, data: { revokedAt: new Date() } });
  }
}
