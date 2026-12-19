import { beforeAll, describe, expect, it, vi } from "vitest";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

vi.hoisted(() => { process.env.DATABASE_PATH = ":memory:"; });
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/youtube", () => ({ fetchYoutubeTitle: async () => "Champions Jack & Jill" }));

import { db } from "@/db";
import { users, moves, videoDancers, videos, importTokens } from "@/db/schema";
import { issueImportToken, revokeImportToken } from "../import-token";
import { GET, POST } from "@/app/api/v1/dances/route";
import { POST as annotate } from "@/app/api/v1/dances/annotations/route";

const youtubeId = "mJXElZDDDyY";
const base = "https://example.org/api/v1/dances";
const dance = {
  youtubeId, competition: "Champions Jack & Jill", eventName: "Bavarian Open", eventYear: 2025,
  dancers: [{ name: "Ben Morris", role: "leader" }, { name: "Cameo McHenry", role: "follower" }],
};
const spin = { status: "approved", moveName: "One Footed Spin", startSec: 148, endSec: 154 };
let userId: number;
let token: string;
function post(body: unknown, key = token) {
  return new Request(base, {
    method: "POST", body: JSON.stringify(body),
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
  });
}
function lookup() { return GET(new Request(base + "?youtubeId=" + youtubeId)); }

beforeAll(() => {
  migrate(db, { migrationsFolder: "./drizzle" });
  const now = Date.now();
  userId = db.insert(users).values({
    username: "tester", email: "test@example.org", passwordHash: "unused",
    createdAt: now, emailVerifiedAt: now,
  }).returning().get().id;
  db.insert(moves).values({
    name: spin.moveName, slug: "one-footed-spin", createdAt: now, updatedAt: now, createdBy: userId,
  }).run();
  token = issueImportToken(userId).token;
});

describe("Dance import", () => {
  it("checks verification, replacement, revocation, expiration and account blocks", async () => {
    const old = token;
    token = issueImportToken(userId).token;
    expect((await POST(post(dance, old))).status).toBe(401);
    revokeImportToken(userId);
    expect((await POST(post(dance))).status).toBe(401);
    token = issueImportToken(userId).token;
    db.update(importTokens).set({ expiresAt: 1 }).run();
    expect((await POST(post(dance))).status).toBe(401);
    token = issueImportToken(userId).token;
    db.update(users).set({ blockedAt: 1 }).run();
    expect((await POST(post(dance))).status).toBe(401);
    db.update(users).set({ blockedAt: null, emailVerifiedAt: null }).run();
    expect((await POST(post(dance))).status).toBe(403);
    db.update(users).set({ emailVerifiedAt: 1 }).run();
  });

  it("rejects malformed input", async () => {
    expect((await POST(post({ youtubeId: "bad" }))).status).toBe(400);
    expect((await POST(post({ ...dance, note: "x".repeat(66000) }))).status).toBe(413);
    expect((await annotate(post({ youtubeId, annotations: [spin] }))).status).toBe(404);
  });

  it("imports the reviewed spin once and preserves event and roles on retries", async () => {
    expect((await lookup()).status).toBe(404);
    const results = await Promise.all([POST(post(dance)), POST(post(dance))]);
    expect(results.map(r => r.status).sort()).toEqual([200, 201]);
    const payload = { youtubeId, annotations: [spin, spin] };
    const res = await annotate(post(payload));
    expect(res.status).toBe(201);
    expect((await res.json()).annotations).toMatchObject([{ created: true }, { created: false }]);
    expect((await annotate(post(payload))).status).toBe(200);
    expect((await (await lookup()).json()).annotations).toMatchObject([
      { startSec: 148, endSec: 154, moveName: spin.moveName },
    ]);
    expect(db.select().from(videos).get()?.eventId).toBeTruthy();
    expect(db.select().from(videoDancers).all().map(d => d.role).sort()).toEqual(["follower", "leader"]);
  });

  it("rejects mixed approvals and rolls back a partial batch on unknown moves", async () => {
    const fresh = { ...spin, startSec: 130.5 };
    for (const status of ["pending", "rejected", undefined]) {
      expect((await annotate(post({ youtubeId, annotations: [fresh, { ...spin, status }] }))).status).toBe(400);
    }
    expect((await annotate(post({ youtubeId, annotations: [fresh, { ...spin, moveName: "??" }] }))).status).toBe(422);
    expect((await annotate(post({ youtubeId, annotations: [{ ...spin, endSec: 147 }] }))).status).toBe(400);
    expect(db.select().from(videos).all()).toHaveLength(1);
  });
});
