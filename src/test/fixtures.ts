import type { ArrayEvent, Channel, Game, GameAnswer } from "../types";
import { SKILLS } from "../compare";

/** A game with every skill at `lv` (experience `xp` each), and whatever else is given. */
export function game(lv: number, xp: number, more: Partial<Game> = {}): Game {
  const skills: Game["skills"] = {};
  for (const s of SKILLS) skills[s] = [lv, lv, xp];
  return { name: "x", type: "NORMAL", skills, ...more };
}

export const channels: Channel[] = [
  { channel: "alpha", name: "Alpha", live: false, game: true },
  { channel: "bravo", name: "Bravo", live: false, game: false },
  { channel: "charlie", name: "Charlie", live: false, game: false },
];

export const answers: Record<string, GameAnswer> = {
  alpha: { at: Date.now() - 3600e3, game: game(99, 13_034_431, { name: "Alpha", type: "IRONMAN", quests: { points: 300 }, pbs: { vorkath: 72.6, zulrah: 55.2 }, counts: { kills: { Vorkath: 10 } } }) },
  bravo: { at: Date.now() - 7200e3, game: game(90, 5_346_332, { name: "Bravo", quests: { points: 320 }, pbs: { vorkath: 80.4 }, counts: { kills: { Vorkath: 40 } } }) },
  charlie: { at: Date.now(), game: game(80, 1_986_068, { name: "Charlie", quests: { points: 250 }, pbs: {} }) },
};

export const events: ArrayEvent[] = [
  { id: 1, at: Date.now() - 60e3, channel: "bravo", kind: "kill", boss: "Vorkath", kc: 40 },
  { id: 2, at: Date.now() - 120e3, channel: "bravo", kind: "kill", boss: "Vorkath", kc: 39 },
  { id: 3, at: Date.now() - 180e3, channel: "bravo", kind: "level", skill: "Slayer", level: 90 },
  { id: 4, at: Date.now() - 240e3, channel: "charlie", kind: "quest", name: "Dragon Slayer II", from: "update" },
];

/** A stand-in for fetch that answers as the relay would. */
export function fakeRelay(): typeof fetch {
  return (async (input: RequestInfo | URL) => {
    const url = new URL(String(input));
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
    if (url.pathname === "/channels") return json({ channels, pending: [] });
    if (url.pathname === "/array/events") return json({ events, next: null });
    const m = url.pathname.match(/^\/game\/(.+)$/);
    if (m && answers[decodeURIComponent(m[1])]) return json(answers[decodeURIComponent(m[1])]);
    return json({ error: "not found" }, 404);
  }) as typeof fetch;
}
