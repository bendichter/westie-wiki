import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { danceDancers, dancers, moves, videoDancers, videos } from "@/db/schema";
import { DancerFilters } from "@/components/DancerFilters";
import { compareDancers } from "@/lib/dancer-sort";
import { clampPage, Pagination } from "@/components/Pagination";
import { EmptyState, PageTitle } from "@/components/ui";
import { likeContains } from "@/lib/like";

export const metadata: Metadata = {
  title: "West Coast Swing dancers",
  description: "Find West Coast Swing dancers by name or move. Browse their dances and annotated clips by event and partner.",
};

const PER_PAGE = 30;

export default async function DancersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; sort?: string; move?: string }>;
}) {
  const { q, page: pageParam, sort: order, move } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 100) : "";
  const sort = order === "last" || order === "dances" || order === "annotations" ? order : "first";
  const options = db.select({ id: moves.id, name: moves.name, slug: moves.slug })
    .from(moves).where(eq(moves.deleted, 0)).orderBy(asc(moves.name)).all();
  const selected = options.find(m => m.slug === move);

  // Filter membership separately so repeated clips don't duplicate dancers
  // and the counts still describe the dancer's full profile.
  const matches = db
    .select({
      id: dancers.id,
      slug: dancers.slug,
      name: dancers.name,
      danceCount: db.$count(danceDancers, eq(danceDancers.dancerId, dancers.id)),
      clipCount: db.$count(videoDancers, eq(videoDancers.dancerId, dancers.id)),
    })
    .from(dancers)
    .where(and(
      query ? likeContains(dancers.name, query) : undefined,
      selected ? inArray(dancers.id, db.select({ id: videoDancers.dancerId })
        .from(videoDancers)
        .innerJoin(videos, eq(videos.id, videoDancers.videoId))
        .where(eq(videos.moveId, selected.id))) : undefined
    ))
    .all()
    .sort(compareDancers(sort));

  const total = matches.length;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = clampPage(pageParam, totalPages);
  const rows = matches.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const params = { q: query, move: selected?.slug, sort: sort === "first" ? undefined : sort };

  return (
    <div>
      <PageTitle
        sub={`${total} dancer${total === 1 ? "" : "s"}${query ? ` matching “${query}”` : ""}${selected ? ` with ${selected.name}` : ""}${totalPages > 1 ? ` · page ${page} of ${totalPages}` : ""}`}
      >
        Dancers
      </PageTitle>

      <DancerFilters key={JSON.stringify(params)} query={query} move={selected?.slug ?? ""} sort={sort} moves={options} />
      {(selected || query) && (
        <div className="mb-4 flex flex-wrap justify-between gap-2 font-display text-sm text-muted">
          <span>{selected && "Counts include all moves."}</span>
          <Link className="text-denim underline" href={sort === "first" ? "/dancers" : `/dancers?sort=${sort}`}>
            Clear filters
          </Link>
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState title="No dancers found">
          Try another name or choose a different move.
        </EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((d) => (
            <li key={d.id}>
              <Link
                href={`/dancers/${d.slug}`}
                className="block bg-panel border border-line rounded-lg px-4 py-3 hover:border-denim group"
              >
                <span className="font-display font-bold text-denim group-hover:underline">
                  {d.name}
                </span>
                <span className="block font-mono text-xs text-muted mt-0.5">
                  {d.danceCount} dance{d.danceCount === 1 ? "" : "s"} ·{" "}
                  {d.clipCount} annotation{d.clipCount === 1 ? "" : "s"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Pagination page={page} totalPages={totalPages} basePath="/dancers" params={params} />
    </div>
  );
}
