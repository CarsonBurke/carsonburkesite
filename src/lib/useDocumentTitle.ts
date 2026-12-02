import { useEffect } from "react";

const SITE = "Carson Burke";

/** Names the tab after the page while it is mounted, and gives it back after. */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return;
    document.title = `${title}, ${SITE}`;
    return () => {
      document.title = SITE;
    };
  }, [title]);
}
