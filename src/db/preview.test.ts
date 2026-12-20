import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { expect, test } from "vitest";
import { previewDatabase } from "./preview";

test("preview keeps public dance annotations without production identities or deleted content", () => {
  const source = new Database(":memory:");
  migrate(drizzle(source), { migrationsFolder: "./drizzle" });
  source.exec(`
    INSERT INTO users (id,email,username,password_hash,created_at)
      VALUES (9,'private@example.org','private-name','private-hash',0);
    INSERT INTO sessions VALUES ('private-session',9,1234);
    INSERT INTO import_tokens VALUES (9,'private-token',1234);
    INSERT INTO moves (id,slug,name,created_by,created_at,updated_at,deleted)
      VALUES (2,'whip','Whip',9,0,0,0),(3,'private-slug','private-title',9,0,0,1);
    INSERT INTO move_aliases (move_id,name) VALUES (3,'private-alias');
    INSERT INTO move_relations (from_move_id,to_move_id,kind) VALUES (2,3,'related');
    INSERT INTO dances (id,slug,youtube_id,added_by,created_at) VALUES (7,'dance','abcdefghijk',9,0);
    INSERT INTO videos (move_id,youtube_id,dance_id,start_sec,added_by,created_at)
      VALUES (2,'abcdefghijk',7,42,9,0),(3,'private-clip',7,60,9,0);
    INSERT INTO comments (move_id,user_id,body,created_at) VALUES (2,9,'private-comment',0);
  `);
  source.pragma("query_only = ON");
  const data = previewDatabase(source, "./drizzle");
  expect(data.includes("private")).toBe(false);
  const preview = new Database(data);
  expect(preview.prepare("SELECT name,created_by FROM moves").all()).toEqual([{ name: "Whip", created_by: 1 }]);
  expect(preview.prepare("SELECT dance_id,start_sec FROM videos").all()).toEqual([{ dance_id: 7, start_sec: 42 }]);
  expect(preview.prepare("SELECT * FROM move_relations").all()).toEqual([]);
  expect(preview.pragma("foreign_key_check")).toEqual([]);
  preview.exec("UPDATE moves SET name='Preview edit'");
  expect(source.prepare("SELECT name FROM moves WHERE id=2").pluck().get()).toBe("Whip");
  preview.close();
  source.close();
});
