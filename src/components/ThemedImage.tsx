import type { CSSProperties } from "react";
import type { Media } from "../lib/media.ts";
import { useImageModal } from "./ImageModal.tsx";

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
      {variants.map(({ src, width, height, display }) => (
        <img
          key={src}
          src={src}
          width={width}
          height={height}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={[display, className].filter(Boolean).join(" ")}
          style={style}
        />
      ))}
    </button>
  );
}
