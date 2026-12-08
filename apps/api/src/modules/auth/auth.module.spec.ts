import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { AuthGuard } from './auth.guard';
import { AuthModule } from './auth.module';
import { AuthStrategy } from './auth-strategy';
import { CognitoAuthStrategy } from './cognito-auth.strategy';
import { DevAuthStrategy } from './dev-auth.strategy';

async function compileWith(env: Record<string, string>) {
  return Test.createTestingModule({
    imports: [
      ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true, load: [() => env] }),
      AuthModule,
    ],
  }).compile();
}

describe('AuthModule', () => {
  const saved = process.env.AUTH_MODE;

  beforeAll(() => {
    delete process.env.AUTH_MODE;
  });

  afterAll(() => {
    if (saved !== undefined) process.env.AUTH_MODE = saved;
  });

  it('provides DevAuthStrategy in dev mode', async () => {
    const moduleRef = await compileWith({ AUTH_MODE: 'dev' });

    expect(moduleRef.get(AuthStrategy)).toBeInstanceOf(DevAuthStrategy);
  });

  it('provides CognitoAuthStrategy in cognito mode', async () => {
    const moduleRef = await compileWith({
      AUTH_MODE: 'cognito',
      COGNITO_USER_POOL_ID: 'eu-central-1_TestPool',
      COGNITO_CLIENT_ID: 'test-client-id',
    });

    expect(moduleRef.get(AuthStrategy)).toBeInstanceOf(CognitoAuthStrategy);
  });

  it('registers AuthGuard as the global guard', () => {
    const providers = Reflect.getMetadata('providers', AuthModule) as unknown[];

    expect(providers).toContainEqual({ provide: APP_GUARD, useClass: AuthGuard });
  });
});
