export type PostMeta = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  tags: string[];
  code?: string;
  video?: string;
  discussion?: string;
  minutes: number;
  wordCount: number;
};

export type Post = PostMeta & {
  body: string;
};

export function parsePost(slug: string, raw: string): Post {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (!match) throw new Error(`${slug}: missing frontmatter`);
  const [, header = "", body = ""] = match;

  const fields: Record<string, string> = {};
  for (const line of header.split(/\r?\n/)) {
    const separator = line.indexOf(":");
    if (separator === -1) continue;
    fields[line.slice(0, separator).trim()] = line.slice(separator + 1).trim();
  }

  const required = (key: string) => {
    const value = fields[key];
    if (!value) throw new Error(`${slug}: frontmatter is missing ${key}`);
    return value;
  };

  const wordCount = body.trim().split(/\s+/).filter(Boolean).length;

  return {
    slug,
    title: required("title"),
    date: required("date"),
    summary: required("summary"),
    tags: (fields.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean),
    code: fields.code,
    video: fields.video,
    discussion: fields.discussion,
    body,
    wordCount,
    minutes: Math.max(1, Math.round(wordCount / 200)),
  };
}

export const byNewestFirst = (a: PostMeta, b: PostMeta) => b.date.localeCompare(a.date);
