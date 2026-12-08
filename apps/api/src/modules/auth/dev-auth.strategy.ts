import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CurrentUser } from './current-user';
import type { AuthRequest, AuthStrategy } from './auth-strategy';

export class DevAuthStrategy implements AuthStrategy {
  constructor(private readonly config: ConfigService) {}

  async authenticate(request: AuthRequest): Promise<CurrentUser> {
    const header = request.headers['x-user-id'];
    const headerValue = Array.isArray(header) ? header[0] : header;
    const userId =
      (typeof headerValue === 'string' && headerValue.trim()) ||
      this.config.get<string>('DEV_USER_ID');

    if (!userId) {
      throw new UnauthorizedException('DEV_USER_ID is not configured');
    }
    return { id: userId };
  }
}
