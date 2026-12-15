import { useEffect } from "react";
import { useLocation } from "react-router";

const SITE = "Carson Burke";

export function useDocumentTitle(title: string | undefined, description?: string) {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!title) return;
    document.title = `${title}, ${SITE}`;

    const descEl = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const prevDesc = descEl?.content;
    if (descEl && description) descEl.content = description;

    const canonEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const prevCanon = canonEl?.href;
    if (canonEl) {
      const origin = new URL(canonEl.href).origin;
      const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
      canonEl.href = `${origin}${cleanPath}`;
    }

    return () => {
      document.title = SITE;
      if (descEl && prevDesc !== undefined) descEl.content = prevDesc;
      if (canonEl && prevCanon !== undefined) canonEl.href = prevCanon;
    };
  }, [title, description, pathname]);
}
