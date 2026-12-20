"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { loadYouTubeApi, type YTPlayer } from "@/lib/youtube-player";

export type PreviewClip = {
  youtubeId: string;
  danceSlug: string | null;
  startSec: number;
  endSec: number | null;
};

// Keep the player beside the link so the entire thumbnail remains clickable.
// YouTube requires at least 200px in each dimension.
function placement(rect: DOMRect) {
  const width = 356;
  const height = 200;
  const margin = 8;
  const maxTop = innerHeight - height - margin;
  if (maxTop < margin || innerWidth < width + 2 * margin) return null;
  const top = Math.max(margin, Math.min(rect.top, maxTop));
  const center = rect.left + (rect.width - width) / 2;
  const left = Math.max(margin, Math.min(center, innerWidth - width - margin));
  // Keep the neighboring thumbnails in the row accessible.
  if (rect.top >= height + margin) return { top: rect.top - height, left };
  if (rect.right + width + margin <= innerWidth) return { top, left: rect.right };
  if (rect.left >= width + margin) return { top, left: rect.left - width };
  if (rect.bottom <= maxTop) return { top: rect.bottom, left };
  return null;
}

export function HoverClip({ clip, children }: { clip: PreviewClip; children: ReactNode }) {
  const [position, setPosition] = useState<ReturnType<typeof placement>>(null);
  const host = useRef<HTMLDivElement>(null);
  const { youtubeId, danceSlug, startSec, endSec } = clip;

  useEffect(() => {
    if (!position || endSec == null) return;
    let cancelled = false;
    let player: YTPlayer | undefined;
    let timer: number | undefined;
    const close = () => setPosition(null);
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    motion.addEventListener("change", close);
    window.addEventListener("keydown", escape);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("visibilitychange", close);

    // Ignore brief passes over cards. YouTube replaces its mount node, so give
    // it a disposable child rather than the div managed by React.
    const delay = window.setTimeout(async () => {
      await loadYouTubeApi();
      if (cancelled || !host.current) return;
      const mount = document.createElement("div");
      host.current.appendChild(mount);
      player = new window.YT!.Player(mount, {
        videoId: youtubeId,
        width: "100%",
        height: "100%",
        playerVars: { controls: 0, playsinline: 1, rel: 0, start: Math.floor(startSec) },
        events: {
          onReady: ({ target }: { target: YTPlayer }) => {
            if (cancelled) return;
            target.mute();
            target.seekTo(startSec, true);
            target.playVideo();
            timer = window.setInterval(() => {
              if (target.getCurrentTime() >= endSec) target.seekTo(startSec, true);
            }, 100);
          },
          onError: close,
          onAutoplayBlocked: close,
        },
      });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(delay);
      clearInterval(timer);
      player?.destroy();
      motion.removeEventListener("change", close);
      window.removeEventListener("keydown", escape);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("visibilitychange", close);
    };
  }, [position, youtubeId, startSec, endSec]);

  return (
    <div
      className="absolute inset-0"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse" || !danceSlug || endSec == null || endSec <= startSec) return;
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        setPosition(placement(event.currentTarget.getBoundingClientRect()));
      }}
      onPointerLeave={() => setPosition(null)}
      onClick={() => setPosition(null)}
    >
      {children}
      {position && (
        <div
          ref={host}
          role="group"
          aria-label="Move preview"
          className="fixed z-50 h-[200px] w-[356px] empty:hidden bg-black shadow-xl"
          style={position}
        />
      )}
    </div>
  );
}
