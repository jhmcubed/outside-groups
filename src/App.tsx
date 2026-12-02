import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { fetchChannels, fetchEvents, fetchGame } from "./api";
import { accountIcon, accountType, ago, mostActive } from "./compare";
import { CompareTable } from "./components/CompareTable";
import { Feed } from "./components/Feed";
import { PlayerPicker } from "./components/PlayerPicker";
import { glanceRows, killRows, pbRows, skillRows } from "./rows";
import { readSelection, selectionSearch, toggle } from "./selection";
import type { ArrayEvent, Channel, GameAnswer } from "./types";

/** Every five minutes: often enough to follow a session, gentle on the relay's free plan. */
export const REFRESH_MS = 5 * 60 * 1000;

const TABS = [
  ["glance", "at a glance"],
  ["skills", "skills"],
  ["bosses", "kill counts"],
  ["pbs", "personal bests"],
  ["lately", "lately"],
] as const;
type Tab = (typeof TABS)[number][0];

function readTab(hash: string): Tab {
  const t = hash.replace(/^#/, "");
  return (TABS.find(([k]) => k === t)?.[0] ?? "glance") as Tab;
}

type Loaded = Record<string, { answer: GameAnswer | null; error: string | null }>;

interface Props {
  fetcher?: typeof fetch;
}

// The browser's fetch, made once. (12/02/2026: it was the default parameter `(...a) => fetch(...a)`, a new function on
// every render, so loadLists and loadGames were new on every render too: the first load's effect ran again after each
// load set its state, reading /channels and up to six pages of /array/events in an endless loop, about 4,000 relay
// requests a minute from one open tab, and the five-minute refresh's timer was torn down and set again on every render.)
const browserFetch: typeof fetch = (...a) => fetch(...a);

export default function App({ fetcher = browserFetch }: Props) {
  const [channels, setChannels] = useState<Channel[] | null>(null);
  const [events, setEvents] = useState<ArrayEvent[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>(() => readSelection(window.location.search));
  const [games, setGames] = useState<Loaded>({});
  const [tab, setTab] = useState<Tab>(() => readTab(window.location.hash));
  const [sharedOnly, setSharedOnly] = useState(true);
  const [now, setNow] = useState(() => Date.now());
  const [updated, setUpdated] = useState<number | null>(null);
  // the first visit with nobody in the address starts from the most active players; emptying the board later doesn't
  const [autoPick, setAutoPick] = useState(() => readSelection(window.location.search).length === 0);

  // the list of players and what they've been doing: at the start and every REFRESH_MS
  const loadLists = useCallback(async () => {
    try {
      const [c, e] = await Promise.all([fetchChannels(fetcher), fetchEvents(14, 6, fetcher)]);
      setChannels(c);
      setEvents(e);
      setListError(null);
    } catch (err) {
      setListError(String((err as Error).message || err));
    }
  }, [fetcher]);

  // the players whose page is being read now: a player isn't asked for again while their read is out (12/02/2026: each
  // answer that came in ran the effect below again, and the players still waiting were asked for a second time)
  const asking = useRef(new Set<string>());

  const loadGames = useCallback(
    async (which: string[]) => {
      const ask = which.filter((c) => !asking.current.has(c));
      for (const c of ask) asking.current.add(c);
      await Promise.all(
        ask.map(async (c) => {
          try {
            const answer = await fetchGame(c, fetcher);
            setGames((g) => ({ ...g, [c]: { answer, error: null } }));
          } catch (err) {
            setGames((g) => ({ ...g, [c]: { answer: g[c]?.answer ?? null, error: String((err as Error).message || err) } }));
          } finally {
            asking.current.delete(c);
          }
        }),
      );
      setUpdated(Date.now());
    },
    [fetcher],
  );

  useEffect(() => {
    void loadLists();
  }, [loadLists]);

  // nobody picked yet: start with the group's most active players
  useEffect(() => {
    if (!autoPick || !channels || !events) return;
    setAutoPick(false);
    setSelected(mostActive(events, channels.map((c) => c.channel)));
  }, [autoPick, channels, events]);

  // a newly picked player's page, as soon as they're picked
  useEffect(() => {
    const missing = selected.filter((c) => !(c in games));
    if (missing.length) void loadGames(missing);
  }, [selected, games, loadGames]);

  // the address follows the board, so it can be shared
  useEffect(() => {
    const url = window.location.pathname + selectionSearch(selected) + (tab === "glance" ? "" : "#" + tab);
    window.history.replaceState(null, "", url);
  }, [selected, tab]);

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    const refresh = setInterval(() => {
      void loadLists();
      void loadGames(selected);
    }, REFRESH_MS);
    return () => {
      clearInterval(tick);
      clearInterval(refresh);
    };
  }, [loadLists, loadGames, selected]);

  const names = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of channels ?? []) m.set(c.channel.toLowerCase(), c.name);
    return m;
  }, [channels]);

  const players = selected.map((c) => ({ channel: c, name: names.get(c) ?? c }));
  const gameList = selected.map((c) => games[c]?.answer?.game ?? null);
  const groupEvents = useMemo(
    () => (events ?? []).filter((e) => selected.includes(String(e.channel).toLowerCase())),
    [events, selected],
  );
  const loading = selected.some((c) => !(c in games));
  const failed = selected.filter((c) => games[c]?.error && !games[c]?.answer);

  return (
    <div className="page">
      <header className="top">
        <h1>
          <span className="star" aria-hidden="true">✼</span> Outside <span className="dim">groups</span>
        </h1>
        <p className="lede">
          your friends' accounts side by side, from their <a href="https://outside.wiki">outside.wiki</a> pages. the best in
          each row is lit.
        </p>
      </header>

      {listError && <p className="error" role="alert">couldn't reach outside.wiki's relay ({listError}). it tries again in five minutes.</p>}

      {channels && <PlayerPicker channels={channels} selected={selected} onToggle={(c) => setSelected((s) => toggle(s, c))} />}
      {!channels && !listError && <p className="dim">finding everyone on Outside…</p>}

      {selected.length > 0 && (
        <section className="panel board" aria-label="the board">
          <div className="who-row">
            {players.map((p, i) => {
              const a = games[p.channel]?.answer;
              const icon = accountIcon(a?.game?.type);
              return (
                <div className="who" key={p.channel}>
                  <a href={`https://outside.wiki/${encodeURIComponent(p.channel)}`} target="_blank" rel="noopener noreferrer" className="who-name">
                    {icon && <img src={icon} alt="" width={14} height={14} />}
                    {p.name}
                  </a>
                  <span className="dim">
                    {a?.game ? accountType(a.game.type) : games[p.channel]?.error ? "couldn't load" : "loading…"}
                    {a?.at ? ` · updated ${ago(a.at, now)}` : ""}
                  </span>
                  <button type="button" className="x" aria-label={`take ${p.name} off the board`} onClick={() => setSelected((s) => s.filter((_, j) => j !== i))}>
                    ×
                  </button>
                </div>
              );
            })}
          </div>

          <nav className="tabs" role="tablist" aria-label="what to compare">
            {TABS.map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={"tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>
                {label}
              </button>
            ))}
          </nav>

          {failed.length > 0 && <p className="error">couldn't load {failed.map((c) => names.get(c) ?? c).join(", ")}.</p>}
          {loading && <p className="dim">reading their pages…</p>}

          <div role="tabpanel">
            {tab === "glance" && <CompareTable caption="at a glance" players={players} rows={glanceRows(gameList)} />}
            {tab === "skills" && <CompareTable caption="skills" players={players} rows={skillRows(gameList)} />}
            {tab === "bosses" && (
              <>
                <p className="note">kills the Outside plugin has recorded since each player installed it.</p>
                <CompareTable caption="kill counts" players={players} rows={killRows(gameList)} empty="no kills recorded for this group yet." />
              </>
            )}
            {tab === "pbs" && (
              <>
                <label className="note toggle">
                  <input type="checkbox" checked={sharedOnly} onChange={(e) => setSharedOnly(e.target.checked)} /> only the ones
                  two or more of the group have a time for
                </label>
                <CompareTable caption="personal bests" players={players} rows={pbRows(gameList, sharedOnly)} empty="no personal bests to compare." />
              </>
            )}
            {tab === "lately" && <Feed events={groupEvents} names={names} now={now} />}
          </div>
        </section>
      )}

      <footer className="foot">
        <p>
          {updated ? `read ${ago(updated, now)} · ` : ""}refreshes every five minutes · data from{" "}
          <a href="https://outside.wiki">outside.wiki</a> · <a href="https://github.com/jhmcubed/outside-groups">source</a>
        </p>
        <p className="dim">
          Created using intellectual property belonging to Jagex Limited under the terms of Jagex's Fan Content Policy. This
          content is not endorsed by or affiliated with Jagex.
        </p>
      </footer>
    </div>
  );
}
