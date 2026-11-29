"use client";

/**
 * The digital bell, made with the Web Audio API so there is no sound file
 * to load or lose. "ready" is a bright two-note ding. "late" is a different,
 * warmer three-note pattern for food that has waited too long: distinct,
 * but not rude.
 */

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

/** Browsers only allow sound after a tap. Call this from a tap handler. */
export async function unlockSound(): Promise<boolean> {
  const a = audio();
  if (!a) return false;
  if (a.state !== "running") await a.resume().catch(() => undefined);
  return a.state === "running";
}

export function soundReady(): boolean {
  return ctx?.state === "running";
}

function bell(a: AudioContext, freq: number, start: number, length: number, volume: number) {
  // A bell is a fundamental plus a few inharmonic partials that die away.
  const partials: [number, number][] = [
    [1, 1],
    [2.76, 0.35],
    [5.4, 0.15],
  ];
  for (const [ratio, gain] of partials) {
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(volume * gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(g).connect(a.destination);
    osc.start(start);
    osc.stop(start + length + 0.05);
  }
}

export function chime(kind: "ready" | "late") {
  const a = audio();
  if (!a || a.state !== "running") return;
  const t = a.currentTime + 0.02;
  if (kind === "ready") {
    bell(a, 1318.5, t, 1.4, 0.5); // E6
    bell(a, 1046.5, t + 0.28, 1.8, 0.5); // C6
  } else {
    bell(a, 523.25, t, 1.2, 0.55); // C5
    bell(a, 659.25, t + 0.22, 1.2, 0.55); // E5
    bell(a, 523.25, t + 0.44, 1.8, 0.55); // C5
  }
}

const clips = new Map<string, HTMLAudioElement>();

/** Load a recorded sound ahead of time so it plays the moment food is up. */
export function preloadSound(id: string | null) {
  if (!id || clips.has(id) || typeof Audio === "undefined") return;
  const el = new Audio(`/api/sounds/${id}`);
  el.preload = "auto";
  clips.set(id, el);
}

/**
 * Play the manager's recorded sound for this moment, or the built-in ding
 * when none is chosen or the recording will not play.
 */
export function ring(kind: "ready" | "late", id: string | null) {
  if (!id) return chime(kind);
  preloadSound(id);
  const el = clips.get(id)!;
  try {
    el.currentTime = 0;
    el.play().catch(() => chime(kind));
  } catch {
    chime(kind);
  }
}

/** A tap unlocks both the built-in ding and recorded sounds. */
export async function unlockAll(): Promise<boolean> {
  const ok = await unlockSound();
  for (const el of clips.values()) {
    el.muted = true;
    await el.play().then(() => el.pause()).catch(() => undefined);
    el.muted = false;
    el.currentTime = 0;
  }
  return ok;
}
