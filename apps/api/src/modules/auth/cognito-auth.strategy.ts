import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { CurrentUser } from './current-user';
import type { AuthRequest, AuthStrategy } from './auth-strategy';

function createVerifier(config: ConfigService) {
  return CognitoJwtVerifier.create({
    userPoolId: config.getOrThrow<string>('COGNITO_USER_POOL_ID'),
    clientId: config.getOrThrow<string>('COGNITO_CLIENT_ID'),
    tokenUse: 'access',
  });
}

export class CognitoAuthStrategy implements AuthStrategy {
  private readonly verifier: ReturnType<typeof createVerifier>;

  constructor(config: ConfigService) {
    this.verifier = createVerifier(config);
  }

  async authenticate(request: AuthRequest): Promise<CurrentUser> {
    const header = request.headers.authorization;
    const match = typeof header === 'string' ? /^Bearer (.+)$/i.exec(header) : null;
    if (!match) {
      throw new UnauthorizedException('Missing bearer token');
    }

    try {
      const payload = await this.verifier.verify(match[1]);
      return { id: payload.sub };
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
