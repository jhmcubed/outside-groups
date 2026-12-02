// The shapes of the relay's public answers (jhmcubed/outstation, relay/src). Only the parts this app reads are typed.

/** /channels: one entry per Outside page. */
export interface Channel {
  channel: string; // the page's id, as in outside.wiki/<channel>
  name: string; // the player's name as the game shows it
  live: boolean; // transmitting through the outstation right now
  game: boolean; // logged in right now
}

/** A skill: [level, boosted level, experience]. */
export type SkillEntry = [number, number, number];

/** Achievement diaries per area: [easy, medium, hard, elite done (0/1 each), tasks done, tasks in all]. */
export type DiaryEntry = [number, number, number, number, number, number];

/** /game/<channel>: the player's last update from the Outside plugin. */
export interface Game {
  name: string;
  type: string; // NORMAL, IRONMAN, ULTIMATE_IRONMAN, HARDCORE_IRONMAN, GROUP_IRONMAN, UNRANKED_GROUP_IRONMAN ...
  skills?: Record<string, SkillEntry> | null;
  quests?: { points: number; done?: string[] } | null;
  diaries?: Record<string, DiaryEntry> | null;
  combat?: { points: number } | null;
  slayer?: { task?: string | null; points?: number; streak?: number } | null;
  clog?: { count: number; max: number } | null;
  counts?: { kills?: Record<string, number> } | null;
  pbs?: Record<string, number> | null; // personal bests, in seconds
}

export interface GameAnswer {
  game: Game | null;
  at: number; // when the relay last heard from the plugin (ms since 1970)
  connected?: boolean;
}

/** /array/events: what the relay heard players do, newest pages first by id. */
export interface ArrayEvent {
  id: number;
  at: number;
  channel: string;
  kind: string; // kill, level, pet, loot, clog, clue, quest, diary, ca, slayer ...
  from?: string; // "update" when worked out from a plugin update rather than heard as it happened
  boss?: string;
  kc?: number;
  skill?: string;
  level?: number;
  name?: string;
  value?: number;
  count?: number;
  tier?: string;
  area?: string;
  streak?: number;
}

/** A player picked for the board, with whatever has loaded so far. */
export interface Member {
  channel: string;
  name: string;
  answer: GameAnswer | null;
  error: string | null;
}
