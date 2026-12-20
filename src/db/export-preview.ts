// Run inside the production machine. Only the filtered database is written to /tmp.
import Database from "better-sqlite3";
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { previewDatabase } from "./preview";

const source = new Database("/data/wcs-wiki.db", { readonly: true });
try {
  const data = gzipSync(previewDatabase(source, "/app/drizzle")).toString("base64");
  writeFileSync(process.argv[2], data, { flag: "wx", mode: 0o600 });
  console.log(data.length);
} finally {
  source.close();
}
