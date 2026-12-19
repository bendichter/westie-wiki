"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatTimestamp } from "@/lib/time";
import { youtubeThumbnailUrl, youtubeWatchUrl } from "@/lib/youtube";
import { useYouTubeLoop } from "./useYouTubeLoop";
import { useActiveClips, type TimedClip } from "./useActiveClips";

type Mark = TimedClip & { name: string; slug: string };

export function FeaturedDance({
  slug,
  youtubeId,
  who,
  eventLabel,
  moves,
}: {
  slug: string;
  youtubeId: string;
  who: string;
  eventLabel: string | null;
  moves: Mark[];
}) {
  const [started, setStarted] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [selection, setSelection] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [unavailable, setUnavailable] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const yt = useYouTubeLoop({ videoId: started ? youtubeId : null });
  const { playerRef, playerReady, loopRate, playerHostRef } = yt;
  const active = useActiveClips(playerRef, playerReady, moves);
  const current =
    loopRate || active.has(moves[selection].id) ? selection : moves.findLastIndex((m) => active.has(m.id));
  const index = current < 0 ? selection : current;
  const move = moves[index];
  const end = move.endSec ?? moves[index + 1]?.startSec;
  const pending = useRef<number | null>(null);

  useEffect(() => {
    if (!started || playerReady) return;
    const timer = setTimeout(() => setUnavailable(true), 10000);
    return () => clearTimeout(timer);
  }, [started, playerReady]);
  useEffect(() => {
    if (!playerReady || !playerRef.current) return;
    if (pending.current != null) {
      playerRef.current.seekTo(pending.current, true);
      playerRef.current.playVideo();
      pending.current = null;
    }
    playerRef.current.setPlaybackRate(speed);
  }, [playerReady, playerRef, speed, loopRate]);

  useEffect(() => {
    const box = list.current;
    if (!box || current < 0) return;
    const row = box.children[current] as HTMLElement;
    box.scrollTop = row.offsetTop - (box.clientHeight - row.clientHeight) / 2;
  }, [current, expanded]);

  function start(i: number, loop = false) {
    const clip = moves[i];
    const until = clip.endSec ?? moves[i + 1]?.startSec ?? null;
    setSelection(i);
    if (!playerReady) pending.current = clip.startSec;
    setStarted(true);
    yt.loadSegment(clip.startSec, until, loop && until != null && until > clip.startSec ? speed : null);
  }
  const url = "/dances/" + slug;
  return (
    <section
      aria-label="Featured dance"
      className="grid gap-3 lg:gap-0 lg:grid-cols-[minmax(0,2fr)_minmax(340px,1fr)] lg:bg-panel lg:rounded-xl lg:border lg:border-ink/20"
    >
      <div className="min-w-0 sticky top-0 z-10 self-start lg:static lg:self-stretch flex flex-col">
        <div className="relative aspect-video min-h-[200px] flex-auto bg-ink overflow-hidden rounded-t-lg lg:rounded-tr-none [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:w-full [&_iframe]:h-full">
          {started ? (
            <div ref={playerHostRef} />
          ) : (
            <button
              aria-label={`Play ${who}`}
              className="absolute inset-0 cursor-pointer group"
              onClick={() => start(0)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt=""
                src={`https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`}
                onError={e=>{if(e.currentTarget.src.includes("maxresdefault"))e.currentTarget.src=youtubeThumbnailUrl(youtubeId)}}
                onLoad={e=>{if(e.currentTarget.naturalWidth<480 && e.currentTarget.src.includes("maxresdefault"))e.currentTarget.src=youtubeThumbnailUrl(youtubeId)}}
                className="absolute inset-0 size-full object-cover"
              />
              <span className="relative inline-grid place-items-center rounded-full size-16 bg-ink/85 text-white group-hover:bg-denim">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M6 3v18l15-9z" />
                </svg>
              </span>
            </button>
          )}
          {started && !playerReady && (
            <p role="status" className="text-white text-center p-4">
              {unavailable ? "Player unavailable" : "Loading video…"}
            </p>
          )}
        </div>
        <div className="bg-ink text-white px-3 py-2 flex items-center justify-between gap-2 text-sm sm:text-base lg:rounded-bl-lg">
          <Link href={url} className="font-bold hover:underline truncate" title={who}>
            {who}
          </Link>
          {eventLabel && (
            <span className="text-xs sm:text-sm shrink-0 max-w-[40%] truncate">{eventLabel}</span>
          )}
        </div>
        {unavailable && !playerReady && (
          <a
            className="block bg-panel p-2 text-center underline"
            href={youtubeWatchUrl(youtubeId, move.startSec)}
          >
            Watch on YouTube
          </a>
        )}
      </div>
      <div className="min-w-0 flex flex-col-reverse lg:flex-col">
        <div className="flex-1 bg-panel border border-ink/20 lg:border-0 rounded-lg p-3 lg:p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="font-bold text-lg sm:text-xl">Moves in this dance</h2>
            <span className="hidden lg:inline text-muted text-sm">{moves.length}</span>
            {moves.length > 3 && (
              <button
                className="lg:hidden text-sm font-bold text-amber cursor-pointer"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? "Show less" : "See all " + moves.length + " ↓"}
              </button>
            )}
          </div>
          <ol
            ref={list}
            className={`relative overflow-y-auto overscroll-contain ${expanded ? "max-h-80" : "max-h-[132px]"} lg:max-h-[264px]`}
          >
            {moves.map((m, i) => (
              <li
                key={m.id}
                className={`flex items-center rounded-md h-11 px-2 ${index === i ? "bg-amber-soft" : "hover:bg-paper"}`}
              >
                <button
                  aria-label={`Play ${m.name} at ${formatTimestamp(m.startSec)}`}
                  aria-current={index === i}
                  onClick={() => start(i, loopRate != null)}
                  className="flex flex-1 min-w-0 text-left gap-3 items-center h-full cursor-pointer"
                >
                  <span className="h-full w-px bg-ink/20 grid place-items-center mx-1">
                    <span
                      className={`size-2.5 rounded-full -ml-[4.5px] ${index === i ? "bg-amber" : "bg-slate-400"}`}
                    />
                  </span>
                  <span className="font-mono text-sm">{formatTimestamp(Math.floor(m.startSec))}</span>
                  <span className="truncate text-base font-bold">{m.name}</span>
                </button>
                {index === i && (
                  <Link
                    href={`/moves/${m.slug}`}
                    aria-label={`About ${m.name}`}
                    className="text-amber font-bold px-2 py-1"
                  >
                    ↗
                  </Link>
                )}
              </li>
            ))}
          </ol>
          <Link
            href={url}
            className={`mt-2 text-amber font-bold text-sm hover:underline ${expanded ? "block" : "hidden lg:block"}`}
          >
            Open full dance →
          </Link>
        </div>
        <div className="-mt-3 mb-3 lg:m-0 border border-ink/20 lg:border-0 lg:border-t rounded-b-lg bg-panel p-2 lg:p-3 flex flex-wrap items-center justify-between gap-1 text-sm font-semibold">
          <button
            className="border border-ink/25 rounded-md px-2 h-11 cursor-pointer disabled:opacity-50 aria-pressed:bg-amber-soft"
            disabled={end == null || end <= move.startSec}
            aria-pressed={loopRate != null}
            onClick={() => (loopRate ? yt.setLoopRate(null) : start(index, true))}
          >
            ↻ {loopRate ? "Stop loop" : "Loop move"}
          </button>
          <div className="flex border border-ink/25 rounded-md overflow-hidden">
            {[0.25, 0.5, 1].map((rate) => (
              <button
                key={rate}
                aria-pressed={speed === rate}
                className="min-w-11 px-1.5 h-11 cursor-pointer aria-pressed:bg-ink aria-pressed:text-white"
                onClick={() => {
                  setSpeed(rate);
                  if (loopRate) yt.setLoopRate(rate);
                  if (!started) start(index);
                }}
              >
                {rate}×
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
