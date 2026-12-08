'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AUTH_MODE, initAuth, login, logout } from '@/lib/auth';

type State = 'loading' | 'anonymous' | 'authenticated';

export function AuthGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(AUTH_MODE === 'dev' ? 'authenticated' : 'loading');
  const [email, setEmail] = useState<string>();

  useEffect(() => {
    if (AUTH_MODE === 'dev') return;
    initAuth()
      .then((user) => {
        setEmail(user?.profile.email);
        setState(user ? 'authenticated' : 'anonymous');
      })
      .catch(() => setState('anonymous'));
  }, []);

  if (state === 'loading') return <p className="text-sm text-zinc-600">Ładowanie…</p>;
  if (state === 'anonymous') return <Button onClick={() => void login()}>Zaloguj</Button>;

  return (
    <>
      {AUTH_MODE === 'cognito' && (
        <div className="flex items-center justify-between text-sm text-zinc-600">
          <span>{email}</span>
          <Button variant="outline" onClick={() => void logout()}>
            Wyloguj
          </Button>
        </div>
      )}
      {children}
    </>
  );
}
