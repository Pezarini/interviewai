import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import {
  InjectThrottlerOptions,
  InjectThrottlerStorage,
  ThrottlerGuard,
} from '@nestjs/throttler';
import type {
  ThrottlerModuleOptions,
  ThrottlerStorage,
} from '@nestjs/throttler';
import * as jwt from 'jsonwebtoken';

/**
 * Tracks throttle buckets by authenticated user id when possible, falling back
 * to the client IP otherwise. The global APP_GUARD runs before controller-level
 * auth guards, so we verify the JWT ourselves here — unsafe decode would let an
 * attacker forge `sub` and dodge the bucket.
 */
@Injectable()
export class UserThrottlerGuard extends ThrottlerGuard {
  constructor(
    @InjectThrottlerOptions() options: ThrottlerModuleOptions,
    @InjectThrottlerStorage() storageService: ThrottlerStorage,
    reflector: Reflector,
    private readonly configService: ConfigService,
  ) {
    super(options, storageService, reflector);
  }

  protected async getTracker(req: Record<string, any>): Promise<string> {
    const userId = this.extractVerifiedUserId(req);
    if (userId) return `user-${userId}`;
    return req.ip ?? 'anon';
  }

  private extractVerifiedUserId(req: Record<string, any>): string | null {
    const authHeader = req.headers?.authorization;
    if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const secret =
      this.configService.get<string>('NEXTAUTH_SECRET') ||
      this.configService.get<string>('JWT_SECRET');
    if (!secret) return null;

    try {
      const decoded = jwt.verify(authHeader.substring(7), secret) as any;
      return typeof decoded?.sub === 'string' ? decoded.sub : null;
    } catch {
      return null;
    }
  }
}
