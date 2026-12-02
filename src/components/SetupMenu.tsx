import { useCallback, useEffect, useId, useRef, useState, type FocusEvent } from "react";
import { Link, useLocation } from "react-router";
import { SETUP_PAGES, type SetupPageId } from "../data/setup-pages.ts";
import { useDismiss } from "../lib/useDismiss.ts";
import { ChevronDownIcon, ChevronRightIcon } from "./Icon.tsx";
import { SETUP_ICONS } from "./SetupHeader.tsx";

/**
 * The header's Setup item: a disclosure that opens a panel with the two setup
 * pages side by side. A disclosure rather than an ARIA menu, because what it
 * holds are ordinary links.
 */
export function SetupMenu({ className }: { className: string }) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { pathname, key } = useLocation();
  const current = pathname.startsWith("/setup");

  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, container, trigger);

  // Following a link inside closes the panel, including one to the page already
  // open: that is still a navigation, with a new key.
  useEffect(close, [key, close]);

  // Tabbing past the last link leaves the panel, so it should not stay open
  // behind. A click on bare panel space blurs with no new target; that stays open.
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && !container.current?.contains(next)) close();
  };

  return (
    <div className="sm:relative" ref={container} onBlur={onBlur}>
      <button
        type="button"
        ref={trigger}
        className={`${className} gap-1`}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
        style={
          current
            ? {
                backgroundColor: "color-mix(in srgb, var(--accent-bg-color) 16%, transparent)",
                color: "var(--accent-color)",
              }
            : undefined
        }
      >
        Setup
        <ChevronDownIcon
          size={12}
          className={`hidden transition-transform duration-150 min-[400px]:block ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          id={panelId}
          className="animate-popover-in fixed inset-x-3 top-[52px] z-40 max-h-[calc(100dvh-64px)] origin-top overflow-y-auto rounded-[15px] p-2 sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-[36rem] sm:origin-top-right"
          style={{
            backgroundColor: "var(--popover-bg-color)",
            boxShadow: "0 0 0 1px var(--shade-color), 0 8px 28px rgb(0 0 6 / 28%)",
          }}
        >
          <div className="grid gap-1 sm:grid-cols-2">
            <PageLink page="hardware" />
            <PageLink page="software" />
          </div>
        </div>
      )}
    </div>
  );
}

function PageLink({ page }: { page: SetupPageId }) {
  const { path, title, summary } = SETUP_PAGES[page];
  const Icon = SETUP_ICONS[page];
  return (
    <Link
      to={path}
      className="row-activatable flex items-start gap-3 rounded-[9px] p-3 no-underline"
    >
      <span
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px]"
        style={{
          backgroundColor: "color-mix(in srgb, var(--accent-bg-color) 18%, transparent)",
          color: "var(--accent-color)",
        }}
      >
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="heading flex items-center gap-1">
          {title}
          <ChevronRightIcon size={12} className="dimmed" />
        </span>
        <span className="caption dimmed mt-0.5 block leading-[1.4]">{summary}</span>
      </span>
    </Link>
  );
}
