"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { parseGameForm, parsePlayerForm, playerFromSignup } from "@/lib/roster";
import { isEmptyLine, parseLine, validateLine } from "@/lib/stats";
import { getServiceClient, TABLE } from "@/lib/supabase";
import { isUuid } from "@/lib/team-data";

async function db() {
  if (!(await isAdmin())) redirect("/admin");
  const client = getServiceClient();
  if (!client) throw new Error("The database is not connected.");
  return client;
}

function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/team", "layout");
}

export type FormResult = { ok: boolean; message: string } | null;

// ------------------------------------------------------------------ players

export async function savePlayer(_prev: FormResult, fd: FormData): Promise<FormResult> {
  const client = await db();
  const parsed = parsePlayerForm(fd);
  if (!parsed.ok) return { ok: false, message: parsed.error };
  const p = parsed.data;
  const row = {
    first_name: p.firstName,
    last_name: p.lastName,
    jersey_number: p.jerseyNumber,
    grade: p.grade,
    can_play: p.canPlay,
    willing_to_play: p.willingToPlay,
  };
  const id = String(fd.get("id") ?? "");
  const { error } = isUuid(id)
    ? await client.from("bmsb_players").update(row).eq("id", id)
    : await client.from("bmsb_players").insert(row);
  if (error) return { ok: false, message: `Could not save: ${error.message}` };
  refresh();
  if (isUuid(id)) redirect("/admin/roster");
  return { ok: true, message: `${p.firstName} ${p.lastName} added to the roster.` };
}

export async function setPlayerActive(fd: FormData): Promise<void> {
  const client = await db();
  const id = String(fd.get("id") ?? "");
  if (!isUuid(id)) return;
  await client.from("bmsb_players").update({ active: fd.get("active") === "true" }).eq("id", id);
  refresh();
}

export async function deletePlayer(fd: FormData): Promise<void> {
  const client = await db();
  const id = String(fd.get("id") ?? "");
  if (isUuid(id)) await client.from("bmsb_players").delete().eq("id", id);
  refresh();
  redirect("/admin/roster");
}

export async function addFromSignup(fd: FormData): Promise<void> {
  const client = await db();
  const signupId = String(fd.get("signup_id") ?? "");
  if (!isUuid(signupId)) return;
  const { data: s } = await client.from(TABLE).select("*").eq("id", signupId).maybeSingle();
  if (!s) return;
  const p = playerFromSignup(s);
  // The unique index on signup_id makes a double click harmless.
  await client.from("bmsb_players").upsert(
    {
      first_name: p.firstName,
      last_name: p.lastName,
      grade: p.grade,
      can_play: p.canPlay,
      willing_to_play: p.willingToPlay,
      signup_id: signupId,
    },
    { onConflict: "signup_id", ignoreDuplicates: true },
  );
  refresh();
}

// -------------------------------------------------------------------- games

export async function saveGame(_prev: FormResult, fd: FormData): Promise<FormResult> {
  const client = await db();
  const parsed = parseGameForm(fd);
  if (!parsed.ok) return { ok: false, message: parsed.error };
  const g = parsed.data;
  const row = {
    game_date: g.gameDate,
    start_time: g.startTime,
    opponent: g.opponent,
    home_away: g.homeAway,
    location: g.location,
    team_runs: g.teamRuns,
    opponent_runs: g.opponentRuns,
  };
  const id = String(fd.get("id") ?? "");
  const { error } = isUuid(id)
    ? await client.from("bmsb_games").update(row).eq("id", id)
    : await client.from("bmsb_games").insert(row);
  if (error) return { ok: false, message: `Could not save: ${error.message}` };
  refresh();
  return { ok: true, message: isUuid(id) ? "Game saved." : `Game vs ${g.opponent} added.` };
}

export async function deleteGame(fd: FormData): Promise<void> {
  const client = await db();
  const id = String(fd.get("id") ?? "");
  if (isUuid(id)) await client.from("bmsb_games").delete().eq("id", id);
  refresh();
  redirect("/admin/games");
}

// ---------------------------------------------------------------- box score

export type BoxScoreResult = { ok: true; saved: number } | { ok: false; message: string; problems?: Record<string, string[]> };

/**
 * Save every player's line for one game in one go. Lines that are all zero
 * are removed, so "did not bat" leaves no row and does not count as a game
 * played.
 */
export async function saveBoxScore(gameId: string, lines: Record<string, Record<string, unknown>>): Promise<BoxScoreResult> {
  const client = await db();
  if (!isUuid(gameId)) return { ok: false, message: "Unknown game." };

  const upserts: Record<string, unknown>[] = [];
  const clear: string[] = [];
  const problems: Record<string, string[]> = {};

  for (const [playerId, raw] of Object.entries(lines)) {
    if (!isUuid(playerId)) continue;
    const line = parseLine(raw);
    if (!line) {
      problems[playerId] = ["Numbers must be whole numbers from 0 to 15"];
      continue;
    }
    const issues = validateLine(line);
    if (issues.length) {
      problems[playerId] = issues;
      continue;
    }
    if (isEmptyLine(line)) clear.push(playerId);
    else upserts.push({ game_id: gameId, player_id: playerId, ...line, updated_at: new Date().toISOString() });
  }

  if (Object.keys(problems).length) return { ok: false, message: "Fix the lines marked in red, then save again.", problems };

  if (upserts.length) {
    const { error } = await client.from("bmsb_batting").upsert(upserts, { onConflict: "game_id,player_id" });
    if (error) return { ok: false, message: `Could not save: ${error.message}` };
  }
  if (clear.length) {
    const { error } = await client.from("bmsb_batting").delete().eq("game_id", gameId).in("player_id", clear);
    if (error) return { ok: false, message: `Could not save: ${error.message}` };
  }
  refresh();
  return { ok: true, saved: upserts.length };
}
