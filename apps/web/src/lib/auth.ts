import { UserManager, type User } from 'oidc-client-ts';

export const AUTH_MODE = process.env.NEXT_PUBLIC_AUTH_MODE === 'cognito' ? 'cognito' : 'dev';
const AUTHORITY = process.env.NEXT_PUBLIC_COGNITO_AUTHORITY ?? '';
const CLIENT_ID = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID ?? '';
const DOMAIN = process.env.NEXT_PUBLIC_COGNITO_DOMAIN ?? '';

let manager: UserManager | undefined;
let initPromise: Promise<User | null> | undefined;

export function getUserManager(): UserManager {
  manager ??= new UserManager({
    authority: AUTHORITY,
    client_id: CLIENT_ID,
    redirect_uri: `${window.location.origin}/`,
    response_type: 'code',
    scope: 'openid email',
  });
  return manager;
}

export function initAuth(): Promise<User | null> {
  initPromise ??= (async () => {
    const um = getUserManager();
    const params = new URLSearchParams(window.location.search);
    if (params.has('code') && params.has('state')) {
      await um.signinRedirectCallback();
      window.history.replaceState({}, '', window.location.pathname);
    }
    const user = await um.getUser();
    return user && !user.expired ? user : null;
  })();
  return initPromise;
}

export function login(): Promise<void> {
  return getUserManager().signinRedirect();
}

export async function logout(): Promise<void> {
  await getUserManager().removeUser();
  const url = new URL('/logout', DOMAIN);
  url.searchParams.set('client_id', CLIENT_ID);
  url.searchParams.set('logout_uri', `${window.location.origin}/`);
  window.location.assign(url);
}
