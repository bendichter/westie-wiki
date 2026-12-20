import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

test("article backfill preserves community edits and appends one complete revision", () => {
  const db = new Database(":memory:");
  migrate(drizzle(db), { migrationsFolder: "./drizzle" });
  db.exec(`
    INSERT INTO users (id,email,username,password_hash,created_at)
      VALUES (1,'archivist@westiewiki.example','archivist','disabled',0);
    INSERT INTO moves (id,slug,name,description,created_by,created_at,updated_at,deleted)
      VALUES (1,'split','Split','',1,0,0,0),
             (2,'ride','Ride','New community edit',1,0,0,0),
             (3,'dip','Dip','',1,0,0,1),
             (4,'jordan-whip','Renamed','',1,0,0,0);
    INSERT INTO move_revisions (move_id,revision_no,name,description,editor_id,created_at)
      VALUES (1,3,'Split','',1,0);
    INSERT INTO move_aliases (move_id,name) VALUES (1,'Splits');
    INSERT INTO tags (id,slug,name) VALUES (1,'shape','Shape');
    INSERT INTO move_tags (move_id,tag_id) VALUES (1,1);
  `);
  const sql = readFileSync("drizzle/0023_move_descriptions.sql", "utf8");
  db.exec(sql);
  db.exec(sql);
  expect(db.prepare("SELECT description,updated_at FROM moves WHERE id > 1 ORDER BY id").all()).toEqual([
    { description: "New community edit", updated_at: 0 },
    { description: "", updated_at: 0 },
    { description: "", updated_at: 0 },
  ]);
  expect(db.prepare("SELECT count(*) FROM move_revisions").pluck().get()).toBe(2);
  expect(db.prepare(`
    SELECT r.description, r.aliases, r.tags, r.editor_id FROM move_revisions r
    JOIN moves m ON m.id = r.move_id AND m.description = r.description AND m.updated_at = r.created_at
    WHERE m.id = 1 AND r.revision_no = 4
  `).get()).toEqual({
    description: expect.stringContaining("A split"),
    aliases: '["Splits"]',
    tags: '["Shape"]',
    editor_id: 1,
  });
  db.close();
});
