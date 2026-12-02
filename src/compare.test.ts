import {
  accountType, ago, bestIndexes, combatLevel, diaryTiers, eventWords, feedLines, formatTime, formatXp, mostActive,
  titleCase, totalLevel, totalXp, unionKeys,
} from "./compare";
import { game } from "./test/fixtures";

describe("bestIndexes", () => {
  it("lights the highest", () => expect([...bestIndexes([3, 9, 5])]).toEqual([1]));
  it("lights the lowest when lower is better (a personal best)", () => expect([...bestIndexes([72.6, 55.2, 80], true)]).toEqual([1]));
  it("lights every one tied for best", () => expect([...bestIndexes([9, 3, 9])]).toEqual([0, 2]));
  it("lights nobody when everyone's equal", () => expect(bestIndexes([99, 99, 99]).size).toBe(0));
  it("never lets a missing value win, and needs two to compare", () => {
    expect([...bestIndexes([null, 4, 2])]).toEqual([1]);
    expect(bestIndexes([null, 4, null]).size).toBe(0);
  });
});

describe("the account's numbers", () => {
  it("caps each skill at 99 in the total level, as the game does", () => {
    const g = game(99, 13_034_431);
    g.skills!.Woodcutting = [103, 103, 20_000_000];
    expect(totalLevel(g)).toBe(24 * 99);
    expect(totalXp(g)).toBe(23 * 13_034_431 + 20_000_000);
  });
  it("works out the combat level with the game's formula", () => {
    expect(combatLevel(game(99, 0))).toBe(126);
    const fresh = game(1, 0);
    fresh.skills!.Hitpoints = [10, 10, 1154]; // a new account: every skill 1, Hitpoints 10
    expect(combatLevel(fresh)).toBe(3);
  });
  it("counts finished diary tiers", () => {
    expect(diaryTiers(game(1, 0, { diaries: { Ardougne: [1, 1, 1, 0, 30, 42], Desert: [1, 0, 0, 0, 10, 39] } }))).toBe(4);
  });
  it("has nothing to say about a page with no data", () => {
    expect(totalLevel(null)).toBeNull();
    expect(combatLevel(undefined)).toBeNull();
  });
});

describe("words and numbers", () => {
  it("writes times as the game does", () => {
    expect(formatTime(82.8)).toBe("1:22.80");
    expect(formatTime(41)).toBe("0:41.00");
    expect(formatTime(4061.4)).toBe("1:07:41.40");
  });
  it("writes experience as players say it", () => {
    expect(formatXp(15_252_617)).toBe("15.3m");
    expect(formatXp(522_000_000)).toBe("522m");
    expect(formatXp(873_400)).toBe("873k");
  });
  it("title-cases the relay's lowercase names, keeping the game's own spellings", () => {
    expect(titleCase("chambers of xeric")).toBe("Chambers of Xeric");
    expect(titleCase("tztok-jad")).toBe("TzTok-Jad");
  });
  it("sorts the union of names without caring about case", () => expect(unionKeys([{ b: 1, A: 2 }, null, { c: 3 }])).toEqual(["A", "b", "c"]));
  it("says how long ago", () => {
    const now = 10_000_000_000;
    expect(ago(now - 20e3, now)).toBe("just now");
    expect(ago(now - 5 * 60e3, now)).toBe("5 min ago");
    expect(ago(now - 3 * 3600e3, now)).toBe("3 h ago");
  });
  it("names account types plainly", () => expect(accountType("UNRANKED_GROUP_IRONMAN")).toBe("unranked group ironman"));
  it("words events as outside.wiki's field reports do", () => {
    expect(eventWords({ id: 1, at: 0, channel: "a", kind: "kill", boss: "Nex", kc: 1234 })).toBe("Nex · kill 1,234");
    expect(eventWords({ id: 1, at: 0, channel: "a", kind: "loot", name: "Runite ore", value: 1_362_541 })).toBe("a drop: Runite ore · 1.4m");
    expect(eventWords({ id: 1, at: 0, channel: "a", kind: "clue", tier: "Elite", count: 3 })).toBe("an elite clue · 3 so far");
  });
});

describe("feedLines", () => {
  it("tells a run of kills of one boss as one line", () => {
    const lines = feedLines([
      { id: 1, at: 3, channel: "A", kind: "kill", boss: "Nex", kc: 165 },
      { id: 2, at: 2, channel: "A", kind: "kill", boss: "Nex", kc: 159, from: "update" },
      { id: 3, at: 1, channel: "A", kind: "kill", boss: "Nex", kc: 150 },
    ]);
    expect(lines).toHaveLength(1);
    expect(lines[0].words).toBe("Nex · kills 150–165");
    expect(lines[0].fromUpdate).toBe(false);
  });
  it("breaks the run when the player does something else, or kills something else", () => {
    const lines = feedLines([
      { id: 1, at: 4, channel: "a", kind: "kill", boss: "Nex", kc: 3 },
      { id: 2, at: 3, channel: "a", kind: "level", skill: "Magic", level: 99 },
      { id: 3, at: 2, channel: "a", kind: "kill", boss: "Nex", kc: 2 },
      { id: 4, at: 1, channel: "a", kind: "kill", boss: "Zulrah", kc: 9 },
    ]);
    expect(lines.map((l) => l.words)).toEqual(["Nex · kill 3", "99 Magic", "Nex · kill 2", "Zulrah · kill 9"]);
  });
  it("keeps two players' runs apart", () => {
    const lines = feedLines([
      { id: 1, at: 3, channel: "a", kind: "kill", boss: "Nex", kc: 3 },
      { id: 2, at: 2, channel: "b", kind: "kill", boss: "Nex", kc: 7 },
      { id: 3, at: 1, channel: "a", kind: "kill", boss: "Nex", kc: 2 },
    ]);
    expect(lines.map((l) => [l.channel, l.words])).toEqual([["a", "Nex · kills 2–3"], ["b", "Nex · kill 7"]]);
  });
});

describe("mostActive", () => {
  it("starts with whoever the relay heard from most, then the rest in order", () => {
    const ev = [{ channel: "c" }, { channel: "C" }, { channel: "b" }, { channel: "zz" }].map((e, i) => ({ id: i, at: i, kind: "kill", ...e }));
    expect(mostActive(ev, ["a", "b", "c"], 3)).toEqual(["c", "b", "a"]);
  });
});
