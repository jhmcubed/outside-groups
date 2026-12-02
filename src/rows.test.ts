import { glanceRows, pbRows, skillRows } from "./rows";
import { bestIndexes } from "./compare";
import { game } from "./test/fixtures";

describe("the board's rows", () => {
  it("ranks total level by level first, as the hiscores do, not by experience", () => {
    // a maxed account with less total experience must still beat one with more experience and a lower total
    const maxed = game(99, 13_034_431);
    const notMaxed = game(99, 13_034_431);
    notMaxed.skills!.Sailing = [50, 50, 101_333];
    notMaxed.skills!.Attack = [99, 99, 200_000_000];
    const total = glanceRows([maxed, notMaxed]).find((r) => r.key === "total")!;
    expect(total.values).toEqual([2376, 2327]);
    expect([...bestIndexes(total.rank!, total.lowerIsBetter)]).toEqual([0]);
  });
  it("breaks a tie between two 99s by experience", () => {
    const a = game(99, 13_034_431);
    const b = game(99, 20_000_000);
    const magic = skillRows([a, b]).find((r) => r.key === "Magic")!;
    expect(magic.values).toEqual([99, 99]);
    expect([...bestIndexes(magic.rank!)]).toEqual([1]);
  });
  it("keeps to the personal bests two or more have, when asked", () => {
    const a = game(1, 0, { pbs: { vorkath: 72.6, zulrah: 55.2 } });
    const b = game(1, 0, { pbs: { vorkath: 80.4 } });
    expect(pbRows([a, b], true).map((r) => r.key)).toEqual(["vorkath"]);
    expect(pbRows([a, b], false).map((r) => r.key)).toEqual(["vorkath", "zulrah"]);
    expect(pbRows([a, b], true)[0].lowerIsBetter).toBe(true);
  });
});
