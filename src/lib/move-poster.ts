// Keep frames tied to a specific edit, even across database imports.
export function posterPath(clip: { youtubeId: string; startSec: number; endSec: number | null }) {
  const { youtubeId, startSec, endSec } = clip;
  if (!/^[\w-]{11}$/.test(youtubeId) || endSec == null || endSec <= startSec || startSec < 0) return null;
  return `/move-posters/${youtubeId}-${startSec}-${endSec}.jpg`;
}

type Clip = Parameters<typeof posterPath>[0] & { moveId: number; danceSlug?: string | null };

// Prefer move-specific stills, then timed clips. Break ties in display
// order to avoid repeating a whole-video thumbnail on adjacent cards.
export function selectPreviews<T extends Clip>(
  ids: number[],
  clips: T[],
  available: (path: string) => boolean,
) {
  const candidates = new Map<number, T[]>();
  for (const clip of clips) {
    const group = candidates.get(clip.moveId) ?? [];
    group.push(clip);
    candidates.set(clip.moveId, group);
  }
  const previews = new Map<number, { clip: T; poster?: string }>();
  const used = new Set<string>();
  for (const id of ids) {
    let best = -1;
    for (const clip of candidates.get(id) ?? []) {
      const path = posterPath(clip);
      const poster = path && available(path) ? path : undefined;
      const score =
        (clip.danceSlug ? 8 : 0) + (poster ? 4 : 0) + (path ? 2 : 0) + (used.has(clip.youtubeId) ? 0 : 1);
      if (score > best) {
        best = score;
        previews.set(id, { clip, poster });
      }
    }
    const preview = previews.get(id);
    if (preview && !preview.poster) used.add(preview.clip.youtubeId);
  }
  return previews;
}
