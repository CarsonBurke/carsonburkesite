import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import {
  ACCENTS,
  PALETTES,
  useAppearance,
  type Accent,
  type Palette,
  type ThemeChoice,
} from "../lib/appearance.ts";
import { useDismiss } from "../lib/useDismiss.ts";
import { CheckIcon, DisplayIcon, MoonIcon, PaletteIcon, SunIcon } from "./Icon.tsx";

const THEMES: { id: ThemeChoice; label: string; Icon: typeof SunIcon }[] = [
  { id: "light", label: "Light", Icon: SunIcon },
  { id: "dark", label: "Dark", Icon: MoonIcon },
  { id: "system", label: "System", Icon: DisplayIcon },
];

/** GNOME's accent swatches are one colour in both styles. */
const ADWAITA_SWATCH: Record<string, string> = {
  blue: "#3584e4",
  teal: "#2190a4",
  green: "#3a944a",
  yellow: "#c88800",
  orange: "#ed5b00",
  red: "#e62d42",
  pink: "#d56199",
  purple: "#9141ac",
  slate: "#6f8396",
};

/** Catppuccin's swatches follow the flavour, so they read from its live variables. */
const swatch = (palette: Palette, id: Accent) =>
  palette === "adwaita" ? ADWAITA_SWATCH[id] : `var(--ctp-${id})`;

/**
 * A palette preview is a tiny window: its background, a card, and three accents,
 * drawn in the colours that palette would use in the current style.
 */
const PREVIEW: Record<Palette, { light: string[]; dark: string[] }> = {
  catppuccin: {
    light: ["#e6e9ef", "#eff1f5", "#7287fd", "#fe640b", "#40a02b"],
    dark: ["#1e1e2e", "#313244", "#b4befe", "#fab387", "#a6e3a1"],
  },
  adwaita: {
    light: ["#fafafb", "#ffffff", "#3584e4", "#ed5b00", "#3a944a"],
    dark: ["#222226", "#36363a", "#3584e4", "#ed5b00", "#3a944a"],
  },
};

const STEP: Record<string, number> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

/**
 * A radio group owes its users one tab stop and working arrow keys. Selection
 * follows focus, as WAI-ARIA specifies for radios.
 */
function useRadioKeys<T extends string>(ids: readonly T[], select: (id: T) => void) {
  return useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const step = STEP[event.key];
      const index = ids.findIndex(
        (id) => id === (event.target as HTMLElement).dataset.radioId,
      );
      if (index === -1) return;

      let next = index;
      if (step !== undefined) next = (index + step + ids.length) % ids.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = ids.length - 1;
      else return;

      event.preventDefault();
      const id = ids[next];
      if (!id) return;
      select(id);
      const group = event.currentTarget;
      group.querySelector<HTMLElement>(`[data-radio-id="${id}"]`)?.focus();
    },
    [ids, select],
  );
}

/**
 * A stand-in for GNOME Settings › Appearance: style choice plus the nine system
 * accent colours. Closes on Escape or a click outside, returning focus to the
 * button that opened it.
 */
export function AppearanceMenu() {
  const { theme, setTheme, palette, setPalette, accent, setAccent } = useAppearance();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const themeKeys = useRadioKeys(
    THEMES.map(({ id }) => id),
    setTheme,
  );
  const paletteKeys = useRadioKeys(
    PALETTES.map(({ id }) => id),
    setPalette,
  );
  const accents = ACCENTS[palette];
  const accentKeys = useRadioKeys(
    accents.map(({ id }) => id),
    setAccent,
  );

  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, container, trigger);

  return (
    <div className="relative" ref={container}>
      <button
        type="button"
        ref={trigger}
        className="adw-button flat circular"
        aria-label="Appearance"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <PaletteIcon />
      </button>

      {open && (
        <div
          role="group"
          aria-label="Appearance"
          className="absolute right-0 z-40 mt-2 w-[18rem] max-w-[calc(100vw-1.5rem)] origin-top-right rounded-[15px] p-3 shadow-xl"
          style={{
            backgroundColor: "var(--popover-bg-color)",
            boxShadow: "0 0 0 1px var(--shade-color), 0 8px 28px rgb(0 0 6 / 28%)",
          }}
        >
          <p className="caption-heading dimmed px-1 pb-2">Style</p>
          <div
            role="radiogroup"
            aria-label="Style"
            onKeyDown={themeKeys}
            className="grid grid-cols-3 gap-1 rounded-[10px] p-1"
            style={{ backgroundColor: "color-mix(in srgb, currentColor 8%, transparent)" }}
          >
            {THEMES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                data-radio-id={id}
                aria-checked={theme === id}
                tabIndex={theme === id ? 0 : -1}
                onClick={() => setTheme(id)}
                className="flex flex-col items-center gap-1 rounded-[7px] px-1 py-2 text-[0.8rem] font-bold transition-colors"
                style={
                  theme === id
                    ? {
                        backgroundColor: "var(--card-bg-color)",
                        boxShadow: "0 1px 2px rgb(0 0 6 / 12%)",
                      }
                    : undefined
                }
              >
                <Icon />
                {label}
              </button>
            ))}
          </div>

          <p className="caption-heading dimmed px-1 pt-4 pb-2">Palette</p>
          <div
            role="radiogroup"
            aria-label="Palette"
            onKeyDown={paletteKeys}
            className="grid grid-cols-2 gap-2"
          >
            {PALETTES.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="radio"
                data-radio-id={id}
                aria-checked={palette === id}
                tabIndex={palette === id ? 0 : -1}
                onClick={() => setPalette(id)}
                className="flex flex-col items-stretch gap-1.5 rounded-[10px] p-1.5 text-[0.8rem] font-bold"
                style={{
                  boxShadow:
                    palette === id
                      ? "0 0 0 2px var(--accent-bg-color)"
                      : "0 0 0 1px var(--border-color)",
                }}
              >
                <PalettePreview palette={id} />
                {label}
              </button>
            ))}
          </div>

          <p className="caption-heading dimmed px-1 pt-4 pb-2">Accent colour</p>
          <div
            role="radiogroup"
            aria-label="Accent colour"
            onKeyDown={accentKeys}
            className={
              accents.length > 9 ? "grid grid-cols-7 gap-1.5" : "grid grid-cols-5 gap-2"
            }
          >
            {accents.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="radio"
                data-radio-id={id}
                aria-checked={accent === id}
                tabIndex={accent === id ? 0 : -1}
                aria-label={label}
                title={label}
                onClick={() => setAccent(id)}
                className="flex aspect-square items-center justify-center rounded-full transition-transform hover:scale-105"
                style={{
                  backgroundColor: swatch(palette, id),
                  // A check over a pastel Mocha swatch needs dark ink, over Adwaita's white.
                  color: palette === "adwaita" ? "#ffffff" : "#11111b",
                  boxShadow:
                    accent === id
                      ? "0 0 0 2px var(--popover-bg-color), 0 0 0 4px var(--accent-bg-color)"
                      : "inset 0 0 0 1px rgb(0 0 6 / 20%)",
                }}
              >
                {accent === id && <CheckIcon size={14} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function PalettePreview({ palette }: { palette: Palette }) {
  const light = PREVIEW[palette].light;
  const dark = PREVIEW[palette].dark;
  return (
    <>
      <PreviewWindow colours={light} className="dark:hidden" />
      <PreviewWindow colours={dark} className="hidden dark:flex" />
    </>
  );
}

function PreviewWindow({ colours, className }: { colours: string[]; className: string }) {
  const [background, card, ...accents] = colours;
  return (
    <span
      aria-hidden
      className={`flex h-[38px] items-end gap-1 rounded-[7px] p-1.5 ${className}`}
      style={{ backgroundColor: background, boxShadow: "inset 0 0 0 1px rgb(0 0 6 / 12%)" }}
    >
      <span
        className="flex h-full flex-1 items-center gap-1 rounded-[4px] px-1.5"
        style={{ backgroundColor: card }}
      >
        {accents.map((colour) => (
          <span
            key={colour}
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: colour }}
          />
        ))}
      </span>
    </span>
  );
}
