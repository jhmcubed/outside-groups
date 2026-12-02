// The players picked, kept in the address (?p=sburb,ja,vaerric) so a board can be shared as a link.

export const MAX_PLAYERS = 8;

export function readSelection(search: string): string[] {
  const p = new URLSearchParams(search).get("p");
  if (!p) return [];
  const seen = new Set<string>();
  return p
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s) => /^[a-z0-9_-]{1,32}$/.test(s) && !seen.has(s) && (seen.add(s), true))
    .slice(0, MAX_PLAYERS);
}

export function selectionSearch(selection: string[]): string {
  return selection.length ? "?p=" + selection.map(encodeURIComponent).join(",") : "";
}

/** The selection with `channel` added (at the end) or taken away. Never more than MAX_PLAYERS. */
export function toggle(selection: string[], channel: string): string[] {
  const c = channel.toLowerCase();
  if (selection.includes(c)) return selection.filter((s) => s !== c);
  if (selection.length >= MAX_PLAYERS) return selection;
  return [...selection, c];
}
