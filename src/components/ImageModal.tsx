import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router";
import { NEW_TAB } from "../lib/links.ts";
import type { Media } from "../lib/media.ts";
import { CloseIcon, ExternalIcon } from "./Icon.tsx";

export type ModalImagePayload = {
  image: Media;
  alt: string;
  caption?: string;
};

const ImageModalContext = createContext<((payload: ModalImagePayload) => void) | null>(null);

const MIN_SCALE = 1;
const MAX_SCALE = 4;

export function ImageModalProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<ModalImagePayload | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const { pathname } = useLocation();

  const open = useCallback((next: ModalImagePayload) => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setPayload(next);
  }, []);

  const close = useCallback(() => {
    setPayload(null);
    const opener = openerRef.current;
    openerRef.current = null;
    if (opener && opener.isConnected) {
      window.requestAnimationFrame(() => opener.focus({ preventScroll: true }));
    }
  }, []);

  useEffect(() => {
    setPayload(null);
  }, [pathname]);

  return (
    <ImageModalContext.Provider value={open}>
      {children}
      {payload && <ImageLightbox payload={payload} onClose={close} />}
    </ImageModalContext.Provider>
  );
}

export function useImageModal() {
  const open = useContext(ImageModalContext);
  if (!open) throw new Error("useImageModal used outside ImageModalProvider");
  return open;
}

function activeVariant(image: Media) {
  const isDark =
    typeof document !== "undefined" && document.documentElement.dataset.theme === "dark";
  return isDark && image.dark ? image.dark : image;
}

function ImageLightbox({
  payload,
  onClose,
}: {
  payload: ModalImagePayload;
  onClose: () => void;
}) {
  const { image, alt, caption } = payload;
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const resetZoom = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    closeButtonRef.current?.focus({ preventScroll: true });
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      } else if (event.key === "0") {
        resetZoom();
      } else if (event.key === "+" || event.key === "=") {
        setScale((s) => Math.min(MAX_SCALE, Math.round((s + 0.5) * 10) / 10));
      } else if (event.key === "-") {
        setScale((s) => {
          const next = Math.max(MIN_SCALE, Math.round((s - 0.5) * 10) / 10);
          if (next === 1) setOffset({ x: 0, y: 0 });
          return next;
        });
      }
    };

    const el = dialogRef.current;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.18 : 1 / 1.18;
      setScale((prev) => {
        const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number((prev * factor).toFixed(2))));
        if (next <= 1.02) {
          setOffset({ x: 0, y: 0 });
          return 1;
        }
        return next;
      });
    };

    window.addEventListener("keydown", onKeyDown);
    el?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      el?.removeEventListener("wheel", onWheel);
    };
  }, [onClose, resetZoom]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
      moved: false,
    };
    if (scale > 1) setDragging(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;
    if (scale > 1) {
      setOffset({ x: drag.originX + dx, y: drag.originY + dy });
    }
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (!drag.moved) {
      if (scale === 1) {
        setScale(2);
      } else {
        resetZoom();
      }
    }
  };

  const variants = image.dark
    ? [
        { ...image, display: "block dark:hidden" },
        { ...image.dark, display: "hidden dark:block" },
      ]
    : [{ ...image, display: "block" }];

  const rawHref = activeVariant(image).src;
  const cursorClass =
    scale === 1 ? "cursor-zoom-in" : dragging ? "cursor-grabbing" : "cursor-grab";

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={caption || alt || "Image preview"}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="animate-modal-backdrop fixed inset-0 z-50 flex flex-col items-center justify-center p-4 sm:p-8"
      style={{
        backgroundColor: "rgb(17 17 27 / 80%)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div className="fixed top-4 right-4 z-10 flex items-center gap-2">
        {scale > 1 && (
          <button
            type="button"
            onClick={resetZoom}
            className="adw-button numeric"
            style={{
              backgroundColor: "var(--popover-bg-color)",
              boxShadow: "0 0 0 1px var(--card-shade-color), 0 4px 14px rgb(0 0 6 / 28%)",
            }}
            aria-label="Reset zoom"
          >
            {Math.round(scale * 100)}%
          </button>
        )}
        <a
          href={rawHref}
          {...NEW_TAB}
          className="adw-button no-underline"
          style={{
            backgroundColor: "var(--popover-bg-color)",
            boxShadow: "0 0 0 1px var(--card-shade-color), 0 4px 14px rgb(0 0 6 / 28%)",
          }}
          aria-label="Open original image in new tab"
          title="Open original"
        >
          <ExternalIcon size={15} />
        </a>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className="adw-button"
          style={{
            backgroundColor: "var(--popover-bg-color)",
            boxShadow: "0 0 0 1px var(--card-shade-color), 0 4px 14px rgb(0 0 6 / 28%)",
          }}
          aria-label="Close image preview"
        >
          <CloseIcon size={16} />
        </button>
      </div>

      <div className="animate-modal-content">
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragRef.current = null;
            setDragging(false);
          }}
          className={`relative select-none touch-none ${cursorClass}`}
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
            transition: dragging ? "none" : "transform 160ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {variants.map(({ src, width, height, display }) => (
            <img
              key={src}
              src={src}
              width={width}
              height={height}
              alt={alt}
              draggable={false}
              className={`${display} max-h-[84vh] max-w-[92vw] h-auto w-auto rounded-[12px] object-contain`}
              style={{
                boxShadow: "0 0 0 1px var(--card-shade-color), 0 20px 60px rgb(0 0 6 / 45%)",
              }}
            />
          ))}
        </div>
      </div>

      {caption && (
        <p
          className="caption mt-4 max-w-[46rem] rounded-full px-4 py-1.5 text-center"
          style={{
            backgroundColor: "color-mix(in srgb, var(--popover-bg-color) 90%, transparent)",
            boxShadow: "0 0 0 1px var(--card-shade-color)",
          }}
        >
          {caption}
        </p>
      )}
    </div>,
    document.body,
  );
}
