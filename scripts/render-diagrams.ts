/**
 * Renders every diagrams/*.mmd to src/assets/media/<name>.webp and
 * <name>.dark.webp, in the site's libadwaita palette.
 *
 * The sources only assign classes (step, focal, input, loss, trainonly); the
 * colours for each class are appended here per theme, so one source yields both
 * variants. Labels are rasterised at 2x with Adwaita Sans baked in, because an
 * SVG loaded through <img> cannot reach the page's fonts.
 *
 *   bun scripts/render-diagrams.ts
 *
 * Needs a local Chrome or Chromium; set CHROME to its path if it is not at
 * /usr/bin/chromium.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import sharp from "sharp";

const SOURCE_DIR = "diagrams";
const MEDIA_DIR = "src/assets/media";
const MERMAID_CLI = "@mermaid-js/mermaid-cli@12.2.0";

type Palette = {
  background: string;
  text: string;
  line: string;
  cluster: string;
  clusterBorder: string;
  step: string;
  input: string;
  border: string;
  focal: string;
  accent: string;
  muted: string;
};

/** Values from src/index.css; card and sidebar tones, accent blue. */
const THEMES: Record<"light" | "dark", Palette> = {
  light: {
    background: "#ffffff",
    text: "#333338",
    line: "#77767b",
    cluster: "#f6f6f7",
    clusterBorder: "#deddda",
    step: "#ffffff",
    input: "#ebebed",
    border: "#c0bfc4",
    focal: "#dbe7f9",
    accent: "#3584e4",
    muted: "#9a9996",
  },
  dark: {
    background: "#2e2e32",
    text: "#ffffff",
    line: "#9a9996",
    cluster: "#28282c",
    clusterBorder: "#46464b",
    step: "#3a3a3f",
    input: "#222226",
    border: "#5e5c64",
    focal: "#1c3a61",
    accent: "#3584e4",
    muted: "#77767b",
  },
};

const classDefs = (p: Palette) => `
    classDef step fill:${p.step},stroke:${p.border},color:${p.text}
    classDef focal fill:${p.focal},stroke:${p.accent},stroke-width:2px,color:${p.text}
    classDef input fill:${p.input},stroke:${p.border},color:${p.text}
    classDef loss fill:${p.step},stroke:${p.border},color:${p.text}
    classDef trainonly fill:${p.step},stroke:${p.muted},stroke-dasharray:4 3,color:${p.text}
`;

const config = (p: Palette) => ({
  theme: "base",
  themeVariables: {
    fontFamily: "Adwaita Sans",
    fontSize: "20px",
    background: p.background,
    primaryColor: p.step,
    primaryTextColor: p.text,
    primaryBorderColor: p.border,
    lineColor: p.line,
    textColor: p.text,
    titleColor: p.text,
    clusterBkg: p.cluster,
    clusterBorder: p.clusterBorder,
    edgeLabelBackground: p.background,
  },
  flowchart: { padding: 10, nodeSpacing: 24, rankSpacing: 36 },
});

const chrome = process.env.CHROME ?? "/usr/bin/chromium";
const work = mkdtempSync(join(tmpdir(), "diagrams-"));
const puppeteer = join(work, "puppeteer.json");
writeFileSync(puppeteer, JSON.stringify({ executablePath: chrome, args: ["--no-sandbox"] }));

try {
  for (const file of readdirSync(SOURCE_DIR).filter((name) => name.endsWith(".mmd"))) {
    const name = basename(file, ".mmd");
    const source = readFileSync(join(SOURCE_DIR, file), "utf8");

    for (const [theme, palette] of Object.entries(THEMES)) {
      const input = join(work, `${name}.${theme}.mmd`);
      const settings = join(work, `${name}.${theme}.json`);
      const png = join(work, `${name}.${theme}.png`);
      writeFileSync(input, source + classDefs(palette));
      writeFileSync(settings, JSON.stringify(config(palette)));

      const run = spawnSync(
        "bunx",
        [
          MERMAID_CLI,
          ...["-i", input, "-o", png, "-c", settings, "-p", puppeteer],
          ...["-b", palette.background, "-s", "2", "-q"],
        ],
        { stdio: "inherit", env: { ...process.env, PUPPETEER_SKIP_DOWNLOAD: "1" } },
      );
      if (run.status !== 0) throw new Error(`mermaid-cli failed on ${file} (${theme})`);

      const output = join(MEDIA_DIR, theme === "light" ? `${name}.webp` : `${name}.dark.webp`);
      // A margin in the diagram's own colour, so the rounded figure corners never clip a node.
      await sharp(png)
        .extend({ top: 32, bottom: 32, left: 32, right: 32, background: palette.background })
        .webp({ quality: 90, effort: 6 })
        .toFile(output);
      console.log(`wrote ${output}`);
    }
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
