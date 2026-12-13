export type Theme = "light" | "dark" | "system";

const STORAGE_KEY = "kip-theme";
const MOTION_KEY = "kip-reduce-motion";
const TRANSPARENCY_KEY = "kip-reduce-transparency";

/** Browser bar colors; they match --color-background in index.css. */
const THEME_COLOR = { light: "#F3F5F9", dark: "#0C0E14" } as const;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the choice still applies for this session.
  }
}

export function getTheme(): Theme {
  const v = read(STORAGE_KEY);
  return v === "light" || v === "dark" ? v : "system";
}

/** Set `data-theme` on <html>; the dark token overrides in index.css key off it. */
export function applyTheme(theme: Theme): void {
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? THEME_COLOR.dark : THEME_COLOR.light);
}

export function setTheme(theme: Theme): void {
  write(STORAGE_KEY, theme === "system" ? null : theme);
  applyTheme(theme);
}

/** In-app Reduce motion toggle. The OS setting applies on its own through CSS. */
export function getReduceMotion(): boolean {
  return read(MOTION_KEY) === "on";
}

export function setReduceMotion(on: boolean): void {
  write(MOTION_KEY, on ? "on" : null);
  applyDisplayPrefs();
}

/** In-app Reduce transparency toggle. */
export function getReduceTransparency(): boolean {
  return read(TRANSPARENCY_KEY) === "on";
}

export function setReduceTransparency(on: boolean): void {
  write(TRANSPARENCY_KEY, on ? "on" : null);
  applyDisplayPrefs();
}

/** True when motion should be minimal: the OS asks for it or the in-app toggle is on. */
export function prefersReducedMotion(): boolean {
  return getReduceMotion() || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Put the reduce-motion and reduce-transparency classes on <html>. The OS transparency setting turns it on too. */
export function applyDisplayPrefs(): void {
  const root = document.documentElement.classList;
  root.toggle("reduce-motion", getReduceMotion());
  root.toggle(
    "reduce-transparency",
    getReduceTransparency() || window.matchMedia("(prefers-reduced-transparency: reduce)").matches,
  );
}

/** Apply the saved theme now and follow the OS settings while they are in charge. */
export function initTheme(): void {
  applyTheme(getTheme());
  applyDisplayPrefs();
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
    if (getTheme() === "system") applyTheme("system");
  });
  window.matchMedia("(prefers-reduced-transparency: reduce)").addEventListener("change", applyDisplayPrefs);
}
