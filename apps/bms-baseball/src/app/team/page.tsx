import type { Metadata } from "next";
import Link from "next/link";
import { PositionBadges } from "@/components/PositionBadges";
import { formatRate, leaderBoards, seasonByPlayer, STAT_KEYS, type BattingLine } from "@/lib/stats";
import { formatGameDate, isPlayed, loadBatting, loadGames, loadPlayers, playerName, resultLabel, type Player } from "@/lib/team-data";
import { TeamFrame } from "./TeamFrame";

export const metadata: Metadata = { title: "Team" };
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  return (
    <TeamFrame>
      <TeamBody />
    </TeamFrame>
  );
}

async function TeamBody() {
  const [players, games, batting] = await Promise.all([loadPlayers(), loadGames(), loadBatting()]);
  if (!players.ok || !games.ok || !batting.ok) {
    return (
      <p role="alert" className="rounded-xl bg-stitch/10 p-4 font-semibold text-stitch">
        The team page could not load right now. Try again in a minute.
      </p>
    );
  }

  const byId = new Map(players.data.map((p) => [p.id, p]));
  const roster = players.data
    .filter((p) => p.active)
    .sort((a, b) => (a.jersey_number ?? 999) - (b.jersey_number ?? 999) || a.last_name.localeCompare(b.last_name));
  const played = games.data.filter(isPlayed);
  const seasons = seasonByPlayer(
    batting.data.map((b) => ({
      player_id: b.player_id,
      game_id: b.game_id,
      line: Object.fromEntries(STAT_KEYS.map((k) => [k, b[k]])) as BattingLine,
    })),
  ).filter((s) => byId.has(s.playerId));
  const boards = leaderBoards(seasons, played.length);
  const wins = played.filter((g) => (g.team_runs ?? 0) > (g.opponent_runs ?? 0)).length;
  const losses = played.filter((g) => (g.team_runs ?? 0) < (g.opponent_runs ?? 0)).length;
  const ties = played.length - wins - losses;

  const statRows = [...seasons].sort((a, b) => (b.rates.avg ?? -1) - (a.rates.avg ?? -1) || b.totals.h - a.totals.h);

  return (
    <div className="space-y-10">
      <section className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-bms-deep sm:text-4xl">Team home</h1>
          <p className="text-muted">Blacksburg Middle School Baseball</p>
        </div>
        {played.length > 0 && (
          <div className="rounded-2xl bg-white px-5 py-3 text-center shadow-card">
            <div className="font-display text-3xl font-extrabold text-bms">
              {wins}-{losses}
              {ties > 0 && `-${ties}`}
            </div>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted">Record</div>
          </div>
        )}
      </section>

      <section aria-labelledby="leaders">
        <h2 id="leaders" className="font-display text-2xl font-bold text-bms-deep">
          Team leaders
        </h2>
        {seasons.length === 0 ? (
          <p className="mt-2 text-muted">Leaders show up after the first game&apos;s stats are in. Go get &apos;em!</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {boards.map((b) => (
              <div key={b.key} className="rounded-2xl bg-white p-4 shadow-card">
                <h3 className="text-sm font-bold uppercase tracking-wide text-muted">{b.label}</h3>
                {b.leaders.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Nobody yet</p>
                ) : (
                  <ol className="mt-2 space-y-1">
                    {b.leaders.map((l, i) => {
                      const p = byId.get(l.playerId)!;
                      return (
                        <li key={l.playerId} className="flex items-center gap-2">
                          <span aria-hidden className="w-5 text-center">
                            {["🥇", "🥈", "🥉"][i]}
                          </span>
                          <Link href={`/team/players/${p.id}`} className="flex-1 font-semibold hover:underline">
                            {playerName(p)}
                          </Link>
                          <span className="font-display text-lg font-extrabold text-bms">{l.display}</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            ))}
          </div>
        )}
        {seasons.length > 0 && (
          <p className="mt-2 text-xs text-muted">
            Batting average and on-base leaders need at least {Math.max(1, played.length)} plate{" "}
            {Math.max(1, played.length) === 1 ? "appearance" : "appearances"} (one per game played).
          </p>
        )}
      </section>

      <section aria-labelledby="roster">
        <h2 id="roster" className="font-display text-2xl font-bold text-bms-deep">
          Roster
        </h2>
        <p className="mt-1 text-sm text-muted">
          <span className="mr-1 rounded-md bg-bms px-1.5 py-0.5 text-xs font-bold text-white">SS</span> plays now ·{" "}
          <span className="mx-1 rounded-md border border-bms/40 px-1.5 py-0.5 text-xs font-bold text-bms">SS</span> willing
          to play
        </p>
        {roster.length === 0 ? (
          <p className="mt-2 text-muted">The roster is coming soon.</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {roster.map((p) => (
              <RosterCard key={p.id} player={p} />
            ))}
          </ul>
        )}
      </section>

      {statRows.length > 0 && (
        <section aria-labelledby="stats">
          <h2 id="stats" className="font-display text-2xl font-bold text-bms-deep">
            Season hitting
          </h2>
          <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-card">
            <table className="w-full min-w-[720px] text-right text-sm tabular-nums">
              <thead className="bg-bms text-white">
                <tr>
                  <th className="p-2 pl-3 text-left">Player</th>
                  {["G", "AB", "H", "2B", "3B", "HR", "R", "RBI", "BB", "K", "SB", "AVG", "OBP", "SLG"].map((h) => (
                    <th key={h} className="p-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {statRows.map((s) => {
                  const p = byId.get(s.playerId)!;
                  const t = s.totals;
                  return (
                    <tr key={s.playerId} className="border-t border-bms/10">
                      <td className="p-2 pl-3 text-left font-semibold">
                        <Link href={`/team/players/${p.id}`} className="hover:underline">
                          {playerName(p)}
                        </Link>
                      </td>
                      {[s.games, t.ab, t.h, t.doubles, t.triples, t.hr, t.r, t.rbi, t.bb, t.so, t.sb].map((v, i) => (
                        <td key={i} className="p-2">
                          {v}
                        </td>
                      ))}
                      <td className="p-2 font-bold">{formatRate(s.rates.avg)}</td>
                      <td className="p-2">{formatRate(s.rates.obp)}</td>
                      <td className="p-2 pr-3">{formatRate(s.rates.slg)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {played.length > 0 && (
        <section aria-labelledby="results">
          <h2 id="results" className="font-display text-2xl font-bold text-bms-deep">
            Results
          </h2>
          <ul className="mt-3 divide-y divide-bms/10 rounded-2xl bg-white shadow-card">
            {[...played].reverse().map((g) => (
              <li key={g.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-24 text-sm text-muted">{formatGameDate(g.game_date)}</span>
                <span className="flex-1 font-semibold">
                  {g.home_away === "away" ? "at" : "vs"} {g.opponent}
                </span>
                <span
                  className={`font-display font-extrabold ${
                    (g.team_runs ?? 0) > (g.opponent_runs ?? 0) ? "text-grass" : "text-muted"
                  }`}
                >
                  {resultLabel(g)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function RosterCard({ player: p }: { player: Player }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-bms font-display text-lg font-extrabold text-white">
        {p.jersey_number ?? "–"}
      </span>
      <div className="min-w-0 flex-1">
        <Link href={`/team/players/${p.id}`} className="font-semibold hover:underline">
          {playerName(p)}
        </Link>
        <span className="ml-2 text-xs text-muted">Grade {p.grade}</span>
        <div className="mt-1 flex flex-wrap gap-1">
          {p.can_play.length > 0 && <PositionBadges ids={p.can_play} />}
          {p.willing_to_play.length > 0 && <PositionBadges ids={p.willing_to_play} outline />}
        </div>
      </div>
    </li>
  );
}
