"use client";

import { splitMoveTags } from "@/lib/move-counts";
import { useActionState } from "react";
import { createMove, updateMove, type MoveFormState } from "@/lib/actions/moves";
import {
  FieldHint,
  FormError,
  Input,
  Label,
  PrimaryButton,
  Select,
  Textarea,
} from "./ui";

type MoveFormProps = {
  mode: "create" | "edit";
  /** Prefill for the name field in create mode (e.g. from the annotator's ?name= link). */
  initialName?: string;
  initial?: {
    moveId: number;
    baseRevision: number;
    name: string;
    description: string;
    aliases: string[];
    tags: string[];
    difficulty: string | null;
  };
};

export function MoveForm({ mode, initialName, initial }: MoveFormProps) {
  const { counts, otherTags } = splitMoveTags(initial?.tags ?? []);
  const action = mode === "create" ? createMove : updateMove;
  const [state, formAction, pending] = useActionState<MoveFormState, FormData>(action, {
    error: null,
  });

  return (
    <form action={formAction} className="space-y-5">
      <FormError error={state.error} />
      {mode === "edit" && initial ? (
        <>
          <input type="hidden" name="moveId" value={initial.moveId} />
          <input type="hidden" name="baseRevision" value={initial.baseRevision} />
        </>
      ) : null}

      <div className="grid grid-cols-2 sm:grid-cols-[1fr_160px_170px] gap-4">
        <div className="col-span-2 sm:col-span-1">
          <Label htmlFor="name">Move name</Label>
          <Input id="name" name="name" required minLength={2} maxLength={80} defaultValue={initial?.name ?? initialName} />
          <FieldHint>The name most dancers would recognize. Add other names below.</FieldHint>
        </div>
        <div>
          <Label htmlFor="difficulty">Difficulty</Label>
          <Select id="difficulty" name="difficulty" defaultValue={initial?.difficulty ?? ""}>
            <option value="">Not set</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="counts">Number of counts</Label>
          <Input
            id="counts"
            name="counts"
            placeholder="e.g. 6"
            defaultValue={counts.join(", ")}
            pattern={String.raw`\s*[1-9]\d*(\s*,\s*[1-9]\d*)*\s*`}
            title="Enter positive whole numbers separated by commas"
            aria-describedby="counts-hint"
          />
          <p id="counts-hint" className="mt-1 text-[13px] text-muted font-display">
            For multiple counts, use commas.
          </p>
        </div>
      </div>

      <div>
        <Label htmlFor="aliases">Alternative names</Label>
        <Input
          id="aliases"
          name="aliases"
          placeholder="e.g. Push Break, 6-count push"
          defaultValue={initial?.aliases.join(", ")}
        />
        <FieldHint>Comma-separated. Names collide across scenes — list them all.</FieldHint>
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          rows={14}
          defaultValue={initial?.description}
          placeholder={
            "Describe the move as danced: counts, footwork, connection, common styling.\n\nMarkdown is supported — use ## headings, **bold**, and lists."
          }
        />
        <FieldHint>
          Markdown supported, including citations: write{" "}
          <code>claim[^1]</code> in the text and <code>[^1]: source</code> on its own line at the
          bottom. Link other moves inline with <code>[[Sugar Push]]</code> or{" "}
          <code>[[Sugar Push|sugar pushes]]</code>. Describe, don&apos;t prescribe — and write
          roles, not genders. See the{" "}
          <a href="/guidelines" target="_blank" className="text-denim underline">
            contribution guidelines
          </a>
          .
        </FieldHint>
      </div>

      <div>
        <Label htmlFor="tags">Tags</Label>
        <Input
          id="tags"
          name="tags"
          placeholder="e.g. whip family, spins & turns"
          defaultValue={otherTags.join(", ")}
        />
        <FieldHint>Comma-separated. New tags are created automatically.</FieldHint>
      </div>

      {mode === "edit" ? (
        <div>
          <Label htmlFor="editSummary">Edit summary</Label>
          <Input
            id="editSummary"
            name="editSummary"
            maxLength={200}
            placeholder="What did you change, and why?"
          />
          <FieldHint>Shown in the page history to help other editors.</FieldHint>
        </div>
      ) : null}

      <div className="pt-2">
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : mode === "create" ? "Create move" : "Save changes"}
        </PrimaryButton>
      </div>
    </form>
  );
}
