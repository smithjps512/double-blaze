"use client";

import { useEffect, useState } from "react";
import type { KitchenSeat, KitchenView } from "@/lib/views";
import { Logo } from "./Logo";
import { Offline } from "./Offline";
import { post, useNow, usePoll } from "./usePoll";

/**
 * The kitchen tablet at the pass. The line cook taps a table when its food
 * is up: the bell rings out front. Tap the same table again when the server
 * picks it up. A mis-tap can be undone for a minute.
 */

const API = "/api/kitchen";

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function KitchenScreen() {
  const { data, error, offline, refresh } = usePoll<KitchenView>(API, 3000);
  const now = useNow();
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; ticketId?: string; at: number } | null>(null);

  const skew = data ? data.now - Date.now() : 0;
  const t = now + skew;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), toast.ticketId ? 10_000 : 4000);
    return () => clearTimeout(id);
  }, [toast]);

  const tap = async (seat: KitchenSeat) => {
    if (busy || !seat.seated) return;
    setBusy(seat.code);
    const label = seat.kind === "bar" ? `Bar ${seat.code.slice(3)}` : `Table ${seat.code}`;
    if (seat.ready.length) {
      const r = await post(API, { type: "food_picked_up", ticketId: seat.ready[0].id });
      setToast({ text: r.error ?? `${label} picked up.`, at: Date.now() });
    } else {
      const r = await post(API, { type: "food_ready", seatCode: seat.code });
      if (r.error) setToast({ text: r.error, at: Date.now() });
      else {
        await refresh();
        setToast({ text: `${label}: food up. The bell rang.`, at: Date.now(), ticketId: "pending:" + seat.code });
      }
    }
    setBusy(null);
    refresh();
  };

  const undo = async () => {
    if (!toast?.ticketId || !data) return;
    const code = toast.ticketId.replace("pending:", "");
    const ticket = data.seats.find((s) => s.code === code)?.ready.at(-1);
    if (!ticket) return;
    const r = await post(API, { type: "undo_food_ready", ticketId: ticket.id });
    setToast({ text: r.error ?? "Undone.", at: Date.now() });
    refresh();
  };

  if (!data) {
    return <div className="kiosk flex min-h-screen items-center justify-center text-xl text-muted">{error ?? "Loading..."}</div>;
  }

  if (!data.open) {
    return (
      <div className="kiosk flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
        <Logo className="h-40 w-auto" />
        <h1 className="text-3xl font-black">The day is not open yet.</h1>
        <p className="text-lg text-muted">Open it on the staff screen behind the bar.</p>
      </div>
    );
  }

  const tables = data.seats.filter((s) => s.kind === "table");
  const bar = data.seats.filter((s) => s.kind === "bar");

  return (
    <div className="kiosk flex h-screen flex-col overflow-hidden bg-ink text-white">
      <Offline show={offline} />
      <header className="flex items-center gap-4 px-5 py-3">
        <h1 className="flex-1 text-2xl font-black">Kitchen · tap a table when food is up</h1>
        <ComingUp c={data.comingUp} />
      </header>
      <main className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4">
        <div className="grid flex-[2] grid-cols-5 gap-3">
          {tables.map((s) => (
            <Tile key={s.code} seat={s} now={t} escalate={data.escalateSeconds} busy={busy === s.code} onTap={() => tap(s)} />
          ))}
        </div>
        <p className="text-sm font-bold uppercase tracking-wider text-white/60">Bar</p>
        <div className="grid flex-1 grid-cols-9 gap-2">
          {bar.map((s) => (
            <Tile key={s.code} seat={s} now={t} escalate={data.escalateSeconds} busy={busy === s.code} small onTap={() => tap(s)} />
          ))}
        </div>
      </main>
      {toast && (
        <div className="fixed inset-x-0 bottom-0 flex items-center gap-4 bg-white px-6 py-4 text-ink" role="status">
          <p className="flex-1 text-xl font-bold">{toast.text}</p>
          {toast.ticketId && (
            <button className="btn-dark" onClick={undo}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function Tile({ seat, now, escalate, busy, small, onTap }: { seat: KitchenSeat; now: number; escalate: number; busy: boolean; small?: boolean; onTap: () => void }) {
  const up = seat.ready[0];
  const age = up ? now - up.readyAt : 0;
  const late = up && age >= escalate * 1000;
  const name = seat.kind === "bar" ? seat.code.slice(3) : seat.code;
  const look = !seat.seated
    ? "bg-white/5 text-white/30 border-white/10"
    : up
      ? late
        ? "bg-joe text-white border-joe"
        : "bg-food text-ink border-food"
      : "bg-white text-ink border-white";
  return (
    <button
      onClick={onTap}
      disabled={!seat.seated || busy}
      className={`focus-ring flex flex-col rounded-3xl border-4 text-left transition active:scale-[0.97] ${look} ${small ? "p-2" : "p-4"} ${busy ? "opacity-60" : ""}`}
      aria-label={`${seat.kind === "bar" ? "Bar" : "Table"} ${name}${up ? ", food up, tap when picked up" : seat.seated ? ", tap when food is up" : ", empty"}`}
    >
      <span className={`font-black leading-none ${small ? "text-3xl" : "text-5xl"}`}>{name}</span>
      {seat.seated && !small && (
        <span className="mt-1 truncate text-base font-semibold opacity-80">
          {seat.name} · {seat.size}
        </span>
      )}
      <span className={`mt-auto font-black ${small ? "text-sm" : "text-2xl"}`}>
        {up ? (small ? clock(age) : `UP ${clock(age)}`) : seat.seated ? (small ? "" : "Tap: food up") : ""}
      </span>
      {up && !small && <span className="text-sm font-bold opacity-80">Tap when picked up</span>}
    </button>
  );
}

function ComingUp({ c }: { c: KitchenView["comingUp"] }) {
  return (
    <div className="flex gap-2 text-center">
      <Stat n={c.guests15} label="seated 15 min" />
      <Stat n={c.guests30} label="seated 30 min" />
      <Stat n={c.waitingGuests} label={`waiting (${c.waitingParties})`} />
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-2xl bg-white/10 px-4 py-1.5">
      <p className="text-2xl font-black leading-tight">{n}</p>
      <p className="text-xs font-semibold uppercase tracking-wide text-white/70">{label}</p>
    </div>
  );
}
