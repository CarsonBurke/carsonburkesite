import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeftIcon, ExternalIcon, PlayIcon } from "../components/Icon.tsx";
import { Markdown } from "../components/Markdown.tsx";
import {
  formatDate,
  getLoadedPost,
  loadPost,
  POSTS,
  type CompiledPost,
  type Post as PostData,
} from "../content/posts.ts";
import { NEW_TAB } from "../lib/links.ts";
import { useDocumentTitle } from "../lib/useDocumentTitle.ts";
import { NotFound } from "./NotFound.tsx";

export function Post() {
  const { slug = "" } = useParams();
  const meta = POSTS.find((candidate) => candidate.slug === slug);
  const [compiled, setCompiled] = useState<CompiledPost | undefined>(() => getLoadedPost(slug));

  useEffect(() => {
    const cached = getLoadedPost(slug);
    if (cached) {
      setCompiled(cached);
      return;
    }
    let active = true;
    void loadPost(slug).then((next) => {
      if (active && next) setCompiled(next);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  useDocumentTitle(meta?.title, meta?.summary);

  if (!meta) return <NotFound />;

  return (
    <article className="mx-auto max-w-[46rem] px-4 pt-12 pb-16">
      <header>
        <Link
          to="/#writing"
          className="caption-heading dimmed mb-2 inline-flex items-center gap-1.5 no-underline hover:underline"
        >
          <ArrowLeftIcon size={13} />
          Writing
        </Link>
        <h1 className="title-1 text-[2.1rem] leading-[1.15] sm:text-[2.6rem]">{meta.title}</h1>
        <p className="caption dimmed numeric mt-3">
          <time dateTime={meta.date}>{formatDate(meta.date)}</time> • {meta.minutes} min read •
          handwritten
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {meta.tags.map((tag) => (
            <span key={tag} className="pill-tag">
              {tag}
            </span>
          ))}
        </div>
        <SourceLinks post={meta} />
      </header>

      <div className="separator mt-8 mb-2 h-px" />

      {compiled ? <Markdown tree={compiled.tree} /> : <div className="min-h-[40vh]" />}

      <div className="separator mt-12 mb-6 h-px" />

      <SourceLinks post={meta} />

      <div className="mt-6">
        <Link className="adw-button flat no-underline" to="/#writing">
          Back to writing
        </Link>
      </div>
    </article>
  );
}

function discussionLabel(url: string) {
  const host = new URL(url).hostname.replace(/^www\./, "");
  if (host === "reddit.com") return "Discussion on Reddit";
  if (host === "kaggle.com") return "Write-up on Kaggle";
  return "Discussion";
}

function SourceLinks({ post }: { post: PostData }) {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2">
      {post.video && (
        <a className="adw-button suggested no-underline" href={post.video} {...NEW_TAB}>
          <PlayIcon size={13} />
          Watch the run
        </a>
      )}
      {post.code && (
        <a className="adw-button no-underline" href={post.code} {...NEW_TAB}>
          Code
          <ExternalIcon size={13} className="dimmed" />
        </a>
      )}
      {post.discussion && (
        <a className="adw-button no-underline" href={post.discussion} {...NEW_TAB}>
          {discussionLabel(post.discussion)}
          <ExternalIcon size={13} className="dimmed" />
        </a>
      )}
    </div>
  );
}
