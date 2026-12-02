import type { Row } from "./components/CompareTable";
import type { Game } from "./types";
import {
  DIARY_TIERS_IN_ALL, SKILLS, accountType, combatLevel, diaryTiers, formatNumber, formatTime, formatXp, level,
  titleCase, totalLevel, totalXp, unionKeys, xp,
} from "./compare";

type G = Game | null | undefined;

/** The account at a glance: one row each for the totals players compare first. */
export function glanceRows(games: G[]): Row[] {
  return [
    // ranked as the hiscores rank it: total level first, total experience to break a tie
    { key: "total", label: "total level", values: games.map(totalLevel), show: formatNumber,
      rank: games.map((g) => { const l = totalLevel(g); return l == null ? null : l * 1e11 + (totalXp(g) ?? 0); }) },
    { key: "xp", label: "total experience", values: games.map(totalXp), show: formatXp, title: (v) => formatNumber(v) + " xp" },
    { key: "combat", label: "combat level", icon: "icons/combat.png", values: games.map(combatLevel) },
    { key: "qp", label: "quest points", icon: "icons/quests.png", values: games.map((g) => g?.quests?.points ?? null) },
    { key: "diaries", label: "diary tiers", icon: "icons/diaries.png", values: games.map(diaryTiers),
      show: (v) => `${v} / ${DIARY_TIERS_IN_ALL}` },
    { key: "ca", label: "combat achievement points", icon: "icons/ca.png", values: games.map((g) => g?.combat?.points ?? null), show: formatNumber },
    { key: "clog", label: "collection log", icon: "icons/collection-log.png", values: games.map((g) => g?.clog?.count ?? null),
      show: (v) => formatNumber(v), title: (v, i) => (games[i]?.clog?.max ? `${v} of ${games[i]!.clog!.max} slots` : undefined) },
    { key: "slayer", label: "slayer task streak", icon: "skills/slayer.png", values: games.map((g) => g?.slayer?.streak ?? null),
      show: formatNumber },
  ];
}

/** Every skill: the level shown, the experience deciding who's ahead (two 99s aren't a tie). */
export function skillRows(games: G[]): Row[] {
  return SKILLS.map((s) => ({
    key: s,
    label: s,
    icon: `skills/${s.toLowerCase()}.png`,
    values: games.map((g) => level(g, s)),
    rank: games.map((g) => xp(g, s)),
    title: (_v: number, i: number) => {
      const x = xp(games[i], s);
      return x == null ? undefined : formatNumber(x) + " xp";
    },
  }));
}

/** Kill counts the Outside plugin has recorded, most killed by the group first. */
export function killRows(games: G[]): Row[] {
  const kills = games.map((g) => g?.counts?.kills ?? null);
  const groupTotal = (k: string) => kills.reduce((sum, r) => sum + (r?.[k] ?? 0), 0);
  return unionKeys(kills)
    .sort((a, b) => groupTotal(b) - groupTotal(a) || a.localeCompare(b))
    .map((k) => ({ key: k, label: k, values: kills.map((r) => r?.[k] ?? null), show: formatNumber }));
}

/**
 * Personal bests, fastest lit. With `sharedOnly`, only the ones at least two of the group have a time for (the ones
 * there's a race in).
 */
export function pbRows(games: G[], sharedOnly: boolean): Row[] {
  const pbs = games.map((g) => g?.pbs ?? null);
  return unionKeys(pbs)
    .filter((k) => !sharedOnly || pbs.filter((r) => r?.[k] != null).length >= 2)
    .map((k) => ({ key: k, label: titleCase(k), values: pbs.map((r) => r?.[k] ?? null), show: formatTime, lowerIsBetter: true }));
}

export { accountType };
