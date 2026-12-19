import { existsSync } from "node:fs";
import Link from "next/link";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { favorites, videos, type Difficulty } from "@/db/schema";
import { toggleFavorite } from "@/lib/actions/community";
import { getCurrentUser } from "@/lib/auth";
import { selectPreviews } from "@/lib/move-poster";
import { Preview } from "./DirectoryControls";

  export function difficultyDot(level: string) {
    const color =
      level === "beginner" ? "bg-green-600" : level === "advanced" ? "bg-red-600" : "bg-amber-500";
    return <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${color}`} />;
  }


type GridMove = { id: number; slug: string; name: string; difficulty: Difficulty | null; examples: number };

export async function MoveGrid({rows,home=false}: {rows: GridMove[]; home?: boolean}) {
  const user = await getCurrentUser();
  const moveIds = rows.map(move=>move.id);
  const clips =
    moveIds.length
      ? db
          .select({
            moveId: videos.moveId,
            youtubeId: videos.youtubeId,
            startSec: videos.startSec,
            endSec: videos.endSec,
          })
          .from(videos)
          .where(inArray(videos.moveId, moveIds))
          .orderBy(asc(videos.id))
          .all()
      : [];
  const previews = selectPreviews(moveIds, clips, path => existsSync("public" + path));
  const saved = new Set(
    user && moveIds.length
      ? db
          .select({ id: favorites.moveId })
          .from(favorites)
          .where(and(eq(favorites.userId, user.id), inArray(favorites.moveId, moveIds)))
          .all()
          .map((r) => r.id)
      : [],
  );
  return (
            <ul className={`grid grid-cols-2 gap-x-3 sm:gap-x-5 gap-y-6 ${home ? "md:grid-cols-4" : "lg:grid-cols-3"}`}>
              {rows.map((move) => {
                const preview = previews.get(move.id);
                const label = saved.has(move.id) ? "Remove from favorites" : "Add to favorites";
                const url = `/moves/${move.slug}`;
                return (
                  <li key={move.id} className="min-w-0">
                    <div className="relative aspect-video rounded-lg bg-denim-deep">
                      {preview ? (
                        <Preview
                          key={preview.clip.youtubeId}
                          {...preview}
                          name={move.name}
                          slug={move.slug}
                        />
                      ) : (
                        <Link
                          href={url}
                          className="absolute inset-0 grid place-items-center text-paper text-sm"
                        >
                          Read article →
                        </Link>
                      )}
                      <form action={toggleFavorite} className="absolute top-0 right-0">
                        <input type="hidden" name="moveId" value={move.id} />
                        <button
                          title={label}
                          aria-label={label + ": " + move.name}
                          aria-pressed={saved.has(move.id)}
                          className="cursor-pointer grid place-items-center size-11 text-white hover:text-amber-300"
                        >
                          <svg
                            className="rounded-md bg-black/65 p-1.5 border border-white/70 size-8"
                            viewBox="0 0 20 20"
                            fill={saved.has(move.id) ? "#ffb532" : "none"}
                            stroke="currentColor"
                            strokeWidth="1.6"
                            aria-hidden
                          >
                            <path d="M4 2h12v16l-6-4-6 4z" />
                          </svg>
                        </button>
                      </form>
                    </div>
                    <Link
                      href={url}
                      className="block mt-2 font-bold text-lg sm:text-xl leading-tight hover:underline wrap-anywhere"
                    >
                      {move.name}
                    </Link>
                    <div className="text-sm text-ink-soft leading-snug mt-1 flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-2">
                      {move.difficulty && (
                        <span className="flex items-center gap-2 capitalize">
                          {difficultyDot(move.difficulty)}
                          {move.difficulty}
                        </span>
                      )}
                      <span>
                        {move.examples} example{move.examples === 1 ? "" : "s"}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
);
}
