import { createContext, useContext } from 'react';

export type GetAuthToken = () => Promise<string | null>;

export const AuthTokenContext = createContext<GetAuthToken>(async () => null);

export function useAuthToken(): GetAuthToken {
  return useContext(AuthTokenContext);
}
