"use client";

import { useActionState, useEffect, useRef } from "react";
import { savePlayer, type FormResult } from "@/app/admin/team-actions";
import { FIELD_POSITIONS } from "@/lib/roster";
import { GRADES } from "@/lib/signup";
import type { Player } from "@/lib/team-data";

const input = "focus-ring w-full rounded-xl border-2 border-bms/20 bg-white px-3 py-2";

export function PlayerForm({ player }: { player?: Player }) {
  const [result, action, pending] = useActionState<FormResult, FormData>(savePlayer, null);
  const formRef = useRef<HTMLFormElement>(null);

  // After adding a new player, clear the form for the next one.
  useEffect(() => {
    if (result?.ok && !player) formRef.current?.reset();
  }, [result, player]);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      {player && <input type="hidden" name="id" value={player.id} />}
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="text-sm font-semibold sm:col-span-1">
          First name
          <input name="first_name" required maxLength={50} defaultValue={player?.first_name} className={`${input} mt-1`} />
        </label>
        <label className="text-sm font-semibold sm:col-span-1">
          Last name
          <input name="last_name" required maxLength={50} defaultValue={player?.last_name} className={`${input} mt-1`} />
        </label>
        <label className="text-sm font-semibold">
          Grade
          <select name="grade" required defaultValue={player?.grade ?? ""} className={`${input} mt-1`}>
            <option value="" disabled>
              Pick
            </option>
            {GRADES.map((g) => (
              <option key={g} value={g}>
                {g}th
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-semibold">
          Jersey #
          <input
            name="jersey_number"
            inputMode="numeric"
            pattern="[0-9]{1,2}"
            defaultValue={player?.jersey_number ?? ""}
            className={`${input} mt-1`}
          />
        </label>
      </div>

      <PositionPicker name="can_play" label="Can play" hint="Positions they play now" selected={player?.can_play ?? []} />
      <PositionPicker
        name="willing_to_play"
        label="Willing to play"
        hint="Positions they would try"
        selected={player?.willing_to_play ?? []}
      />

      <div className="flex flex-wrap items-center gap-3">
        <button
          disabled={pending}
          className="focus-ring rounded-full bg-bms px-5 py-2.5 font-bold text-white hover:bg-bms-dark disabled:opacity-70"
        >
          {pending ? "Saving..." : player ? "Save changes" : "Add player"}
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

function PositionPicker({ name, label, hint, selected }: { name: string; label: string; hint: string; selected: string[] }) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">
        {label} <span className="font-normal text-muted">({hint})</span>
      </legend>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {FIELD_POSITIONS.map((p) => (
          <label key={p.id}>
            <input type="checkbox" name={name} value={p.id} defaultChecked={selected.includes(p.id)} className="peer sr-only" />
            <span className="chip min-h-0 px-3 py-1.5 text-sm" title={p.label}>
              {p.short}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
