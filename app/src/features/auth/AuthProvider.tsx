"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ApiError, requestApi, subscribeToUnauthorized, type ApiRequest } from "@/shared/lib/api";
import { getMe, type Session } from "./auth";

const storageKey = "tizora:sesion";
const AuthContext = createContext<{
  session: Session | null;
  loading: boolean;
  setSession: (session: Session | null) => void;
  request: ApiRequest;
} | null>(null);

function storedToken(token: string | null) {
  try {
    if (token) localStorage.setItem(storageKey, token);
    else localStorage.removeItem(storageKey);
  } catch {
    // The current tab can still use the in-memory session.
  }
}

function expiresAt(token: string) {
  try {
    const payload = token.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
    const { exp } = JSON.parse(window.atob(payload));
    if (typeof exp === "number" && Number.isFinite(exp)) return exp * 1000;
  } catch {
    // Protected requests still validate the session with Spring.
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, updateSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const active = useRef<string | null>(null);

  const setSession = useCallback((next: Session | null) => {
    active.current = next?.token ?? null;
    storedToken(active.current);
    updateSession(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    let controller: AbortController | undefined;

    function restore(token: string | null) {
      controller?.abort();
      active.current = token;
      updateSession(null);
      if (!token) {
        setLoading(false);
        return;
      }

      controller = new AbortController();
      const { signal } = controller;
      setLoading(true);
      void getMe(token, signal).then((user) => {
        if (!signal.aborted && active.current === token) updateSession({ token, user });
      }).catch((error: unknown) => {
        if (signal.aborted || active.current !== token) return;
        if (error instanceof ApiError && error.status === 401) setSession(null);
      }).finally(() => {
        if (!signal.aborted && active.current === token) setLoading(false);
      });
    }

    try {
      restore(localStorage.getItem(storageKey));
    } catch {
      restore(null);
    }

    const unsubscribe = subscribeToUnauthorized((authorization) => {
      if (active.current && authorization === `Bearer ${active.current}`) setSession(null);
    });
    function sync(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === storageKey || event.key === null)) restore(event.newValue);
    }

    window.addEventListener("storage", sync);
    return () => {
      controller?.abort();
      unsubscribe();
      window.removeEventListener("storage", sync);
    };
  }, [setSession]);

  useEffect(() => {
    if (!session) return;
    const expiry = expiresAt(session.token);
    if (expiry === null) return;
    const timer = window.setTimeout(() => {
      if (active.current === session.token) setSession(null);
    }, Math.max(0, expiry - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session, setSession]);

  const request: ApiRequest = useCallback(async (path, options) => {
    const token = session?.token;
    if (!token || token !== active.current) throw new ApiError(401);
    const headers = new Headers(options?.headers);
    headers.set("Authorization", `Bearer ${token}`);
    return requestApi(path, { ...options, headers });
  }, [session?.token]);

  return <AuthContext.Provider value={{ session, loading, setSession, request }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("Falta el proveedor de sesión.");
  return auth;
}
