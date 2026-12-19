import type { Metadata } from "next";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LoopPlayer } from "@/components/LoopPlayer";
import { PageTitle } from "@/components/ui";
import { parseTimestamp } from "@/lib/time";

export const metadata: Metadata = {
  title: "Practice",
  description: "Loop any stretch of a YouTube video at full, half, or quarter speed.",
};

export default async function LoopPage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string; start?: string; end?: string; rate?: string }>;
}) {
  const user = await getCurrentUser();
  const { v, start: startRaw, end: endRaw, rate: rateRaw } = await searchParams;
  const videoId = v && /^[A-Za-z0-9_-]{11}$/.test(v) ? v : null;
  const start = startRaw != null ? parseTimestamp(startRaw) : null;
  const end = endRaw != null ? parseTimestamp(endRaw) : null;
  const rate = rateRaw === "1" ? 1 : rateRaw === "0.5" ? 0.5 : rateRaw === "0.25" ? 0.25 : null;
  const coherent = videoId != null && start != null && end != null && end > start;

  return (
    <div className="max-w-4xl">
      <PageTitle sub="Choose a saved move or paste a YouTube link to practice a section on repeat.">
        Practice
      </PageTitle>
      <div className="flex flex-wrap gap-5 mb-6 font-display text-base text-denim font-semibold">
        <Link href={user ? "/profile#favorites" : "/login?next=%2Fprofile%23favorites"} className="hover:underline">
          {user ? "Saved moves →" : "Log in for saved moves →"}
        </Link>
        <Link href="/moves" className="hover:underline">Browse moves →</Link>
      </div>
      <h2 className="text-xl font-bold mb-3">Loop a clip</h2>
      <LoopPlayer
        initialVideoId={videoId}
        initialStartSec={videoId != null ? start : null}
        initialEndSec={videoId != null ? end : null}
        initialRate={coherent ? rate : null}
      />
    </div>
  );
}
