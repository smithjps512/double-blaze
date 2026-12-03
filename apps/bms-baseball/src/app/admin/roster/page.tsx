import type { Metadata } from "next";
import Link from "next/link";
import { PlayerForm } from "@/components/admin/PlayerForm";
import { PositionBadges } from "@/components/PositionBadges";
import { yearsLabel, positionShort } from "@/lib/signup";
import type { SignupRow } from "@/lib/summary";
import { getServiceClient, TABLE } from "@/lib/supabase";
import { loadPlayers, playerName } from "@/lib/team-data";
import { AdminFrame } from "../AdminFrame";
import { addFromSignup, setPlayerActive } from "../team-actions";

export const metadata: Metadata = { title: "Roster" };
export const dynamic = "force-dynamic";

export default async function RosterPage() {
  return (
    <AdminFrame current="roster">
      <RosterBody />
    </AdminFrame>
  );
}

async function RosterBody() {
  const players = await loadPlayers();
  const db = getServiceClient();
  const signups = db
    ? (((await db.from(TABLE).select("*").order("last_name")).data ?? []) as SignupRow[])
    : [];

  if (!players.ok) {
    return (
      <p role="alert" className="rounded-xl bg-stitch/10 p-4 font-semibold text-stitch">
        Could not load the roster: {players.error}
      </p>
    );
  }

  const onRoster = new Set(players.data.map((p) => p.signup_id).filter(Boolean));
  const waiting = signups.filter((s) => !onRoster.has(s.id));
  const active = players.data.filter((p) => p.active);
  const inactive = players.data.filter((p) => !p.active);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-bms-deep">Roster</h1>
        <p className="mt-1 text-muted">
          {active.length} {active.length === 1 ? "player" : "players"} on the team. Players see this on the team page.
        </p>
      </div>

      <section className="overflow-x-auto rounded-2xl bg-white shadow-card">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-bms text-white">
            <tr>
              <th className="p-3">#</th>
              <th className="p-3">Name</th>
              <th className="p-3">Grade</th>
              <th className="p-3">Can play</th>
              <th className="p-3">Willing to play</th>
              <th className="p-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {players.data.length === 0 && (
              <tr>
                <td colSpan={6} className="p-6 text-center text-muted">
                  No players yet. Add them from the sign ups below, or with the form.
                </td>
              </tr>
            )}
            {[...active, ...inactive].map((p) => (
              <tr key={p.id} className={`border-t border-bms/10 ${p.active ? "" : "opacity-50"}`}>
                <td className="p-3 font-display text-lg font-extrabold text-bms">{p.jersey_number ?? ""}</td>
                <td className="p-3 font-semibold">
                  {playerName(p)}
                  {!p.active && <span className="ml-2 text-xs font-normal">(not on team)</span>}
                </td>
                <td className="p-3">{p.grade}</td>
                <td className="p-3">
                  <PositionBadges ids={p.can_play} />
                </td>
                <td className="p-3">
                  <PositionBadges ids={p.willing_to_play} outline />
                </td>
                <td className="whitespace-nowrap p-3 text-right">
                  <Link href={`/admin/roster/${p.id}`} className="rounded-lg px-2 py-1 text-xs font-semibold text-bms hover:bg-bms-light">
                    Edit
                  </Link>
                  <form action={setPlayerActive} className="inline">
                    <input type="hidden" name="id" value={p.id} />
                    <input type="hidden" name="active" value={String(!p.active)} />
                    <button className="rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-bms-light">
                      {p.active ? "Remove from team" : "Put back on team"}
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-card">
        <h2 className="font-display text-xl font-bold text-bms-deep">Add a player</h2>
        <div className="mt-4">
          <PlayerForm />
        </div>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-bms-deep">From the sign ups ({waiting.length})</h2>
        <p className="mt-1 text-sm text-muted">
          Adds them with their name, grade, and positions. Kids who have played before go in as &quot;can play&quot;,
          first-timers as &quot;willing to play&quot;. Edit afterwards to fix anything or add a jersey number.
        </p>
        {waiting.length === 0 ? (
          <p className="mt-3 text-muted">Everyone who signed up is on the roster (or nobody has signed up yet).</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {waiting.map((s) => (
              <li key={s.id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-card">
                <div className="flex-1">
                  <div className="font-semibold">
                    {s.first_name} {s.last_name}
                  </div>
                  <div className="text-xs text-muted">
                    Grade {s.grade} · {yearsLabel(s.years_played)} · {s.positions.map(positionShort).join(", ")}
                  </div>
                </div>
                <form action={addFromSignup}>
                  <input type="hidden" name="signup_id" value={s.id} />
                  <button className="focus-ring rounded-full bg-gold px-3 py-1.5 text-sm font-bold text-ink hover:bg-gold-dark">
                    Add
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
