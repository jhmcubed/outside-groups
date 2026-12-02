import type { ArrayEvent, Channel, GameAnswer } from "./types";

// The relay that serves outside.wiki's pages. Its answers are public and readable from any site.
export const RELAY = "https://relay.ghillie.workers.dev";

async function getJson<T>(path: string, fetcher: typeof fetch = fetch): Promise<T> {
  const r = await fetcher(RELAY + path, { cache: "no-cache" });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return (await r.json()) as T;
}

export async function fetchChannels(fetcher: typeof fetch = fetch): Promise<Channel[]> {
  const j = await getJson<{ channels: Channel[] }>("/channels", fetcher);
  return Array.isArray(j.channels) ? j.channels : [];
}

export function fetchGame(channel: string, fetcher: typeof fetch = fetch): Promise<GameAnswer> {
  return getJson<GameAnswer>("/game/" + encodeURIComponent(channel), fetcher);
}

/**
 * Every event since `days` ago. The relay answers a page at a time, oldest first from `since`, with `next` to ask
 * for the page after; at most `maxPages` are read (as outside.wiki's own field reports do).
 */
export async function fetchEvents(days = 14, maxPages = 6, fetcher: typeof fetch = fetch, now = Date.now()): Promise<ArrayEvent[]> {
  const out: ArrayEvent[] = [];
  let since: number | string = now - days * 864e5;
  for (let page = 0; page < maxPages; page++) {
    const j: { events?: ArrayEvent[]; next?: number | string | null } = await getJson(
      "/array/events?since=" + encodeURIComponent(String(since)),
      fetcher,
    );
    const events = Array.isArray(j.events) ? j.events : [];
    out.push(...events);
    if (!events.length || j.next == null) break;
    since = j.next;
  }
  return out;
}
