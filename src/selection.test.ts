import { MAX_PLAYERS, readSelection, selectionSearch, toggle } from "./selection";

describe("the selection in the address", () => {
  it("reads names, lowercased, without repeats or anything unsafe", () => {
    expect(readSelection("?p=Sburb,ja,,ja,<script>,ur_neat")).toEqual(["sburb", "ja", "ur_neat"]);
  });
  it("round-trips", () => expect(readSelection(selectionSearch(["a", "b_c"]))).toEqual(["a", "b_c"]));
  it("adds and takes away, and stops at the most a board holds", () => {
    expect(toggle(["a"], "B")).toEqual(["a", "b"]);
    expect(toggle(["a", "b"], "a")).toEqual(["b"]);
    const full = Array.from({ length: MAX_PLAYERS }, (_, i) => "p" + i);
    expect(toggle(full, "extra")).toEqual(full);
  });
});
