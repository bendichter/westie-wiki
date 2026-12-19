"use server";

import { revalidatePath } from "next/cache";
import { checkWriteRateLimit, isVerified, requireUser, WRITE_RATE_LIMIT_ERROR } from "@/lib/auth";
import { issueImportToken, revokeImportToken } from "@/lib/import-token";

export async function manageToken(_previous: string, form: FormData): Promise<string> {
  const user = await requireUser();
  const intent = form.get("intent");
  let result: string;
  if (intent === "revoke") {
    revokeImportToken(user.id);
    result = "Token revoked.";
  } else {
    if (intent !== "issue" || !isVerified(user)) return "Verify your email to create an import token.";
    if (!checkWriteRateLimit(user.id)) return WRITE_RATE_LIMIT_ERROR;
    result = issueImportToken(user.id).token;
  }
  revalidatePath("/profile");
  return result;
}
