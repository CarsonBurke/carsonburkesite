import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { HastNode } from "../content/posts.ts";
import { NEW_TAB } from "../lib/links.ts";
import { media } from "../lib/media.ts";
import { ExternalIcon } from "./Icon.tsx";
import { ThemedImage } from "./ThemedImage.tsx";

const FIGURE_SHADOW = "0 0 0 1px var(--card-shade-color)";
const POST_IMAGE_SIZES = "(max-width: 768px) calc(100vw - 2rem), 704px";
const GALLERY_IMAGE_SIZES = "(max-width: 640px) calc(100vw - 2rem), 344px";

function Pipeline({ source }: { source: string }) {
  const stages = source
    .trim()
    .split("\n")
    .map((line) => line.split("|").map((part) => part.trim()));

  return (
    <div className="my-8 flex flex-wrap items-stretch gap-2">
      {stages.map((parts, index) => (
        <div key={parts.join()} className="flex items-stretch gap-2">
          {index > 0 && (
            <span
              aria-hidden
              className="self-center text-lg"
              style={{ color: "var(--accent-color)" }}
            >
              &rarr;
            </span>
          )}
          <div
            className="card flex min-w-[8.5rem] flex-col justify-center px-3 py-2"
            style={{ boxShadow: FIGURE_SHADOW }}
          >
            <span className="caption-heading">{parts[0]}</span>
            {parts.slice(1).map((part) => (
              <span key={part} className="caption dimmed numeric">
                {part}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function Youtube({ source }: { source: string }) {
  const [id = "", caption = ""] = source
    .trim()
    .split("::")
    .map((part) => part.trim());

  return (
    <figure className="my-8">
      <div
        className="card overflow-hidden"
        style={{ aspectRatio: "16 / 9", boxShadow: FIGURE_SHADOW }}
      >
        <iframe
          className="h-full w-full border-0"
          src={`https://www.youtube-nocookie.com/embed/${id}`}
          title={caption || "Video"}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
      {caption && <figcaption className="caption dimmed mt-2">{caption}</figcaption>}
    </figure>
  );
}

function Gallery({ source }: { source: string }) {
  const items = source
    .trim()
    .split("\n")
    .map((line) => {
      const [file = "", caption = "", alt = ""] = line.split("::").map((part) => part.trim());
      return { file, caption, alt };
    });

  if (items.length === 2) {
    const firstImg = media(items[0]!.file);
    const pull = -(0.86 * (firstImg.height / firstImg.width) * 0.58 * 100);
    return (
      <div className="my-8">
        <div className="grid sm:grid-cols-2 sm:gap-4">
          {items.map(({ file, caption, alt }, idx) => (
            <figure
              key={file}
              className={
                idx === 0
                  ? "relative z-20 m-0 w-[86%] sm:w-full"
                  : "media-pair-back relative z-10 m-0 ml-auto w-[86%] transition-transform duration-200 hover:-translate-y-0.5 sm:m-0 sm:w-full sm:hover:translate-y-0"
              }
              style={
                idx === 1
                  ? ({ "--stack-pull": `${pull.toFixed(2)}%` } as CSSProperties)
                  : undefined
              }
            >
              <div
                className={
                  idx === 0
                    ? "overflow-hidden rounded-[12px] ring-1 ring-[var(--card-shade-color)] shadow-[0_14px_32px_rgb(0_0_6/38%)] sm:shadow-none"
                    : "overflow-hidden rounded-[12px] ring-1 ring-[var(--card-shade-color)] opacity-95 shadow-[0_6px_18px_rgb(0_0_6/22%)] sm:opacity-100 sm:shadow-none"
                }
              >
                <ThemedImage
                  image={media(file)}
                  alt={alt}
                  label={caption}
                  sizes={GALLERY_IMAGE_SIZES}
                  className="h-auto w-full rounded-[12px]"
                />
              </div>
              <figcaption className="caption dimmed mt-2 hidden sm:block">{caption}</figcaption>
            </figure>
          ))}
        </div>
        {items[0]?.caption && (
          <p className="caption dimmed mt-2.5 sm:hidden">{items[0].caption}</p>
        )}
      </div>
    );
  }

  return (
    <div className="my-8 grid gap-4 sm:grid-cols-2">
      {items.map(({ file, caption, alt }) => (
        <figure key={file} className="m-0">
          <ThemedImage
            image={media(file)}
            alt={alt}
            label={caption}
            sizes={GALLERY_IMAGE_SIZES}
            className="h-auto w-full rounded-[12px]"
            style={{ boxShadow: FIGURE_SHADOW }}
          />
          <figcaption className="caption dimmed mt-2">{caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function textContent(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(textContent).join("");
}

function classList(node: HastNode): string[] {
  const raw = node.properties?.className;
  if (Array.isArray(raw)) return raw.filter((v): v is string => typeof v === "string");
  if (typeof raw === "string") return raw.split(/\s+/).filter(Boolean);
  return [];
}

function fenceLanguage(node: HastNode): string | undefined {
  const code = node.children?.[0];
  if (!code || code.type !== "element" || code.tagName !== "code") return undefined;
  return classList(code)
    .find((cls) => cls.startsWith("language-"))
    ?.slice("language-".length);
}

function loneImage(node: HastNode): HastNode | undefined {
  const only = node.children?.length === 1 ? node.children[0] : undefined;
  return only?.type === "element" && only.tagName === "img" ? only : undefined;
}

function propStr(node: HastNode, key: string): string | undefined {
  const val = node.properties?.[key];
  return typeof val === "string" ? val : undefined;
}

function textAlign(node: HastNode): CSSProperties["textAlign"] {
  const align = propStr(node, "align");
  if (align === "left" || align === "right" || align === "center") return align;
  return "left";
}

function renderNode(node: HastNode, key: number, state: { sawImage: boolean }): ReactNode {
  if (node.type === "text") return node.value ?? null;
  if (node.type === "root") {
    return (node.children ?? []).map((child, idx) => renderNode(child, idx, state));
  }
  if (node.type !== "element") return null;

  const kids = () => (node.children ?? []).map((child, idx) => renderNode(child, idx, state));
  const id = propStr(node, "id");

  switch (node.tagName) {
    case "h2":
      return (
        <h2
          key={key}
          id={id}
          className={classList(node).includes("sr-only") ? "sr-only" : "title-2 mt-12 mb-3"}
        >
          {kids()}
        </h2>
      );
    case "h3":
      return (
        <h3 key={key} id={id} className="title-4 mt-8 mb-2">
          {kids()}
        </h3>
      );
    case "h4":
      return (
        <h4 key={key} id={id} className="heading mt-6 mb-2">
          {kids()}
        </h4>
      );
    case "p": {
      const image = loneImage(node);
      if (image) {
        const caption = propStr(image, "title");
        return (
          <figure key={key} className="my-8">
            {renderNode(image, 0, state)}
            {caption && <figcaption className="caption dimmed mt-2">{caption}</figcaption>}
          </figure>
        );
      }
      return (
        <p key={key} className="my-4 leading-[1.65]">
          {kids()}
        </p>
      );
    }
    case "br":
      return <br key={key} />;
    case "strong":
      return <strong key={key}>{kids()}</strong>;
    case "em":
      return <em key={key}>{kids()}</em>;
    case "del":
      return <del key={key}>{kids()}</del>;
    case "ul":
      return (
        <ul key={key} className="my-4 list-disc space-y-2 pl-5">
          {kids()}
        </ul>
      );
    case "ol":
      return (
        <ol key={key} className="my-4 list-decimal space-y-2 pl-5">
          {kids()}
        </ol>
      );
    case "li":
      return (
        <li key={key} id={id} className="leading-[1.6]">
          {kids()}
        </li>
      );
    case "hr":
      return <hr key={key} className="separator my-10 h-px border-0" />;
    case "blockquote":
      return (
        <blockquote
          key={key}
          className="my-6 pl-4"
          style={{ borderLeft: "3px solid var(--accent-bg-color)" }}
        >
          {kids()}
        </blockquote>
      );
    case "sup":
      return (
        <sup key={key} className="ml-[1px] text-[0.72em] leading-none">
          {kids()}
        </sup>
      );
    case "section": {
      const isFootnotes =
        node.properties !== undefined &&
        ("dataFootnotes" in node.properties || "data-footnotes" in node.properties);
      if (isFootnotes) {
        return (
          <section
            key={key}
            data-footnotes=""
            className="dimmed mt-10 border-t border-[var(--card-shade-color)] pt-6 text-[0.92rem]"
          >
            {kids()}
          </section>
        );
      }
      return <section key={key}>{kids()}</section>;
    }
    case "a": {
      const href = propStr(node, "href") ?? "";
      const external = href.startsWith("http");
      const props: Record<string, unknown> = {};
      if (node.properties && ("dataFootnoteRef" in node.properties || "data-footnote-ref" in node.properties)) {
        props["data-footnote-ref"] = "";
      }
      if (node.properties && ("dataFootnoteBackref" in node.properties || "data-footnote-backref" in node.properties)) {
        props["data-footnote-backref"] = "";
      }
      const ariaLabel = propStr(node, "ariaLabel") ?? propStr(node, "aria-label");
      return (
        <a
          key={key}
          id={id}
          href={href}
          aria-label={ariaLabel}
          className="link-accent"
          {...props}
          {...(external ? NEW_TAB : {})}
        >
          {kids()}
          {external && <ExternalIcon size={12} className="ml-[3px] inline align-baseline" />}
        </a>
      );
    }
    case "img": {
      const src = propStr(node, "src") ?? "";
      const alt = propStr(node, "alt") ?? "";
      const title = propStr(node, "title");
      const priority = !state.sawImage;
      state.sawImage = true;
      return (
        <ThemedImage
          key={key}
          image={media(src)}
          alt={alt}
          label={title}
          priority={priority}
          sizes={POST_IMAGE_SIZES}
          className="h-auto w-full rounded-[12px]"
          style={{ boxShadow: FIGURE_SHADOW }}
        />
      );
    }
    case "table":
      return (
        <div key={key} className="card my-8 overflow-x-auto">
          <table className="w-full border-collapse text-left">{kids()}</table>
        </div>
      );
    case "thead":
      return (
        <thead key={key} style={{ borderBottom: "1px solid var(--card-shade-color)" }}>
          {kids()}
        </thead>
      );
    case "tbody":
      return <tbody key={key}>{kids()}</tbody>;
    case "tr":
      return (
        <tr
          key={key}
          className="[&:not(:first-child)]:border-t [&:not(:first-child)]:border-[var(--card-shade-color)]"
        >
          {kids()}
        </tr>
      );
    case "th":
      return (
        <th key={key} className="caption-heading px-4 py-3" style={{ textAlign: textAlign(node) }}>
          {kids()}
        </th>
      );
    case "td":
      return (
        <td key={key} className="numeric px-4 py-3 align-top" style={{ textAlign: textAlign(node) }}>
          {kids()}
        </td>
      );
    case "pre": {
      const language = fenceLanguage(node);
      const code = node.children?.[0];
      const source = code ? textContent(code) : "";
      if (language === "pipeline") return <Pipeline key={key} source={source} />;
      if (language === "gallery") return <Gallery key={key} source={source} />;
      if (language === "youtube") return <Youtube key={key} source={source} />;
      return (
        <div key={key} className="card my-6 overflow-hidden">
          <code className="block overflow-x-auto p-4 font-mono text-[0.85rem] leading-relaxed whitespace-pre">
            {source}
          </code>
        </div>
      );
    }
    case "code":
      return (
        <code
          key={key}
          className="rounded-[6px] px-[5px] py-[2px] font-mono text-[0.88em]"
          style={{ backgroundColor: "color-mix(in srgb, currentColor 8%, transparent)" }}
        >
          {kids()}
        </code>
      );
    default:
      return <Fragment key={key}>{kids()}</Fragment>;
  }
}

export function Markdown({ tree }: { tree: HastNode }) {
  return <>{renderNode(tree, 0, { sawImage: false })}</>;
}
