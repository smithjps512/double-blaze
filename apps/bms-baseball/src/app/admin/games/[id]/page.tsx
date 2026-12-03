import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoxScoreEditor } from "@/components/admin/BoxScoreEditor";
import { GameForm } from "@/components/admin/GameForm";
import { STAT_KEYS, type BattingLine } from "@/lib/stats";
import { formatGameDate, loadBatting, loadGame, loadPlayers, playerName } from "@/lib/team-data";
import { AdminFrame } from "../../AdminFrame";
import { ConfirmButton } from "../../AdminWidgets";
import { deleteGame } from "../../team-actions";

export const metadata: Metadata = { title: "Game" };
export const dynamic = "force-dynamic";

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminFrame current="games">
      <GameBody id={id} />
    </AdminFrame>
  );
}

async function GameBody({ id }: { id: string }) {
  const game = await loadGame(id);
  if (!game) notFound();
  const [players, batting] = await Promise.all([loadPlayers(), loadBatting({ gameId: id })]);
  const rows = batting.ok ? batting.data : [];

  const initial: Record<string, BattingLine> = {};
  for (const r of rows) initial[r.player_id] = Object.fromEntries(STAT_KEYS.map((k) => [k, r[k]])) as BattingLine;

  // Everyone on the team, plus anyone since removed who has stats in this game.
  const editorPlayers = (players.ok ? players.data : [])
    .filter((p) => p.active || initial[p.id])
    .sort((a, b) => (a.jersey_number ?? 999) - (b.jersey_number ?? 999) || a.last_name.localeCompare(b.last_name))
    .map((p) => ({ id: p.id, name: playerName(p), jersey: p.jersey_number }));

  const title = `${game.home_away === "away" ? "at" : "vs"} ${game.opponent}`;

  return (
    <div className="space-y-6">
      <Link href="/admin/games" className="text-sm font-semibold text-bms underline">
        ← All games
      </Link>
      <div>
        <h1 className="font-display text-3xl font-extrabold text-bms-deep">{title}</h1>
        <p className="text-muted">{formatGameDate(game.game_date)}</p>
      </div>

      <section className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="mb-3 font-display text-xl font-bold text-bms-deep">Game details &amp; final score</h2>
        <GameForm game={game} />
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-bms-deep">Box score</h2>
        <p className="mb-3 mt-1 text-sm text-muted">
          Tap a player, then use − and + for each stat. Leave a player at all zeros if they did not bat. Hits include
          doubles, triples, and home runs.
        </p>
        <BoxScoreEditor gameId={game.id} players={editorPlayers} initial={initial} />
      </section>

      <section className="rounded-2xl border-2 border-stitch/30 p-5">
        <form action={deleteGame}>
          <input type="hidden" name="id" value={game.id} />
          <ConfirmButton
            question={`Delete the game ${title} and every stat from it? This can't be undone.`}
            className="focus-ring rounded-full bg-stitch px-4 py-2 text-sm font-bold text-white"
          >
            Delete this game
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
