import type { ArrayEvent, Game } from "./types";

// Everything the board works out from the relay's data. Plain functions, so they're easy to test.

/** The skills in the order of the game's own skills tab. */
export const SKILLS = [
  "Attack", "Hitpoints", "Mining",
  "Strength", "Agility", "Smithing",
  "Defence", "Herblore", "Fishing",
  "Ranged", "Thieving", "Cooking",
  "Prayer", "Crafting", "Firemaking",
  "Magic", "Fletching", "Woodcutting",
  "Runecraft", "Slayer", "Farming",
  "Construction", "Hunter", "Sailing",
] as const;

export const DIARY_TIERS_IN_ALL = 48; // 12 areas × 4 tiers

export function level(g: Game | null | undefined, skill: string): number | null {
  const s = g?.skills?.[skill];
  return s ? s[0] : null;
}

export function xp(g: Game | null | undefined, skill: string): number | null {
  const s = g?.skills?.[skill];
  return s ? s[2] : null;
}

export function totalLevel(g: Game | null | undefined): number | null {
  if (!g?.skills) return null;
  return Object.values(g.skills).reduce((sum, s) => sum + Math.min(s[0], 99), 0);
}

export function totalXp(g: Game | null | undefined): number | null {
  if (!g?.skills) return null;
  return Object.values(g.skills).reduce((sum, s) => sum + s[2], 0);
}

/** The game's combat level formula. */
export function combatLevel(g: Game | null | undefined): number | null {
  if (!g?.skills) return null;
  const lv = (k: string) => Math.min(level(g, k) ?? 1, 99);
  const base = 0.25 * (lv("Defence") + lv("Hitpoints") + Math.floor(lv("Prayer") / 2));
  const melee = 0.325 * (lv("Attack") + lv("Strength"));
  const range = 0.325 * Math.floor(1.5 * lv("Ranged"));
  const mage = 0.325 * Math.floor(1.5 * lv("Magic"));
  return Math.floor(base + Math.max(melee, range, mage));
}

/** Diary tiers finished, out of 48. */
export function diaryTiers(g: Game | null | undefined): number | null {
  if (!g?.diaries) return null;
  return Object.values(g.diaries).reduce((sum, d) => sum + d[0] + d[1] + d[2] + d[3], 0);
}

/**
 * Which of the values are best: the highest, or the lowest when `lowerIsBetter`. Missing values never win, and a row
 * where fewer than two players have a value has no winner (there's nothing to compare).
 */
export function bestIndexes(values: (number | null)[], lowerIsBetter = false): Set<number> {
  const present = values.map((v, i) => [v, i] as const).filter((p): p is readonly [number, number] => p[0] != null);
  if (present.length < 2) return new Set();
  const best = lowerIsBetter ? Math.min(...present.map((p) => p[0])) : Math.max(...present.map((p) => p[0]));
  // a row where everyone's equal has no winner either
  if (present.every((p) => p[0] === best)) return new Set();
  return new Set(present.filter((p) => p[0] === best).map((p) => p[1]));
}

/** The names that appear in any of the records, sorted alphabetically (case-insensitive). */
export function unionKeys(records: (Record<string, number> | null | undefined)[]): string[] {
  const keys = new Set<string>();
  for (const r of records) if (r) for (const k of Object.keys(r)) keys.add(k);
  return [...keys].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
}

/** A name from the relay's lowercase personal-best keys, in title case ("chambers of xeric" → "Chambers of Xeric"). */
const PROPER: Record<string, string> = { "tztok-jad": "TzTok-Jad", "tzkal-zuk": "TzKal-Zuk", "tzhaar-ket-rak's challenges": "TzHaar-Ket-Rak's Challenges" };

export function titleCase(s: string): string {
  if (PROPER[s.toLowerCase()]) return PROPER[s.toLowerCase()];
  const small = new Set(["of", "the", "and", "in", "a", "an", "to"]);
  return s
    .split(" ")
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

/** A personal best as the game shows times: 82.8 → "1:22.80", 41 → "0:41.00", 4061.4 → "1:07:41.40". */
export function formatTime(seconds: number): string {
  const total = Math.round(seconds * 100);
  const cs = total % 100;
  const s = Math.floor(total / 100) % 60;
  const m = Math.floor(total / 6000) % 60;
  const h = Math.floor(total / 360000);
  const two = (n: number) => String(n).padStart(2, "0");
  return (h ? `${h}:${two(m)}` : `${m}`) + `:${two(s)}.${two(cs)}`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

/** Experience the way players say it: 15,252,617 → "15.3m", 873,000 → "873k". */
export function formatXp(n: number): string {
  if (n >= 1e9) return (n / 1e9).toFixed(2).replace(/\.?0+$/, "") + "b";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "m";
  if (n >= 1e3) return Math.round(n / 1e3) + "k";
  return String(n);
}

export function ago(at: number, now = Date.now()): string {
  const m = Math.max(0, Math.round((now - at) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} d ago`;
}

const TYPES: Record<string, string> = {
  NORMAL: "main",
  IRONMAN: "ironman",
  ULTIMATE_IRONMAN: "ultimate ironman",
  HARDCORE_IRONMAN: "hardcore ironman",
  GROUP_IRONMAN: "group ironman",
  HARDCORE_GROUP_IRONMAN: "hardcore group ironman",
  UNRANKED_GROUP_IRONMAN: "unranked group ironman",
};

export function accountType(type: string | undefined): string {
  return (type && TYPES[type]) || (type ? type.toLowerCase().replace(/_/g, " ") : "");
}

/** The badge the game shows beside an account type's name, if it has one. */
export function accountIcon(type: string | undefined): string | null {
  switch (type) {
    case "IRONMAN": return "icons/ironman.png";
    case "ULTIMATE_IRONMAN": return "icons/ultimate_ironman.png";
    case "HARDCORE_IRONMAN": return "icons/hardcore_ironman.png";
    case "GROUP_IRONMAN":
    case "HARDCORE_GROUP_IRONMAN":
    case "UNRANKED_GROUP_IRONMAN": return "icons/group_ironman.png";
    default: return null;
  }
}

/**
 * An event in words, as outside.wiki's field reports word them (outside-portal.js, fieldWords), so the two read the
 * same.
 */
export function eventWords(e: ArrayEvent): string {
  const n = (v: number) => formatNumber(v);
  switch (e.kind) {
    case "kill": return (e.boss || "a boss") + (e.kc ? ` · kill ${n(e.kc)}` : " · a kill");
    case "level": return e.level ? `${e.level} ${e.skill || ""}`.trim() : `a level in ${e.skill || "something"}`;
    case "pet": return e.name && !/^a pet$/i.test(e.name) ? `a pet: ${e.name}` : "a pet";
    case "loot": {
      const v = e.value ? ` · ${e.value >= 1e6 ? Math.round(e.value / 1e5) / 10 + "m" : Math.round(e.value / 1e3) + "k"}` : "";
      return (e.name ? `a drop: ${e.name}` : "a drop") + v;
    }
    case "clog": return e.name ? `a new log slot: ${e.name}` : "a new collection log slot" + (e.count ? ` · ${n(e.count)} in all` : "");
    case "clue": return (e.tier ? `${/^[aeiou]/i.test(e.tier) ? "an" : "a"} ${e.tier.toLowerCase()} clue` : "a clue") + (e.count ? ` · ${n(e.count)} so far` : "");
    case "quest": return `quest: ${e.name || "a quest"}`;
    case "diary": return `${e.tier || ""} ${e.area || ""} diary`.replace(/\s+/g, " ").trim();
    case "ca": return (e.tier ? `${e.tier.toLowerCase()} ` : "") + "combat achievements done";
    case "slayer": return "a slayer task done" + (e.streak ? ` · ${n(e.streak)} in a row` : "");
    default: return String(e.kind || "something");
  }
}

/**
 * The players to start with when nobody's been picked: the most active in the events (most events in them), up to
 * `count`, then any others in the order given.
 */
export function mostActive(events: ArrayEvent[], channels: string[], count = 4): string[] {
  const known = new Set(channels.map((c) => c.toLowerCase()));
  const tally = new Map<string, number>();
  for (const e of events) {
    const c = String(e.channel).toLowerCase();
    if (known.has(c)) tally.set(c, (tally.get(c) ?? 0) + 1);
  }
  const ranked = [...tally.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([c]) => c);
  for (const c of channels) if (!ranked.includes(c.toLowerCase())) ranked.push(c.toLowerCase());
  return ranked.slice(0, count);
}

/** A line in the feed: one event, or a run of kills of one boss by one player told as one. */
export interface FeedLine {
  key: string;
  channel: string;
  at: number; // the newest event's time
  words: string;
  fromUpdate: boolean; // every event in it worked out from a plugin update
}

/**
 * The events as feed lines, newest first. Kills of the same boss by the same player that follow one another (nothing
 * else of theirs between) become one line: "Nex · kills 25–165".
 */
export function feedLines(events: ArrayEvent[]): FeedLine[] {
  const sorted = [...events].sort((a, b) => b.at - a.at);
  const lines: FeedLine[] = [];
  const open = new Map<string, { line: FeedLine; boss: string; low: number; high: number; n: number }>();
  for (const e of sorted) {
    const who = String(e.channel).toLowerCase();
    const run = open.get(who);
    if (e.kind === "kill" && e.boss && e.kc && run && run.boss === e.boss) {
      run.n++;
      run.low = Math.min(run.low, e.kc);
      run.line.words = `${e.boss} · kills ${formatNumber(run.low)}–${formatNumber(run.high)}`;
      run.line.fromUpdate = run.line.fromUpdate && e.from === "update";
      continue;
    }
    const line: FeedLine = { key: `${e.id}-${who}`, channel: who, at: e.at, words: eventWords(e), fromUpdate: e.from === "update" };
    lines.push(line);
    if (e.kind === "kill" && e.boss && e.kc) open.set(who, { line, boss: e.boss, low: e.kc, high: e.kc, n: 1 });
    else open.delete(who);
  }
  return lines;
}
