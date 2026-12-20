import { expect, test } from "vitest";
import { countCues } from "./count-cues";

test("practice reads count cues and strips wiki link syntax", () => {
  expect(countCues("- **1–2**: walk\n- **5&6**: [[Anchor Step|anchor]]")).toEqual([
    { from: 1, to: 2, label: "1–2", text: "walk" },
    { from: 5, to: 6, label: "5&6", text: "anchor" },
  ]);
  expect(countCues("A six-count move.\n- **5–2**: invalid")).toEqual([]);
});
