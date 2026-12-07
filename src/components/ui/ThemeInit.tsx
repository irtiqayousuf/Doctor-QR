"use client";

import { useEffect } from "react";
import { applyTheme, readThemeChoice } from "@/lib/theme";

/** Applies a saved Light/Dark choice after load. Device setting needs no JS. */
export function ThemeInit() {
  useEffect(() => {
    const c = readThemeChoice();
    if (c !== "system") applyTheme(c);
  }, []);
  return null;
}
