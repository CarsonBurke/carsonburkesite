import SIZES from "virtual:media-sizes";

const URLS = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>("../assets/media/*", {
      eager: true,
      query: "?url",
      import: "default",
    }),
  ).map(([path, url]) => [path.split("/").pop() as string, url]),
);

export type MediaFile = {
  src: string;
  width: number;
  height: number;
};

/** A bundled image, plus the variant drawn for the dark theme when one exists. */
export type Media = MediaFile & { dark?: MediaFile };

function file(name: string): MediaFile | undefined {
  const src = URLS[name];
  const size = SIZES[name];
  return src && size ? { src, ...size } : undefined;
}

/**
 * Resolves a bundled image by bare filename, with the intrinsic dimensions the
 * build read off the file. A sibling named `<stem>.dark.<ext>` is picked up as
 * the dark theme's variant, so a chart or diagram can match either theme.
 * Unknown names throw here rather than shipping as a broken lazy image nobody
 * notices.
 */
export function media(name: string): Media {
  const light = file(name);
  if (!light) throw new Error(`No media named ${name} in src/assets/media`);
  const darkName = name.replace(/(\.[^.]+)$/, ".dark$1");
  const dark = darkName === name ? undefined : file(darkName);
  return dark ? { ...light, dark } : light;
}
