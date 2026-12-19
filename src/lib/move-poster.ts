// Keep frames tied to a specific edit, even across database imports.
export function posterPath(clip: { youtubeId: string; startSec: number; endSec: number | null }) {
  const { youtubeId, startSec, endSec } = clip;
  if (!/^[\w-]{11}$/.test(youtubeId) || endSec == null || endSec <= startSec || startSec < 0) return null;
  return `/move-posters/${youtubeId}-${startSec}-${endSec}.jpg`;
}

type Clip = Parameters<typeof posterPath>[0] & { moveId: number };

// Prefer move-specific stills, then timed clips. Break ties in display
// order to avoid repeating a whole-video thumbnail on adjacent cards.
export function selectPreviews(ids: number[], clips: Clip[], available: (path: string) => boolean) {
  const candidates = new Map<number, Clip[]>();
  for (const clip of clips) {
    const group = candidates.get(clip.moveId) ?? [];
    group.push(clip);
    candidates.set(clip.moveId, group);
  }
  const previews = new Map<number, { clip: Clip; poster?: string }>();
  const used = new Set<string>();
  for (const id of ids) {
    let best = -1;
    for (const clip of candidates.get(id) ?? []) {
      const path = posterPath(clip);
      if (path && available(path)) {
        previews.set(id, { clip, poster: path });
        break;
      }
      const score = (path ? 2 : 0) + (used.has(clip.youtubeId) ? 0 : 1);
      if (score > best) {
        best = score;
        previews.set(id, { clip });
      }
    }
    const preview = previews.get(id);
    if (preview && !preview.poster) used.add(preview.clip.youtubeId);
  }
  return previews;
}
