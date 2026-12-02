/**
 * Titles and summaries for the setup pages. Kept free of browser-only imports
 * because the build reads it too, to write each page's own meta tags and card.
 */
export const SETUP_PAGES = {
  hardware: {
    path: "/setup/hardware",
    title: "Hardware",
    summary: "RTX 5090 and Radeon AI PRO R9700",
    description:
      "Specs for my two training rigs: RTX 5090 and Radeon AI PRO R9700.",
  },
  software: {
    path: "/setup/software",
    title: "Software",
    summary: "CachyOS, niri and the tools I built",
    description:
      "CachyOS, niri, and my tools: cagents, ceditor, cosmicbar, mlq, TensorWatch, niri-harness and tts.",
    /** Bundled image the link card is cut from, and what it shows. */
    card: {
      source: "cagents-workspace.dark.webp",
      alt: "The cagents window with two coding agents working side by side",
    },
  },
} as const;

export type SetupPageId = keyof typeof SETUP_PAGES;
