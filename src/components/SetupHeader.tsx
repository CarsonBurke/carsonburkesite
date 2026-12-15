import { Link } from "react-router";
import { SETUP_PAGES, type SetupPageId } from "../data/setup-pages.ts";
import { useDocumentTitle } from "../lib/useDocumentTitle.ts";
import { GpuIcon, TerminalIcon } from "./Icon.tsx";

export const SETUP_ICONS: Record<SetupPageId, typeof GpuIcon> = {
  hardware: GpuIcon,
  software: TerminalIcon,
};

/**
 * The top of both setup pages: an AdwViewSwitcher between the two, then the
 * page's title and summary. The switcher is navigation, so it is a pair of
 * links with aria-current rather than a tab list.
 */
export function SetupHeader({ page }: { page: SetupPageId }) {
  const { title, description, summary } = SETUP_PAGES[page];
  useDocumentTitle(title, description);

  return (
    <header className="mx-auto max-w-5xl px-4 pt-12 pb-10">
      {/* On a narrow phone the segments shrink to fit rather than widening the page. */}
      <nav aria-label="Setup" className="adw-toggle-group mb-6 max-w-full">
        {(Object.keys(SETUP_PAGES) as SetupPageId[]).map((id) => {
          const Icon = SETUP_ICONS[id];
          return (
            <Link
              key={id}
              to={SETUP_PAGES[id].path}
              aria-current={id === page ? "page" : undefined}
              className="adw-toggle min-w-0 gap-2 !px-2 font-bold no-underline min-[360px]:!px-3"
            >
              <Icon size={15} className="hidden shrink-0 min-[360px]:block" />
              <span className="truncate">{SETUP_PAGES[id].title}</span>
            </Link>
          );
        })}
      </nav>
      <h1 className="title-1 text-[2.4rem] leading-[1.1] sm:text-[3rem]">{title}</h1>
      <p className="mt-4 max-w-[44rem] text-[1.15rem] leading-[1.55]">{summary}</p>
    </header>
  );
}
