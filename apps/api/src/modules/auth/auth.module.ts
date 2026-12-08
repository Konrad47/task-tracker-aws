import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import type { AuthMode } from '../../config/env.validation';
import { AuthGuard } from './auth.guard';
import { AuthStrategy } from './auth-strategy';
import { CognitoAuthStrategy } from './cognito-auth.strategy';
import { DevAuthStrategy } from './dev-auth.strategy';

const strategies = {
  dev: DevAuthStrategy,
  cognito: CognitoAuthStrategy,
} satisfies Record<AuthMode, new (config: ConfigService) => AuthStrategy>;

@Module({
  providers: [
    {
      provide: AuthStrategy,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new strategies[config.getOrThrow<AuthMode>('AUTH_MODE')](config),
    },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AuthModule {}
