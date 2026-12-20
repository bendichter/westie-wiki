import { slugify } from "./slug";

// Count tags remain the source of truth for filtering and revision restores.
export function splitMoveTags(tags: string[]) {
  const counts: string[] = [];
  const otherTags: string[] = [];
  for (const tag of tags) {
    const match = /^([1-9]\d*)-count$/.exec(slugify(tag));
    if (match) counts.push(match[1]);
    else otherTags.push(tag);
  }
  return { counts, otherTags };
}

export function moveTagsWithCounts(tags: string[], raw: string): string[] | null {
  if (!raw.trim()) return tags;
  const counts = raw.split(",").map(value => value.trim());
  if (counts.some(value => !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value)))) {
    return null;
  }
  const { otherTags } = splitMoveTags(tags);
  return [...new Set(counts.map(value => `${value}-count`)), ...otherTags];
}
