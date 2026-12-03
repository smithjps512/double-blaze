"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveGame, type FormResult } from "@/app/admin/team-actions";
import type { Game } from "@/lib/team-data";

const input = "focus-ring w-full rounded-xl border-2 border-bms/20 bg-white px-3 py-2";

export function GameForm({ game }: { game?: Game }) {
  const [result, action, pending] = useActionState<FormResult, FormData>(saveGame, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (result?.ok && !game) formRef.current?.reset();
  }, [result, game]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      {game && <input type="hidden" name="id" value={game.id} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-semibold">
          Date
          <input type="date" name="game_date" required defaultValue={game?.game_date} className={`${input} mt-1`} />
        </label>
        <label className="text-sm font-semibold">
          Start time
          <input type="time" name="start_time" defaultValue={game?.start_time?.slice(0, 5) ?? ""} className={`${input} mt-1`} />
        </label>
        <label className="text-sm font-semibold">
          Home or away
          <select name="home_away" defaultValue={game?.home_away ?? "home"} className={`${input} mt-1`}>
            <option value="home">Home</option>
            <option value="away">Away</option>
          </select>
        </label>
        <label className="text-sm font-semibold sm:col-span-2">
          Opponent
          <input name="opponent" required maxLength={80} defaultValue={game?.opponent} className={`${input} mt-1`} />
        </label>
        <label className="text-sm font-semibold">
          Field / location
          <input name="location" maxLength={120} defaultValue={game?.location ?? ""} className={`${input} mt-1`} />
        </label>
      </div>
      {game && (
        <fieldset className="grid max-w-sm grid-cols-2 gap-3">
          <legend className="mb-1 text-sm font-semibold">Final score (leave blank until the game is played)</legend>
          <label className="text-sm">
            BMS
            <input name="team_runs" inputMode="numeric" defaultValue={game.team_runs ?? ""} className={`${input} mt-1`} />
          </label>
          <label className="text-sm">
            {game.opponent}
            <input name="opponent_runs" inputMode="numeric" defaultValue={game.opponent_runs ?? ""} className={`${input} mt-1`} />
          </label>
        </fieldset>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={pending}
          className="focus-ring rounded-full bg-bms px-5 py-2.5 font-bold text-white hover:bg-bms-dark disabled:opacity-70"
        >
          {pending ? "Saving..." : game ? "Save game" : "Add game"}
        </button>
        {result && (
          <p role="status" className={`font-semibold ${result.ok ? "text-grass" : "text-stitch"}`}>
            {result.message}
          </p>
        )}
      </div>
    </form>
  );
}
