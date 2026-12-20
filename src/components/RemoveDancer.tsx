"use client";

import { useActionState, useState } from "react";
import { adminRemoveDancer } from "@/lib/actions/admin";
import { FormError, SecondaryButton } from "./ui";

export function RemoveDancer({ id, name, canRemove }: { id: number; name: string; canRemove: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [error, action, pending] = useActionState(adminRemoveDancer.bind(null, id), null);

  if (!canRemove && !error) return null;

  return (
    <section aria-label="Dancer administration" className="mt-8 border-t border-line pt-4 font-display text-sm">
      {error ? <FormError error={error} /> : !confirming ? (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="cursor-pointer rounded-md border border-danger/40 bg-panel px-4 py-2 font-semibold text-danger hover:bg-danger/10"
        >
          Remove dancer
        </button>
      ) : (
        <form action={action} className="space-y-3">
          <p>
            Permanently remove <strong>{name}</strong> from the dancer directory?
            This profile has no linked dances or clips. This cannot be undone.
          </p>
          <div className="flex flex-wrap gap-2">
            <SecondaryButton type="button" disabled={pending} onClick={() => setConfirming(false)}>
              Cancel
            </SecondaryButton>
            <button
              type="submit"
              disabled={pending}
              className="cursor-pointer rounded-md bg-danger px-4 py-2 font-semibold text-white disabled:opacity-50"
            >
              {pending ? "Removing…" : "Yes, remove dancer"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
