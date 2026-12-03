"use client";

import { useState, useTransition } from "react";
import { saveBoxScore } from "@/app/admin/team-actions";
import { emptyLine, isEmptyLine, STAT_FIELDS, STAT_MAX, validateLine, type BattingLine, type StatKey } from "@/lib/stats";

export interface EditorPlayer {
  id: string;
  name: string;
  jersey: number | null;
}

/**
 * Phone-first box score entry: one card per player with big minus and plus
 * buttons, so a scorekeeper can fill it in at the fence. Nothing saves until
 * Save, and impossible lines (more hits than at bats) are flagged before
 * they are sent.
 */
export function BoxScoreEditor({
  gameId,
  players,
  initial,
}: {
  gameId: string;
  players: EditorPlayer[];
  initial: Record<string, BattingLine>;
}) {
  const [lines, setLines] = useState<Record<string, BattingLine>>(() =>
    Object.fromEntries(players.map((p) => [p.id, initial[p.id] ?? emptyLine()])),
  );
  const [open, setOpen] = useState<string | null>(players[0]?.id ?? null);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [serverProblems, setServerProblems] = useState<Record<string, string[]>>({});
  const [pending, startTransition] = useTransition();

  function bump(playerId: string, key: StatKey, delta: number) {
    setLines((all) => {
      const line = { ...all[playerId] };
      line[key] = Math.min(STAT_MAX[key], Math.max(0, line[key] + delta));
      return { ...all, [playerId]: line };
    });
    setDirty(true);
    setMessage(null);
    setServerProblems((p) => ({ ...p, [playerId]: [] }));
  }

  const localProblems = Object.fromEntries(players.map((p) => [p.id, validateLine(lines[p.id])]));
  const hasProblems = Object.values(localProblems).some((p) => p.length > 0);

  function save() {
    if (hasProblems) {
      setMessage({ ok: false, text: "Fix the lines marked in red, then save again." });
      return;
    }
    startTransition(async () => {
      const res = await saveBoxScore(gameId, lines);
      if (res.ok) {
        setDirty(false);
        setMessage({ ok: true, text: `Saved. ${res.saved} ${res.saved === 1 ? "player" : "players"} with stats.` });
      } else {
        setMessage({ ok: false, text: res.message });
        setServerProblems(res.problems ?? {});
      }
    });
  }

  if (players.length === 0) {
    return <p className="text-muted">Add players on the Roster tab first.</p>;
  }

  return (
    <div>
      <ul className="space-y-2">
        {players.map((p) => {
          const line = lines[p.id];
          const problems = [...localProblems[p.id], ...(serverProblems[p.id] ?? [])];
          const isOpen = open === p.id;
          return (
            <li key={p.id} className={`rounded-2xl bg-white shadow-card ${problems.length ? "ring-2 ring-stitch/60" : ""}`}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : p.id)}
                aria-expanded={isOpen}
                className="focus-ring flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left"
              >
                <span className="w-8 text-center font-display text-lg font-extrabold text-bms">{p.jersey ?? ""}</span>
                <span className="flex-1 font-semibold">{p.name}</span>
                <span className="text-sm text-muted">
                  {isEmptyLine(line) ? "No stats" : `${line.h}-for-${line.ab}${line.rbi ? `, ${line.rbi} RBI` : ""}`}
                </span>
                <span aria-hidden className="text-muted">
                  {isOpen ? "▲" : "▼"}
                </span>
              </button>
              {problems.length > 0 && (
                <p className="px-4 pb-2 text-sm font-semibold text-stitch">{problems.join(". ")}</p>
              )}
              {isOpen && (
                <div className="grid grid-cols-2 gap-2 border-t border-bms/10 p-3 sm:grid-cols-4 lg:grid-cols-6">
                  {STAT_FIELDS.map((f) => (
                    <div key={f.key} className="rounded-xl bg-chalk p-2 text-center">
                      <div className="text-xs font-bold text-muted" title={f.help || f.name}>
                        {f.label} <span className="font-normal">{f.name}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => bump(p.id, f.key, -1)}
                          aria-label={`${f.name} minus one for ${p.name}`}
                          className="focus-ring h-10 w-10 rounded-full bg-white text-xl font-bold text-bms shadow"
                        >
                          −
                        </button>
                        <span className="min-w-[2ch] font-display text-2xl font-extrabold" aria-live="polite">
                          {line[f.key]}
                        </span>
                        <button
                          type="button"
                          onClick={() => bump(p.id, f.key, 1)}
                          aria-label={`${f.name} plus one for ${p.name}`}
                          className="focus-ring h-10 w-10 rounded-full bg-bms text-xl font-bold text-white shadow"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-0 mt-4 flex flex-wrap items-center gap-3 border-t border-bms/10 bg-chalk/95 py-3 backdrop-blur">
        <button
          type="button"
          onClick={save}
          disabled={pending || !dirty}
          className="focus-ring rounded-full bg-bms px-6 py-3 font-bold text-white hover:bg-bms-dark disabled:opacity-50"
        >
          {pending ? "Saving..." : dirty ? "Save box score" : "Saved"}
        </button>
        {message && (
          <p role="status" className={`font-semibold ${message.ok ? "text-grass" : "text-stitch"}`}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
