"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api, getToken, setToken, subscribeToken } from "./api";
import type { Meta, User } from "./types";

type Status = "loading" | "authed" | "guest";

interface AuthContextValue {
  status: Status;
  user: User | null;
  meta: Meta | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; level: string; target_exam: string }) => Promise<void>;
  logout: () => void;
  /** PATCH /me and update local state. */
  updateUser: (patch: Partial<User>) => Promise<User>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // null until hydrated, then whether a token is stored. Updates when the token changes (any tab).
  const hasToken = useSyncExternalStore(subscribeToken, () => getToken() !== null, () => null);
  const [user, setUser] = useState<User | null>(null);
  const [meta, setMeta] = useState<Meta | null>(null);
  const status: Status = hasToken === null ? "loading" : !hasToken ? "guest" : user ? "authed" : "loading";

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const { user } = await api<{ user: User }>("/me");
    setUser(user);
  }, []);

  useEffect(() => {
    api<Meta>("/meta")
      .then(setMeta)
      .catch(() => setMeta(null));
  }, []);

  // Load the profile whenever a token appears (page load, login, another tab).
  useEffect(() => {
    if (!hasToken) return;
    let cancelled = false;
    api<{ user: User }>("/me")
      .then(({ user }) => !cancelled && setUser(user))
      .catch(() => !cancelled && logout());
    return () => {
      cancelled = true;
    };
  }, [hasToken, logout]);

  useEffect(() => {
    const onUnauthorized = () => logout();
    window.addEventListener("gf:unauthorized", onUnauthorized);
    return () => window.removeEventListener("gf:unauthorized", onUnauthorized);
  }, [logout]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>("/auth/login", { body: { email, password } });
    setUser(res.user);
    setToken(res.token);
  }, []);

  const register = useCallback(async (data: { name: string; email: string; password: string; level: string; target_exam: string }) => {
    const res = await api<{ token: string; user: User }>("/auth/register", { body: data });
    setUser(res.user);
    setToken(res.token);
  }, []);

  const updateUser = useCallback(async (patch: Partial<User>) => {
    const res = await api<{ user: User }>("/me", { method: "PATCH", body: patch });
    setUser(res.user);
    return res.user;
  }, []);

  const value = useMemo(
    () => ({ status, user: status === "authed" ? user : null, meta, login, register, logout, updateUser, refreshUser }),
    [status, user, meta, login, register, logout, updateUser, refreshUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}

/** Learner preferences derived from the profile, with safe defaults. */
export function usePrefs() {
  const { user, updateUser } = useAuth();
  const showTranslations = user?.show_translations ?? true;
  const speechRate = user?.speech_rate ?? 0.9;
  const setShowTranslations = useCallback((v: boolean) => updateUser({ show_translations: v }).catch(() => {}), [updateUser]);
  return { showTranslations, speechRate, setShowTranslations };
}
