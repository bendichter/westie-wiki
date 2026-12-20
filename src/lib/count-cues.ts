// Read only explicitly marked count pairs in the article. Keep the original
// Markdown intact and render the optional practice cue as plain text.
export function countCues(description: string) {
  return Array.from(
    description.matchAll(/^[-*] \*\*([1-8])([–&-])([1-8])\*\*:\s*(.+)$/gm),
    ([, a, sep, b, text]) => ({
      from: Number(a),
      to: Number(b),
      label: a + sep + b,
      text: text.replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, "$1"),
    }),
  ).filter((c) => c.to === c.from + 1);
}
