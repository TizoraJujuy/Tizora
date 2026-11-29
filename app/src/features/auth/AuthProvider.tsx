"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Session } from "./auth";

const AuthContext = createContext<{
  session: Session | null;
  setSession: (session: Session | null) => void;
} | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  useEffect(() => {
    if (!session) return;
    // Sessions are kept in memory and the API issues 15-minute tokens.
    const timer = window.setTimeout(() => setSession(null), 15 * 60_000);
    return () => window.clearTimeout(timer);
  }, [session]);

  return <AuthContext.Provider value={{ session, setSession }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("Falta el proveedor de sesión.");
  return auth;
}
