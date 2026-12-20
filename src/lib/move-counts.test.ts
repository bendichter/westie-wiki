import { expect, test } from "vitest";
import { moveTagsWithCounts, splitMoveTags } from "./move-counts";

test("existing count tags populate the count field separately from descriptive tags", () => {
  const { counts, otherTags } = splitMoveTags(["6-count", "whip family", "8 count", "6-count push"]);
  expect(counts).toEqual(["6", "8"]);
  expect(otherTags).toEqual(["whip family", "6-count push"]);
  expect(moveTagsWithCounts(otherTags, "")).toEqual(otherTags);
});

test("changing counts replaces conflicting count tags and keeps other tags", () => {
  expect(moveTagsWithCounts(["6-count", "turn"], "8, 10, 8")).toEqual(["8-count", "10-count", "turn"]);
  expect(moveTagsWithCounts(["6-count"], "")).toEqual(["6-count"]);
});

test("counts must be positive whole numbers", () => {
  for (const bad of ["0", "-2", "1.5", "6,", "four", "6, 0"]) {
    expect(moveTagsWithCounts([], bad)).toBeNull();
  }
});
