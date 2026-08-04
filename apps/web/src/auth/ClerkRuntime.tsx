import { ClerkProvider, useAuth } from '@clerk/clerk-react';
import { useCallback, type ReactNode } from 'react';

import { AuthTokenContext } from './token';

function TokenBridge({ children }: { children: ReactNode }) {
  const { getToken } = useAuth();
  const readToken = useCallback(() => getToken(), [getToken]);
  return <AuthTokenContext value={readToken}>{children}</AuthTokenContext>;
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
      <TokenBridge>{children}</TokenBridge>
    </ClerkProvider>
  );
}
