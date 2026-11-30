import type { CSSProperties } from "react";
import { NEW_TAB } from "../lib/links.ts";
import type { Media } from "../lib/media.ts";

/**
 * A lazily loaded bundled image that follows the site's theme rather than the
 * OS: with a dark variant, both are rendered and CSS shows the one matching
 * `data-theme`. A display:none lazy image is never fetched, so only the visible
 * variant costs a request. A click opens the full-size file, since captures are
 * often far wider than the column.
 *
 * `label` names the link when `alt` is deliberately empty because a caption
 * already describes the image; a link with no accessible name is read as its URL.
 */
export function ThemedImage({
  image,
  alt,
  label,
  className,
  style,
}: {
  image: Media;
  alt: string;
  label?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const variants = image.dark
    ? [
        { ...image, display: "block dark:hidden" },
        { ...image.dark, display: "hidden dark:block" },
      ]
    : [{ ...image, display: "block" }];

  return variants.map(({ src, width, height, display }) => (
    <a
      key={src}
      href={src}
      className={display}
      aria-label={alt ? undefined : `Full size image: ${label ?? "figure"}`}
      {...NEW_TAB}
    >
      <img
        src={src}
        width={width}
        height={height}
        alt={alt}
        loading="lazy"
        decoding="async"
        className={["cursor-zoom-in", className].filter(Boolean).join(" ")}
        style={style}
      />
    </a>
  ));
}
