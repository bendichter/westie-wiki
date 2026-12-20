"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function SearchBar() {
  if (usePathname() === "/") return null;
  return (
    <>
      <Link
        aria-label="Search the wiki"
        href="/search"
        className="xl:hidden grid size-10 place-items-center text-paper hover:text-spotlight"
      >
        <svg
          width="21"
          height="21"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
      </Link>
      <form action="/search" className="hidden xl:block">
        <input
          type="search"
          name="q"
          placeholder="Search moves, dancers…"
          aria-label="Search"
          className="bg-ink-soft/60 border border-ink-soft rounded-md px-3 py-1.5 text-sm text-paper placeholder:text-paper/50 w-52 focus:outline-none focus:ring-2 focus:ring-spotlight/70 font-display"
        />
      </form>
    </>
  );
}
