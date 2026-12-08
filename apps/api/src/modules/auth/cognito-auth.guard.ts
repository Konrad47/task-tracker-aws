import { CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { CurrentUser } from './current-user';

function createVerifier(config: ConfigService) {
  return CognitoJwtVerifier.create({
    userPoolId: config.getOrThrow<string>('COGNITO_USER_POOL_ID'),
    clientId: config.getOrThrow<string>('COGNITO_CLIENT_ID'),
    tokenUse: 'access',
  });
}

export class CognitoAuthGuard implements CanActivate {
  private readonly verifier: ReturnType<typeof createVerifier>;

  constructor(config: ConfigService) {
    this.verifier = createVerifier(config);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | string[] | undefined>;
      user?: CurrentUser;
    }>();

    const header = request.headers.authorization;
    const match = typeof header === 'string' ? /^Bearer (.+)$/i.exec(header) : null;
    if (!match) {
      throw new UnauthorizedException('Missing bearer token');
    }

    try {
      const payload = await this.verifier.verify(match[1]);
      request.user = { id: payload.sub };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
