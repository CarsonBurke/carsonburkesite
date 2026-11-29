import { PREDECESSORS, SUMMARY } from "./predecessors.js";

/* ---------- theme: system by default, one button flips it ---------- */

const root = document.documentElement;
const dark = matchMedia("(prefers-color-scheme: dark)");
const stored = localStorage.getItem("theme");
if (stored === "light" || stored === "dark") root.dataset.theme = stored;

const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : dark.matches);
for (const button of document.querySelectorAll("[data-theme-toggle]")) {
  const label = () =>
    button.setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme");
  label();
  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    // Choosing what the system already says returns control to the system.
    if ((next === "dark") === dark.matches) {
      delete root.dataset.theme;
      localStorage.removeItem("theme");
    } else {
      root.dataset.theme = next;
      localStorage.setItem("theme", next);
    }
    label();
  });
}

/* ---------- copy email ---------- */

for (const button of document.querySelectorAll("[data-copy]")) {
  button.addEventListener("click", async () => {
    const status = button.querySelector("[data-status]");
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      status.textContent = "Copied";
    } catch {
      status.textContent = "Press Ctrl+C";
    }
    setTimeout(() => (status.textContent = "Copy"), 1800);
  });
}

/* ---------- predecessor chart, drawn from the run's own data ---------- */

const SVG = "http://www.w3.org/2000/svg";
const el = (name, attrs = {}, parent) => {
  const node = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  parent?.append(node);
  return node;
};
const pct = (value) => `${Math.round(value * 100)}%`;

/**
 * Drawn at the plot's real pixel width rather than scaled from a fixed
 * viewBox, so axis labels stay 10.5px on a phone instead of shrinking to 4px.
 */
function render(plot, labelledBy) {
  const W = Math.round(plot.clientWidth);
  const narrow = W < 520;
  const H = narrow ? 210 : Math.round(Math.min(300, Math.max(230, W * 0.4)));
  const m = { top: 38, right: 6, bottom: 24, left: 34 };
  const iw = W - m.left - m.right;
  const ih = H - m.top - m.bottom;
  const n = PREDECESSORS.length;
  const x = (i) => m.left + (i / (n - 1)) * iw;
  const yMax = 0.65;
  const y = (v) => m.top + ih - (Math.min(v, yMax) / yMax) * ih;

  const svg = el("svg", {
    width: W,
    height: H,
    viewBox: `0 0 ${W} ${H}`,
    role: "img",
    "aria-labelledby": labelledBy,
  });
  const grid = el("g", { class: "grid" }, svg);
  const axis = el("g", { class: "axis" }, svg);
  for (const v of [0, 0.2, 0.4, 0.6]) {
    el("line", { x1: m.left, x2: W - m.right, y1: y(v), y2: y(v) }, grid);
    el("text", { x: m.left - 8, y: y(v) + 3.5, "text-anchor": "end" }, axis).textContent = pct(v);
  }

  // Raw per-snapshot records are noisy, so they sit back as thin bars.
  const bars = el("g", { class: "bars" }, svg);
  const bw = Math.max(0.8, iw / n - 0.8);
  PREDECESSORS.forEach(([, bar], i) => {
    el("rect", { x: x(i) - bw / 2, y: y(bar), width: bw, height: y(0) - y(bar) }, bars);
  });

  const upper = PREDECESSORS.map(([, , , , hi], i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(hi).toFixed(1)}`);
  const lower = PREDECESSORS.map(([, , , lo], i) => `L${x(i).toFixed(1)},${y(lo).toFixed(1)}`).reverse();
  const band = el("path", { d: `${upper.join("")}${lower.join("")}Z`, class: "band draw" }, svg);
  el("line", { x1: m.left, x2: W - m.right, y1: y(0.5), y2: y(0.5), class: "ref" }, svg);
  const line = el(
    "path",
    {
      d: PREDECESSORS.map(([, , t], i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(t).toFixed(1)}`).join(""),
      class: "trend draw",
    },
    svg,
  );

  // The archive's spacing doubles with age, so ticks name real iterations.
  const ticks = narrow ? [0, 62, 168, 238] : [0, 32, 62, 112, 168, 211, 238];
  for (const i of ticks) {
    el(
      "text",
      { x: x(i), y: H - 6, "text-anchor": i === 0 ? "start" : i === n - 1 ? "end" : "middle" },
      axis,
    ).textContent = PREDECESSORS[i][0].toLocaleString("en");
  }

  // Two direct annotations carry the finding; one series needs no legend.
  const annot = el("g", { class: "annot" }, svg);
  const older = PREDECESSORS.findIndex(([s]) => s > 3379 - 1000) - 1;
  const recent = PREDECESSORS.findIndex(([s]) => s >= 3379 - 100);
  el("line", { x1: x(0), x2: x(older), y1: m.top - 16, y2: m.top - 16 }, annot);
  el("text", { x: x(0), y: m.top - 22 }, annot).textContent = narrow
    ? `${pct(SUMMARY.older[0])}, 1,000+ older`
    : `${pct(SUMMARY.older[0])} for snapshots 1,000+ iterations older`;
  el("line", { x1: x(recent), x2: x(n - 1), y1: m.top - 16, y2: m.top - 16 }, annot);
  el("text", { x: x(n - 1), y: m.top - 22, "text-anchor": "end" }, annot).textContent = narrow
    ? `${pct(SUMMARY.recent[0])}, last 100`
    : `${pct(SUMMARY.recent[0])} for the last 100`;

  const cross = el("line", { class: "cross", y1: m.top, y2: y(0) }, svg);
  const dot = el("circle", { class: "dot", r: 4.5 }, svg);
  line.style.setProperty("--len", line.getTotalLength());

  plot.querySelector("svg")?.remove();
  plot.prepend(svg);
  return { svg, W, iw, m, n, x, y, cross, dot, animated: [line, band] };
}

function drawPredecessors(host) {
  const plot = host.querySelector(".chart-plot");
  const tip = plot.querySelector(".tip");
  const labelledBy = `${host.id}-title ${host.id}-desc`;
  let g = render(plot, labelledBy);
  let width = g.W;

  // Draw on first sight rather than on load, so the motion is actually seen.
  let seen = false;
  const pause = () => {
    for (const node of g.animated) node.style.animationPlayState = seen ? "running" : "paused";
  };
  pause();
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      seen = true;
      pause();
      io.disconnect();
    },
    { threshold: 0.4 },
  );
  io.observe(plot);
  new ResizeObserver(() => {
    if (Math.round(plot.clientWidth) === width) return;
    g = render(plot, labelledBy);
    width = g.W;
    // A redraw after first sight should not replay the animation.
    if (seen) for (const node of g.animated) node.classList.remove("draw");
    else pause();
  }).observe(plot);

  const show = (i) => {
    const [snapshot, bar, trend, lo, hi, games] = PREDECESSORS[i];
    const px = g.x(i);
    g.cross.setAttribute("x1", px);
    g.cross.setAttribute("x2", px);
    g.dot.setAttribute("cx", px);
    g.dot.setAttribute("cy", g.y(trend));
    tip.style.left = `${Math.min(Math.max(px, 96), g.W - 96)}px`;
    tip.style.top = `${g.y(Math.max(trend, bar, hi))}px`;
    tip.innerHTML = `Snapshot <b>${snapshot.toLocaleString("en")}</b><br>Beats the final policy <b>${pct(trend)}</b><br>90% interval ${pct(lo)}–${pct(hi)}<br>This snapshot alone ${pct(bar)} over ${games} games`;
    plot.dataset.hover = "";
  };
  const hide = () => delete plot.dataset.hover;
  plot.addEventListener("pointermove", (event) => {
    const box = g.svg.getBoundingClientRect();
    const i = Math.round(((event.clientX - box.left - g.m.left) / g.iw) * (g.n - 1));
    if (i < 0 || i >= g.n) return hide();
    show(i);
  });
  plot.addEventListener("pointerleave", hide);

  // Keyboard: the plot is focusable and the arrow keys walk the snapshots.
  let cursor = g.n - 1;
  plot.tabIndex = 0;
  plot.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, Home: -g.n, End: g.n }[event.key];
    if (step === undefined) return;
    event.preventDefault();
    cursor = Math.min(g.n - 1, Math.max(0, cursor + step));
    show(cursor);
  });
  plot.addEventListener("focus", () => show(cursor));
  plot.addEventListener("blur", hide);

  // The table view: the chart's numbers for anyone who cannot use the plot.
  const body = host.querySelector("tbody");
  const last = PREDECESSORS.length - 1;
  if (body)
    body.innerHTML = PREDECESSORS.filter((_, i) => i % 12 === 0 || i === last)
      .map(([s, , t, lo, hi]) => `<tr><td>${s}</td><td>${pct(t)}</td><td>${pct(lo)}–${pct(hi)}</td></tr>`)
      .join("");
}

for (const host of document.querySelectorAll("[data-chart=predecessors]")) drawPredecessors(host);

/* ---------- contents: mark the section being read ---------- */

const links = [...document.querySelectorAll(".toc a")];
if (links.length) {
  const byId = new Map(links.map((a) => [a.hash.slice(1), a]));
  const spy = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const a of links) a.removeAttribute("aria-current");
        byId.get(entry.target.id)?.setAttribute("aria-current", "true");
      }
    },
    { rootMargin: "-15% 0px -75% 0px" },
  );
  // Nothing has scrolled past a heading yet, so the first entry is current.
  links[0].setAttribute("aria-current", "true");
  addEventListener("scroll", () => {
    if (scrollY > 120) return;
    for (const a of links) a.removeAttribute("aria-current");
    links[0].setAttribute("aria-current", "true");
  }, { passive: true });
  for (const id of byId.keys()) {
    const target = document.getElementById(id);
    if (target) spy.observe(target);
  }
}
