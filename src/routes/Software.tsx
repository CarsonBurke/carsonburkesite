import { Link } from "react-router";
import { ExternalIcon } from "../components/Icon.tsx";
import { Section } from "../components/Section.tsx";
import { SetupHeader } from "../components/SetupHeader.tsx";
import { ThemedImage } from "../components/ThemedImage.tsx";
import { DESKTOP, DOTFILES, TOOLS, type Tool } from "../data/setup.ts";
import { NEW_TAB } from "../lib/links.ts";

export function Software() {
  return (
    <>
      <SetupHeader
        page="software"
        lead="I run CachyOS with the niri compositor, themed in Catppuccin Mocha. Most of it is off the shelf, but I wrote the tools that run my agents and training jobs."
      />
      <Desktop />
      <Tools />
    </>
  );
}

function Desktop() {
  return (
    <Section
      id="desktop"
      title="Desktop"
      trailing={
        <a className="adw-button no-underline" href={DOTFILES} {...NEW_TAB}>
          Dotfiles
          <ExternalIcon size={13} className="dimmed" />
        </a>
      }
    >
      <dl className="boxed-list">
          {DESKTOP.map(({ label, value, tool }) => (
            <div key={label} className="grid gap-x-4 px-4 py-3 sm:grid-cols-[10rem_minmax(0,1fr)]">
              <dt className="caption dimmed sm:pt-[2px]">{label}</dt>
              <dd className="leading-[1.5]">
                {tool ? <ToolMention value={value} tool={tool} /> : value}
              </dd>
            </div>
          ))}
      </dl>
    </Section>
  );
}

/** Links just the tool's own name within a row, so "and Neovim" is not part of the link. */
function ToolMention({ value, tool }: { value: string; tool: string }) {
  const name = TOOLS.find(({ id }) => id === tool)?.name ?? tool;
  const at = value.indexOf(name);
  if (at === -1) return value;
  return (
    <>
      {value.slice(0, at)}
      <Link className="link-accent" to={{ hash: `#${tool}` }}>
        {name}
      </Link>
      {value.slice(at + name.length)}
    </>
  );
}

function Tools() {
  return (
    <Section id="tools" title="Tools I built">
      <nav aria-label="Tools" className="mb-4 flex flex-wrap gap-2 px-1">
        {TOOLS.map(({ id, name }) => (
          <Link key={id} to={{ hash: `#${id}` }} className="adw-button flat pill !py-1 no-underline">
            {name}
          </Link>
        ))}
      </nav>
      <div className="space-y-4">
        {TOOLS.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </Section>
  );
}

function ToolCard({ tool }: { tool: Tool }) {
  const { media } = tool;
  return (
    <article id={tool.id} className="card scroll-mt-[4.5rem] overflow-hidden">
      <div
        className={
          media
            ? "grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start"
            : "p-5"
        }
      >
        <div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="title-4">{tool.name}</h3>
            <span className="caption dimmed">{tool.kicker}</span>
          </div>
          <p className="mt-2 max-w-[52rem] leading-[1.6]">{tool.summary}</p>

          <ul className={media ? "mt-4 space-y-2" : "mt-4 grid gap-x-8 gap-y-2 lg:grid-cols-2"}>
            {tool.points.map((point) => (
              <li key={point} className="flex gap-3 leading-[1.55]">
                <span aria-hidden style={{ color: "var(--accent-color)" }}>
                  &bull;
                </span>
                <span>{point}</span>
              </li>
            ))}
          </ul>

          {tool.stat && (
            <p className="mt-4 leading-[1.5]">
              <span className="numeric text-[1.12rem] font-bold">{tool.stat.value}</span>{" "}
              <span className="dimmed">{tool.stat.note}</span>
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            {tool.links.map(({ label, href }) => (
              <a key={href} className="adw-button no-underline" href={href} {...NEW_TAB}>
                {label}
                <ExternalIcon size={13} className="dimmed" />
              </a>
            ))}
          </div>
        </div>

        {media && (
          <figure className="m-0">
            <ThemedImage
              image={media}
              alt={media.alt}
              className="h-auto w-full rounded-[9px]"
              style={{ boxShadow: "0 0 0 1px var(--card-shade-color)" }}
            />
            <figcaption className="caption dimmed mt-2">{media.caption}</figcaption>
          </figure>
        )}
      </div>
    </article>
  );
}
