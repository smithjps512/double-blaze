import Link from "next/link";
import { adminConfigured, isAdmin } from "@/lib/admin-auth";
import { logout } from "./actions";
import { LoginForm } from "./AdminWidgets";

const TABS = [
  { id: "signups", href: "/admin", label: "Sign ups" },
  { id: "roster", href: "/admin/roster", label: "Roster" },
  { id: "games", href: "/admin/games", label: "Games & stats" },
] as const;

export type AdminTab = (typeof TABS)[number]["id"];

/**
 * Every coach page renders inside this: it shows the login form to anyone
 * who is not signed in, so a page body only ever runs for a coach.
 */
export async function AdminFrame({ current, children }: { current: AdminTab; children: React.ReactNode }) {
  if (!adminConfigured()) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="font-display text-3xl font-extrabold text-bms-deep">Coach page</h1>
        <p className="mt-3 text-muted">
          The coach page is not switched on yet. Set <code>ADMIN_PASSWORD</code> (8 characters or more) in Vercel and
          redeploy.
        </p>
      </main>
    );
  }
  if (!(await isAdmin())) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="font-display text-3xl font-extrabold text-bms-deep">Coaches only ⚾</h1>
        <p className="mt-2 text-muted">Enter the coach password.</p>
        <LoginForm />
      </main>
    );
  }
  return (
    <>
      <header className="border-b border-bms/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3">
          <span className="mr-2 font-display text-lg font-extrabold text-bms-deep">⚾ BMS Coaches</span>
          <nav aria-label="Coach pages" className="flex flex-wrap gap-1">
            {TABS.map((t) => (
              <Link
                key={t.id}
                href={t.href}
                aria-current={t.id === current ? "page" : undefined}
                className={`focus-ring rounded-full px-3 py-1.5 text-sm font-semibold ${
                  t.id === current ? "bg-bms text-white" : "text-bms hover:bg-bms-light"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex gap-2">
            <Link href="/team" className="focus-ring rounded-full border-2 border-bms/30 px-3 py-1 text-sm font-semibold">
              Team page
            </Link>
            <form action={logout}>
              <button className="focus-ring rounded-full border-2 border-bms/30 px-3 py-1 text-sm font-semibold">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
