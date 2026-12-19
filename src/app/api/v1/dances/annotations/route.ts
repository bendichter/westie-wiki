import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { videos } from "@/db/schema";
import { byYoutubeId, storeClip } from "@/lib/dance-store";
import { findMoveByName } from "@/lib/data/moves";
import { charge, field, ImportError, object, write, youtubeId } from "@/lib/import-request";

function seconds(n: unknown, index: number) {
  if (typeof n !== "number" || n < 0 || n >= 86400 || !Number.isInteger(n * 10)) {
    throw new ImportError("Expected seconds to tenths at index " + index);
  }
  return n;
}

export function POST(request: Request) {
  return write(request, (data, userId) => {
    const body = object(data, ["youtubeId", "annotations"]);
    const id = youtubeId(body.youtubeId);
    const rows = body.annotations;
    if (!Array.isArray(rows) || !rows.length || rows.length > 50) {
      throw new ImportError("Expected 1–50 annotations.");
    }
    const entries = rows.map((row, index) => {
      const a = object(row, ["status", "moveName", "startSec", "endSec", "note"]);
      if (a.status !== "approved") throw new ImportError("Approval required at index " + index);
      const startSec = seconds(a.startSec, index);
      const endSec = seconds(a.endSec, index);
      if (endSec <= startSec) throw new ImportError("Invalid time range at index " + index);
      return { startSec, endSec, moveName: field(a.moveName, "moveName", 150, true), note: field(a.note, "note", 500) };
    });
    // The request already consumed the first write.
    for (let i = 1; i < entries.length; i++) charge(userId);
    const result = db.transaction(() => {
      const dance = byYoutubeId(id);
      if (!dance) throw new ImportError("Dance not found.", 404);
      const annotations = entries.map(({ moveName, startSec, endSec, note }, index) => {
        const move = findMoveByName(moveName);
        if (!move) throw new ImportError("Unknown or ambiguous move at index " + index, 422);
        const existing = db.select().from(videos).where(and(
          eq(videos.danceId, dance.id), eq(videos.moveId, move.id),
          eq(videos.startSec, startSec), eq(videos.endSec, endSec),
        )).get();
        const clip = existing ?? storeClip({
          dance, move, startSec, endSec, userId, note, variantId: null, handholdId: null,
        });
        return { id: clip.id, created: !existing, moveSlug: move.slug, startSec, endSec };
      });
      return { danceSlug: dance.slug, annotations };
    }, { behavior: "immediate" });
    const created = result.annotations.filter(a => a.created);
    if (created.length) {
      revalidatePath("/dances/" + result.danceSlug);
      for (const slug of new Set(created.map(a => a.moveSlug))) revalidatePath("/moves/" + slug);
    }
    return Response.json(result, { status: created.length ? 201 : 200 });
  });
}
