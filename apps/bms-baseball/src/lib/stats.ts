/**
 * Hitting stats: the box score fields, validation for one game's line, season
 * totals, the rate stats, and team leaders. Pure, so it is easy to test.
 *
 * Formulas (the standard ones):
 *   AVG = H / AB
 *   OBP = (H + BB + HBP) / (AB + BB + HBP + SF)
 *   SLG = (1B + 2*2B + 3*3B + 4*HR) / AB, where 1B = H - 2B - 3B - HR
 *   OPS = OBP + SLG
 */

export const STAT_FIELDS = [
  { key: "ab", label: "AB", name: "At bats", help: "Times up to bat, not counting walks, hit by pitch, or sac flies" },
  { key: "h", label: "H", name: "Hits", help: "All hits, including doubles, triples, and home runs" },
  { key: "doubles", label: "2B", name: "Doubles", help: "" },
  { key: "triples", label: "3B", name: "Triples", help: "" },
  { key: "hr", label: "HR", name: "Home runs", help: "" },
  { key: "r", label: "R", name: "Runs", help: "Times they crossed home plate" },
  { key: "rbi", label: "RBI", name: "Runs batted in", help: "" },
  { key: "bb", label: "BB", name: "Walks", help: "" },
  { key: "so", label: "K", name: "Strikeouts", help: "" },
  { key: "hbp", label: "HBP", name: "Hit by pitch", help: "" },
  { key: "sb", label: "SB", name: "Stolen bases", help: "" },
  { key: "sf", label: "SF", name: "Sac flies", help: "Fly out that scored a runner" },
] as const;

export type StatKey = (typeof STAT_FIELDS)[number]["key"];
export type BattingLine = Record<StatKey, number>;

export const STAT_KEYS: StatKey[] = STAT_FIELDS.map((f) => f.key);

export function emptyLine(): BattingLine {
  return Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as BattingLine;
}

/** Same caps as the database checks in migration 0064. */
export const STAT_MAX: Record<StatKey, number> = { ...Object.fromEntries(STAT_KEYS.map((k) => [k, 15])), rbi: 30 } as Record<
  StatKey,
  number
>;

/** Coerce untrusted input into a line. Returns null if any value is not a whole number in range. */
export function parseLine(input: Record<string, unknown>): BattingLine | null {
  const line = emptyLine();
  for (const k of STAT_KEYS) {
    const raw = input[k];
    const n = raw === undefined || raw === "" ? 0 : Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > STAT_MAX[k]) return null;
    line[k] = n;
  }
  return line;
}

/** Problems a scorekeeper can fix, in plain words. Empty means the line is fine. */
export function validateLine(line: BattingLine): string[] {
  const problems: string[] = [];
  if (line.h > line.ab) problems.push("More hits than at bats");
  if (line.so > line.ab) problems.push("More strikeouts than at bats");
  if (line.doubles + line.triples + line.hr > line.h) problems.push("Doubles + triples + home runs is more than hits");
  if (line.h + line.so > line.ab) problems.push("Hits + strikeouts is more than at bats");
  return problems;
}

export function isEmptyLine(line: BattingLine): boolean {
  return STAT_KEYS.every((k) => line[k] === 0);
}

/** Plate appearances we can see in the box score. */
export function plateAppearances(line: BattingLine): number {
  return line.ab + line.bb + line.hbp + line.sf;
}

export function addLines(lines: BattingLine[]): BattingLine {
  const total = emptyLine();
  for (const l of lines) for (const k of STAT_KEYS) total[k] += l[k];
  return total;
}

export interface Rates {
  avg: number | null;
  obp: number | null;
  slg: number | null;
  ops: number | null;
}

export function rates(t: BattingLine): Rates {
  const singles = t.h - t.doubles - t.triples - t.hr;
  const obpDen = t.ab + t.bb + t.hbp + t.sf;
  const avg = t.ab > 0 ? t.h / t.ab : null;
  const obp = obpDen > 0 ? (t.h + t.bb + t.hbp) / obpDen : null;
  const slg = t.ab > 0 ? (singles + 2 * t.doubles + 3 * t.triples + 4 * t.hr) / t.ab : null;
  const ops = obp !== null && slg !== null ? obp + slg : null;
  return { avg, obp, slg, ops };
}

/** Baseball style: .333, 1.000, and a dash when there is nothing to divide. */
export function formatRate(value: number | null): string {
  if (value === null) return "---";
  const s = value.toFixed(3);
  return s.startsWith("0") ? s.slice(1) : s;
}

export interface PlayerSeason {
  playerId: string;
  games: number;
  totals: BattingLine;
  rates: Rates;
}

/** Roll game lines up into one season line per player. Players with no lines are left out. */
export function seasonByPlayer(lines: { player_id: string; game_id: string; line: BattingLine }[]): PlayerSeason[] {
  const by = new Map<string, { games: Set<string>; lines: BattingLine[] }>();
  for (const l of lines) {
    const entry = by.get(l.player_id) ?? { games: new Set<string>(), lines: [] };
    if (plateAppearances(l.line) > 0) entry.games.add(l.game_id);
    entry.lines.push(l.line);
    by.set(l.player_id, entry);
  }
  return [...by.entries()].map(([playerId, e]) => {
    const totals = addLines(e.lines);
    return { playerId, games: e.games.size, totals, rates: rates(totals) };
  });
}

export interface Leader {
  playerId: string;
  value: number;
  display: string;
}

export interface LeaderBoard {
  key: string;
  label: string;
  leaders: Leader[];
}

/**
 * Top three in each category. Rate stats need enough plate appearances to
 * count (1 per team game played, the usual youth league rule of thumb), so
 * one lucky at bat does not lead the team.
 */
export function leaderBoards(seasons: PlayerSeason[], teamGames: number, top = 3): LeaderBoard[] {
  const minPa = Math.max(1, teamGames);
  const qualified = seasons.filter((s) => plateAppearances(s.totals) >= minPa);

  const rateBoard = (key: "avg" | "obp", label: string): LeaderBoard => ({
    key,
    label,
    leaders: qualified
      .filter((s) => s.rates[key] !== null)
      .sort((a, b) => (b.rates[key] ?? 0) - (a.rates[key] ?? 0) || b.totals.ab - a.totals.ab)
      .slice(0, top)
      .map((s) => ({ playerId: s.playerId, value: s.rates[key] ?? 0, display: formatRate(s.rates[key]) })),
  });

  const countBoard = (key: StatKey, label: string): LeaderBoard => ({
    key,
    label,
    leaders: seasons
      .filter((s) => s.totals[key] > 0)
      .sort((a, b) => b.totals[key] - a.totals[key])
      .slice(0, top)
      .map((s) => ({ playerId: s.playerId, value: s.totals[key], display: String(s.totals[key]) })),
  });

  return [
    rateBoard("avg", "Batting average"),
    rateBoard("obp", "On-base percentage"),
    countBoard("h", "Hits"),
    countBoard("rbi", "RBIs"),
    countBoard("r", "Runs"),
    countBoard("sb", "Stolen bases"),
  ];
}
