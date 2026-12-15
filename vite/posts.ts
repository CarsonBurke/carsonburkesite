import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import type { Plugin } from "vite";
import { byNewestFirst, parsePost, type PostMeta } from "../src/content/frontmatter.ts";

const POSTS_DIR = "src/content/posts";
const INDEX_ID = "virtual:post-index";
const LOADERS_ID = "virtual:post-loaders";
const ALL_ID = "virtual:post-all";
const DATA_PREFIX = "virtual:post-data/";

const processor = unified().use(remarkParse).use(remarkGfm).use(remarkRehype);

type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

function stripPositions(node: HastNode): HastNode {
  const out: HastNode = { type: node.type };
  if (node.tagName !== undefined) out.tagName = node.tagName;
  if (node.value !== undefined) out.value = node.value;
  if (node.properties && Object.keys(node.properties).length > 0) {
    out.properties = node.properties;
  }
  if (node.children) out.children = node.children.map(stripPositions);
  return out;
}

function compileMarkdown(markdown: string): HastNode {
  const mdast = processor.parse(markdown);
  const hast = processor.runSync(mdast) as unknown as HastNode;
  return stripPositions(hast);
}

function listSlugs(): string[] {
  return readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith(".md"))
    .map((file) => file.replace(/\.md$/, ""));
}

function readCompiled(slug: string) {
  const raw = readFileSync(join(POSTS_DIR, `${slug}.md`), "utf8");
  const { body, ...meta } = parsePost(slug, raw);
  return { meta, tree: compileMarkdown(body) };
}

export function compiledPosts(): Plugin {
  const postsRoot = resolve(POSTS_DIR);

  return {
    name: "compiled-posts",
    resolveId(id) {
      if (id === INDEX_ID || id === LOADERS_ID || id === ALL_ID || id.startsWith(DATA_PREFIX)) {
        return `\0${id}`;
      }
      return null;
    },
    load(id) {
      if (id === `\0${INDEX_ID}`) {
        const posts: PostMeta[] = listSlugs()
          .map((slug) => {
            const raw = readFileSync(join(POSTS_DIR, `${slug}.md`), "utf8");
            const { body: _body, ...meta } = parsePost(slug, raw);
            return meta;
          })
          .sort(byNewestFirst);
        return `export default ${JSON.stringify(posts)};`;
      }

      if (id === `\0${LOADERS_ID}`) {
        const entries = listSlugs()
          .map((slug) => `${JSON.stringify(slug)}: () => import(${JSON.stringify(`${DATA_PREFIX}${slug}`)})`)
          .join(",\n  ");
        return `export default {\n  ${entries}\n};`;
      }

      if (id === `\0${ALL_ID}`) {
        const all = Object.fromEntries(listSlugs().map((slug) => [slug, readCompiled(slug)]));
        return `export default ${JSON.stringify(all)};`;
      }

      if (id.startsWith(`\0${DATA_PREFIX}`)) {
        const slug = id.slice(DATA_PREFIX.length + 1);
        return `export default ${JSON.stringify(readCompiled(slug))};`;
      }

      return null;
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(postsRoot) || !file.endsWith(".md")) return;
      const slug = file.slice(postsRoot.length + 1).replace(/\.md$/, "");
      const ids = [`\0${INDEX_ID}`, `\0${LOADERS_ID}`, `\0${ALL_ID}`, `\0${DATA_PREFIX}${slug}`];
      const mods = ids
        .map((vid) => server.moduleGraph.getModuleById(vid))
        .filter((mod): mod is NonNullable<typeof mod> => Boolean(mod));
      for (const mod of mods) server.moduleGraph.invalidateModule(mod);
      return mods;
    },
  };
}
