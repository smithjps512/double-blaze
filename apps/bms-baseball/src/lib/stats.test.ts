import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addLines,
  emptyLine,
  formatRate,
  leaderBoards,
  parseLine,
  rates,
  seasonByPlayer,
  validateLine,
  type BattingLine,
} from "./stats";

const line = (over: Partial<BattingLine>): BattingLine => ({ ...emptyLine(), ...over });

test("rates use the standard formulas", () => {
  // 3 AB, 2 H (one double), 1 BB, 1 SF
  const r = rates(line({ ab: 3, h: 2, doubles: 1, bb: 1, sf: 1 }));
  assert.equal(r.avg, 2 / 3);
  assert.equal(r.obp, 3 / 5); // (2+1+0) / (3+1+0+1)
  assert.equal(r.slg, 3 / 3); // 1 single + 2 for the double
  assert.equal(r.ops, 3 / 5 + 1);
});

test("rates are null with nothing to divide", () => {
  const r = rates(line({ bb: 0 }));
  assert.deepEqual(r, { avg: null, obp: null, slg: null, ops: null });
  // Walked twice, never an official at bat: no AVG, but a perfect OBP.
  const w = rates(line({ bb: 2 }));
  assert.equal(w.avg, null);
  assert.equal(w.obp, 1);
});

test("formatRate looks like a baseball card", () => {
  assert.equal(formatRate(1 / 3), ".333");
  assert.equal(formatRate(1), "1.000");
  assert.equal(formatRate(0), ".000");
  assert.equal(formatRate(null), "---");
});

test("parseLine accepts blanks as zero and rejects junk", () => {
  assert.deepEqual(parseLine({ ab: "3", h: "1" }), line({ ab: 3, h: 1 }));
  assert.equal(parseLine({ ab: "-1" }), null);
  assert.equal(parseLine({ ab: "1.5" }), null);
  assert.equal(parseLine({ ab: "16" }), null);
  assert.equal(parseLine({ rbi: "20" })?.rbi, 20);
});

test("validateLine catches impossible lines", () => {
  assert.deepEqual(validateLine(line({ ab: 3, h: 1, hr: 1 })), []);
  assert.ok(validateLine(line({ ab: 1, h: 2 })).length > 0);
  assert.ok(validateLine(line({ ab: 3, h: 1, doubles: 1, hr: 1 })).length > 0);
  assert.ok(validateLine(line({ ab: 3, h: 2, so: 2 })).length > 0);
});

test("season totals and games played", () => {
  const seasons = seasonByPlayer([
    { player_id: "a", game_id: "g1", line: line({ ab: 3, h: 1 }) },
    { player_id: "a", game_id: "g2", line: line({ ab: 4, h: 2, rbi: 3 }) },
    { player_id: "a", game_id: "g3", line: emptyLine() }, // did not bat
    { player_id: "b", game_id: "g1", line: line({ bb: 1 }) },
  ]);
  const a = seasons.find((s) => s.playerId === "a")!;
  assert.equal(a.games, 2);
  assert.deepEqual(a.totals, addLines([line({ ab: 3, h: 1 }), line({ ab: 4, h: 2, rbi: 3 })]));
  assert.equal(a.rates.avg, 3 / 7);
});

test("leaders: rate stats need enough plate appearances", () => {
  const seasons = seasonByPlayer([
    { player_id: "lucky", game_id: "g1", line: line({ ab: 1, h: 1 }) },
    { player_id: "steady", game_id: "g1", line: line({ ab: 3, h: 1 }) },
    { player_id: "steady", game_id: "g2", line: line({ ab: 3, h: 2, sb: 2 }) },
  ]);
  const boards = leaderBoards(seasons, 2);
  const avg = boards.find((b) => b.key === "avg")!;
  assert.deepEqual(avg.leaders.map((l) => l.playerId), ["steady"]);
  assert.equal(avg.leaders[0].display, ".500");
  const hits = boards.find((b) => b.key === "h")!;
  assert.deepEqual(hits.leaders.map((l) => l.playerId), ["steady", "lucky"]);
  const sb = boards.find((b) => b.key === "sb")!;
  assert.deepEqual(sb.leaders.map((l) => l.playerId), ["steady"]);
});
