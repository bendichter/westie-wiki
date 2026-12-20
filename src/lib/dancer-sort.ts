const names = new Intl.Collator("en", { sensitivity: "base" });

type DancerRow = { id: number; name: string; danceCount: number; clipCount: number };

// Profiles store a single display name, not separate given and family names.
function lastName(name: string) {
  return name.trim().split(/\s+/).at(-1)!;
}

export function compareDancers(sort: "first" | "last" | "dances" | "annotations") {
  return (a: DancerRow, b: DancerRow) => {
    let result = 0;
    if (sort === "last") result = names.compare(lastName(a.name), lastName(b.name));
    if (sort === "dances") result = b.danceCount - a.danceCount;
    if (sort === "annotations") result = b.clipCount - a.clipCount;
    return result || names.compare(a.name, b.name) || a.id - b.id;
  };
}
