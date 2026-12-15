import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "image-size";
import sharp from "sharp";
import type { Plugin } from "vite";

const MEDIA_DIR = "src/assets/media";
const MEDIA_SIZES_ID = "virtual:media-sizes";
const MEDIA_VARIANTS_ID = "virtual:media-variants";
const TARGET_WIDTHS = [800, 1440];

export function mediaAssets(): Plugin {
  let isBuild = false;
  let isSsr = false;
  let base = "/";

  return {
    name: "media-assets",
    configResolved(config) {
      isBuild = config.command === "build";
      isSsr = Boolean(config.build.ssr);
      base = config.base;
    },
    resolveId(id) {
      if (id === MEDIA_SIZES_ID || id === MEDIA_VARIANTS_ID) return `\0${id}`;
      return null;
    },
    async load(id) {
      if (id === `\0${MEDIA_SIZES_ID}`) {
        const sizes = Object.fromEntries(
          readdirSync(MEDIA_DIR).map((file) => {
            const { width, height } = imageSize(readFileSync(join(MEDIA_DIR, file)));
            return [file, { width, height }];
          }),
        );
        return `export default ${JSON.stringify(sizes)};`;
      }

      if (id === `\0${MEDIA_VARIANTS_ID}`) {
        if (!isBuild) return "export default {};";

        const files = readdirSync(MEDIA_DIR).filter((file) => file.endsWith(".webp"));
        const out: Record<string, { width: number; src: string }[]> = {};

        for (const file of files) {
          const buf = readFileSync(join(MEDIA_DIR, file));
          const { width = 0 } = imageSize(buf);
          const widths = TARGET_WIDTHS.filter((w) => width > Math.round(w * 1.12));
          if (widths.length === 0) continue;

          const stem = file.replace(/\.webp$/, "");
          const items: { width: number; src: string }[] = [];
          for (const w of widths) {
            const resized = await sharp(buf, { animated: false })
              .resize({ width: w, withoutEnlargement: true })
              .webp({ quality: 84, effort: 5 })
              .toBuffer();
            const hash = createHash("sha256").update(resized).digest("hex").slice(0, 8);
            const fileName = `assets/${stem}-${w}w-${hash}.webp`;
            if (!isSsr) {
              this.emitFile({
                type: "asset",
                fileName,
                source: resized,
              });
            }
            items.push({ width: w, src: `${base}${fileName}` });
          }
          out[file] = items;
        }

        return `export default ${JSON.stringify(out)};`;
      }

      return null;
    },
  };
}
