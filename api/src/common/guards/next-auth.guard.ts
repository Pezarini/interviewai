import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class NextAuthGuard implements CanActivate {
  private nextAuthSecret: string | undefined;
  private jwtSecret: string | undefined;

  constructor(private configService: ConfigService) {
    this.nextAuthSecret = this.configService.get<string>('NEXTAUTH_SECRET');
    this.jwtSecret = this.configService.get<string>('JWT_SECRET');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Missing or invalid authorization header',
      );
    }

    const token = authHeader.substring(7);

    // Valida o token JWT do NextAuth.js
    const secret = this.nextAuthSecret || this.jwtSecret;
    if (!secret) {
      throw new UnauthorizedException(
        'JWT secret not configured. Please set NEXTAUTH_SECRET or JWT_SECRET',
      );
    }

    try {
      const decoded = jwt.verify(token, secret) as any;

      if (!decoded.sub) {
        throw new UnauthorizedException('Invalid token: missing subject');
      }

      request.user = {
        id: decoded.sub,
        email: decoded.email,
        name: decoded.name,
      };

      return true;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid token');
    }
  }
}
