import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PositionBadges } from "@/components/PositionBadges";
import { addLines, formatRate, plateAppearances, rates, STAT_KEYS, type BattingLine } from "@/lib/stats";
import { formatGameDate, loadBatting, loadGames, loadPlayer, playerName, resultLabel } from "@/lib/team-data";
import { TeamFrame } from "../../TeamFrame";

export const metadata: Metadata = { title: "Player" };
export const dynamic = "force-dynamic";

export default async function PlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <TeamFrame>
      <PlayerBody id={id} />
    </TeamFrame>
  );
}

async function PlayerBody({ id }: { id: string }) {
  const player = await loadPlayer(id);
  if (!player) notFound();
  const [games, batting] = await Promise.all([loadGames(), loadBatting({ playerId: id })]);
  const gameById = new Map((games.ok ? games.data : []).map((g) => [g.id, g]));

  const log = (batting.ok ? batting.data : [])
    .map((b) => ({ game: gameById.get(b.game_id), line: Object.fromEntries(STAT_KEYS.map((k) => [k, b[k]])) as BattingLine }))
    .filter((r): r is { game: NonNullable<typeof r.game>; line: BattingLine } => Boolean(r.game))
    .sort((a, b) => a.game.game_date.localeCompare(b.game.game_date));

  const totals = addLines(log.map((r) => r.line));
  const r = rates(totals);
  const games_ = log.filter((x) => plateAppearances(x.line) > 0).length;

  const cards = [
    { label: "AVG", value: formatRate(r.avg) },
    { label: "OBP", value: formatRate(r.obp) },
    { label: "SLG", value: formatRate(r.slg) },
    { label: "Hits", value: totals.h },
    { label: "RBI", value: totals.rbi },
    { label: "Runs", value: totals.r },
  ];

  return (
    <div className="space-y-8">
      <Link href="/team" className="text-sm font-semibold text-bms underline">
        ← Team home
      </Link>
      <section className="flex items-center gap-4">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-bms font-display text-3xl font-extrabold text-white">
          {player.jersey_number ?? "–"}
        </span>
        <div>
          <h1 className="font-display text-3xl font-extrabold text-bms-deep">{playerName(player)}</h1>
          <p className="text-muted">Grade {player.grade}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {player.can_play.length > 0 && <PositionBadges ids={player.can_play} />}
            {player.willing_to_play.length > 0 && <PositionBadges ids={player.willing_to_play} outline />}
          </div>
        </div>
      </section>

      {log.length === 0 ? (
        <p className="rounded-2xl bg-white p-5 text-muted shadow-card">
          No stats yet. They show up here after your first game. 💪
        </p>
      ) : (
        <>
          <section aria-label="Season" className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {cards.map((c) => (
              <div key={c.label} className="rounded-2xl bg-white p-3 text-center shadow-card">
                <div className="font-display text-2xl font-extrabold text-bms">{c.value}</div>
                <div className="text-xs font-semibold uppercase tracking-wide text-muted">{c.label}</div>
              </div>
            ))}
          </section>
          <p className="text-sm text-muted">
            {games_} {games_ === 1 ? "game" : "games"} · {totals.h}-for-{totals.ab}
            {totals.doubles ? ` · ${totals.doubles} 2B` : ""}
            {totals.triples ? ` · ${totals.triples} 3B` : ""}
            {totals.hr ? ` · ${totals.hr} HR` : ""}
            {totals.bb ? ` · ${totals.bb} BB` : ""}
            {totals.sb ? ` · ${totals.sb} SB` : ""}
          </p>

          <section aria-labelledby="log">
            <h2 id="log" className="font-display text-2xl font-bold text-bms-deep">
              Game by game
            </h2>
            <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-card">
              <table className="w-full min-w-[640px] text-right text-sm tabular-nums">
                <thead className="bg-bms text-white">
                  <tr>
                    <th className="p-2 pl-3 text-left">Game</th>
                    {["AB", "H", "2B", "3B", "HR", "R", "RBI", "BB", "K", "SB"].map((h) => (
                      <th key={h} className="p-2">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {log.map(({ game, line }) => (
                    <tr key={game.id} className="border-t border-bms/10">
                      <td className="p-2 pl-3 text-left">
                        <span className="font-semibold">
                          {game.home_away === "away" ? "at" : "vs"} {game.opponent}
                        </span>
                        <span className="block text-xs text-muted">
                          {formatGameDate(game.game_date)} {resultLabel(game)}
                        </span>
                      </td>
                      {[line.ab, line.h, line.doubles, line.triples, line.hr, line.r, line.rbi, line.bb, line.so, line.sb].map(
                        (v, i) => (
                          <td key={i} className="p-2">
                            {v}
                          </td>
                        ),
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
