"use client";

import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};

/** Raw localStorage value; null on the server and on first paint. */
export function useStored(key: string): string | null {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(key), () => null);
}

/** location.origin; empty on the server. */
export function useOrigin(): string {
  return useSyncExternalStore(subscribe, () => location.origin, () => "");
}

const noSubscribe = () => () => {};

/** Today's ISO weekday (1 = Monday … 7 = Sunday); null on the server, so prerendering never reads the clock. */
export function useTodayWeekday(): number | null {
  return useSyncExternalStore(noSubscribe, () => ((new Date().getDay() + 6) % 7) + 1, () => null);
}
