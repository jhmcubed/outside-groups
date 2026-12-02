import type { ArrayEvent } from "../types";
import { ago, feedLines } from "../compare";

interface Props {
  events: ArrayEvent[];
  names: Map<string, string>;
  now: number;
  limit?: number;
}

/** What the group's been doing lately, newest first; a run of kills of one boss told as one line. */
export function Feed({ events, names, now, limit = 40 }: Props) {
  const lines = feedLines(events).slice(0, limit);
  if (!lines.length) return <p className="empty">nothing heard from this group in the last two weeks.</p>;
  return (
    <ol className="feed">
      {lines.map((l) => (
        <li key={l.key}>
          <span className="feed-who">{names.get(l.channel) ?? l.channel}</span>
          <span className="what">
            {l.words}
            {l.fromUpdate && <span className="dim"> · by the last update</span>}
          </span>
          <time className="when" dateTime={new Date(l.at).toISOString()} title={new Date(l.at).toLocaleString()}>
            {ago(l.at, now)}
          </time>
        </li>
      ))}
    </ol>
  );
}
