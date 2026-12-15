import type { CSSProperties } from "react";
import type { Media } from "../lib/media.ts";
import { useImageModal } from "./ImageModal.tsx";

export function ThemedImage({
  image,
  alt,
  label,
  priority = false,
  sizes,
  className,
  style,
}: {
  image: Media;
  alt: string;
  label?: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const openModal = useImageModal();

  const variants = image.dark
    ? [
        { ...image, display: "block dark:hidden" },
        { ...image.dark, display: "hidden dark:block" },
      ]
    : [{ ...image, display: "block" }];

  return (
    <button
      type="button"
      onClick={() => openModal({ image, alt, caption: label })}
      aria-label={`Inspect image: ${label || alt || "figure"}`}
      className="block w-full cursor-zoom-in border-0 bg-transparent p-0 text-left"
    >
      {variants.map(({ src, srcSet, width, height, display }) => (
        <img
          key={src}
          src={src}
          srcSet={srcSet}
          sizes={srcSet ? sizes ?? "100vw" : undefined}
          width={width}
          height={height}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding={priority ? "sync" : "async"}
          fetchPriority={priority ? "high" : undefined}
          className={[display, className].filter(Boolean).join(" ")}
          style={style}
        />
      ))}
    </button>
  );
}
