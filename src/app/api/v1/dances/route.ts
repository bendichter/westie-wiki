import { revalidatePath } from "next/cache";
import type { Dance, VideoRole } from "@/db/schema";
import { getDanceAnnotations, getDanceDancers, getDanceEvent } from "@/lib/data/dances";
import { byYoutubeId, storeDance } from "@/lib/dance-store";
import { field, handle, ImportError, object, write, youtubeId } from "@/lib/import-request";
import { fetchYoutubeTitle } from "@/lib/youtube";

function describe(dance: Dance) {
  const { id, slug, youtubeId, title, competition, placement } = dance;
  return { id, slug, youtubeId, title, competition, placement, path: "/dances/" + slug };
}

export function GET(request: Request) {
  return handle(() => {
    const dance = byYoutubeId(youtubeId(new URL(request.url).searchParams.get("youtubeId")));
    if (!dance) throw new ImportError("Dance not found.", 404);
    const annotations = getDanceAnnotations(dance.id).map(({ id, move, startSec, endSec }) => ({
      id, moveName: move.name, startSec, endSec,
    }));
    return Response.json({
      dance: describe(dance), dancers: getDanceDancers(dance.id),
      event: getDanceEvent(dance.id) ?? null, annotations,
    });
  });
}

export function POST(request: Request) {
  return write(request, async (data, userId) => {
    const body = object(data, ["youtubeId", "dancers", "eventName", "eventYear", "competition", "placement", "note"]);
    const id = youtubeId(body.youtubeId);
    const rows = body.dancers ?? [];
    if (!Array.isArray(rows) || rows.length > 20) throw new ImportError("Expected up to 20 dancers.");
    const labeledDancers = rows.map(row => {
      const d = object(row, ["name", "role"]);
      const role = d.role ?? null;
      if (role !== null && role !== "leader" && role !== "follower") throw new ImportError("Invalid dancer role.");
      return { name: field(d.name, "name", 120, true), role: role as VideoRole | null };
    });
    const eventName = field(body.eventName, "eventName", 150);
    const eventYear = body.eventYear ?? null;
    if (eventYear !== null && (!eventName || typeof eventYear !== "number" ||
        !Number.isInteger(eventYear) || eventYear < 1000 || eventYear > 9999)) {
      throw new ImportError("Use a four-digit eventYear with eventName.");
    }
    const competition = field(body.competition, "competition", 80);
    const placement = field(body.placement, "placement", 40);
    const note = field(body.note, "note", 500);
    const existing = byYoutubeId(id);
    if (existing) return Response.json({ dance: describe(existing), created: false });
    const title = await fetchYoutubeTitle(id);
    const { dance, created } = storeDance({
      userId, youtubeId: id, title, eventName, eventYear, labeledDancers, competition, placement, note, songs: [],
    });
    if (created) revalidatePath("/dances");
    return Response.json({ dance: describe(dance), created }, { status: created ? 201 : 200 });
  });
}
