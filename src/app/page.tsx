import Link from "next/link";
import { asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { curricula, dancers, dances, events, moves, videos } from "@/db/schema";
import { MoveGrid } from "@/components/MoveGrid";
import { CatalogSearch } from "@/components/DirectoryControls";
import { TaglineBanner } from "@/components/TaglineBanner";
import { DanceCard } from "@/components/DanceCard";
import { FeaturedDance } from "@/components/FeaturedDance";
import { SponsorSlot } from "@/components/SponsorSlot";
import { ButtonLink, EmptyState } from "@/components/ui";
import { getDanceAnnotations, listDances } from "@/lib/data/dances";

export default function HomePage() {
  const stats = {
    moves: db.select({ n: count() }).from(moves).where(eq(moves.deleted, 0)).get()?.n ?? 0,
    // every registered dance, matching the count on /dances
    dances: db.select({ n: count() }).from(dances).get()?.n ?? 0,
    dancers: db.select({ n: count() }).from(dancers).get()?.n ?? 0,
    events: db.select({ n: count() }).from(events).get()?.n ?? 0,
    curricula: db.select({ n: count() }).from(curricula).where(eq(curricula.deleted, 0)).get()?.n ?? 0,
  };

  const allDances = listDances();
  // the concrete ask for new contributors: dances nobody has mapped yet
  const unmappedDances = allDances.filter((d) => d.annotationCount === 0);
  // the dances with the most moves marked show what a mapped dance looks like;
  // ties go to the one annotated most recently
  const rankedDances = allDances
    .filter((d) => d.annotationCount > 0)
    .sort(
      (a, b) => b.annotationCount - a.annotationCount || (b.lastAnnotatedAt ?? 0) - (a.lastAnnotatedAt ?? 0),
    );
  // the best-mapped one is shown in the hero
  const featured = rankedDances[0];
  const featuredMoves = featured
    ? getDanceAnnotations(featured.id).map((a) => ({
        id: a.id,
        startSec: a.startSec,
        name: a.move.name,
        endSec: a.endSec,
        slug: a.move.slug,
      }))
    : [];
  // and the cards show the next four, unless that would leave the row thin
  const mappedDances = rankedDances.length > 4 ? rankedDances.slice(1, 5) : rankedDances.slice(0, 4);

  const popular = db
    .select({
      id: moves.id,
      name: moves.name,
      slug: moves.slug,
      difficulty: moves.difficulty,
      examples: count(videos.id),
    })
    .from(moves)
    .innerJoin(videos, eq(videos.moveId, moves.id))
    .innerJoin(dances, eq(videos.danceId, dances.id))
    .where(eq(moves.deleted, 0))
    .groupBy(moves.id)
    .orderBy(desc(count(videos.id)), asc(moves.name))
    .limit(4)
    .all();

  return (
    <div className="font-display">
      <section className="text-center -mt-2 md:mt-1">
        <h1 className="font-bold tracking-tight leading-[1.12] text-[clamp(1.45rem,7.35vw,3.125rem)]">
          Learn West Coast Swing,{" "}
          <em className="block lg:inline font-body font-semibold text-amber">move by move.</em>
        </h1>
        <p className="hidden sm:block mt-3 text-ink-soft text-lg">
          Explore real performances, discover new patterns, and practice your favorite moves.
        </p>
        <div className="max-w-3xl mx-auto text-left mb-6 sm:mb-8">
          <CatalogSearch site />
        </div>
      </section>
      {featured && featuredMoves.length > 0 ? (
        <FeaturedDance
          key={featured.id}
          slug={featured.slug}
          youtubeId={featured.youtubeId}
          who={featured.dancers.map((d) => d.name).join(" & ") || featured.title || "Untitled dance"}
          eventLabel={
            featured.eventName
              ? `${featured.eventName}${featured.eventYear ? " " + featured.eventYear : ""}`
              : null
          }
          moves={featuredMoves}
        />
      ) : (
        <div className="flex gap-3 justify-center flex-wrap">
          <ButtonLink href="/dances">Watch dances</ButtonLink>
          <ButtonLink href="/moves" variant="secondary">
            Browse moves
          </ButtonLink>
        </div>
      )}
      {popular.length > 0 && (
        <section className="mt-8 sm:mt-11">
          <div className="flex justify-between gap-2 items-baseline mb-4">
            <h2 className="text-2xl sm:text-3xl font-bold">Popular moves</h2>
            <Link href="/moves" className="font-semibold text-sm sm:text-base text-amber hover:underline">
              Browse all<span className="hidden sm:inline"> moves</span> →
            </Link>
          </div>
          <MoveGrid rows={popular} home />
        </section>
      )}
      <section className="mt-10 flex items-center justify-between gap-4 flex-wrap bg-denim-deep rounded-lg px-6 py-5 text-white">
        <div>
          <h2 className="text-xl font-bold">New to West Coast Swing?</h2>
          <p className="text-sm text-white/90">Start with the basics and see how the moves fit together.</p>
        </div>
        <Link
          href={stats.curricula ? "/curricula" : "/moves?difficulty=beginner"}
          className="bg-white text-ink font-semibold text-base px-4 py-2 rounded-md hover:underline"
        >
          {stats.curricula ? "Start a learning path" : "Explore beginner moves"} →
        </Link>
      </section>
      <section className="mb-8">
        <div className="mt-12 slot-line" aria-hidden />
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2 font-mono text-sm text-muted">
          <Link href="/dances" className="group hover:text-denim hover:underline underline-offset-4">
            <strong className="text-ink group-hover:text-denim">{stats.dances}</strong> dances
          </Link>
          <Link href="/moves" className="group hover:text-denim hover:underline underline-offset-4">
            <strong className="text-ink group-hover:text-denim">{stats.moves}</strong> moves
          </Link>
          <Link href="/dancers" className="group hover:text-denim hover:underline underline-offset-4">
            <strong className="text-ink group-hover:text-denim">{stats.dancers}</strong> dancers
          </Link>
          <Link href="/events" className="group hover:text-denim hover:underline underline-offset-4">
            <strong className="text-ink group-hover:text-denim">{stats.events}</strong> events
          </Link>
          <Link href="/curricula" className="group hover:text-denim hover:underline underline-offset-4">
            <strong className="text-ink group-hover:text-denim">{stats.curricula}</strong> curricula
          </Link>
        </div>
      </section>

      <section className="grid gap-10 lg:grid-cols-[1fr_360px] mt-4">
        {/* the most thoroughly mapped dances */}
        <div>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-xl font-bold">Featured dances</h2>
            {mappedDances.length > 0 ? (
              <Link href="/dances?sort=annotations" className="font-display text-sm text-denim underline">
                See all dances
              </Link>
            ) : null}
          </div>
          {mappedDances.length === 0 ? (
            <EmptyState title="No annotated dances yet">
              Dances are full videos mapped move by move —{" "}
              <Link href="/dances/new" className="text-denim underline">
                add the first one
              </Link>
              .
            </EmptyState>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2">
              {mappedDances.map((dance, i) => (
                // phones get the top two, so the "Help map a dance" panel stays within reach
                <div key={dance.id} className={i < 2 ? "contents" : "hidden sm:contents"}>
                  <DanceCard dance={dance} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-8">
          {unmappedDances.length > 0 ? (
            <div className="rounded-lg border border-line bg-panel p-4">
              <h2 className="text-xl font-bold mb-1">Help map a dance</h2>
              <p className="font-display text-sm text-ink-soft mb-3">
                {unmappedDances.length} {unmappedDances.length === 1 ? "dance is" : "dances are"} waiting for
                someone to mark their moves. Play one, and each time a pattern starts, tap{" "}
                <span className="font-mono">now</span> and name it.
              </p>
              <ul className="space-y-1.5 mb-3">
                {unmappedDances.slice(0, 4).map((d) => (
                  <li key={d.id}>
                    <Link
                      href={`/dances/${d.slug}`}
                      className="font-display font-semibold text-denim hover:underline"
                    >
                      {d.dancers.length > 0
                        ? d.dancers.map((x) => x.name).join(" & ")
                        : (d.title ?? "Untitled dance")}
                    </Link>
                    {d.eventName ? (
                      <span className="font-display text-sm text-muted">
                        {" "}
                        · {d.eventName}
                        {d.eventYear ? ` ${d.eventYear}` : ""}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
              <Link href="/dances" className="font-display text-sm text-denim underline">
                Browse all dances
              </Link>
            </div>
          ) : null}
          <SponsorSlot />
        </div>
      </section>
      <TaglineBanner />
    </div>
  );
}
