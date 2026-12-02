import { fetchEvents, fetchGame, RELAY } from "./api";

describe("the relay client", () => {
  it("follows the events' pages until there's no next, and asks from `days` ago", async () => {
    const asked: string[] = [];
    const pages: Record<string, unknown> = {
      first: { events: [{ id: 1 }, { id: 2 }], next: 2 },
      "2": { events: [{ id: 3 }], next: null },
    };
    const fetcher = (async (u: string) => {
      const since = new URL(u).searchParams.get("since")!;
      asked.push(since);
      return new Response(JSON.stringify(asked.length === 1 ? pages.first : pages[since]));
    }) as unknown as typeof fetch;
    const ev = await fetchEvents(14, 6, fetcher, 1_000_000_000_000);
    expect(ev.map((e) => e.id)).toEqual([1, 2, 3]);
    expect(asked[0]).toBe(String(1_000_000_000_000 - 14 * 864e5));
  });
  it("reads no more than maxPages", async () => {
    let n = 0;
    const fetcher = (async () => new Response(JSON.stringify({ events: [{ id: ++n }], next: n }))) as unknown as typeof fetch;
    expect(await fetchEvents(14, 3, fetcher)).toHaveLength(3);
  });
  it("throws on an error answer, naming what failed", async () => {
    const fetcher = (async () => new Response("no", { status: 404 })) as unknown as typeof fetch;
    await expect(fetchGame("nobody", fetcher)).rejects.toThrow("/game/nobody: 404");
  });
  it("talks to outside.wiki's relay", () => expect(RELAY).toBe("https://relay.ghillie.workers.dev"));
});
