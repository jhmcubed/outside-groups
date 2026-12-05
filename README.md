# Outside groups

**Your friends' Old School RuneScape accounts side by side.** Pick up to eight players with an [outside.wiki](https://outside.wiki) page and compare them: totals, every skill, kill counts, personal bests (fastest lit), and the field reports of what the group's been doing lately.

**Live:** https://outside-groups.pages.dev

A board is a link: the players picked and the tab open are kept in the address, e.g. `?p=sburb,vaerric,sendtherapy#pbs`.

## What it does

- **The group:** everyone with an Outside page, from the relay's `/channels`; a dot for who's logged in. Picked players are lit; the board holds up to eight.
- **At a glance:** total level (ranked as the hiscores rank it: level first, experience to break a tie), total experience, combat level (the game's formula), quest points, diary tiers, combat achievement points, collection log, slayer streak.
- **Skills:** all 24 in the skills tab's order; two 99s are told apart by experience (hover a level for it).
- **Kill counts:** what the Outside plugin has recorded, the group's most killed first.
- **Personal bests:** the fastest lit; by default only the ones two or more of the group have a time for.
- **Lately:** the last two weeks of the group's events from the relay's `/array/events`, worded as outside.wiki's field reports word them, with a run of kills of one boss told as one line ("Nex · kills 37–165").
- Refreshes every five minutes (gentle on the relay's free Cloudflare plan); a player whose page fails to load is named, and the rest still show.

## How it's built

React 18 and TypeScript, built with Vite. No other runtime dependencies.

```
src/
  api.ts          the relay client: /channels, /game/<name>, /array/events (paged)
  compare.ts      everything worked out from the data: totals, combat level, who's best in a row, the feed's lines
  rows.ts         the rows of each table, built from the players' data
  selection.ts    the players picked, kept in the address
  App.tsx         loading, refreshing, the tabs
  components/     CompareTable (players across, the best in each row lit), PlayerPicker, Feed
```

The comparison logic is plain functions (`compare.ts`, `rows.ts`), kept apart from the components so it can be tested on its own. `CompareTable` takes rows that say how a value is shown, what decides the winner (e.g. experience behind a level) and whether lower is better, so one component draws all four tables.

The data is public: the relay that serves outside.wiki's pages ([jhmcubed/outstation](https://github.com/jhmcubed/outstation), `relay/`) answers any site. Players' pages are made with the [Outside plugin](https://github.com/jhmcubed/outside-plugin) for RuneLite.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173, reading the live relay
npm test           # Vitest and Testing Library: the logic, the address, the relay client's paging, the app against a fake relay
npm run typecheck
npm run build      # into dist/, relative paths, so it works from any folder (e.g. a future outside.wiki/groups)
```

GitHub Actions runs the type check, the tests and the build on every push and pull request (`.github/workflows/ci.yml`).

## Credits

The fonts and skill and account icons are outside.wiki's. Created using intellectual property belonging to Jagex Limited under the terms of Jagex's Fan Content Policy. This content is not endorsed by or affiliated with Jagex.

Built with [Claude Code](https://claude.com/claude-code).
