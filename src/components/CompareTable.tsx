import type { ReactNode } from "react";
import { bestIndexes } from "../compare";

export interface Row {
  key: string;
  label: ReactNode;
  icon?: string;
  values: (number | null)[];
  /** How a value is shown (the number itself by default). */
  show?: (v: number) => string;
  /** A tooltip for a value, e.g. the exact experience behind a level. */
  title?: (v: number, i: number) => string | undefined;
  /** What decides the winner, if not the values shown (e.g. experience for a skill's level). */
  rank?: (number | null)[];
  lowerIsBetter?: boolean;
}

interface Props {
  caption: string;
  players: { channel: string; name: string }[];
  rows: Row[];
  empty?: string;
}

/** Players across the top, one row a thing compared; the best in each row lit. */
export function CompareTable({ caption, players, rows, empty = "nothing to compare yet" }: Props) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <div className="table-wrap">
      <table className="compare">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="row-head"><span className="sr-only">what</span></th>
            {players.map((p) => (
              <th scope="col" key={p.channel}>
                <a href={`https://outside.wiki/${encodeURIComponent(p.channel)}`} target="_blank" rel="noopener noreferrer">
                  {p.name}
                </a>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const best = bestIndexes(r.rank ?? r.values, r.lowerIsBetter);
            return (
              <tr key={r.key}>
                <th scope="row" className="row-head">
                  {r.icon && <img src={r.icon} alt="" width={20} height={20} className="row-icon" />}
                  {r.label}
                </th>
                {r.values.map((v, i) => (
                  <td key={players[i]?.channel ?? i} className={best.has(i) ? "best" : undefined} title={v == null ? undefined : r.title?.(v, i)}>
                    {v == null ? <span className="none">—</span> : (r.show ?? String)(v)}
                    {best.has(i) && <span className="sr-only"> (best)</span>}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
