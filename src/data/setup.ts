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
  kicker: string;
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
    kicker: "Rust, libcosmic, iced",
    summary:
      "A native workspace for running coding agents side by side: Claude Code, Codex and others, each in its own git worktree, kept alive by a daemon when the window closes.",
    points: [
      "A per-user daemon owns the terminals and agent chats, so closing or restarting the UI loses nothing.",
      "Several Claude Code and Codex accounts, each showing its remaining allowance. When one runs out, work moves to another automatically.",
      "Worktrees from a branch name or a Linear issue, with diffs, commits and pull request review in the app.",
      "It connects to another machine's daemon over SSH, which is how sessions on the 5090 rig show up on the workstation. There is an Android client too.",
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
    kicker: "Rust, the cagents UI kit",
    summary:
      "A native file editor and git diff viewer built on the cagents UI kit. It opens beside an agent's conversation, or runs on its own.",
    points: [
      "Syntax highlighting, autosave, find and a quick-open palette.",
      "Completions from language servers through async-lsp.",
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
    kicker: "Rust, libcosmic, Wayland",
    summary:
      "The status bar along the top of my screen. Its modules react to events instead of polling, and every cell opens a popup with working controls.",
    points: [
      "Listens to niri IPC, D-Bus (NetworkManager, BlueZ, UPower, MPRIS, mako, the tray) and PulseAudio. Only CPU, memory and GPU are sampled, every two seconds, in process.",
      "Popups do the job rather than launch an app for it: join a network, switch the audio output, kill a process, cancel a queued mlq job.",
      "One typed config.toml, checked on load. Saving it re-lays out the running bar.",
    ],
    stat: {
      value: "~0.3% of a core",
      note: "and under 40 MB resident, against 2.4% of a core for the waybar setup it replaced on the same machine",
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
    kicker: "Rust, Tokio, SQLite",
    summary:
      "A machine-wide queue for training, evaluation and benchmarks. Jobs I start and jobs agents start take turns on the GPU instead of fighting over it.",
    points: [
      "State lives in SQLite in WAL mode, so queued and running jobs survive a daemon restart.",
      "Concurrency caps, priorities, dependencies on another job's success, retries and time limits.",
      "Each job runs in its own process group. A job that opts in can be asked to checkpoint and step aside, and it rejoins the queue without spending a retry.",
      "New daemon releases are staged and swapped in only once the queue is idle.",
    ],
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/mlqueue" }],
  },
  {
    id: "tensorwatch",
    name: "TensorWatch",
    kicker: "Python standard library, vanilla JS",
    summary: "One window for every project's TensorBoard, on the workstation and the 5090 rig.",
    points: [
      "A registry of log directories, each served by its own supervised TensorBoard that runs always, on demand, or by hand.",
      "Socket-activated by systemd, and gone two minutes after the last window closes.",
      "Each board gets an address of its own, such as cleanrl.localhost:6005.",
      "Shows the running mlq jobs, and the 5090 rig's boards and queue over SSH.",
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
    kicker: "Python, C",
    summary:
      "Lets agents drive native Linux apps by the labels on their controls, inside a nested niri session that never touches my own desktop.",
    points: [
      "Targets come from the accessibility tree, with OCR as a fallback, so a script says click \"Open repository\" instead of giving coordinates.",
      "Every action reports how much of the frame changed, so a click that did nothing is caught.",
      "A private Xvfb, D-Bus and accessibility bus keep my focus, pointer and clipboard out of it.",
    ],
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/niri-harness" }],
  },
  {
    id: "tts",
    name: "tts",
    kicker: "Python",
    summary: "A speech CLI that agents use to tell me, out loud, how their work is going.",
    points: [
      "Kokoro runs in a warm local daemon and unloads after 30 idle minutes to give the memory back.",
      "Eight backends, from Kokoro and Qwen3-TTS to the system's own speech.",
      "It registers as a media player, so the pause key stops it mid-word and resumes from there.",
    ],
    links: [{ label: "Code", href: "https://github.com/CarsonBurke/tts" }],
  },
];

export const DOTFILES = "https://github.com/CarsonBurke/dotfiles";

/** How the two rigs share work, each line pointing at the tool that does it. */
export const LINKS_BETWEEN: { tool: string; text: string }[] = [
  {
    tool: "mlq",
    text: "Each rig runs its own mlq daemon, which queues the jobs for that machine's GPU.",
  },
  {
    tool: "tensorwatch",
    text: "TensorWatch on the workstation lists the 5090 rig's boards and queue next to the local ones.",
  },
  {
    tool: "cagents",
    text: "cagents connects to the 5090 rig over SSH, so agents running there show up in the same window.",
  },
];
