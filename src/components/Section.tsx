import type { ReactNode } from "react";

/** A titled block of a page, with room on the right of the title for a control. */
export function Section({
  id,
  title,
  trailing,
  children,
}: {
  id: string;
  title: string;
  trailing?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mx-auto max-w-5xl scroll-mt-[4.5rem] px-4 pb-14">
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <h2 className="title-3">{title}</h2>
        {trailing}
      </div>
      {children}
    </section>
  );
}
