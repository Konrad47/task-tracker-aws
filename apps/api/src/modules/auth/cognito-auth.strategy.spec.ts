import { UnauthorizedException } from '@nestjs/common';
import { type ConfigService } from '@nestjs/config';
import type { AuthRequest } from './auth-strategy';
import { CognitoAuthStrategy } from './cognito-auth.strategy';

const mockCreateVerifier = jest.fn<{ verify: jest.Mock }, unknown[]>();
jest.mock('aws-jwt-verify', () => ({
  CognitoJwtVerifier: { create: (...args: unknown[]) => mockCreateVerifier(...args) },
}));

const createVerifier = mockCreateVerifier;
const verify = jest.fn();

const env: Record<string, string> = {
  COGNITO_USER_POOL_ID: 'eu-central-1_TestPool',
  COGNITO_CLIENT_ID: 'test-client-id',
};

function createStrategy() {
  const config = {
    getOrThrow: (key: string) => {
      if (!(key in env)) throw new Error(`Missing ${key}`);
      return env[key];
    },
  };
  return new CognitoAuthStrategy(config as unknown as ConfigService);
}

function request(authorization?: string | string[]): AuthRequest {
  return { headers: authorization === undefined ? {} : { authorization } };
}

describe('CognitoAuthStrategy', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    createVerifier.mockReturnValue({ verify });
  });

  it('creates a verifier for access tokens of the configured pool and client', () => {
    createStrategy();

    expect(createVerifier).toHaveBeenCalledWith({
      userPoolId: 'eu-central-1_TestPool',
      clientId: 'test-client-id',
      tokenUse: 'access',
    });
  });

  it('returns sub from a verified token as the user id', async () => {
    verify.mockResolvedValue({ sub: 'user-sub-123', token_use: 'access' });
    const strategy = createStrategy();

    await expect(strategy.authenticate(request('Bearer good.token.value'))).resolves.toEqual({
      id: 'user-sub-123',
    });
    expect(verify).toHaveBeenCalledWith('good.token.value');
  });

  it('accepts the scheme name case-insensitively', async () => {
    verify.mockResolvedValue({ sub: 'user-sub-123' });
    const strategy = createStrategy();

    await expect(strategy.authenticate(request('bearer good.token.value'))).resolves.toEqual({
      id: 'user-sub-123',
    });
  });

  it.each([
    ['no Authorization header', undefined],
    ['a non-Bearer scheme', 'Basic dXNlcjpwYXNz'],
    ['Bearer without a token', 'Bearer '],
    ['a repeated header', ['Bearer a', 'Bearer b']],
  ])('rejects %s without calling the verifier', async (_case, authorization) => {
    const strategy = createStrategy();
    const result = strategy.authenticate(request(authorization));

    await expect(result).rejects.toThrow(UnauthorizedException);
    await expect(result).rejects.toThrow('Missing bearer token');
    expect(verify).not.toHaveBeenCalled();
  });

  it('rejects a token the verifier refuses and hides the reason', async () => {
    verify.mockRejectedValue(new Error('Token expired at 2026-12-08T10:00:00Z'));
    const strategy = createStrategy();
    const result = strategy.authenticate(request('Bearer expired.token.value'));

    await expect(result).rejects.toThrow(UnauthorizedException);
    await expect(result).rejects.toThrow('Invalid token');
    await expect(result).rejects.not.toThrow(/expired/);
  });

  it('fails at construction when the pool configuration is missing', () => {
    delete env.COGNITO_CLIENT_ID;
    try {
      expect(() => createStrategy()).toThrow('Missing COGNITO_CLIENT_ID');
    } finally {
      env.COGNITO_CLIENT_ID = 'test-client-id';
    }
  });
});
