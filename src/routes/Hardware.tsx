import { Link } from "react-router";
import { ChevronRightIcon } from "../components/Icon.tsx";
import { Section } from "../components/Section.tsx";
import { SetupHeader } from "../components/SetupHeader.tsx";
import { SETUP_PAGES } from "../data/setup-pages.ts";
import { COMPARISON, LINKS_BETWEEN, RIGS, TOOLS, TOTALS, type Rig } from "../data/setup.ts";

/** Each rig keeps one series colour everywhere it appears, chart and card alike. */
const SERIES = ["var(--series-1)", "var(--series-2)"] as const;
const seriesOf = (rig: Rig) => SERIES[RIGS.indexOf(rig)] ?? SERIES[0];

const number = new Intl.NumberFormat("en");

export function Hardware() {
  return (
    <>
      <SetupHeader
        page="hardware"
        lead="I train on two machines: a box with an RTX 5090 that I use over SSH, and my desktop, which has a Radeon AI PRO R9700."
      />
      <Totals />
      <section
        id="rigs"
        aria-label="The rigs"
        className="mx-auto grid max-w-5xl scroll-mt-[4.5rem] gap-4 px-4 pb-14 lg:grid-cols-2"
      >
        {RIGS.map((rig) => (
          <RigCard key={rig.id} rig={rig} />
        ))}
      </section>
      <Comparison />
      <SharedWork />
    </>
  );
}

function Totals() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-8">
      <div className="card p-5">
        <h2 className="caption-heading dimmed">Across both</h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {TOTALS.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="caption dimmed">{label}</dt>
              <dd className="numeric title-2">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function RigCard({ rig }: { rig: Rig }) {
  const { gpu } = rig;
  return (
    <article id={rig.id} className="card flex scroll-mt-[4.5rem] flex-col overflow-hidden">
      <div className="p-5">
        <p className="caption-heading dimmed flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: seriesOf(rig) }}
          />
          {rig.name}
        </p>
        <h2 className="title-2 mt-2">
          <span className="dimmed font-bold">{gpu.board} </span>
          {gpu.name}
        </h2>
        <p className="caption dimmed mt-1">{gpu.architecture}</p>
        <p className="mt-3 leading-[1.6]">{rig.role}</p>

        <div className="mt-4 flex flex-wrap gap-2">
          <span className="pill-tag">{gpu.memory}</span>
          <span className="pill-tag numeric">{number.format(gpu.bandwidth)} GB/s</span>
          <span className="pill-tag">{gpu.units}</span>
          <span className="pill-tag numeric">{gpu.power} W</span>
        </div>
      </div>

      <SpecList title="Hardware" specs={rig.specs} />
      <SpecList title="Software" specs={rig.stack} />
    </article>
  );
}

function SpecList({ title, specs }: { title: string; specs: Rig["specs"] }) {
  return (
    <div
      className="px-5 pt-3 pb-4"
      style={{ borderTop: "1px solid var(--card-shade-color)" }}
    >
      <h3 className="caption-heading dimmed pb-1">{title}</h3>
      <dl>
        {specs.map(({ label, value }) => (
          <div
            key={label}
            className="grid gap-x-4 py-1.5 sm:grid-cols-[7.5rem_minmax(0,1fr)]"
          >
            <dt className="caption dimmed sm:pt-[2px]">{label}</dt>
            <dd className="leading-[1.5]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Four measures with nothing in common but the two machines, so each gets its
 * own small chart and its own scale instead of a shared axis. Bars are direct
 * labelled with the figure, and the legend names the rigs.
 */
function Comparison() {
  return (
    <Section id="compare" title="Side by side">
      <div className="card p-5">
        <ul className="flex flex-wrap gap-x-5 gap-y-1" aria-label="Legend">
          {RIGS.map((rig) => (
            <li key={rig.id} className="caption flex items-center gap-2">
              <span
                aria-hidden
                className="inline-block h-2.5 w-2.5 rounded-[3px]"
                style={{ backgroundColor: seriesOf(rig) }}
              />
              {rig.name}, {rig.gpu.name}
            </li>
          ))}
        </ul>

        <div className="mt-5 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {COMPARISON.map((measure) => {
            const peak = Math.max(...RIGS.map(measure.value));
            return (
              <figure key={measure.label} className="m-0">
                <figcaption className="heading mb-2">
                  {measure.label}
                  {measure.unit && <span className="caption dimmed"> {measure.unit}</span>}
                </figcaption>
                <div className="space-y-2">
                  {RIGS.map((rig) => {
                    const value = measure.value(rig);
                    const text = `${number.format(value)}${measure.unit ? ` ${measure.unit}` : ""}`;
                    return (
                      <div
                        key={rig.id}
                        className="group flex items-center gap-3"
                        title={`${rig.name}: ${text}`}
                      >
                        <span className="sr-only">{rig.name}: </span>
                        <div
                          className="relative h-[18px] flex-1"
                          style={{ boxShadow: "inset 1px 0 var(--border-color)" }}
                          aria-hidden
                        >
                          <div
                            className="absolute inset-y-0 left-0 rounded-r-[4px] transition-[filter] group-hover:brightness-110"
                            style={{
                              width: `${(value / peak) * 100}%`,
                              backgroundColor: seriesOf(rig),
                            }}
                          />
                        </div>
                        <span className="numeric w-[5.5rem] shrink-0 text-right text-[0.95rem] font-bold">
                          {text}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </figure>
            );
          })}
        </div>
      </div>
    </Section>
  );
}

function SharedWork() {
  const software = SETUP_PAGES.software.path;
  return (
    <Section id="together" title="Between the two">
      <div className="boxed-list">
        {LINKS_BETWEEN.map(({ tool, text }) => {
          const name = TOOLS.find(({ id }) => id === tool)?.name ?? tool;
          return (
            <Link
              key={tool}
              to={{ pathname: software, hash: `#${tool}` }}
              className="row-activatable flex items-center gap-4 px-4 py-4 no-underline"
            >
              <div className="min-w-0 flex-1">
                <h3 className="heading">{name}</h3>
                <p className="dimmed mt-1 text-[0.95rem] leading-[1.5]">{text}</p>
              </div>
              <ChevronRightIcon className="dimmed shrink-0" />
            </Link>
          );
        })}
      </div>
    </Section>
  );
}
