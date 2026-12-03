import Link from "next/link";
import { isAdmin, isTeamMember, teamConfigured } from "@/lib/admin-auth";
import { teamLogout } from "./actions";
import { TeamCodeForm } from "./TeamCodeForm";

/**
 * Team pages show players' names and stats, so they sit behind the team code.
 * A page body only runs for someone who has it (or a signed in coach).
 */
export async function TeamFrame({ children }: { children: React.ReactNode }) {
  if (!(await isTeamMember())) {
    return (
      <main className="mx-auto max-w-md px-4 py-12">
        <div className="text-5xl" aria-hidden>
          ⚾
        </div>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-bms-deep">BMS Baseball team page</h1>
        {teamConfigured() ? (
          <>
            <p className="mt-2 text-muted">For players and families. Enter the team code your coach gave you.</p>
            <TeamCodeForm />
          </>
        ) : (
          <p className="mt-2 text-muted">The team page opens once the team is picked. Check back after tryouts!</p>
        )}
      </main>
    );
  }
  const coach = await isAdmin();
  return (
    <>
      <header className="sky text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-4">
          <Link href="/team" className="font-display text-xl font-extrabold">
            ⚾ BMS <span className="text-gold">Baseball</span>
          </Link>
          <div className="ml-auto flex gap-2 text-sm">
            {coach && (
              <Link href="/admin/games" className="rounded-full bg-white/15 px-3 py-1 font-semibold">
                Coach tools
              </Link>
            )}
            {!coach && (
              <form action={teamLogout}>
                <button className="rounded-full bg-white/15 px-3 py-1 font-semibold">Sign out</button>
              </form>
            )}
          </div>
        </div>
        <div className="grass-edge h-3" aria-hidden />
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </>
  );
}
