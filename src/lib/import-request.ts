import "server-only";
import { checkWriteRateLimit, isVerified, WRITE_RATE_LIMIT_ERROR } from "@/lib/auth";
import { importUser } from "@/lib/import-token";

export class ImportError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

export function object(value: unknown, keys: string[]) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ImportError("Expected an object.");
  const invalid = Object.keys(value).find(k => !keys.includes(k));
  if (invalid !== undefined) throw new ImportError("Unexpected field: " + invalid);
  return value as Record<string, unknown>;
}

export function field(value: unknown, name: string, limit: number, required = false) {
  if (value === undefined && !required) return "";
  if (typeof value !== "string" || value.length > limit || (required && !value.trim())) {
    throw new ImportError("Invalid " + name);
  }
  return value.trim();
}

export function youtubeId(value: unknown) {
  if (typeof value !== "string" || !/^[a-zA-Z0-9_-]{11}$/.test(value)) throw new ImportError("Invalid youtubeId.");
  return value;
}

export function charge(userId: number) {
  if (!checkWriteRateLimit(userId)) throw new ImportError(WRITE_RATE_LIMIT_ERROR, 429);
}

async function readBody(req: Request) {
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ImportError("Expected application/json.", 415);
  }
  const reader = req.body?.getReader();
  if (!reader) throw new ImportError("Missing body.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 65536) {
      await reader.cancel();
      throw new ImportError("Maximum body size is 64 KiB.", 413);
    }
    chunks.push(value);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString()) as unknown; }
  catch { throw new ImportError("Invalid JSON."); }
}

export async function handle(fn: () => Response | Promise<Response>) {
  try { return await fn(); }
  catch (e) {
    if (e instanceof ImportError) return Response.json({ error: e.message }, { status: e.status });
    console.error("Dance import failed", e instanceof Error ? e.name : "unknown");
    return Response.json({ error: "Internal error." }, { status: 500 });
  }
}

export function write(req: Request, fn: (data: unknown, userId: number) => Response | Promise<Response>) {
  return handle(async () => {
    const user = importUser(req);
    if (!user) return Response.json({ error: "Valid import token required." }, {
      status: 401, headers: { "WWW-Authenticate": "Bearer" },
    });
    if (!isVerified(user)) throw new ImportError("Verify your email before importing.", 403);
    charge(user.id);
    return fn(await readBody(req), user.id);
  });
}
