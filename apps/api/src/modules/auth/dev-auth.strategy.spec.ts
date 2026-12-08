import { UnauthorizedException } from '@nestjs/common';
import { type ConfigService } from '@nestjs/config';
import type { AuthRequest } from './auth-strategy';
import { DevAuthStrategy } from './dev-auth.strategy';

function createStrategy(devUserId?: string) {
  const config = {
    get: (key: string) => (key === 'DEV_USER_ID' ? devUserId : undefined),
  };
  return new DevAuthStrategy(config as ConfigService);
}

function request(headers: AuthRequest['headers'] = {}): AuthRequest {
  return { headers };
}

describe('DevAuthStrategy', () => {
  it('uses x-user-id when present', async () => {
    const strategy = createStrategy('fallback');

    await expect(strategy.authenticate(request({ 'x-user-id': 'header-user' }))).resolves.toEqual({
      id: 'header-user',
    });
  });

  it('uses the first value when x-user-id is an array', async () => {
    const strategy = createStrategy('fallback');

    await expect(
      strategy.authenticate(request({ 'x-user-id': ['first', 'second'] })),
    ).resolves.toEqual({ id: 'first' });
  });

  it('falls back to DEV_USER_ID when the header is blank', async () => {
    const strategy = createStrategy('dev-user');

    await expect(strategy.authenticate(request({ 'x-user-id': '   ' }))).resolves.toEqual({
      id: 'dev-user',
    });
  });

  it('rejects when neither header nor DEV_USER_ID is set', async () => {
    const strategy = createStrategy(undefined);
    const result = strategy.authenticate(request());

    await expect(result).rejects.toThrow(UnauthorizedException);
    await expect(result).rejects.toThrow('DEV_USER_ID is not configured');
  });
});
