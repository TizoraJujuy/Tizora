import { z } from "zod";

const apiError = z.object({ code: z.string() });
const apiTimeoutMs = 90_000;
const unauthorizedListeners = new Set<(authorization: string) => void>();

export function subscribeToUnauthorized(listener: (authorization: string) => void) {
  unauthorizedListeners.add(listener);
  return () => { unauthorizedListeners.delete(listener); };
}

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code?: string) {
    super(`La API respondió con HTTP ${status}`);
  }
}

export type ApiRequest = (path: string, options?: RequestInit) => Promise<Response>;

export async function requestApi(path: string, options: RequestInit = {}) {
  const baseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api/v1").replace(/\/+$/, "");
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (headers.has("Authorization") || (options.method === "POST" && path.startsWith("/auth/"))) {
    const { protocol, hostname } = new URL(baseUrl);
    const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
    if (protocol !== "https:" && !(protocol === "http:" && isLoopback)) {
      throw new Error("La API debe usar HTTPS para enviar credenciales fuera de localhost.");
    }
  }

  const timeoutSignal = AbortSignal.timeout(apiTimeoutMs);
  const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal;

  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
    cache: "no-store",
    credentials: "omit",
    redirect: "error",
    signal,
  });
  if (!response.ok) {
    const authorization = headers.get("Authorization");
    if (response.status === 401 && authorization?.startsWith("Bearer ") && typeof window !== "undefined") {
      unauthorizedListeners.forEach((listener) => listener(authorization));
    }
    const error = apiError.safeParse(await response.json().catch(() => null));
    throw new ApiError(response.status, error.data?.code);
  }
  return response;
}
