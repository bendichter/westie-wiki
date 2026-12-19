"use client";

import { useActionState } from "react";
import { manageToken } from "@/lib/actions/import-token";

export function ImportToken({ activeUntil }: { activeUntil: string | null }) {
  const [result, action, pending] = useActionState(manageToken, "");
  return (
    <details className="mb-10">
      <summary className="cursor-pointer font-bold">Dance import API</summary>
      <p className="my-3 text-sm">
        Anyone with this token can add dances and annotations as you for 90 days.
        Creating a new token immediately replaces the previous one.
      </p>
      {activeUntil && <p className="text-sm">Current token expires {activeUntil}.</p>}
      <form action={action} className="my-3 flex gap-5">
        <button disabled={pending} className="text-denim underline" name="intent" value="issue">
          {activeUntil ? "Replace token" : "Create token"}
        </button>
        {activeUntil && <button disabled={pending} className="underline" name="intent" value="revoke">
          Revoke token
        </button>}
      </form>
      <div role="status" className="text-sm">
        {result.startsWith("ww_") ? (
          <><p>Copy this private token now. It is shown only once.</p>
          <code className="select-all break-all">{result}</code></>
        ) : result}
      </div>
    </details>
  );
}
