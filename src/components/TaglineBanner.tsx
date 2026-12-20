import Link from "next/link";

/** The "descriptive, not prescriptive" strip — shown on the landing page only. */
export function TaglineBanner() {

  return (
    <div className="mt-10 border-t border-line text-ink-soft text-center text-[13px] font-display py-4 px-4">
      Descriptive, not prescriptive: a learning aid built by dancers, not a source of truth about
      West Coast Swing.{" "}
      <Link href="/about" className="underline underline-offset-2 hover:text-denim">
        Read more
      </Link>
    </div>
  );
}
