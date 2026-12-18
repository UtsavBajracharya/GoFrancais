"use client";

import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from "react";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";
const TOKEN_KEY = "gf_token";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

// ───────────────────────── Token store ─────────────────────────

const tokenListeners = new Set<() => void>();

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
  tokenListeners.forEach((l) => l());
}

/** Subscribe to token changes in this tab and in other tabs (for useSyncExternalStore). */
export function subscribeToken(listener: () => void) {
  tokenListeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === TOKEN_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    tokenListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

// ───────────────────────── Requests ─────────────────────────

type Options = { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal };

export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? (opts.body !== undefined ? "POST" : "GET"),
      headers: {
        ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiError(0, "Can't reach the GoFrançais server. Is the backend running?");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("gf:unauthorized"));
    throw new ApiError(res.status, data.error ?? `Request failed (${res.status})`, data.fields);
  }
  return data as T;
}

interface FetchState<T> {
  /** Which request (path + reload counter) this state belongs to. */
  key: string | null;
  data: T | null;
  error: string | null;
}

/**
 * Fetch on mount and whenever `path` changes. Pass null to skip. While a new request is in flight
 * the previous data stays available, so pages don't flash empty on reload.
 */
export function useApi<T>(path: string | null) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<FetchState<T>>({ key: null, data: null, error: null });
  const key = path === null ? null : `${version}:${path}`;

  useEffect(() => {
    if (path === null || key === null) return;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((data) => setState({ key, data, error: null }))
      .catch((err: Error) => {
        if (err.name !== "AbortError") setState((s) => ({ key, data: s.data, error: err.message }));
      });
    return () => controller.abort();
  }, [path, key]);

  const setData: Dispatch<SetStateAction<T | null>> = useCallback(
    (action) => setState((s) => ({ ...s, data: typeof action === "function" ? (action as (prev: T | null) => T | null)(s.data) : action })),
    [],
  );
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  const loading = key !== null && state.key !== key;
  return { data: state.data, setData, error: loading ? null : state.error, loading, reload };
}
