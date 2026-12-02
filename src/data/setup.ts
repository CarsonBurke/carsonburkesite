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
  role: string;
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
    role: "The CUDA machine.",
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
      { label: "Processor", value: "AMD Ryzen 9 9900X, 12 cores and 24 threads (Zen 5)" },
      { label: "Memory", value: "64 GB DDR5" },
      { label: "Storage", value: "Crucial T705 4 TB (PCIe 5.0) and a Kingston 512 GB NVMe" },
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
    role: "My desktop, and the ROCm machine.",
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
      { label: "Processor", value: "AMD Ryzen 9 9950X, 16 cores and 32 threads (Zen 5)" },
      { label: "Memory", value: "64 GB DDR5" },
      { label: "Storage", value: "WD_BLACK SN850X 4 TB" },
      { label: "Motherboard", value: "ASRock X870 Taichi Creator" },
      { label: "GPU link", value: "PCIe 5.0 x16" },
      { label: "Displays", value: "Two 4K monitors, a 27 inch HKC and a 32 inch Samsung" },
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
  { label: "OS", value: "CachyOS, which is Arch based" },
  { label: "Compositor", value: "niri, a scrolling tiling Wayland compositor" },
  { label: "Bar", value: "cosmicbar", tool: "cosmicbar" },
  { label: "Terminal and shell", value: "kitty with fish" },
  { label: "Agents", value: "cagents", tool: "cagents" },
  { label: "Editors", value: "ceditor, and Neovim with LazyVim", tool: "ceditor" },
  { label: "Launcher", value: "walker" },
  { label: "Notifications", value: "mako" },
  { label: "Lock screen", value: "swaylock-effects" },
  { label: "Browser", value: "Helium" },
  { label: "Theme", value: "Catppuccin Mocha with the lavender accent, also this site's default dark theme" },
];

export type Tool = {
  id: string;
  name: string;
  languages: Language[];
  summary: string;
  points: string[];
  stat?: { value: string; note: string };
  links: { label: string; href: string }[];
  media?: Media & { alt: string; caption: string };
};

export const TOOLS: Tool[] = [
  {
    id: "cagents",
    name: "cagents",
    languages: ["rust"],
    summary: "A workspace for agents: Claude Code, Codex and others in one native app, across repositories and Git worktrees.",
    points: [
      "Several accounts per provider. See how much of every allowance is left, and let Automatic move to another plan when one runs out.",
      "A per-user daemon owns your terminals and conversations, so agents keep working when the window closes.",
      "Worktrees from a branch name or Linear issue. Diffs, commits and pull request review in place.",
      "Remote workspaces over SSH, and an Android app.",
    ],
    links: [
      { label: "Website", href: "https://cagents.carsonburke.com/" },
      { label: "Code", href: "https://github.com/CarsonBurke/cagents" },
    ],
    media: {
      ...media("cagents-workspace.webp"),
      alt: "The cagents window: a sidebar of projects and agent threads, and two agent conversations side by side",
      caption: "Two agents working in parallel threads. Demo data from the project's website.",
    },
  },
  {
    id: "ceditor",
    name: "ceditor",
    languages: ["rust"],
    summary: "Native file editing and Git diff review, for the code your agents are changing.",
    points: [
      "Never silently overwrites changes made on disk. A conflict stops autosave until you resolve it.",
      "Uses the language servers already on your PATH.",
      "Runs inside cagents, or on its own.",
    ],
    links: [
      { label: "Website", href: "https://cagents.carsonburke.com/ceditor/" },
      { label: "Code", href: "https://github.com/CarsonBurke/cagents/tree/main/crates/ceditor" },
    ],
    media: {
      ...media("ceditor-editor.webp"),
      alt: "An agent's reply on the left and ceditor on the right, showing a Rust file with a highlighted line",
      caption: "ceditor open beside the agent that pointed at the file.",
    },
  },
  {
    id: "cosmicbar",
    name: "cosmicbar",
    languages: ["rust"],
    summary: "A Wayland status bar on libcosmic: push-driven modules and popups you can click.",
    points: [
      "niri IPC, D-Bus and PulseAudio deliver events, so no module polls. Only CPU, memory and GPU are sampled, every two seconds, in-process.",
      "Popups with working controls: join a network, switch the audio sink, kill a process, cancel a queued job.",
      "One typed config.toml, checked on load.",
    ],
    stat: {
      value: "About 0.3% of one core",
      note: "and under 40 MB resident. The waybar setup it replaced used 2.4% on the same machine.",
    },
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/cosmicbar" }],
    media: {
      ...media("cosmicbar-control-center.webp"),
      alt: "cosmicbar's control centre: Wi-Fi and Bluetooth toggles, volume and brightness sliders, and a list of audio outputs and inputs",
      caption: "The control centre, with the sound panel open.",
    },
  },
  {
    id: "mlq",
    name: "mlq",
    languages: ["rust"],
    summary: "A shared queue for expensive local work: training, evaluation, preprocessing and benchmarks.",
    points: [
      "Jobs run alone by default and survive daemon restarts.",
      "Per-job parallelism caps and dependencies on another job's success.",
    ],
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/mlqueue" }],
  },
  {
    id: "tensorwatch",
    name: "TensorWatch",
    languages: ["python", "javascript"],
    summary: "A board for your TensorBoards: register each project's log directory once, then pick a board from the sidebar.",
    points: [
      "Manages the TensorBoard processes, and runs only while one of its windows is open.",
      "Started by a systemd user socket, and exits two minutes after the last window closes.",
    ],
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/tensorwatch" }],
    media: {
      ...media("tensorwatch-dashboard.webp"),
      alt: "TensorWatch: a sidebar of boards with their run policies, and an embedded TensorBoard showing three PPO seeds",
      caption: "A board running, with three others asleep until opened.",
    },
  },
  {
    id: "niri-harness",
    name: "niri-harness",
    languages: ["python", "c"],
    summary: "Script native Linux GUI apps by label inside an isolated, headless nested niri session.",
    points: [
      "Controls come from the accessibility tree, with OCR as the fallback.",
      "Every action reports how much of the frame changed.",
      "Your windows, focus, pointer, clipboard and D-Bus session are never touched.",
    ],
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/niri-harness" }],
  },
  {
    id: "tts",
    name: "tts",
    languages: ["python"],
    summary: "Cross-platform speech CLI for agent status updates.",
    points: [
      "Kokoro runs in a warm local daemon and unloads after 30 idle minutes.",
      "Registers as an MPRIS media player, so media keys pause and resume speech.",
    ],
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/tts" }],
  },
];

export const DOTFILES = "https://github.com/CarsonBurke/dotfiles";
