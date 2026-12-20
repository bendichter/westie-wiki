/**
 * From an authorized local original matching the YouTube timeline:
 * npx tsx scripts/move-posters.ts VIDEO_ID /path/to/original.mp4
 * Run against the target catalog (DATABASE_PATH) before building the app.
 * Review and include public/move-posters/*.jpg with the deployment.
 * Existing images are retained so editors can substitute a clearer still.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync, rmSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { eq } from "drizzle-orm";
import { db } from "../src/db";
import { videos } from "../src/db/schema";
import { posterPath } from "../src/lib/move-poster";

const [id, source] = process.argv.slice(2);
if (!/^[\w-]{11}$/.test(id ?? "") || !source || !statSync(source).isFile()) {
  throw new Error("Expected a YouTube ID and a local source video path.");
}

const clips = db.select().from(videos).where(eq(videos.youtubeId, id)).all();
mkdirSync("public/move-posters", { recursive: true });
let created = 0;
for (const clip of clips) {
  const path = posterPath(clip);
  if (!path || clip.endSec == null) continue;
  const output = "public" + path;
  if (existsSync(output)) continue;
  const temp = output + "." + process.pid + ".tmp.jpg";
  const midpoint = (clip.startSec + clip.endSec) / 2;
  try {
    execFileSync("ffmpeg", [
      "-nostdin",
      "-v",
      "error",
      "-ss",
      String(midpoint),
      "-i",
      resolve(source),
      "-frames:v",
      "1",
      "-vf",
      "scale=800:450:force_original_aspect_ratio=decrease,pad=800:450:(ow-iw)/2:(oh-ih)/2",
      "-q:v",
      "3",
      temp,
    ]);
    if (!existsSync(temp) || !statSync(temp).size) throw new Error(`No frame at ${midpoint}s`);
    renameSync(temp, output);
    created++;
  } finally {
    rmSync(temp, { force: true });
  }
}
console.log(`Matched ${clips.length} clips. Created ${created} new posters.`);
