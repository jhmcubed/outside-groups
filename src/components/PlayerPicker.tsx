import { useMemo, useState } from "react";
import type { Channel } from "../types";
import { MAX_PLAYERS } from "../selection";

interface Props {
  channels: Channel[];
  selected: string[];
  onToggle: (channel: string) => void;
}

/** Everyone with an Outside page, as buttons; the picked ones lit. */
export function PlayerPicker({ channels, selected, onToggle }: Props) {
  const [filter, setFilter] = useState("");
  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return channels
      .filter((c) => !f || c.name.toLowerCase().includes(f) || c.channel.includes(f))
      .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
  }, [channels, filter]);
  const full = selected.length >= MAX_PLAYERS;

  return (
    <section className="panel picker" aria-labelledby="picker-h">
      <div className="panel-head">
        <h2 id="picker-h">the group</h2>
        <span className="dim">
          {selected.length} of {MAX_PLAYERS} picked
        </span>
        <input
          type="search"
          placeholder="find a player"
          aria-label="find a player"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      <ul className="chips">
        {shown.map((c) => {
          const on = selected.includes(c.channel.toLowerCase());
          return (
            <li key={c.channel}>
              <button
                type="button"
                className={"chip" + (on ? " on" : "")}
                aria-pressed={on}
                disabled={!on && full}
                onClick={() => onToggle(c.channel)}
                title={c.game ? `${c.name} is logged in now` : undefined}
              >
                {c.game && <span className="live-dot" aria-label="logged in" />}
                {c.name}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
