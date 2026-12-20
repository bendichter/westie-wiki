"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

export function DancerClipRow({ name, slug, children }: {
  name: string;
  slug: string;
  children: ReactNode[];
}) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const count = children.length;
  const [{ first, visible }, setRange] = useState({ first: 0, visible: count });

  useEffect(() => {
    const row = track.current!;
    function measure() {
      const card = row.firstElementChild as HTMLElement;
      const gap = parseFloat(getComputedStyle(row).columnGap);
      const step = card.getBoundingClientRect().width + gap;
      if (!step) return;
      const visible = Math.min(count, Math.max(1, Math.round((row.clientWidth + gap) / step)));
      const first = Math.max(0, Math.min(count - visible, Math.round(row.scrollLeft / step)));
      setRange(prev => prev.first === first && prev.visible === visible ? prev : { first, visible });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    observer.observe(row.firstElementChild!);
    row.addEventListener("scroll", measure);
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, [count]);

  function pan(direction: number) {
    const row = track.current!;
    const index = Math.min(count - visible, Math.max(0, first + direction * visible));
    row.scrollTo({ left: (row.children[index] as HTMLElement).offsetLeft });
  }

  const arrow = "absolute top-1/2 -translate-y-1/2 flex size-11 items-center justify-center rounded-full border border-line bg-panel text-denim shadow-md hover:bg-amber-soft disabled:text-muted disabled:cursor-default enabled:cursor-pointer disabled:opacity-70";
  return (
    <section aria-labelledby={id}>
      <div className="flex items-baseline gap-3 mb-4">
        <h2 id={id} className="text-xl font-bold">
          <Link href={`/moves/${slug}`} className="text-denim hover:underline">{name}</Link>
        </h2>
        <span aria-live="polite" aria-atomic="true" className="font-mono text-xs text-muted shrink-0">
          {count > visible && (visible === 1 ? `${first + 1} of ` : `${first + 1}–${first + visible} of `)}
          {count} {count === 1 ? "clip" : "clips"}
        </span>
        <div className="slot-line flex-1 self-center hidden sm:block" aria-hidden />
      </div>
      <div className="relative">
        <div
          ref={track}
          className="relative grid grid-flow-col auto-cols-[100%] sm:auto-cols-[calc((100%-1.25rem)/2)] lg:auto-cols-[calc((100%-2.5rem)/3)] gap-5 overflow-x-auto snap-x snap-mandatory motion-safe:scroll-smooth [scrollbar-width:none] [&>*]:snap-start"
        >
          {children}
        </div>
        {count > visible && (
          <>
            <button
              type="button"
              className={`${arrow} -left-3 sm:-left-5`}
              aria-label={`Previous ${name} clips`}
              disabled={first === 0}
              onClick={() => pan(-1)}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              className={`${arrow} -right-3 sm:-right-5`}
              aria-label={`Next ${name} clips`}
              disabled={first + visible >= count}
              onClick={() => pan(1)}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </>
        )}
      </div>
    </section>
  );
}
