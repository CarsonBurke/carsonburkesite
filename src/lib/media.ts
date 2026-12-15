import SIZES from "virtual:media-sizes";
import VARIANTS from "virtual:media-variants";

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
  srcSet?: string;
  width: number;
  height: number;
};

export type Media = MediaFile & { dark?: MediaFile };

function file(name: string): MediaFile | undefined {
  const src = URLS[name];
  const size = SIZES[name];
  if (!src || !size) return undefined;
  const derived = VARIANTS[name];
  const srcSet =
    derived && derived.length > 0
      ? [...derived.map((v) => `${v.src} ${v.width}w`), `${src} ${size.width}w`].join(", ")
      : undefined;
  return { src, srcSet, ...size };
}

export function media(name: string): Media {
  const light = file(name);
  if (!light) throw new Error(`No media named ${name} in src/assets/media`);
  const darkName = name.replace(/(\.[^.]+)$/, ".dark$1");
  const dark = darkName === name ? undefined : file(darkName);
  return dark ? { ...light, dark } : light;
}
