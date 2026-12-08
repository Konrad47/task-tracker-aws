import { validateEnv } from './env.validation';

describe('validateEnv', () => {
  it('accepts dev mode without Cognito settings and keeps other variables', () => {
    expect(validateEnv({ AUTH_MODE: 'dev', MONGODB_URI: 'mongodb://localhost/test' })).toEqual({
      AUTH_MODE: 'dev',
      MONGODB_URI: 'mongodb://localhost/test',
    });
  });

  it('accepts cognito mode with pool and client ids', () => {
    expect(
      validateEnv({
        AUTH_MODE: 'cognito',
        COGNITO_USER_POOL_ID: 'eu-central-1_TestPool',
        COGNITO_CLIENT_ID: 'test-client-id',
      }),
    ).toMatchObject({ AUTH_MODE: 'cognito' });
  });

  it.each([
    ['AUTH_MODE is missing', {}],
    ['AUTH_MODE is unknown', { AUTH_MODE: 'none' }],
    [
      'cognito mode has no client id',
      { AUTH_MODE: 'cognito', COGNITO_USER_POOL_ID: 'eu-central-1_X' },
    ],
    [
      'cognito mode has an empty pool id',
      { AUTH_MODE: 'cognito', COGNITO_USER_POOL_ID: '', COGNITO_CLIENT_ID: 'test-client-id' },
    ],
  ])('rejects the configuration when %s', (_case, env) => {
    expect(() => validateEnv(env)).toThrow('Invalid environment configuration');
  });
});
