import type { CurrentUser } from './current-user';

export type AuthRequest = {
  headers: Record<string, string | string[] | undefined>;
  user?: CurrentUser;
};

export abstract class AuthStrategy {
  abstract authenticate(request: AuthRequest): Promise<CurrentUser>;
}
