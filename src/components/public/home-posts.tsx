"use client";

import Image from "next/image";
import { useState } from "react";
import { formatDateBR } from "@/lib/format";

export interface HomePostItem {
  id: string;
  title: string;
  excerpt: string | null;
  contentHtml: string;
  cover_image_url: string | null;
  published_at: string | null;
}

/** Publicações da home: "Ler publicação" expande o conteúdo sanitizado inline. */
export function HomePosts({ posts }: { posts: HomePostItem[] }) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => {
        const expanded = expandedId === post.id;
        return (
          <article key={post.id} className="ct-card flex flex-col overflow-hidden">
            {post.cover_image_url ? (
              <Image
                src={post.cover_image_url}
                alt=""
                width={1200}
                height={675}
                className="pub-post-cover"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
              />
            ) : null}
            <div className="flex flex-1 flex-col gap-2 p-4">
              <p className="font-code text-[0.68rem] uppercase tracking-wider text-[var(--brand-primary)]">
                {formatDateBR(post.published_at)}
              </p>
              <h3 className="font-title text-base font-bold leading-snug text-white">{post.title}</h3>
              {post.excerpt ? (
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">{post.excerpt}</p>
              ) : null}

              {expanded ? (
                <div
                  id={`post-conteudo-${post.id}`}
                  className="rich-content mt-1 border-t border-[var(--border-subtle)] pt-3"
                  dangerouslySetInnerHTML={{ __html: post.contentHtml }}
                />
              ) : null}

              <button
                type="button"
                className="btn-ghost btn-sm mt-auto self-start"
                aria-expanded={expanded}
                aria-controls={`post-conteudo-${post.id}`}
                onClick={() => setExpandedId((current) => (current === post.id ? null : post.id))}
              >
                <i className={`bi ${expanded ? "bi-chevron-up" : "bi-book"}`} aria-hidden="true" />
                {expanded ? "Recolher publicação" : "Ler publicação"}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
