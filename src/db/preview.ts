import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

// Only these public fields may leave production. Never clone the source file:
// even deleted rows can survive in SQLite's free pages.
const activeMove = "move_id IN (SELECT id FROM moves WHERE deleted = 0)";
const content = [
  ["handholds", "id,name,note,position"],
  ["moves", "id,slug,name,description,difficulty,default_handhold_id,created_at,updated_at", "deleted = 0", "created_by"],
  ["move_aliases", "id,move_id,name", activeMove],
  ["move_variants", "id,move_id,name,note,created_at", activeMove],
  ["move_resources", "id,move_id,url,title,created_at", activeMove, "added_by"],
  ["tags", "id,slug,name"],
  ["move_tags", "move_id,tag_id", activeMove],
  ["move_relations", "id,from_move_id,to_move_id,kind", `from_${activeMove} AND to_${activeMove}`],
  ["events", "id,slug,name,year"],
  ["dancers", "id,slug,name"],
  ["dances", "id,slug,youtube_id,title,note,competition,placement,event_id,created_at", "1", "added_by"],
  ["dance_songs", "id,dance_id,position,song,artist"],
  ["dance_dancers", "dance_id,dancer_id,role"],
  ["videos", "id,move_id,youtube_id,start_sec,end_sec,title,note,event_id,variant_id,handhold_id,dance_id,portrait,created_at", activeMove, "added_by"],
  ["video_dancers", "video_id,dancer_id,role", `video_id IN (SELECT id FROM videos WHERE ${activeMove})`],
  ["curricula", "id,slug,title,description,created_at,updated_at", "deleted = 0", "created_by"],
  ["curriculum_items", "id,curriculum_id,position,move_id,notes,key_video_ids",
    `${activeMove} AND curriculum_id IN (SELECT id FROM curricula WHERE deleted = 0)`],
  ["sponsors", "id,name,url,tagline,position,created_at", "active = 1"],
] as const;

export function previewDatabase(source: Database.Database, migrationsFolder: string) {
  const dest = new Database(":memory:");
  try {
    migrate(drizzle(dest), { migrationsFolder });
    // Migrations insert default handholds. Preserve the live IDs instead.
    dest.exec(`DELETE FROM handholds;
      INSERT INTO users (id,email,username,password_hash,created_at)
      VALUES (1,'preview@example.invalid','preview','disabled',0)`);

    source.transaction(() => {
      for (const [table, fields, where = "1", author] of content) {
        const columns = author ? fields + "," + author : fields;
        const values = fields.split(",").map(() => "?").join(",") + (author ? ",1" : "");
        const insert = dest.prepare(`INSERT INTO ${table} (${columns}) VALUES (${values})`);
        const rows = source.prepare(`SELECT ${fields} FROM ${table} WHERE ${where}`).raw();
        for (const row of rows.iterate()) insert.run(row);
      }
    })();
    if (dest.prepare("PRAGMA foreign_key_check").get()) throw new Error("Broken preview references");
    return dest.serialize();
  } finally {
    dest.close();
  }
}
