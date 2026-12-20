"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const NAV = [
  { href: "/dances", label: "Explore dances" },
  { href: "/moves", label: "Moves" },
  { href: "/curricula", label: "Learn" },
  { href: "/loop", label: "Practice" },
];

export function SiteNav({ showAdmin, signedIn }: { showAdmin: boolean; signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // close the panel after navigating (state adjustment during render, per the
  // React docs pattern, instead of a cascading effect)
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  const links = NAV.map((item) => {
    const active =
      pathname === item.href ||
      pathname.startsWith(item.href + "/") ||
      (item.href === "/dances" && /^\/(dancers|events)(\/|$)/.test(pathname));
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={() => setOpen(false)}
        aria-current={active ? "page" : undefined}
        className="block py-3 lg:py-1 hover:text-spotlight aria-current:underline decoration-spotlight decoration-2 underline-offset-8"
      >
        {item.label}
      </Link>
    );
  });
  return (
    <>
      <nav
        aria-label="Site"
        className="hidden lg:flex order-2 ml-auto font-display font-semibold gap-5 xl:gap-7 text-base"
      >
        {links}
      </nav>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="lg:hidden order-3 -mr-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-md text-paper/90 hover:text-paper"
      >
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden>
          {open ? (
            <path d="M5 5l12 12M17 5L5 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          ) : (
            <path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          )}
        </svg>
      </button>
      {open ? (
        <nav
          id="mobile-nav"
          aria-label="Site"
          className="lg:hidden order-last w-full border-t border-ink-soft font-display text-sm"
        >
          {links}
          <Link href={signedIn ? "/profile" : "/login"} onClick={() => setOpen(false)} className="block py-3">
            {signedIn ? "Your profile" : "Log in"}
          </Link>
          {showAdmin ? (
            <Link
              href="/admin/moderation"
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
              className={`block py-3 underline-offset-4 ${
                pathname.startsWith("/admin")
                  ? "text-amber underline"
                  : "text-amber/90 hover:text-amber hover:underline"
              }`}
            >
              Admin
            </Link>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}
