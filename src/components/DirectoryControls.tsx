"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { youtubeEmbedUrl, youtubeThumbnailUrl } from "@/lib/youtube";
import Link from "next/link";

export function CatalogSearch({ query="", params={}, site=false }: { query?: string; params?: Record<string, string | undefined>; site?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      if (
        e.key !== "/" ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector("dialog[open]") ||
        (e.target instanceof HTMLElement && e.target.closest("input,textarea,select,[contenteditable]"))
      )
        return;
      e.preventDefault();
      input.current?.focus();
    }
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);
  return (
    <form
      action={site ? "/search" : "/moves"}
      role="search"
      aria-label={site ? "Site" : "Moves"}
      className="my-5 flex items-center rounded-lg border border-ink/30 bg-panel focus-within:ring-2 focus-within:ring-denim"
    >
      {Object.entries(params).map(([key, value]) =>
        key !== "q" && value ? <input key={key} type="hidden" name={key} value={value} /> : null,
      )}
      <button className="p-3 cursor-pointer" aria-label={site ? "Search" : "Search moves"}>
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
      </button>
      <input
        key={query}
        ref={input}
        type="search"
        name="q"
        defaultValue={query}
        maxLength={100}
        aria-label={site ? "Search moves, dancers, songs, or events" : "Move name or alias"}
        placeholder={site ? "Search moves, dancers, songs, or events…" : "Search moves by name or alias…"}
        className="min-w-0 flex-1 py-3 pr-3 outline-none text-base sm:text-lg"
      />
      <kbd className="hidden sm:block bg-paper px-2 rounded mr-4 text-sm">/</kbd>
    </form>
  );
}

export function SortMoves({ sort }: { sort?: string }) {
  const router = useRouter();
  return (
    <select
      aria-label="Sort moves"
      value={sort || "examples"}
      className="min-w-0 h-11 rounded-md border border-ink/25 px-1 sm:px-3 bg-panel cursor-pointer"
      onChange={(e) => {
        const params = new URLSearchParams(window.location.search);
        params.delete("page");
        params.delete("more");
        params.set("sort", e.target.value);
        router.push("/moves?" + params, { scroll: false });
      }}
    >
      <option value="examples">Most examples</option>
      <option value="name">A–Z</option>
      <option value="recent">Recently edited</option>
    </select>
  );
}

export function Preview({
  clip,
  name,
  slug,
  poster,
}: {
  clip: { youtubeId: string; startSec: number; endSec: number | null };
  name: string;
  slug: string;
  poster?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const fallback = youtubeThumbnailUrl(clip.youtubeId);
  return (
    <>
      <button
        aria-label={`Preview ${name}`}
        onClick={() => {
          setPlaying(true);
          dialog.current?.showModal();
        }}
        className="group absolute inset-0 cursor-pointer overflow-hidden rounded-lg bg-ink"
      >
        {!failed && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={poster || fallback}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover motion-safe:transition-transform group-hover:scale-105"
            onError={(e) => {
              if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
              else setFailed(true);
            }}
          />
        )}
        <span className="absolute bottom-2 left-2 grid place-items-center w-10 h-8 bg-black/65 border border-white/70 text-white rounded-md group-hover:bg-denim">
          <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
            <path d="M4 2v16l13-8z" />
          </svg>
        </span>
      </button>
      <dialog
        ref={dialog}
        onClose={() => setPlaying(false)}
        aria-label={`Preview ${name}`}
        className="m-auto rounded-lg bg-panel text-ink w-[min(92vw,800px)] backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between px-4 py-2 font-bold">
          <Link className="hover:underline" href={`/moves/${slug}`}>
            {name} →
          </Link>
          <form method="dialog">
            <button className="cursor-pointer size-11 text-2xl" aria-label="Close preview">
              ×
            </button>
          </form>
        </div>
        {playing && (
          <iframe
            title={name}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="w-full aspect-video min-h-[200px] bg-black"
            src={youtubeEmbedUrl(clip.youtubeId, clip.startSec, clip.endSec) + "&autoplay=1"}
          />
        )}
      </dialog>
    </>
  );
}
