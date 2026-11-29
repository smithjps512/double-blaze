"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";

/**
 * Keep a screen in step with the floor: fetch now, then every `ms`, and
 * right away when the server says something changed (a Supabase Realtime
 * broadcast that carries no data). Shows when the connection drops so staff
 * know to fall back to the bell and the clipboard.
 */

const FLOOR_TOPIC = "joes-floor";

type Listener = () => void;
const listeners = new Set<Listener>();
let subscribed = false;

/** One Realtime subscription per page, shared by every poll on it. */
function onFloorChange(fn: Listener): () => void {
  listeners.add(fn);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!subscribed && url && key) {
    subscribed = true;
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    client
      .channel(FLOOR_TOPIC)
      .on("broadcast", { event: "changed" }, () => listeners.forEach((l) => l()))
      .subscribe();
  }
  return () => {
    listeners.delete(fn);
  };
}

export function usePoll<T>(url: string, ms: number) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const failures = useRef(0);
  const inFlight = useRef(false);
  const again = useRef(false);

  const refresh = useCallback(async () => {
    // Collapse bursts of nudges into one fetch at a time.
    if (inFlight.current) {
      again.current = true;
      return;
    }
    inFlight.current = true;
    try {
      const res = await fetch(url, { cache: "no-store" });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error ?? "Something went wrong.");
      } else {
        setData(body as T);
        setError(null);
        failures.current = 0;
        setOffline(false);
      }
    } catch {
      failures.current += 1;
      if (failures.current >= 3) setOffline(true);
    } finally {
      inFlight.current = false;
      if (again.current) {
        again.current = false;
        refresh();
      }
    }
  }, [url]);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, ms);
    const stop = onFloorChange(refresh);
    return () => {
      clearInterval(id);
      stop();
    };
  }, [refresh, ms]);

  return { data, error, offline, refresh };
}

/** POST an action; returns the error message, or null when it worked. */
export async function post(url: string, payload: unknown): Promise<{ error: string | null; data: Record<string, unknown> }> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { error: res.ok ? null : (data.error ?? "Something went wrong."), data };
  } catch {
    return { error: "No connection. Check the Wi-Fi and try again.", data: {} };
  }
}

/** A clock that ticks every second, for timers and holds. */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}
