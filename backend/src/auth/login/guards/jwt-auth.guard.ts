import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JWT_SIGNER } from '../jwt-signer';
import type { JwtSigner } from '../jwt-signer';
import type { Request } from 'express';

type AuthenticatedRequest = Request & {
  user?: { sub: string; email: string };
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(@Inject(JWT_SIGNER) private readonly jwtService: JwtSigner) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = request.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

    if (!token) {
      throw new UnauthorizedException('Bearer token is required');
    }

    let payload: Record<string, unknown>;
    try {
      payload =
        await this.jwtService.verifyAsync<Record<string, unknown>>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (
      !payload ||
      typeof payload !== 'object' ||
      typeof payload.sub !== 'string' ||
      !payload.sub ||
      typeof payload.email !== 'string'
    ) {
      throw new UnauthorizedException('Invalid access token payload');
    }

    request.user = { sub: payload.sub, email: payload.email };
    return true;
  }
}

export type { AuthenticatedRequest };
