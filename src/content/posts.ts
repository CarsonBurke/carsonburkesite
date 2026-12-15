import POST_INDEX from "virtual:post-index";
import POST_LOADERS from "virtual:post-loaders";
import type { PostMeta } from "./frontmatter.ts";

export type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

export type CompiledPost = {
  meta: PostMeta;
  tree: HastNode;
};

export type { PostMeta as Post };

export const POSTS: PostMeta[] = POST_INDEX;

const loaded = new Map<string, CompiledPost>();

export function seedCompiledPosts(entries: Record<string, CompiledPost>) {
  for (const [slug, post] of Object.entries(entries)) {
    loaded.set(slug, post);
  }
}

export function getLoadedPost(slug: string): CompiledPost | undefined {
  return loaded.get(slug);
}

export async function loadPost(slug: string): Promise<CompiledPost | null> {
  const cached = loaded.get(slug);
  if (cached) return cached;
  const loader = POST_LOADERS[slug];
  if (!loader) return null;
  const mod = await loader();
  loaded.set(slug, mod.default);
  return mod.default;
}

if (import.meta.hot) {
  import.meta.hot.accept(() => {
    loaded.clear();
  });
}

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
