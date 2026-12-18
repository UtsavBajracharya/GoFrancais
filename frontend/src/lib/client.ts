"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/**
 * Read a browser-only value without a hydration mismatch: the server (and the hydration pass)
 * sees `serverValue`, the client then re-renders with `get()`. `get` must return a primitive or
 * a stable reference.
 */
export function useClientValue<T>(get: () => T, serverValue: T): T {
  return useSyncExternalStore(noSubscribe, get, () => serverValue);
}

/** Whole days from now until a YYYY-MM-DD date (negative if past). */
export function daysUntil(date: string): number {
  const target = new Date(`${date.slice(0, 10)}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}
