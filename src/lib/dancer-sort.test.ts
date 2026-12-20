import { expect, test } from "vitest";
import { compareDancers } from "./dancer-sort";

const dancers = [
  { id: 1, name: "Zoe Baker", danceCount: 4, clipCount: 8 },
  { id: 2, name: "Ada Cruz", danceCount: 1, clipCount: 9 },
  { id: 3, name: "Éva Mae Adams", danceCount: 3, clipCount: 8 },
  { id: 4, name: "Sam", danceCount: 0, clipCount: 0 },
];

test("name sorts handle accents, middle names and single names", () => {
  expect([...dancers].sort(compareDancers("first")).map(d => d.id)).toEqual([2, 3, 4, 1]);
  expect([...dancers].sort(compareDancers("last")).map(d => d.id)).toEqual([3, 1, 2, 4]);
});

test("count sorts put larger totals first and break ties by name", () => {
  expect([...dancers].sort(compareDancers("dances")).map(d => d.id)).toEqual([1, 3, 2, 4]);
  expect([...dancers].sort(compareDancers("annotations")).map(d => d.id)).toEqual([2, 3, 1, 4]);
});
