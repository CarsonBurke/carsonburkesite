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
export function SetupHeader({ page, lead }: { page: SetupPageId; lead: string }) {
  const { title } = SETUP_PAGES[page];
  useDocumentTitle(title);

  return (
    <header className="mx-auto max-w-5xl px-4 pt-12 pb-10">
      <nav aria-label="Setup" className="adw-toggle-group mb-6">
        {(Object.keys(SETUP_PAGES) as SetupPageId[]).map((id) => {
          const Icon = SETUP_ICONS[id];
          return (
            <Link
              key={id}
              to={SETUP_PAGES[id].path}
              aria-current={id === page ? "page" : undefined}
              className="adw-toggle gap-2 !px-3 font-bold no-underline"
            >
              <Icon size={15} />
              {SETUP_PAGES[id].title}
            </Link>
          );
        })}
      </nav>
      <h1 className="title-1 text-[2.4rem] leading-[1.1] sm:text-[3rem]">{title}</h1>
      <p className="mt-4 max-w-[44rem] text-[1.15rem] leading-[1.55]">{lead}</p>
    </header>
  );
}
