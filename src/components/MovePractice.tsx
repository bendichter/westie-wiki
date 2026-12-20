"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useYouTubeLoop } from "./useYouTubeLoop";
import { formatTimestamp } from "@/lib/time";

type Props = {
  youtubeId: string;
  start: number;
  end: number;
  counts: number;
  cues: { from: number; to: number; label: string; text: string }[];
  children: ReactNode;
};

export function MovePractice({ children, ...props }: Props) {
  const [opened, setOpened] = useState(false);
  if (opened) return <PracticePlayer {...props} close={() => setOpened(false)} />;
  return (
    <>
      {children}
      <button
        onClick={() => setOpened(true)}
        className="font-display w-full bg-ink text-white rounded-md mt-3 py-2 font-semibold cursor-pointer hover:bg-denim"
      >
        Practice this example
      </button>
    </>
  );
}

function PracticePlayer({
  youtubeId,
  start,
  end,
  counts,
  cues,
  close,
}: Omit<Props, "children"> & { close: () => void }) {
  const [beat, setBeat] = useState(1);
  const { playerHostRef, playerReady, playerRef, loopRate, setLoopRate, jumpTo } = useYouTubeLoop({
    videoId: youtubeId,
    initialRate: 0.5,
    initialStart: formatTimestamp(start),
    initialEnd: formatTimestamp(end),
  });
  const interval = (end - start) / Math.max(counts, 1);
  useEffect(() => {
    if (!playerReady || !counts) return;
    const timer = setInterval(() => {
      const t = playerRef.current?.getCurrentTime();
      if (t != null && Number.isFinite(t))
        setBeat(t < start || t >= end ? 0 : Math.floor((t - start) / interval) + 1);
    }, 100);
    return () => clearInterval(timer);
  }, [counts, start, end, interval, playerReady, playerRef]);

  const cue = cues.find((c) => c.from <= beat && c.to >= beat);
  return (
    <div className="font-display">
      <div className="relative aspect-video min-h-[200px] bg-ink rounded-lg overflow-hidden [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:w-full [&_iframe]:h-full">
        <div ref={playerHostRef} />
      </div>
      <div className="flex flex-wrap items-center gap-1 my-2 text-sm">
        {[0.25, 0.5, 1].map((rate) => (
          <button
            key={rate}
            aria-pressed={rate === loopRate}
            onClick={() => setLoopRate(rate)}
            className="cursor-pointer rounded-md px-2 min-w-11 h-11 border border-line aria-pressed:bg-ink aria-pressed:text-white"
          >
            {rate}×
          </button>
        ))}
        {loopRate && (
          <button className="cursor-pointer underline ml-2" onClick={() => setLoopRate(null)}>
            Stop loop
          </button>
        )}
        <button className="cursor-pointer ml-auto underline" onClick={close}>
          Close
        </button>
      </div>
      {counts > 0 && (
        <>
          <div className="flex gap-1">
            {Array.from({ length: counts }, (_, i) => (
              <button
                key={i}
                disabled={!playerReady}
                aria-label={`Count ${i + 1}`}
                aria-current={beat === i + 1}
                onClick={() => jumpTo(start + i * interval)}
                className="flex-1 cursor-pointer font-bold bg-panel rounded-md h-11 border border-line aria-current:bg-amber-soft aria-current:border-amber"
              >
                {i + 1}
              </button>
            ))}
          </div>
          <p className="text-xs mt-2 text-ink-soft">Estimated counts, spaced evenly across this clip.</p>
          {cue && (
            <p className="text-sm mt-2">
              <strong>{cue.label}</strong> · {cue.text}
            </p>
          )}
        </>
      )}
    </div>
  );
}
