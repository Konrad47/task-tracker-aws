import { type ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from './auth.guard';
import type { AuthRequest, AuthStrategy } from './auth-strategy';
import { Public } from './public.decorator';

class ProtectedController {}
class PublicController {}
Public()(PublicController);

const protectedHandler = () => undefined;
const publicHandler = () => undefined;
Public()(publicHandler);

function createContext(
  controller: object,
  handler: () => unknown,
  request: AuthRequest,
): ExecutionContext {
  return {
    getClass: () => controller,
    getHandler: () => handler,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('AuthGuard', () => {
  const authenticate = jest.fn<ReturnType<AuthStrategy['authenticate']>, [AuthRequest]>();
  const guard = new AuthGuard({ authenticate }, new Reflector());

  beforeEach(() => jest.clearAllMocks());

  it('sets request.user from the strategy on a protected route', async () => {
    authenticate.mockResolvedValue({ id: 'user-a' });
    const request: AuthRequest = { headers: {} };

    await expect(
      guard.canActivate(createContext(ProtectedController, protectedHandler, request)),
    ).resolves.toBe(true);
    expect(authenticate).toHaveBeenCalledWith(request);
    expect(request.user).toEqual({ id: 'user-a' });
  });

  it('propagates the rejection and leaves request.user unset', async () => {
    authenticate.mockRejectedValue(new UnauthorizedException('Invalid token'));
    const request: AuthRequest = { headers: {} };

    await expect(
      guard.canActivate(createContext(ProtectedController, protectedHandler, request)),
    ).rejects.toThrow(UnauthorizedException);
    expect(request.user).toBeUndefined();
  });

  it('skips authentication for a @Public() controller', async () => {
    const request: AuthRequest = { headers: {} };

    await expect(
      guard.canActivate(createContext(PublicController, protectedHandler, request)),
    ).resolves.toBe(true);
    expect(authenticate).not.toHaveBeenCalled();
  });

  it('skips authentication for a @Public() handler inside a protected controller', async () => {
    const request: AuthRequest = { headers: {} };

    await expect(
      guard.canActivate(createContext(ProtectedController, publicHandler, request)),
    ).resolves.toBe(true);
    expect(authenticate).not.toHaveBeenCalled();
  });
});
