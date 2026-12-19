import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { importTokens, users } from "@/db/schema";

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function issueImportToken(userId: number) {
  const token = "ww_" + randomBytes(32).toString("hex");
  const expiresAt = Date.now() + 90 * 86400000;
  const values = { digest: digest(token), expiresAt };
  db.insert(importTokens).values({ userId, ...values })
    .onConflictDoUpdate({ target: importTokens.userId, set: values }).run();
  return { token, expiresAt };
}

export function revokeImportToken(userId: number) {
  db.delete(importTokens).where(eq(importTokens.userId, userId)).run();
}

export function importUser(request: Request) {
  const token = /^Bearer (ww_[a-f0-9]{64})$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return null;
  const row = db.select({ user: users, expiresAt: importTokens.expiresAt })
    .from(importTokens).innerJoin(users, eq(users.id, importTokens.userId))
    .where(eq(importTokens.digest, digest(token))).get();
  if (!row || row.expiresAt <= Date.now() || row.user.blockedAt != null) return null;
  return row.user;
}

export function activeTokenExpiry(userId: number) {
  const token = db.select({ expiresAt: importTokens.expiresAt }).from(importTokens)
    .where(eq(importTokens.userId, userId)).get();
  return token && token.expiresAt > Date.now() ? token.expiresAt : null;
}
