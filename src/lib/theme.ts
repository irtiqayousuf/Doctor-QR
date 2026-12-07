export type ThemeChoice = "light" | "dark" | "system";

export const THEME_KEY = "dq-theme";

/**
 * "system" removes data-theme so CSS follows the device (globals.css uses
 * light-dark() with color-scheme). "light"/"dark" pin it.
 */
export function applyTheme(choice: ThemeChoice) {
  const root = document.documentElement;
  if (choice === "system") {
    localStorage.removeItem(THEME_KEY);
    delete root.dataset.theme;
  } else {
    localStorage.setItem(THEME_KEY, choice);
    root.dataset.theme = choice;
  }
}

export function readThemeChoice(): ThemeChoice {
  const c = localStorage.getItem(THEME_KEY);
  return c === "dark" || c === "light" ? c : "system";
}
