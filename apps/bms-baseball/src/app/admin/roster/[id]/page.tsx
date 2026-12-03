import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayerForm } from "@/components/admin/PlayerForm";
import { loadPlayer, playerName } from "@/lib/team-data";
import { AdminFrame } from "../../AdminFrame";
import { ConfirmButton } from "../../AdminWidgets";
import { deletePlayer } from "../../team-actions";

export const metadata: Metadata = { title: "Edit player" };
export const dynamic = "force-dynamic";

export default async function EditPlayerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminFrame current="roster">
      <EditPlayer id={id} />
    </AdminFrame>
  );
}

async function EditPlayer({ id }: { id: string }) {
  const player = await loadPlayer(id);
  if (!player) notFound();
  const name = playerName(player);
  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/roster" className="text-sm font-semibold text-bms underline">
        ← Back to roster
      </Link>
      <h1 className="font-display text-3xl font-extrabold text-bms-deep">{name}</h1>
      <section className="rounded-2xl bg-white p-5 shadow-card">
        <PlayerForm player={player} />
      </section>
      <section className="rounded-2xl border-2 border-stitch/30 p-5">
        <h2 className="font-bold text-stitch">Delete player</h2>
        <p className="mt-1 text-sm text-muted">
          This also deletes all of their stats. To take someone off the team but keep their stats, use &quot;Remove
          from team&quot; on the roster instead.
        </p>
        <form action={deletePlayer} className="mt-3">
          <input type="hidden" name="id" value={player.id} />
          <ConfirmButton
            question={`Delete ${name} and all of their stats? This can't be undone.`}
            className="focus-ring rounded-full bg-stitch px-4 py-2 text-sm font-bold text-white"
          >
            Delete {name}
          </ConfirmButton>
        </form>
      </section>
    </div>
  );
}
