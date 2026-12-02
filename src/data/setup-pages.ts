/**
 * Titles and summaries for the setup pages. Kept free of browser-only imports
 * because the build reads it too, to write each page's own meta tags and card.
 */
export const SETUP_PAGES = {
  hardware: {
    path: "/setup/hardware",
    title: "Hardware",
    summary: "Two training rigs: an RTX 5090 box and a Radeon AI PRO R9700 workstation.",
    description:
      "The two machines I train on, an RTX 5090 box and a Radeon AI PRO R9700 workstation, with their specs and how they share the work.",
  },
  software: {
    path: "/setup/software",
    title: "Software",
    summary: "CachyOS and niri, and the tools I built for agents and training.",
    description:
      "My Linux desktop, CachyOS with niri in Catppuccin, and the tools I wrote for it: cagents, ceditor, cosmicbar, mlq, TensorWatch and more.",
    /** Bundled image the link card is cut from, and what it shows. */
    card: {
      source: "cagents-workspace.dark.webp",
      alt: "The cagents window with two coding agents working side by side",
    },
  },
} as const;

export type SetupPageId = keyof typeof SETUP_PAGES;
