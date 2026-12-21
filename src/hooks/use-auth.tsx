import { createContext, useContext } from "react";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export interface AuthState {
  user: SessionUser | null;
  /** False until the browser has checked for an existing session. */
  ready: boolean;
}

export const AuthContext = createContext<AuthState>({ user: null, ready: false });

export function useAuth(): AuthState {
  return useContext(AuthContext);
}
