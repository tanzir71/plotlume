import {
  ClerkLoaded,
  ClerkLoading,
  ClerkProvider,
  SignedIn,
  SignedOut,
  UserButton,
  useAuth,
  useClerk,
  useUser,
} from '@clerk/clerk-react';
import { useCallback, type ReactNode } from 'react';

import { AuthRuntimeProvider } from './AuthRuntime';
import { AuthTokenContext } from './token';

function TokenBridge({ children }: { children: ReactNode }) {
  const { getToken } = useAuth();
  const readToken = useCallback(() => getToken(), [getToken]);
  return <AuthTokenContext value={readToken}>{children}</AuthTokenContext>;
}

function SignedOutBridge({ children }: { children: ReactNode }) {
  const clerk = useClerk();
  return (
    <AuthRuntimeProvider
      value={{ status: 'signed-out', openSignIn: () => void clerk.openSignIn() }}
    >
      {children}
    </AuthRuntimeProvider>
  );
}

function initials(displayName: string): string {
  return displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function SignedInBridge({ children }: { children: ReactNode }) {
  const clerk = useClerk();
  const { user } = useUser();
  const displayName =
    user?.fullName ?? user?.primaryEmailAddress?.emailAddress ?? user?.username ?? 'Plotlume user';
  return (
    <AuthRuntimeProvider
      value={{
        status: 'signed-in',
        user: { displayName, initials: initials(displayName) || 'PL' },
        openSignIn: () => void clerk.openSignIn(),
        signOut: () => clerk.signOut(),
        userButton: <UserButton />,
      }}
    >
      {children}
    </AuthRuntimeProvider>
  );
}

export default function ClerkRuntime({
  publishableKey,
  children,
}: {
  publishableKey: string;
  children: ReactNode;
}) {
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <TokenBridge>
        <ClerkLoading>
          <AuthRuntimeProvider value={{ status: 'loading' }}>{children}</AuthRuntimeProvider>
        </ClerkLoading>
        <ClerkLoaded>
          <SignedOut>
            <SignedOutBridge>{children}</SignedOutBridge>
          </SignedOut>
          <SignedIn>
            <SignedInBridge>{children}</SignedInBridge>
          </SignedIn>
        </ClerkLoaded>
      </TokenBridge>
    </ClerkProvider>
  );
}
