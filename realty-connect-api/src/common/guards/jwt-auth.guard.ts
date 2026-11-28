import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { Repository } from 'typeorm';
import { UserAccount } from '../../users/user-account.entity';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { AccountStatus } from '../enums';
import { AuthUser, JwtPayload } from '../interfaces/auth-user.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    @InjectRepository(UserAccount) private readonly users: Repository<UserAccount>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const request = context.switchToHttp().getRequest<Request & { user?: AuthUser }>();
    const token = this.extractToken(request);

    if (!token) {
      if (isPublic) return true;
      throw new UnauthorizedException('A valid access token is missing or expired.');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(token);
    } catch {
      if (isPublic) return true;
      throw new UnauthorizedException('A valid access token is missing or expired.');
    }

    const user = await this.users.findOne({
      where: { userId: payload.sub },
      relations: { role: true },
    });

    if (!user) {
      if (isPublic) return true;
      throw new UnauthorizedException('The account for this token no longer exists.');
    }

    if (user.accountStatus !== AccountStatus.Active) {
      if (isPublic) return true;
      throw new ForbiddenException('This account is suspended.');
    }

    request.user = { userId: user.userId, email: user.email, role: user.role.roleName as AuthUser['role'] };
    return true;
  }

  private extractToken(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' && token ? token : undefined;
  }
}
