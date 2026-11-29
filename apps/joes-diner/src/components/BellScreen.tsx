"use client";

import { useEffect, useRef, useState } from "react";
import type { KitchenView } from "@/lib/views";
import { preloadSound, ring, unlockAll } from "./chime";
import { Logo } from "./Logo";
import { Offline } from "./Offline";
import { useNow, usePoll } from "./usePoll";

/**
 * The bell monitor in the serving area, facing staff. Big tiles for food
 * that is up, oldest first, with timers. A ding when food goes up, and a
 * different tone (once per plate) when it has waited too long.
 */

const clock = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function BellScreen() {
  const { data, error, offline } = usePoll<KitchenView>("/api/kitchen", 3000);
  const now = useNow(500);
  const [sound, setSound] = useState(false);
  const seen = useRef<Set<string> | null>(null);
  const escalated = useRef<Set<string>>(new Set());

  const skew = data ? data.now - Date.now() : 0;
  const t = now + skew;

  // Ding for each new plate (not for plates already up when the screen loads).
  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.ready.map((r) => r.id));
    if (seen.current === null) {
      seen.current = ids;
      return;
    }
    const fresh = data.ready.filter((r) => !seen.current!.has(r.id));
    if (fresh.length) ring("ready", data.sounds.ready);
    seen.current = ids;
  }, [data]);

  // A different tone, once per plate, when it has waited too long.
  useEffect(() => {
    if (!data) return;
    for (const r of data.ready) {
      if (t - r.readyAt >= data.escalateSeconds * 1000 && !escalated.current.has(r.id)) {
        escalated.current.add(r.id);
        ring("late", data.sounds.late);
      }
    }
  }, [data, t]);

  // Load the manager's chosen sounds as soon as we know them.
  useEffect(() => {
    if (!data) return;
    preloadSound(data.sounds.ready);
    preloadSound(data.sounds.late);
  }, [data?.sounds.ready, data?.sounds.late]); // eslint-disable-line react-hooks/exhaustive-deps

  const turnOn = async () => {
    const ok = await unlockAll();
    setSound(ok);
    if (ok && data) ring("ready", data.sounds.ready);
  };

  if (!data) return <div className="kiosk flex min-h-screen items-center justify-center bg-ink text-xl text-white/70">{error ?? "Loading..."}</div>;

  return (
    <div className="kiosk flex h-screen flex-col overflow-hidden bg-ink text-white" onClick={() => !sound && turnOn()}>
      <Offline show={offline} />
      {!sound && (
        <button className="bg-food px-6 py-4 text-center text-2xl font-black text-ink" onClick={turnOn}>
          Tap anywhere to turn on the bell sound
        </button>
      )}
      {data.ready.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 opacity-60">
          <Logo className="h-48 w-auto rounded-3xl bg-white p-2" />
          <p className="text-4xl font-black">No food up</p>
        </div>
      ) : (
        <main className="grid flex-1 auto-rows-fr grid-cols-3 gap-4 p-4">
          {data.ready.slice(0, 9).map((r) => {
            const age = t - r.readyAt;
            const late = age >= data.escalateSeconds * 1000;
            return (
              <div key={r.id} className={`flex flex-col justify-between rounded-[2rem] p-6 ${late ? "bg-joe text-white" : "bg-food text-ink"}`}>
                <p className="font-display font-black tracking-tight text-7xl leading-none">{r.label.replace("Table ", "")}</p>
                <div>
                  <p className="truncate text-2xl font-bold">{r.server ?? "No server"}</p>
                  <p className="truncate text-lg opacity-80">
                    {r.name} · {r.size}
                  </p>
                </div>
                <p className="text-5xl font-black tabular-nums">{clock(age)}</p>
              </div>
            );
          })}
          {data.ready.length > 9 && <p className="col-span-3 text-center text-2xl font-black">+{data.ready.length - 9} more</p>}
        </main>
      )}
    </div>
  );
}
