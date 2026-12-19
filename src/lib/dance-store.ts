import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  danceDancers, dancers, dances, danceSongs, events, videoDancers, videos,
  type Dance, type Move, type VideoRole,
} from "@/db/schema";
import { slugify, uniqueSlug } from "@/lib/slug";

export function findOrCreateDancer(name: string): number {
  const trimmed = name.trim();
  const slug = slugify(trimmed);
  const existing = db.select().from(dancers).where(eq(dancers.slug, slug)).get();
  if (existing) return existing.id;
  const finalSlug = uniqueSlug(
    slug,
    (c) => !!db.select({ id: dancers.id }).from(dancers).where(eq(dancers.slug, c)).get()
  );
  return db.insert(dancers).values({ slug: finalSlug, name: trimmed }).returning().get().id;
}

export function findOrCreateEvent(name: string, year: number | null): number {
  const trimmed = name.trim();
  const slug = slugify(year ? `${trimmed} ${year}` : trimmed);
  const existing = db.select().from(events).where(eq(events.slug, slug)).get();
  if (existing) return existing.id;
  return db.insert(events).values({ slug, name: trimmed, year }).returning().get().id;
}

export function replaceSongs(danceId: number, rows: { song: string; artist: string }[]) {
  db.delete(danceSongs).where(eq(danceSongs.danceId, danceId)).run();
  rows.forEach((row, position) => {
    db.insert(danceSongs).values({ danceId, position, song: row.song, artist: row.artist }).run();
  });
}

export function byYoutubeId(id: string) {
  return db.select().from(dances).where(eq(dances.youtubeId, id)).get();
}

export function storeDance(input: {
  userId: number;
  youtubeId: string;
  title: string | null;
  labeledDancers: { name: string; role: VideoRole | null }[];
  eventName: string;
  eventYear: number | null;
  competition: string;
  placement: string;
  note: string;
  songs: { song: string; artist: string }[];
}) {
  // Serialize the second lookup with the insert, after the async YouTube request.
  return db.transaction(() => {
    const existing = byYoutubeId(input.youtubeId);
    if (existing) return { dance: existing, created: false };
    const { userId, youtubeId, title, labeledDancers, eventName, eventYear,
      competition, placement, note, songs } = input;
    // slug from dancers + event when available, else title, else the video id
    const slugBase =
      labeledDancers.length > 0
        ? `${labeledDancers.map((d) => d.name).join(" ")}${eventName ? ` ${eventName}` : ""}${eventYear ? ` ${eventYear}` : ""}`
        : (title ?? youtubeId);
    const slug = uniqueSlug(
      slugify(slugBase),
      (c) => !!db.select({ id: dances.id }).from(dances).where(eq(dances.slug, c)).get()
    );

    const dance = db
      .insert(dances)
      .values({
        slug,
        youtubeId,
        title,
        note: note || null,
        competition: competition || null,
        placement: placement || null,
        eventId: eventName ? findOrCreateEvent(eventName, eventYear) : null,
        addedBy: userId,
        createdAt: Date.now(),
      })
      .returning()
      .get();

    const seen = new Set<number>();
    for (const d of labeledDancers) {
      const dancerId = findOrCreateDancer(d.name);
      if (seen.has(dancerId)) continue;
      seen.add(dancerId);
      db.insert(danceDancers).values({ danceId: dance.id, dancerId, role: d.role }).run();
    }

    replaceSongs(dance.id, songs);

    return { dance, created: true };
  }, { behavior: "immediate" });
}

export function storeClip({ dance, move, userId, startSec, endSec, note, variantId, handholdId }: {
  dance: Dance;
  move: Move;
  userId: number;
  startSec: number;
  endSec: number | null;
  note: string;
  variantId: number | null;
  handholdId: number | null;
}) {
  const video = db
    .insert(videos)
    .values({
      moveId: move.id,
      youtubeId: dance.youtubeId,
      startSec,
      endSec,
      title: dance.title,
      note: note || null,
      variantId,
      handholdId,
      eventId: dance.eventId,
      danceId: dance.id,
      addedBy: userId,
      createdAt: Date.now(),
    })
    .returning()
    .get();

  // inherit the dance's dancer labels
  const labels = db.select().from(danceDancers).where(eq(danceDancers.danceId, dance.id)).all();
  for (const label of labels) {
    db.insert(videoDancers)
      .values({ videoId: video.id, dancerId: label.dancerId, role: label.role })
      .onConflictDoNothing()
      .run();
  }

  return video;
}
