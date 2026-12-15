/// <reference types="vite/client" />

declare module "virtual:media-sizes" {
  const sizes: Record<string, { width: number; height: number }>;
  export default sizes;
}

declare module "virtual:media-variants" {
  const variants: Record<string, { width: number; src: string }[]>;
  export default variants;
}

declare module "virtual:post-index" {
  import type { PostMeta } from "./src/content/frontmatter.ts";
  const posts: PostMeta[];
  export default posts;
}

declare module "virtual:post-loaders" {
  import type { CompiledPost } from "./src/content/posts.ts";
  const loaders: Record<string, () => Promise<{ default: CompiledPost }>>;
  export default loaders;
}

declare module "virtual:post-all" {
  import type { CompiledPost } from "./src/content/posts.ts";
  const all: Record<string, CompiledPost>;
  export default all;
}
