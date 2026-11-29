# Redesign proposal

The mockups are in this directory. Open them over HTTP because the scripts are ES modules,
for example with `python3 -m http.server -d redesign`. Then open `index.html` for the home page
and `writing.html` for the Kaggriculture post. Screenshots are in `screenshots/`.

## What the site is for

People reach this site from a CV line, a fellowship application, a Kaggle profile or a Reddit
thread. Most of them give it under a minute. In that time they should come away with two
things: you get strong RL results on very little compute, and you can explain how you got them.
Everything below follows from that.

## What the current site gets wrong

- **The best result is missing.** A Kaggle gold, 13th of 10,148 teams, is the strongest
  credential you have, and the hero describes it as "private solutions for Kaggle
  challenges". Nothing on the page says gold, rank or Kaggriculture.
- **Everything has the same weight.** Every project is the same white card with the same
  stat row and the same "More detail" toggle. A COSMIC applet and a policy that plays a whole
  Screeps colony look equally important, so neither stands out.
- **Numbers are captions.** "1.8M", "6" and "876" are set at body size with a grey label
  under them. Results and inputs look the same, so "+11.8% vs index" reads no louder than
  "tickers at once".
- **The GNOME look says "Linux desktop" before it says "ML".** Boxed lists, a header bar, a
  nine-colour accent picker and a list/gallery switcher are settings-app controls, and a
  reader can't use any of them to learn more about the work. The same libadwaita fidelity
  that the README documents carefully means nothing to a hiring manager.
- **The images fight the text.** The Screeps screenshot is about 1,000px tall on the home page.
  Two of the four project images are terminal captures at about a quarter of their real width.
- **Long-form gets the narrow app column.** Posts use the same sans and the same 46rem column
  as the UI. Figures can't break out of it, and the post has nowhere to put the facts a
  reader wants beside the text: rank, compute, code.

## What it gets right, and the redesign keeps

- Honesty about provenance. Posts are marked handwritten and project details are marked as AI
  summaries, and caveats sit next to the numbers they qualify. The redesign keeps all of it,
  and the footer states the rule outright.
- Engineering care: prerendered post pages with their own OG cards, intrinsic image sizes,
  lazy media, a skip link, focus management, and contrast that has been checked. All of it
  carries over unchanged.
- Light, dark and system themes. The accent picker goes; the theme toggle stays.

## Decision: drop GNOME as the identity, keep its discipline

The libadwaita look is well made, but it's the wrong costume for this site. It tells visitors
what desktop you use, while the site's job is to show what you've built. Keep the parts
that are actually good: Adwaita Sans and Adwaita Mono (already vendored, and the main source of
continuity), tokens you can trace to a source, and accessibility care. Show the Linux side
through the work itself (minimon-applet, niri, "Rust · Linux" in the eyebrow) instead of
through the chrome.

## Direction: results first, written by hand

The model is an editorial lab notebook: paper and ink, one accent colour, and the numbers set
as data.

**Typography.** Three typefaces, each with one job.
- Adwaita Sans for interface text and headlines, tightly tracked at display sizes.
- Source Serif 4 (OFL, variable with optical sizes) for anything read at length: ledes, post
  bodies, the about text. Your handwritten posts deserve a reading face.
- Adwaita Mono with tabular figures for every number, so results line up and read as
  measurements.

**Colour.** Warm paper (`#f6f5f1`) and near-black ink, then `#111113` and `#ededef` in dark
mode. There is one accent, a burnt orange taken from the focal node in the Kaggriculture
diagrams, so the site and the repository match. Text accent and chart marks are separate
tokens: text clears 5.4:1 on paper in light mode and 9:1 in dark mode, and the chart mark
passes the dataviz validator's lightness band and 3:1 contrast in both modes.

**Layout.** A 72rem page with hairline rules in place of cards. Cards are kept for things you
interact with: the chart and the spec sheet.

**Motion.** Kept to three places:
- The trend line draws once, the first time the chart scrolls into view.
- Pages cross-fade with a cross-document view transition, and the masthead stays fixed.
- Project thumbnails scale slightly on hover.

All of it turns off under `prefers-reduced-motion`.

## Information architecture

### Home, top to bottom

1. **Claim.** One sentence about what you do, a one-line lede with the latest result, and
   three actions: the featured writeup, GitHub and email.
2. **Receipts.** Four results, each with the number first: 13th of 10,148, RCL3 in 7,600
   ticks, about 25 ablation families, and 20 upstream PRs. Each links to its evidence. On
   desktop they sit to the right of the claim; on a phone they form a 2×2 grid.
3. **Featured case study.** Kaggriculture, with a spec list (result, model, training,
   compute) and a **native chart** of how often each archived snapshot beats the final policy.
4. **Selected work.** An index rather than a stack of cards. Each row has the years, the name,
   one sentence, the tags, **one headline result with its qualifier**, and a thumbnail.
5. **Writing.** The date in mono, the title in serif, the summary and the reading time.
6. **Smaller things.** A dense three-column list.
7. **About and contact.** A short paragraph, then email (with copy), GitHub, Kaggle and
   hardware.

### Project pages

The "More detail" expander becomes a page at `/work/<slug>`: the summary, the AI-labelled
details, the media at full width, the caveats and the links. The home page stays scannable,
and each project gets a URL you can share.

### Post pages

The page has three tracks: contents on the left, a 40rem reading column, and a margin for a
**spec sheet** (rank, medal, compute, method, code and Kaggle links) plus sidenotes. Figures
break out into the margin. Below 1,100px the contents rail goes away, and below 900px the
page becomes a single column with the spec sheet above the post.

## Results as data, not screenshots

The predecessor chart in the mockup comes from
`kaggriculture/results/predecessor-win-rate.json`. It's drawn as SVG at the plot's real
pixel width, so the labels stay legible on a phone, and it picks up the theme. It has a
crosshair tooltip, arrow-key navigation, a table view and annotations where a legend would
otherwise go. Wherever the underlying data is published, charts should be built this way:
Screeps sampled versus tick-zero starts, the CleanRL ledger, and the trading equity curve.
Screenshots stay only where the screenshot is the evidence, such as the Screeps client, the
trading TUI or the COSMIC panel. Even in light mode the TensorBoard capture in the post is a
dark block of low-contrast panels. It's the next thing to replace, with native small
multiples generated from the run's tfevents.

## Migration plan

Each phase ships on its own.

1. **Tokens and type.** Replace the libadwaita palette in `src/index.css` with the paper and
   ink tokens, add Source Serif 4 (Latin subset, preloaded only on post routes), and remove
   the accent picker from `AppearanceMenu`, leaving a single theme toggle.
2. **Data model.** In `src/data/projects.ts`, add `slug`, `years`, `result: { value, label }`
   and `featured`. In post frontmatter, add a `facts:` line for the spec sheet and a
   `discussion` label, so a Kaggle link isn't labelled "Discussion on Reddit".
3. **Home.** Rebuild `Home.tsx` in the order above: `Receipts`, `Feature` and `WorkIndex`
   components, and `Section` with rules in place of cards. Delete the view switcher.
4. **Project route.** Add `/work/:slug`, with prerendered pages and OG cards in
   `vite/pages.ts` the same way posts already work.
5. **Post layout.** Give `Post.tsx` the three-track grid, the spec sheet and `wide` figures,
   and give `Markdown.tsx` a `sidenote` fence and a `chart` fence that loads a named chart
   module.
6. **Native charts.** Add a small chart module (the mockup's `site.js` is the starting
   point), then port the Kaggriculture predecessor chart and the Screeps start-state
   comparison.

Phases 1 to 3 change the impression the most. Phases 4 to 6 deepen it.

## What needs your hand

- **The hero sentence is a placeholder in my words**: "I train agents on one GPU and write down
  what worked." Your rule is that prose under your name is handwritten, so please write the
  real one. Keep it to one claim that the receipts underneath can back up.
- **Rank wording.** The Kaggle API gives 13th of 10,148 for the final standing. The
  kaggriculture README still says "~10th of 10,246" from the public leaderboard snapshot, so
  the README should be updated to match.
- **Thumbnails.** The terminal captures crop badly at small sizes, so each project needs a
  purpose-made 16:10 crop.
