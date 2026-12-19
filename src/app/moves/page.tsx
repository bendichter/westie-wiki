import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, count, desc, eq, getTableColumns, inArray, or } from "drizzle-orm";
import { db } from "@/db";
import {
  dancers,
  DIFFICULTIES,
  handholds,
  moveAliases,
  moves,
  moveTags,
  tags,
  videoDancers,
  videos,
} from "@/db/schema";
import { MoveGrid, difficultyDot } from "@/components/MoveGrid";
import { CatalogSearch, SortMoves } from "@/components/DirectoryControls";
import { clampPage, Pagination } from "@/components/Pagination";
import { ButtonLink, DifficultyBadge, EmptyState, TagChip } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { likeContains } from "@/lib/like";

export const metadata: Metadata = { title: "Moves" };

const PER_PAGE = 18;

type SearchParams = {
  q?: string;
  tag?: string;
  difficulty?: string;
  dancer?: string;
  sort?: string;
  page?: string;
  more?: string;
  view?: string;
  family?: string;
  beats?: string;
  hold?: string;
};

export default async function MovesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const raw = await searchParams;
  const params: SearchParams = Object.fromEntries(
    Object.entries(raw).filter(([, v]) => typeof v === "string"),
  );
  const { q, tag, difficulty, dancer, page: pageParam, beats, family, hold } = params;
  const sort = params.sort === "name" || params.sort === "recent" ? params.sort : undefined;
  const view = params.view === "list" ? "list" : undefined;
  const allTags = db.select().from(tags).orderBy(asc(tags.name)).all();
  const holds = db.select().from(handholds).orderBy(asc(handholds.position)).all();
  const counts = allTags.filter((t) => /^(\d+-count|extended)$/.test(t.slug));
  const families = allTags.filter(
    (t) => t.slug.endsWith("-family") || ["spins-turns", "wraps-cuddles", "dips"].includes(t.slug),
  );
  const levels = DIFFICULTIES.filter((d) => difficulty?.split(",").includes(d));
  const query = (q ?? "").trim().slice(0, 100);
  const user = await getCurrentUser();

  // resolve filters
  const tagRow = tag ? db.select().from(tags).where(eq(tags.slug, tag)).get() : undefined;
  const dancerRow = dancer ? db.select().from(dancers).where(eq(dancers.slug, dancer)).get() : undefined;

  let moveIdFilter: number[] | null = null;
  if (tagRow) {
    const ids = db
      .select({ moveId: moveTags.moveId })
      .from(moveTags)
      .where(eq(moveTags.tagId, tagRow.id))
      .all()
      .map((r) => r.moveId);
    moveIdFilter = ids;
  }
  if (dancerRow) {
    const ids = db
      .selectDistinct({ moveId: videos.moveId })
      .from(videos)
      .innerJoin(videoDancers, eq(videoDancers.videoId, videos.id))
      .where(eq(videoDancers.dancerId, dancerRow.id))
      .all()
      .map((r) => r.moveId);
    moveIdFilter = moveIdFilter ? moveIdFilter.filter((id) => ids.includes(id)) : ids;
  }

  const conditions = [eq(moves.deleted, 0)];
  if (levels.length) conditions.push(inArray(moves.difficulty, levels));
  // Within a group, match any selected option. Across groups, require all.
  for (const [options, selected] of [
    [counts, beats],
    [families, family],
  ] as const) {
    const ids = options.filter((t) => selected?.split(",").includes(t.slug)).map((t) => t.id);
    if (ids.length)
      conditions.push(
        inArray(
          moves.id,
          db.select({ id: moveTags.moveId }).from(moveTags).where(inArray(moveTags.tagId, ids)),
        ),
      );
  }
  const holdIds = holds.filter((h) => hold?.split(",").includes(String(h.id))).map((h) => h.id);
  if (holdIds.length)
    conditions.push(
      or(
        inArray(moves.defaultHandholdId, holdIds),
        inArray(
          moves.id,
          db.select({ id: videos.moveId }).from(videos).where(inArray(videos.handholdId, holdIds)),
        ),
      )!,
    );
  if (moveIdFilter) {
    if (moveIdFilter.length === 0) {
      conditions.push(eq(moves.id, -1)); // no matches
    } else {
      conditions.push(inArray(moves.id, moveIdFilter));
    }
  }
  if (query) {
    // match the move name or any of its alternative names
    const aliasIds = db
      .selectDistinct({ moveId: moveAliases.moveId })
      .from(moveAliases)
      .where(likeContains(moveAliases.name, query))
      .all()
      .map((r) => r.moveId);
    conditions.push(
      aliasIds.length > 0
        ? or(likeContains(moves.name, query), inArray(moves.id, aliasIds))!
        : likeContains(moves.name, query),
    );
  }

  const total =
    db
      .select({ n: count() })
      .from(moves)
      .where(and(...conditions))
      .get()?.n ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PER_PAGE));
  const page = clampPage(pageParam, totalPages);

  const more = clampPage(params.more, totalPages - page + 1);
  // default sort: most video examples first
  const rows = db
    .select({ ...getTableColumns(moves), examples: count(videos.id) })
    .from(moves)
    .leftJoin(videos, eq(videos.moveId, moves.id))
    .where(and(...conditions))
    .groupBy(moves.id)
    .orderBy(
      ...(sort === "recent"
        ? [desc(moves.updatedAt)]
        : sort === "name"
          ? [asc(moves.name)]
          : [desc(count(videos.id)), asc(moves.name)]),
      asc(moves.id),
    )
    .limit(PER_PAGE * more)
    .offset((page - 1) * PER_PAGE)
    .all();

  // secondary data for the list
  const moveIds = rows.map((m) => m.id);
  const aliasRows =
    view && moveIds.length
      ? db.select().from(moveAliases).where(inArray(moveAliases.moveId, moveIds)).all()
      : [];
  const tagRows =
    view && moveIds.length
      ? db
          .select({ moveId: moveTags.moveId, slug: tags.slug, name: tags.name })
          .from(moveTags)
          .innerJoin(tags, eq(tags.id, moveTags.tagId))
          .where(inArray(moveTags.moveId, moveIds))
          .all()
      : [];
  const filters = { q: query, tag, difficulty, dancer, sort, view, family, beats, hold };
  // page resets whenever a filter or the query changes
  const filterQuery = (overrides: Partial<SearchParams>) => {
    const params = new URLSearchParams();
    const merged = { ...filters, ...overrides };
    for (const [k, v] of Object.entries(merged)) if (v) params.set(k, v);
    const qs = params.toString();
    return qs ? `/moves?${qs}` : "/moves";
  };

  const groups = [
    {
      key: "difficulty",
      title: "Difficulty",
      options: DIFFICULTIES.map((d) => ({ slug: d, name: d[0].toUpperCase() + d.slice(1) })),
    },
    { key: "beats", title: "Count", options: counts },
    { key: "family", title: "Move family", options: families },
    { key: "hold", title: "Handhold", options: holds.map((h) => ({ slug: String(h.id), name: h.name })) },
  ] as const;
  const activeFilters = [
    ...(tagRow ? [{ label: tagRow.name, clear: filterQuery({ tag: undefined }) }] : []),
    ...(dancerRow ? [{ label: dancerRow.name, clear: filterQuery({ dancer: undefined }) }] : []),
    ...(query ? [{ label: query, clear: filterQuery({ q: undefined }) }] : []),
  ];
  const sidebar = groups.map(({ key, title, options }) => {
    const values = filters[key]?.split(",") ?? [];
    const links = options.map(({ slug, name }) => {
      const checked = values.includes(slug);
      const next = checked ? values.filter((v) => v !== slug) : [...values, slug];
      const href = filterQuery({ [key]: next.join(",") });
      if (checked) activeFilters.push({ label: name, clear: href });
      return (
        <Link
          key={slug}
          href={href}
          scroll={false}
          prefetch={false}
          aria-current={checked}
          className="capitalize flex items-center gap-2 min-h-11 md:min-h-10 text-[15px] leading-tight hover:underline"
        >
          <span
            aria-hidden
            className={`size-4 grid place-items-center rounded-sm shrink-0 border ${checked ? "bg-denim text-white" : "border-ink/40 bg-panel"}`}
          >
            {checked && "✓"}
          </span>
          {key === "difficulty" && difficultyDot(slug)}
          {name}
        </Link>
      );
    });
    if (!options.length) return null;
    return key === "hold" ? (
      <details key={key} className="py-3">
        <summary className="font-bold cursor-pointer">{title}</summary>
        {links}
      </details>
    ) : (
      <section key={key} className="py-3 border-b border-line">
        <h3 className="font-bold mb-1">{title}</h3>
        {links}
      </section>
    );
  });
  const filterTitle = (
    <span className="flex gap-2 items-center font-bold">
      <svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d="M0 4h20M0 10h20M0 16h20" />
        <g fill="white">
          <circle cx="6" cy="4" r="2" />
          <circle cx="14" cy="10" r="2" />
          <circle cx="6" cy="16" r="2" />
        </g>
      </svg>
      Filters
    </span>
  );
  return (
    <div className="font-display">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="flex gap-3 items-center text-4xl sm:text-5xl font-bold tracking-tight">
          Moves <span className="text-lg px-2 bg-amber-soft rounded-md">{total}</span>
        </h1>
        {user && <ButtonLink href="/moves/new">+ Document a move</ButtonLink>}
      </div>
      <CatalogSearch query={query} params={filters} />
      <div className="md:grid md:grid-cols-[210px_minmax(0,1fr)] gap-6">
        <aside className="hidden md:block border-r border-line pr-5">
          <h2 className="text-2xl">{filterTitle}</h2>
          {sidebar}
        </aside>
        <section aria-label="Move results" className="min-w-0">
          <div className="flex items-center gap-2 mb-4 text-sm">
            <button
              type="button"
              popoverTarget="move-filters"
              className="flex md:hidden shrink-0 h-11 px-2 bg-panel rounded-md border border-ink/25"
            >
              {filterTitle}
            </button>
            <div
              id="move-filters"
              popover="auto"
              className="md:hidden fixed inset-x-0 top-auto bottom-0 mx-auto w-full max-h-[80dvh] overflow-auto overscroll-contain bg-panel text-ink rounded-t-xl px-5 shadow-lg backdrop:bg-ink/40"
            >
              <div className="sticky top-0 bg-panel flex justify-between items-center border-b border-line py-2">
                <h2 className="text-xl">{filterTitle}</h2>
                <button
                  popoverTarget="move-filters"
                  popoverTargetAction="hide"
                  className="bg-ink text-white px-4 rounded-md h-11"
                >
                  Done
                </button>
              </div>
              {sidebar}
            </div>
            <h2 className="hidden md:block text-2xl font-bold">
              {total} move{total === 1 ? "" : "s"}
            </h2>
            <span className="sr-only">
              page {page} of {totalPages}
            </span>
            <div className="ml-auto" />
            <SortMoves sort={sort} />
            <div className="flex shrink-0 rounded-md border border-ink/25 bg-panel">
              {([undefined, "list"] as const).map((mode) => (
                <Link
                  key={mode || "grid"}
                  aria-label={mode ? "List view" : "Grid view"}
                  aria-current={view === mode}
                  href={filterQuery({ view: mode, page: pageParam, more: params.more })}
                  scroll={false}
                  className={`grid place-items-center rounded-md w-9 sm:w-11 h-11 ${view === mode ? "bg-ink text-white" : ""}`}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 20 20"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden
                  >
                    <path
                      d={
                        mode
                          ? "M1 4h2m3 0h13M1 10h2m3 0h13M1 16h2m3 0h13"
                          : "M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z"
                      }
                    />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
          {activeFilters.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4 text-sm">
              {activeFilters.map((f) => (
                <Link
                  key={f.clear}
                  className="rounded-full px-3 py-1 bg-amber-soft wrap-anywhere"
                  scroll={false}
                  href={f.clear}
                >
                  {f.label} ×
                </Link>
              ))}
              <Link
                href={filterQuery({
                  q: undefined,
                  tag: undefined,
                  dancer: undefined,
                  difficulty: undefined,
                  beats: undefined,
                  family: undefined,
                  hold: undefined,
                })}
                className="underline py-1"
              >
                Clear all
              </Link>
            </div>
          )}
          {rows.length === 0 ? (
            <EmptyState title="No moves match">
              Try clearing a filter — or{" "}
              <Link href="/moves/new" className="text-denim underline">
                document this move yourself
              </Link>
              .
            </EmptyState>
          ) : !view ? (
            <MoveGrid rows={rows} />
          ) : (
            <ul className="divide-y divide-line border border-line rounded-lg bg-panel">
              {rows.map((move) => {
                const moveAliasList = aliasRows.filter((a) => a.moveId === move.id).map((a) => a.name);
                const moveTagList = tagRows.filter((t) => t.moveId === move.id);
                const videoCount = move.examples;
                return (
                  <li key={move.id} className="px-4 sm:px-5 py-4">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <Link
                        href={`/moves/${move.slug}`}
                        className="font-display text-lg font-bold text-denim hover:underline"
                      >
                        {move.name}
                      </Link>
                      <DifficultyBadge difficulty={move.difficulty} />
                      <span className="font-mono text-xs text-muted">
                        {videoCount} video{videoCount === 1 ? "" : "s"}
                      </span>
                      <span className="text-xs text-muted font-display ml-auto">
                        edited {timeAgo(move.updatedAt)}
                      </span>
                    </div>
                    {moveAliasList.length > 0 ? (
                      <p className="text-sm text-muted font-display mt-0.5">
                        a.k.a. {moveAliasList.join(" · ")}
                      </p>
                    ) : null}
                    {moveTagList.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {moveTagList.map((t) => (
                          <TagChip key={t.slug} slug={t.slug} name={t.name} />
                        ))}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="hidden md:block [&_nav]:justify-center">
            <Pagination page={page} totalPages={totalPages} basePath="/moves" params={filters} />
          </div>
          {page + more <= totalPages && (
            <Link
              scroll={false}
              className="block mt-6 rounded-lg border py-3 text-center font-semibold md:hidden"
              href={filterQuery({ page: String(page), more: String(more + 1) })}
            >
              Load more moves
            </Link>
          )}
        </section>
      </div>
      {allTags.length > 0 ? (
        <div className="mt-8">
          <h2 className="font-display text-xs uppercase tracking-widest text-muted font-bold mb-3">
            Browse by tag
          </h2>
          <div className="flex flex-wrap gap-2">
            {allTags.map((t) => (
              <TagChip key={t.id} slug={t.slug} name={t.name} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
