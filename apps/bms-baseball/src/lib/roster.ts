import { GRADES, POSITIONS, type Grade } from "./signup";

/** Real field positions (the sign up form's "Not sure yet" is not one). */
export const FIELD_POSITIONS = POSITIONS.filter((p) => p.id !== "not_sure");
const FIELD_IDS = FIELD_POSITIONS.map((p) => p.id) as string[];

export interface PlayerInput {
  firstName: string;
  lastName: string;
  jerseyNumber: number | null;
  grade: Grade;
  canPlay: string[];
  willingToPlay: string[];
}

function clean(v: FormDataEntryValue | null): string {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
}

function positions(values: FormDataEntryValue[]): string[] {
  const set = new Set(values.map(String));
  return FIELD_IDS.filter((id) => set.has(id));
}

export function parsePlayerForm(fd: FormData): { ok: true; data: PlayerInput } | { ok: false; error: string } {
  const firstName = clean(fd.get("first_name"));
  const lastName = clean(fd.get("last_name"));
  if (!firstName || !lastName) return { ok: false, error: "First and last name are both needed." };
  if (firstName.length > 50 || lastName.length > 50) return { ok: false, error: "Names are limited to 50 characters." };

  const grade = Number(fd.get("grade"));
  if (!GRADES.includes(grade as Grade)) return { ok: false, error: "Pick grade 6, 7, or 8." };

  const jerseyRaw = clean(fd.get("jersey_number"));
  const jersey = jerseyRaw === "" ? null : Number(jerseyRaw);
  if (jersey !== null && (!Number.isInteger(jersey) || jersey < 0 || jersey > 99)) {
    return { ok: false, error: "Jersey numbers go from 0 to 99." };
  }

  const canPlay = positions(fd.getAll("can_play"));
  // A position they already play does not also need to be "willing".
  const willingToPlay = positions(fd.getAll("willing_to_play")).filter((p) => !canPlay.includes(p));

  return { ok: true, data: { firstName, lastName, jerseyNumber: jersey, grade: grade as Grade, canPlay, willingToPlay } };
}

/**
 * A sign up becomes a roster player. Kids who have played before go in as
 * "can play" at the positions they picked; first-timers go in as "willing".
 * The coach adjusts after tryouts either way.
 */
export function playerFromSignup(s: {
  first_name: string;
  last_name: string;
  grade: number;
  positions: string[];
  years_played: number;
}): Omit<PlayerInput, "jerseyNumber"> {
  const picked = s.positions.filter((p) => FIELD_IDS.includes(p));
  return {
    firstName: s.first_name,
    lastName: s.last_name,
    grade: s.grade as Grade,
    canPlay: s.years_played > 0 ? picked : [],
    willingToPlay: s.years_played > 0 ? [] : picked,
  };
}

export interface GameInput {
  gameDate: string;
  startTime: string | null;
  opponent: string;
  homeAway: "home" | "away";
  location: string | null;
  teamRuns: number | null;
  opponentRuns: number | null;
}

function runs(v: string): number | null | undefined {
  if (v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 99 ? n : undefined;
}

export function parseGameForm(fd: FormData): { ok: true; data: GameInput } | { ok: false; error: string } {
  const gameDate = clean(fd.get("game_date"));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(gameDate) || Number.isNaN(Date.parse(gameDate))) {
    return { ok: false, error: "Pick a game date." };
  }
  const startTime = clean(fd.get("start_time")) || null;
  if (startTime && !/^\d{2}:\d{2}(:\d{2})?$/.test(startTime)) return { ok: false, error: "That start time does not look right." };

  const opponent = clean(fd.get("opponent"));
  if (!opponent) return { ok: false, error: "Who is the game against?" };
  if (opponent.length > 80) return { ok: false, error: "Opponent name is limited to 80 characters." };

  const homeAway = clean(fd.get("home_away")) === "away" ? "away" : "home";
  const location = clean(fd.get("location")).slice(0, 120) || null;

  const teamRuns = runs(clean(fd.get("team_runs")));
  const opponentRuns = runs(clean(fd.get("opponent_runs")));
  if (teamRuns === undefined || opponentRuns === undefined) return { ok: false, error: "Scores are whole numbers from 0 to 99." };
  if ((teamRuns === null) !== (opponentRuns === null)) return { ok: false, error: "Enter both scores, or leave both blank." };

  return { ok: true, data: { gameDate, startTime, opponent, homeAway, location, teamRuns, opponentRuns } };
}
