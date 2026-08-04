import { createContext, useContext, type ReactNode } from 'react';

export type AuthRuntimeStatus = 'fixture' | 'loading' | 'unconfigured' | 'signed-out' | 'signed-in';

export interface AuthRuntimeValue {
  status: AuthRuntimeStatus;
  user?: { displayName: string; initials: string };
  openSignIn?: () => void;
  signOut?: () => void | Promise<void>;
  userButton?: ReactNode;
}

const AuthRuntimeContext = createContext<AuthRuntimeValue>({ status: 'unconfigured' });

export function AuthRuntimeProvider({
  value,
  children,
}: {
  value: AuthRuntimeValue;
  children: ReactNode;
}) {
  return <AuthRuntimeContext value={value}>{children}</AuthRuntimeContext>;
}

export function useAuthRuntime(): AuthRuntimeValue {
  return useContext(AuthRuntimeContext);
}

export function ProtectedApp({ children }: { children: ReactNode }) {
  const auth = useAuthRuntime();
  if (auth.status === 'fixture' || auth.status === 'signed-in') return children;
  if (auth.status === 'loading') {
    return (
      <main className="auth-gate" role="status">
        Loading accountâ€¦
      </main>
    );
  }
  if (auth.status === 'unconfigured') {
    return (
      <main className="auth-gate">
        <h1>Authentication is not configured</h1>
        <p>Add a Clerk publishable key before using the live dashboard.</p>
      </main>
    );
  }
  return (
    <main className="auth-gate">
      <h1>Sign in to Plotlume</h1>
      <p>Your dashboard, API keys, usage, and billing are protected.</p>
      <button className="button primary" type="button" onClick={auth.openSignIn}>
        Continue to sign in
      </button>
    </main>
  );
}
