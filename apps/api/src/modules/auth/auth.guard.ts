import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CognitoAuthGuard } from './cognito-auth.guard';
import { DevAuthGuard } from './dev-auth.guard';

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly delegate: CanActivate;

  constructor(config: ConfigService) {
    const mode = config.get<string>('AUTH_MODE');
    if (mode === 'dev') {
      this.delegate = new DevAuthGuard(config);
    } else if (mode === 'cognito') {
      this.delegate = new CognitoAuthGuard(config);
    } else {
      throw new Error(`AUTH_MODE must be "dev" or "cognito", got: ${mode}`);
    }
  }

  canActivate(context: ExecutionContext) {
    return this.delegate.canActivate(context);
  }
}
