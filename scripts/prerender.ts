import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "vite";

type ManifestEntry = {
  file: string;
  src?: string;
  isEntry?: boolean;
  imports?: string[];
  dynamicImports?: string[];
  assets?: string[];
};

const DIST = resolve("dist");
const SSR_OUT = resolve(".ssr-tmp");
const BASE = process.env.BASE_PATH ?? "/";

function assetHref(file: string): string {
  return `${BASE}${file.replace(/^\//, "")}`;
}

function findManifestFile(
  manifest: Record<string, ManifestEntry>,
  predicate: (key: string, entry: ManifestEntry) => boolean,
): string | undefined {
  for (const [key, entry] of Object.entries(manifest)) {
    if (predicate(key, entry)) return entry.file;
  }
  return undefined;
}

function routePreloads(
  route: string,
  manifest: Record<string, ManifestEntry>,
): string[] {
  const tags: string[] = [];

  const sansFont = findManifestFile(manifest, (key) =>
    key.includes("AdwaitaSans-Regular.woff2"),
  );
  if (sansFont) {
    tags.push(
      `    <link rel="preload" as="font" type="font/woff2" href="${assetHref(sansFont)}" crossorigin />`,
    );
  }

  const preloadModules = new Set<string>();
  const addEntry = (keyMatch: (key: string) => boolean) => {
    for (const [key, entry] of Object.entries(manifest)) {
      if (!keyMatch(key)) continue;
      if (!entry.isEntry) preloadModules.add(entry.file);
      for (const imp of entry.imports ?? []) {
        const dep = manifest[imp];
        if (dep && !dep.isEntry) preloadModules.add(dep.file);
      }
    }
  };

  if (route.startsWith("/writing/")) {
    const slug = route.slice("/writing/".length);
    addEntry((k) => k === "src/routes/Post.tsx");
    addEntry((k) => k.endsWith(`virtual:post-data/${slug}`));
  } else if (route === "/setup/hardware") {
    addEntry((k) => k === "src/routes/Hardware.tsx");
  } else if (route === "/setup/software") {
    addEntry((k) => k === "src/routes/Software.tsx");
  }

  for (const mod of preloadModules) {
    tags.push(`    <link rel="modulepreload" crossorigin href="${assetHref(mod)}" />`);
  }

  return tags;
}

async function main() {
  const manifestPath = join(DIST, ".vite", "manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<
    string,
    ManifestEntry
  >;

  await build({
    logLevel: "error",
    build: {
      ssr: "src/entry-server.tsx",
      outDir: SSR_OUT,
      emptyOutDir: true,
      manifest: false,
      rollupOptions: {
        output: {
          entryFileNames: "entry-server.mjs",
        },
      },
    },
  });

  try {
    const entryUrl = pathToFileURL(join(SSR_OUT, "entry-server.mjs")).href;
    const { PRERENDER_ROUTES, renderRoute } = (await import(entryUrl)) as {
      PRERENDER_ROUTES: string[];
      renderRoute: (url: string) => string;
    };

    for (const route of PRERENDER_ROUTES) {
      const appHtml = renderRoute(route);
      const preloads = routePreloads(route, manifest);

      for (const match of appHtml.matchAll(/(?:src|srcSet)="([^"]+)"/gi)) {
        const raw = match[1] ?? "";
        for (const part of raw.split(",")) {
          const url = part.trim().split(/\s+/)[0] ?? "";
          if (url.startsWith("file://")) {
            throw new Error(`Prerendered ${route} contains file:// URL: ${url}`);
          }
          if (!url.startsWith(`${BASE}assets/`)) continue;
          const rel = url.slice(BASE.length);
          if (!existsSync(join(DIST, rel))) {
            throw new Error(`Prerendered ${route} references missing asset: ${url}`);
          }
        }
      }

      const targets =
        route === "/"
          ? [join(DIST, "index.html")]
          : [
              join(DIST, `${route.replace(/^\//, "")}.html`),
              join(DIST, route.replace(/^\//, ""), "index.html"),
            ];

      for (const target of targets) {
        let html = readFileSync(target, "utf8");
        if (preloads.length > 0) {
          html = html.replace("</head>", `${preloads.join("\n")}\n  </head>`);
        }
        html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
        writeFileSync(target, html);
      }
    }

    const sansFont = findManifestFile(manifest, (key) =>
      key.includes("AdwaitaSans-Regular.woff2"),
    );
    if (sansFont) {
      const notFoundPath = join(DIST, "404.html");
      const preload = `    <link rel="preload" as="font" type="font/woff2" href="${assetHref(sansFont)}" crossorigin />`;
      writeFileSync(
        notFoundPath,
        readFileSync(notFoundPath, "utf8").replace("</head>", `${preload}\n  </head>`),
      );
    }
  } finally {
    rmSync(SSR_OUT, { recursive: true, force: true });
    rmSync(join(DIST, ".vite"), { recursive: true, force: true });
  }
}

await main();
