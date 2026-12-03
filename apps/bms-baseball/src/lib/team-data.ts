import "server-only";
import { getServiceClient } from "./supabase";
import { STAT_KEYS, type BattingLine } from "./stats";

/**
 * Reads for the team pages and the coach pages. Every caller checks isAdmin
 * or isTeamMember first; these functions do not, because the service role
 * bypasses RLS and the check belongs at the page.
 */

export interface Player {
  id: string;
  first_name: string;
  last_name: string;
  jersey_number: number | null;
  grade: number;
  can_play: string[];
  willing_to_play: string[];
  signup_id: string | null;
  active: boolean;
}

export interface Game {
  id: string;
  game_date: string; // YYYY-MM-DD
  start_time: string | null; // HH:MM:SS
  opponent: string;
  home_away: "home" | "away";
  location: string | null;
  team_runs: number | null;
  opponent_runs: number | null;
}

export interface BattingRow extends BattingLine {
  game_id: string;
  player_id: string;
}

export type Loaded<T> = { ok: true; data: T } | { ok: false; error: string };

const NOT_CONNECTED = "The database is not connected. Check the Supabase env vars in Vercel.";

export async function loadPlayers(opts: { activeOnly?: boolean } = {}): Promise<Loaded<Player[]>> {
  const db = getServiceClient();
  if (!db) return { ok: false, error: NOT_CONNECTED };
  let q = db.from("bmsb_players").select("*").order("last_name").order("first_name");
  if (opts.activeOnly) q = q.eq("active", true);
  const { data, error } = await q;
  return error ? { ok: false, error: error.message } : { ok: true, data: (data ?? []) as Player[] };
}

export async function loadPlayer(id: string): Promise<Player | null> {
  const db = getServiceClient();
  if (!db || !isUuid(id)) return null;
  const { data } = await db.from("bmsb_players").select("*").eq("id", id).maybeSingle();
  return (data as Player | null) ?? null;
}

export async function loadGames(): Promise<Loaded<Game[]>> {
  const db = getServiceClient();
  if (!db) return { ok: false, error: NOT_CONNECTED };
  const { data, error } = await db.from("bmsb_games").select("*").order("game_date").order("start_time");
  return error ? { ok: false, error: error.message } : { ok: true, data: (data ?? []) as Game[] };
}

export async function loadGame(id: string): Promise<Game | null> {
  const db = getServiceClient();
  if (!db || !isUuid(id)) return null;
  const { data } = await db.from("bmsb_games").select("*").eq("id", id).maybeSingle();
  return (data as Game | null) ?? null;
}

export async function loadBatting(filter: { gameId?: string; playerId?: string } = {}): Promise<Loaded<BattingRow[]>> {
  const db = getServiceClient();
  if (!db) return { ok: false, error: NOT_CONNECTED };
  let q = db.from("bmsb_batting").select(["game_id", "player_id", ...STAT_KEYS].join(","));
  if (filter.gameId) q = q.eq("game_id", filter.gameId);
  if (filter.playerId) q = q.eq("player_id", filter.playerId);
  const { data, error } = await q;
  return error ? { ok: false, error: error.message } : { ok: true, data: (data ?? []) as unknown as BattingRow[] };
}

export function isUuid(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export function playerName(p: Pick<Player, "first_name" | "last_name">): string {
  return `${p.first_name} ${p.last_name}`;
}

/** A game has been played once it has a score. */
export function isPlayed(g: Game): boolean {
  return g.team_runs !== null && g.opponent_runs !== null;
}

export function resultLabel(g: Game): string {
  if (!isPlayed(g)) return "";
  const us = g.team_runs ?? 0;
  const them = g.opponent_runs ?? 0;
  return `${us > them ? "W" : us < them ? "L" : "T"} ${us}-${them}`;
}

export function formatGameDate(date: string): string {
  // Dates are plain calendar days; parse at noon UTC so no timezone shifts the day.
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatTime(time: string | null): string {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}${suffix}`;
}
