import { expect, test } from "vitest";
import { posterPath, selectPreviews } from "./move-poster";

const clip = { moveId: 1, youtubeId: "abcdefghijk", startSec: 46.4, endSec: 50.2 };
const other = { ...clip, youtubeId: "12345678901" };

test("poster keys include precise boundaries and require a bounded clip", () => {
  expect(posterPath(clip)).toBe("/move-posters/abcdefghijk-46.4-50.2.jpg");
  expect(posterPath({ ...clip, endSec: null })).toBeNull();
  expect(posterPath({ ...clip, endSec: 46 })).toBeNull();
  expect(posterPath({ ...clip, youtubeId: "../bad-path" })).toBeNull();
});

test("a custom frame selects its corresponding clip", () => {
  const previews = selectPreviews([1], [clip, other], p => p === posterPath(other));
  expect(previews.get(1)).toEqual({ clip: other, poster: posterPath(other) });
});

test("prefer timed clips, vary equal thumbnails and leave article-only moves empty", () => {
  const previews = selectPreviews([1, 2, 3], [
    { ...other, endSec: null }, clip, { ...clip, moveId: 2 }, { ...other, moveId: 2 },
  ], () => false);
  expect(previews.get(1)?.clip).toEqual(clip);
  expect(previews.get(2)?.clip.youtubeId).toBe(other.youtubeId);
  expect(previews.has(3)).toBe(false);
});

test("choose the mapped dance over an unrelated stand-alone example", () => {
  const mapped = { ...other, danceSlug: "swing-fling", id: 218 };
  expect(selectPreviews([1], [clip, mapped], () => false).get(1)?.clip).toEqual(mapped);
});
