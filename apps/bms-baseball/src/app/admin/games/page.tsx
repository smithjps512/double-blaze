import type { Metadata } from "next";
import Link from "next/link";
import { GameForm } from "@/components/admin/GameForm";
import { formatGameDate, formatTime, isPlayed, loadBatting, loadGames, resultLabel } from "@/lib/team-data";
import { AdminFrame } from "../AdminFrame";

export const metadata: Metadata = { title: "Games" };
export const dynamic = "force-dynamic";

export default async function GamesPage() {
  return (
    <AdminFrame current="games">
      <GamesBody />
    </AdminFrame>
  );
}

async function GamesBody() {
  const [games, batting] = await Promise.all([loadGames(), loadBatting()]);
  if (!games.ok) {
    return (
      <p role="alert" className="rounded-xl bg-stitch/10 p-4 font-semibold text-stitch">
        Could not load games: {games.error}
      </p>
    );
  }
  const linesPerGame = new Map<string, number>();
  for (const b of batting.ok ? batting.data : []) linesPerGame.set(b.game_id, (linesPerGame.get(b.game_id) ?? 0) + 1);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-bms-deep">Games &amp; stats</h1>
        <p className="mt-1 text-muted">Add the schedule here. After each game, open it to enter the final score and the box score.</p>
      </div>

      <section className="overflow-x-auto rounded-2xl bg-white shadow-card">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="bg-bms text-white">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Opponent</th>
              <th className="p-3">Result</th>
              <th className="p-3">Box score</th>
              <th className="p-3">
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {games.data.length === 0 && (
              <tr>
                <td colSpan={5} className="p-6 text-center text-muted">
                  No games yet. Add the first one below.
                </td>
              </tr>
            )}
            {games.data.map((g) => {
              const n = linesPerGame.get(g.id) ?? 0;
              return (
                <tr key={g.id} className="border-t border-bms/10">
                  <td className="whitespace-nowrap p-3">
                    {formatGameDate(g.game_date)}
                    {g.start_time && <span className="text-muted"> · {formatTime(g.start_time)}</span>}
                  </td>
                  <td className="p-3 font-semibold">
                    {g.home_away === "away" ? "at " : "vs "}
                    {g.opponent}
                  </td>
                  <td className="p-3 font-semibold">{resultLabel(g) || <span className="font-normal text-muted">Not played</span>}</td>
                  <td className="p-3">
                    {n > 0 ? (
                      `${n} players`
                    ) : isPlayed(g) ? (
                      <span className="font-semibold text-stitch">Needs stats</span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <Link
                      href={`/admin/games/${g.id}`}
                      className="focus-ring rounded-full bg-bms px-3 py-1.5 text-xs font-bold text-white hover:bg-bms-dark"
                    >
                      {isPlayed(g) ? "Score & stats" : "Edit / enter stats"}
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="font-display text-xl font-bold text-bms-deep">Add a game</h2>
        <div className="mt-4">
          <GameForm />
        </div>
      </section>
    </div>
  );
}
