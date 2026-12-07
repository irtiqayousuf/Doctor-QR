"use client";

import { useEffect, useState } from "react";
import { applyTheme, readThemeChoice, type ThemeChoice } from "@/lib/theme";
import { SegmentedChoice } from "./Form";

/** Light, dark, or follow the device. */
export function ThemeSwitch({
  label = "Theme",
  labels = { light: "Light", dark: "Dark", system: "Device" },
}: {
  label?: string;
  labels?: Record<ThemeChoice, string>;
}) {
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    // CSS follows device changes on its own while on "system"
    setChoice(readThemeChoice());
  }, []);

  return (
    <SegmentedChoice
      label={label}
      value={choice}
      onChange={(c) => {
        setChoice(c);
        applyTheme(c);
      }}
      options={[
        { value: "light", label: labels.light },
        { value: "dark", label: labels.dark },
        { value: "system", label: labels.system },
      ]}
    />
  );
}
