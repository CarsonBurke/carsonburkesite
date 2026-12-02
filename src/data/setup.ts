import type { Language } from "../components/LanguageList.tsx";
import { media, type Media } from "../lib/media.ts";

/*
 * Specs were read off the machines themselves (lspci, nvidia-smi, sysfs, lsblk,
 * DMI) rather than from receipts, so they describe what is installed now. GPU
 * bandwidth and core counts are the vendors' published figures.
 */

export type Spec = { label: string; value: string };

export type Rig = {
  id: string;
  name: string;
  gpu: {
    name: string;
    board: string;
    architecture: string;
    memory: string;
    /** GB, for totals and the comparison. */
    vram: number;
    /** GB/s, published. */
    bandwidth: number;
    /** W, the board power limit the driver reports. */
    power: number;
    units: string;
  };
  cpu: { name: string; cores: number; threads: number };
  /** GB. */
  ram: number;
  /** TB of NVMe. */
  storage: number;
  specs: Spec[];
  stack: Spec[];
};

export const RIGS: Rig[] = [
  {
    id: "rtx-5090",
    name: "RTX 5090 rig",
    gpu: {
      name: "GeForce RTX 5090",
      board: "Gigabyte",
      architecture: "NVIDIA Blackwell (GB202)",
      memory: "32 GB GDDR7, 512-bit",
      vram: 32,
      bandwidth: 1792,
      power: 575,
      units: "21,760 CUDA cores",
    },
    cpu: { name: "AMD Ryzen 9 9900X", cores: 12, threads: 24 },
    ram: 64,
    storage: 4.5,
    specs: [
      { label: "Processor", value: "AMD Ryzen 9 9900X, 12C/24T" },
      { label: "Memory", value: "64 GB DDR5" },
      { label: "Storage", value: "Crucial T705 4 TB, Kingston 512 GB" },
      { label: "Motherboard", value: "MSI MAG B850 Tomahawk Max WiFi" },
      { label: "GPU link", value: "PCIe 5.0 x16" },
    ],
    stack: [
      { label: "OS", value: "CachyOS, linux-cachyos 7.3" },
      { label: "Driver", value: "NVIDIA open kernel modules 620.70" },
      { label: "ML", value: "CUDA 13.5, PyTorch 2.15" },
    ],
  },
  {
    id: "r9700",
    name: "R9700 workstation",
    gpu: {
      name: "Radeon AI PRO R9700",
      board: "ASUS",
      architecture: "AMD RDNA 4 (Navi 48)",
      memory: "32 GB GDDR6, 256-bit",
      vram: 32,
      bandwidth: 640,
      power: 300,
      units: "64 compute units",
    },
    cpu: { name: "AMD Ryzen 9 9950X", cores: 16, threads: 32 },
    ram: 64,
    storage: 4,
    specs: [
      { label: "Processor", value: "AMD Ryzen 9 9950X, 16C/32T" },
      { label: "Memory", value: "64 GB DDR5" },
      { label: "Storage", value: "WD_BLACK SN850X 4 TB" },
      { label: "Motherboard", value: "ASRock X870 Taichi Creator" },
      { label: "GPU link", value: "PCIe 5.0 x16" },
      { label: "Displays", value: "HKC 27\" 4K, Samsung 32\" 4K" },
    ],
    stack: [
      { label: "OS", value: "CachyOS, linux-cachyos 7.3, niri" },
      { label: "Driver", value: "amdgpu with Mesa 26.3" },
      { label: "ML", value: "ROCm 7.14, PyTorch 2.15" },
    ],
  },
];

const sum = (pick: (rig: Rig) => number) => RIGS.reduce((total, rig) => total + pick(rig), 0);

export const TOTALS: Spec[] = [
  { label: "GPUs", value: String(RIGS.length) },
  { label: "VRAM", value: `${sum((rig) => rig.gpu.vram)} GB` },
  { label: "System memory", value: `${sum((rig) => rig.ram)} GB` },
  { label: "NVMe storage", value: `${sum((rig) => rig.storage)} TB` },
];

/** One small chart per measure: their scales differ too much to share an axis. */
export const COMPARISON: {
  label: string;
  unit: string;
  value: (rig: Rig) => number;
}[] = [
  { label: "VRAM", unit: "GB", value: (rig) => rig.gpu.vram },
  { label: "Memory bandwidth", unit: "GB/s", value: (rig) => rig.gpu.bandwidth },
  { label: "GPU board power", unit: "W", value: (rig) => rig.gpu.power },
  { label: "CPU threads", unit: "", value: (rig) => rig.cpu.threads },
];

/** `tool` links a row to that tool's entry further down the page. */
export const DESKTOP: (Spec & { tool?: string })[] = [
  { label: "OS", value: "CachyOS" },
  { label: "Compositor", value: "niri" },
  { label: "Bar", value: "cosmicbar", tool: "cosmicbar" },
  { label: "Terminal and shell", value: "kitty, fish" },
  { label: "Agents", value: "cagents", tool: "cagents" },
  { label: "Editors", value: "ceditor, Neovim (LazyVim)", tool: "ceditor" },
  { label: "Launcher", value: "walker" },
  { label: "Notifications", value: "mako" },
  { label: "Lock screen", value: "swaylock-effects" },
  { label: "Browser", value: "Helium" },
  { label: "Theme", value: "Catppuccin Mocha, lavender" },
];

export type Tool = {
  id: string;
  name: string;
  languages: Language[];
  summary: string;
  links: { label: string; href: string }[];
  media?: Media & { alt: string };
};

export const TOOLS: Tool[] = [
  {
    id: "cagents",
    name: "cagents",
    languages: ["rust"],
    summary: "A workspace for agents",
    links: [
      { label: "Website", href: "https://cagents.carsonburke.com/" },
      { label: "Code", href: "https://github.com/CarsonBurke/cagents" },
    ],
    media: {
      ...media("cagents-workspace.webp"),
      alt: "The cagents window: a sidebar of projects and agent threads, and two agent conversations side by side",
    },
  },
  {
    id: "ceditor",
    name: "ceditor",
    languages: ["rust"],
    summary: "Native file editing and Git diff review",
    links: [
      { label: "Website", href: "https://cagents.carsonburke.com/ceditor/" },
      { label: "Code", href: "https://github.com/CarsonBurke/cagents/tree/main/crates/ceditor" },
    ],
    media: {
      ...media("ceditor-editor.webp"),
      alt: "An agent's reply on the left and ceditor on the right, showing a Rust file with a highlighted line",
    },
  },
  {
    id: "cosmicbar",
    name: "cosmicbar",
    languages: ["rust"],
    summary: "A Wayland status bar on libcosmic: push-driven modules and popups you can click",
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/cosmicbar" }],
    media: {
      ...media("cosmicbar-control-center.webp"),
      alt: "cosmicbar's control centre: Wi-Fi and Bluetooth toggles, volume and brightness sliders, and a list of audio outputs and inputs",
    },
  },
  {
    id: "mlq",
    name: "mlq",
    languages: ["rust"],
    summary: "ML job queue coordinating system",
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/mlqueue" }],
  },
  {
    id: "tensorwatch",
    name: "TensorWatch",
    languages: ["python", "javascript"],
    summary: "A board for your TensorBoards",
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/tensorwatch" }],
    media: {
      ...media("tensorwatch-dashboard.webp"),
      alt: "TensorWatch: a sidebar of boards with their run policies, and an embedded TensorBoard showing three PPO seeds",
    },
  },
  {
    id: "niri-harness",
    name: "niri-harness",
    languages: ["python", "c"],
    summary: "Script native Linux GUI apps by label inside an isolated, headless nested niri session",
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/niri-harness" }],
  },
  {
    id: "tts",
    name: "tts",
    languages: ["python"],
    summary: "Cross-platform speech CLI for agent status updates",
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/tts" }],
  },
];

export const DOTFILES = "https://github.com/CarsonBurke/dotfiles";
