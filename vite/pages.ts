import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { Plugin } from "vite";
import { byNewestFirst, parsePost, type Post } from "../src/content/frontmatter.ts";
import { SETUP_PAGES } from "../src/data/setup-pages.ts";

const POSTS_DIR = "src/content/posts";
const MEDIA_DIR = "src/assets/media";
const CARD = { width: 1200, height: 630 };
const CARD_FALLBACK_BG = { r: 0x1d, g: 0x1d, b: 0x20 };

const SITE = {
  name: "Carson Burke",
  description:
    "Machine learning, Rust, and Linux desktop software. 1st place in Enveda CASMI 2026, Kaggle gold medalist, RL trading agents, Screeps colony policy, CleanRL ablations, and COSMIC applets.",
  origin: process.env.SITE_ORIGIN ?? "https://carsonburke.com",
  email: "carson@carsonburke.com",
  sameAs: ["https://github.com/CarsonBurke", "https://www.kaggle.com/marvintmb"],
};

const MARKER = "<!--meta-->";

type PageMeta = {
  title: string;
  documentTitle: string;
  description: string;
  path: string;
  image: { url: string; alt: string; width: number; height: number; type: string };
  article?: Post;
  noindex?: boolean;
};

const escape = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const tag = (attribute: "name" | "property", key: string, value: string) =>
  `    <meta ${attribute}="${key}" content="${escape(value)}" />`;

function canonicalUrl(base: string, path: string): string {
  const clean = path.replace(/^\/+|\/+$/g, "");
  return clean ? `${SITE.origin}${base}${clean}` : `${SITE.origin}${base}`;
}

function headTags(page: PageMeta, base: string): string {
  const url = canonicalUrl(base, page.path);
  const homeUrl = canonicalUrl(base, "");
  const rssUrl = `${SITE.origin}${base}rss.xml`;
  const large = page.image.width >= 600;
  const lines = [
    `    <title>${escape(page.documentTitle)}</title>`,
    tag("name", "description", page.description),
    `    <link rel="canonical" href="${escape(url)}" />`,
    `    <link rel="alternate" type="application/rss+xml" title="${escape(SITE.name)}" href="${escape(rssUrl)}" />`,
    tag("name", "author", SITE.name),
    `    <meta name="theme-color" media="(prefers-color-scheme: light)" content="#e6e9ef" />`,
    `    <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1e1e2e" />`,
  ];

  if (page.noindex) {
    lines.push(tag("name", "robots", "noindex, follow"));
  }

  lines.push(
    tag("property", "og:site_name", SITE.name),
    tag("property", "og:locale", "en_US"),
    tag("property", "og:type", page.article ? "article" : "website"),
    tag("property", "og:url", url),
    tag("property", "og:title", page.title),
    tag("property", "og:description", page.description),
    tag("property", "og:image", page.image.url),
    tag("property", "og:image:type", page.image.type),
    tag("property", "og:image:width", String(page.image.width)),
    tag("property", "og:image:height", String(page.image.height)),
    tag("property", "og:image:alt", page.image.alt),
    tag("name", "twitter:card", large ? "summary_large_image" : "summary"),
    tag("name", "twitter:title", page.title),
    tag("name", "twitter:description", page.description),
    tag("name", "twitter:image", page.image.url),
    tag("name", "twitter:image:alt", page.image.alt),
  );

  if (page.article) {
    lines.push(tag("property", "article:published_time", page.article.date));
    lines.push(tag("property", "article:author", homeUrl));
    for (const topic of page.article.tags) lines.push(tag("property", "article:tag", topic));
  }

  if (!page.noindex) {
    const person = {
      "@type": "Person",
      "@id": `${homeUrl}#person`,
      name: SITE.name,
      url: homeUrl,
      email: `mailto:${SITE.email}`,
      image: `${SITE.origin}${base}icon-512.png`,
      sameAs: SITE.sameAs,
      knowsAbout: [
        "Machine Learning",
        "Reinforcement Learning",
        "Mass Spectrometry",
        "Rust",
        "PyTorch",
        "Linux",
      ],
    };

    const structured = page.article
      ? {
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BlogPosting",
              headline: page.article.title,
              description: page.article.summary,
              datePublished: page.article.date,
              dateModified: page.article.date,
              wordCount: page.article.wordCount,
              inLanguage: "en",
              keywords: page.article.tags.join(", "),
              image: page.image.url,
              url,
              mainEntityOfPage: { "@type": "WebPage", "@id": url },
              author: { "@type": "Person", name: SITE.name, url: homeUrl },
              publisher: { "@type": "Person", name: SITE.name, url: homeUrl },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: homeUrl },
                { "@type": "ListItem", position: 2, name: "Writing", item: `${homeUrl}#writing` },
                { "@type": "ListItem", position: 3, name: page.article.title, item: url },
              ],
            },
          ],
        }
      : page.path
        ? {
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                name: page.title,
                description: page.description,
                inLanguage: "en",
                url,
                isPartOf: { "@type": "WebSite", name: SITE.name, url: homeUrl },
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: homeUrl },
                  { "@type": "ListItem", position: 2, name: page.title, item: url },
                ],
              },
            ],
          }
        : {
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                "@id": `${homeUrl}#website`,
                name: SITE.name,
                description: SITE.description,
                inLanguage: "en",
                url: homeUrl,
                author: { "@id": `${homeUrl}#person` },
              },
              person,
            ],
          };

    lines.push(
      `    <script type="application/ld+json">${JSON.stringify(structured).replace(/</g, "\\u003c")}</script>`,
    );
  }

  return lines.join("\n");
}

async function cardBackground(source: string) {
  const { data } = await sharp(source, { animated: false })
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const [r, g, b, alpha] = data;
  return alpha === 0 || r === undefined || g === undefined || b === undefined
    ? CARD_FALLBACK_BG
    : { r, g, b };
}

async function writeCard(source: string, name: string, outDir: string) {
  const background = await cardBackground(source);
  const file = `og/${name}.png`;
  mkdirSync(join(outDir, "og"), { recursive: true });
  await sharp(source, { animated: false })
    .resize({ ...CARD, fit: "contain", background })
    .flatten({ background })
    .png({ compressionLevel: 9 })
    .toFile(join(outDir, file));
  return file;
}

async function buildCard(post: Post, outDir: string) {
  const referenced = [...new Set(post.body.match(/[\w-]+\.(?:webp|png|jpe?g)/g) ?? [])].filter(
    (file) => readdirSync(MEDIA_DIR).includes(file),
  );
  if (referenced.length === 0) return null;

  const target = CARD.width / CARD.height;
  const shapes = await Promise.all(
    referenced.map(async (file) => {
      const { width = 1, height = 1 } = await sharp(join(MEDIA_DIR, file), {
        animated: false,
      }).metadata();
      return { file, distance: Math.abs(Math.log(width / height / target)) };
    }),
  );
  const best = shapes.reduce((a, b) => (b.distance < a.distance ? b : a));
  return writeCard(join(MEDIA_DIR, best.file), post.slug, outDir);
}

function readPosts(): Post[] {
  return readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith(".md"))
    .map((file) =>
      parsePost(file.replace(/\.md$/, ""), readFileSync(join(POSTS_DIR, file), "utf8")),
    )
    .sort(byNewestFirst);
}

function homeMeta(base: string): PageMeta {
  return {
    title: SITE.name,
    documentTitle: SITE.name,
    description: SITE.description,
    path: "",
    image: {
      url: `${SITE.origin}${base}icon-512.png`,
      alt: "Carson Burke's profile picture",
      width: 512,
      height: 512,
      type: "image/png",
    },
  };
}

function buildSitemap(base: string, posts: Post[]): string {
  const latestDate = posts[0]?.date ?? new Date().toISOString().slice(0, 10);
  const entries: { loc: string; lastmod: string; priority: string }[] = [
    { loc: canonicalUrl(base, ""), lastmod: latestDate, priority: "1.0" },
    ...posts.map((post) => ({
      loc: canonicalUrl(base, `writing/${post.slug}`),
      lastmod: post.date,
      priority: "0.9",
    })),
    ...Object.values(SETUP_PAGES).map((setup) => ({
      loc: canonicalUrl(base, setup.path),
      lastmod: latestDate,
      priority: "0.6",
    })),
  ];

  const urls = entries
    .map(
      ({ loc, lastmod, priority }) =>
        `  <url>\n    <loc>${escape(loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${priority}</priority>\n  </url>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function buildRss(base: string, posts: Post[]): string {
  const homeUrl = canonicalUrl(base, "");
  const feedUrl = `${SITE.origin}${base}rss.xml`;
  const lastBuild = posts[0]
    ? new Date(`${posts[0].date}T00:00:00Z`).toUTCString()
    : new Date().toUTCString();

  const items = posts
    .map((post) => {
      const link = canonicalUrl(base, `writing/${post.slug}`);
      const pubDate = new Date(`${post.date}T00:00:00Z`).toUTCString();
      const categories = post.tags.map((t) => `      <category>${escape(t)}</category>`).join("\n");
      return [
        "    <item>",
        `      <title>${escape(post.title)}</title>`,
        `      <link>${escape(link)}</link>`,
        `      <guid isPermaLink="true">${escape(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${escape(post.summary)}</description>`,
        categories,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    "  <channel>",
    `    <title>${escape(SITE.name)}</title>`,
    `    <link>${escape(homeUrl)}</link>`,
    `    <atom:link href="${escape(feedUrl)}" rel="self" type="application/rss+xml" />`,
    `    <description>${escape(SITE.description)}</description>`,
    "    <language>en-us</language>",
    `    <lastBuildDate>${lastBuild}</lastBuildDate>`,
    items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}

export function pages(): Plugin {
  let base = "/";
  let isSsr = false;

  return {
    name: "pages",
    configResolved(config) {
      base = config.base;
      isSsr = Boolean(config.build.ssr);
    },
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return html.replace(MARKER, headTags(homeMeta(base), base));
      },
    },
    async writeBundle(options, bundle) {
      if (isSsr) return;
      const outDir = options.dir;
      const index = bundle["index.html"];
      if (!outDir || !index || index.type !== "asset") return;
      const template = String(index.source);

      writeFileSync(join(outDir, "index.html"), template);

      const home = headTags(homeMeta(base), base);
      const notFoundMeta = headTags(
        {
          ...homeMeta(base),
          title: "Not found",
          documentTitle: `Not found, ${SITE.name}`,
          noindex: true,
        },
        base,
      );
      writeFileSync(join(outDir, "404.html"), template.replace(home, notFoundMeta));

      const writePage = (path: string, meta: string) => {
        const page = template.replace(home, meta);
        mkdirSync(join(outDir, path), { recursive: true });
        writeFileSync(join(outDir, `${path}.html`), page);
        writeFileSync(join(outDir, path, "index.html"), page);
      };

      for (const setup of Object.values(SETUP_PAGES)) {
        const path = setup.path.replace(/^\//, "");
        const card = "card" in setup ? setup.card : null;
        const image = card
          ? {
              url: `${SITE.origin}${base}${await writeCard(join(MEDIA_DIR, card.source), path.replace(/\//g, "-"), outDir)}`,
              alt: card.alt,
              ...CARD,
              type: "image/png",
            }
          : homeMeta(base).image;
        const meta = headTags(
          {
            title: setup.title,
            documentTitle: `${setup.title}, ${SITE.name}`,
            description: setup.description,
            path,
            image,
          },
          base,
        );
        writePage(path, meta);
      }

      const posts = readPosts();
      for (const post of posts) {
        const card = await buildCard(post, outDir);
        const meta = headTags(
          {
            title: post.title,
            documentTitle: `${post.title}, ${SITE.name}`,
            description: post.summary,
            path: `writing/${post.slug}`,
            image: card
              ? { url: `${SITE.origin}${base}${card}`, alt: post.title, ...CARD, type: "image/png" }
              : homeMeta(base).image,
            article: post,
          },
          base,
        );
        writePage(`writing/${post.slug}`, meta);
      }

      writeFileSync(join(outDir, "sitemap.xml"), buildSitemap(base, posts));
      writeFileSync(join(outDir, "rss.xml"), buildRss(base, posts));
    },
  };
}
