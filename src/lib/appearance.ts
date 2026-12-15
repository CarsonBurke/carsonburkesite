import { useCallback, useEffect, useState } from "react";

/**
 * A small take on GNOME's Appearance panel, with one addition: the palette.
 * Catppuccin is the default because it is what my desktop runs (Mocha with the
 * lavender accent); GNOME's own Adwaita palette is the alternative. The style
 * choice is unchanged: `system` is the default and stays live, light picks
 * Latte or Adwaita light, dark picks Mocha or Adwaita dark.
 *
 * The defaults are never written to localStorage, so changing one here reaches
 * every visitor who has not chosen otherwise. index.html applies the stored
 * choices before first paint and has to agree with the defaults below.
 */
export type ThemeChoice = "system" | "light" | "dark";

export const PALETTES = [
  { id: "catppuccin", label: "Catppuccin" },
  { id: "adwaita", label: "GNOME" },
] as const;

export type Palette = (typeof PALETTES)[number]["id"];

/** Catppuccin's fourteen accents, in the order its own style guide lists them. */
const CATPPUCCIN_ACCENTS = [
  { id: "rosewater", label: "Rosewater" },
  { id: "flamingo", label: "Flamingo" },
  { id: "pink", label: "Pink" },
  { id: "mauve", label: "Mauve" },
  { id: "red", label: "Red" },
  { id: "maroon", label: "Maroon" },
  { id: "peach", label: "Peach" },
  { id: "yellow", label: "Yellow" },
  { id: "green", label: "Green" },
  { id: "teal", label: "Teal" },
  { id: "sky", label: "Sky" },
  { id: "sapphire", label: "Sapphire" },
  { id: "blue", label: "Blue" },
  { id: "lavender", label: "Lavender" },
] as const;

/** GNOME's nine system accents, in Settings' order. */
const ADWAITA_ACCENTS = [
  { id: "blue", label: "Blue" },
  { id: "teal", label: "Teal" },
  { id: "green", label: "Green" },
  { id: "yellow", label: "Yellow" },
  { id: "orange", label: "Orange" },
  { id: "red", label: "Red" },
  { id: "pink", label: "Pink" },
  { id: "purple", label: "Purple" },
  { id: "slate", label: "Slate" },
] as const;

export const ACCENTS = {
  catppuccin: CATPPUCCIN_ACCENTS,
  adwaita: ADWAITA_ACCENTS,
} as const;

export type Accent = (typeof ACCENTS)[Palette][number]["id"];

/** Each palette remembers its own accent; the ids overlap but the colours do not. */
const PALETTE_DEFAULTS: Record<Palette, { accent: Accent; key: string }> = {
  catppuccin: { accent: "lavender", key: "catppuccin-accent" },
  // `accent` predates the palettes and held the Adwaita accent, so it keeps that job.
  adwaita: { accent: "blue", key: "accent" },
};

const DARK_QUERY = "(prefers-color-scheme: dark)";

const isTheme = (value: unknown): value is ThemeChoice =>
  value === "system" || value === "light" || value === "dark";

const isPalette = (value: unknown): value is Palette =>
  PALETTES.some((palette) => palette.id === value);

const isAccentOf = (palette: Palette, value: unknown): value is Accent =>
  ACCENTS[palette].some((accent) => accent.id === value);

function storedAccent(palette: Palette): Accent {
  const { accent, key } = PALETTE_DEFAULTS[palette];
  if (typeof window === "undefined") return accent;
  const stored = localStorage.getItem(key);
  return isAccentOf(palette, stored) ? stored : accent;
}

function applyTheme(choice: ThemeChoice) {
  const dark =
    choice === "system" ? window.matchMedia(DARK_QUERY).matches : choice === "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  syncThemeColor();
}

function syncThemeColor() {
  const colour = getComputedStyle(document.documentElement)
    .getPropertyValue("--window-bg-color")
    .trim();
  if (!colour) return;
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = colour;
  }
}

export function useAppearance() {
  const [hydrated, setHydrated] = useState(false);
  const [theme, setThemeState] = useState<ThemeChoice>("system");
  const [palette, setPaletteState] = useState<Palette>("catppuccin");
  const [accent, setAccentState] = useState<Accent>("lavender");

  useEffect(() => {
    const rawTheme = localStorage.getItem("theme");
    const nextTheme: ThemeChoice = isTheme(rawTheme) ? rawTheme : "system";
    const rawPalette = localStorage.getItem("palette");
    const nextPalette: Palette = isPalette(rawPalette) ? rawPalette : "catppuccin";
    setThemeState(nextTheme);
    setPaletteState(nextPalette);
    setAccentState(storedAccent(nextPalette));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    applyTheme(theme);
    if (theme !== "system") return;
    const media = window.matchMedia(DARK_QUERY);
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [hydrated, theme]);

  useEffect(() => {
    if (!hydrated) return;
    const root = document.documentElement;
    root.dataset.palette = palette;
    root.dataset.accent = accent;
    syncThemeColor();
  }, [hydrated, palette, accent]);

  const setTheme = useCallback((next: ThemeChoice) => {
    setThemeState(next);
    if (next === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", next);
  }, []);

  const setPalette = useCallback((next: Palette) => {
    setPaletteState(next);
    setAccentState(storedAccent(next));
    if (next === "catppuccin") localStorage.removeItem("palette");
    else localStorage.setItem("palette", next);
  }, []);

  const setAccent = useCallback(
    (next: Accent) => {
      setAccentState(next);
      const { accent: fallback, key } = PALETTE_DEFAULTS[palette];
      if (next === fallback) localStorage.removeItem(key);
      else localStorage.setItem(key, next);
    },
    [palette],
  );

  return { theme, setTheme, palette, setPalette, accent, setAccent };
}
