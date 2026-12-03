import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGameForm, parsePlayerForm, playerFromSignup } from "./roster";

function fd(entries: [string, string][]): FormData {
  const f = new FormData();
  for (const [k, v] of entries) f.append(k, v);
  return f;
}

test("player form: cleans names, drops unknown and duplicate positions", () => {
  const r = parsePlayerForm(
    fd([
      ["first_name", " Sam "],
      ["last_name", "Rivera"],
      ["grade", "7"],
      ["jersey_number", "12"],
      ["can_play", "short"],
      ["can_play", "bogus"],
      ["willing_to_play", "short"],
      ["willing_to_play", "pitcher"],
      ["willing_to_play", "not_sure"],
    ]),
  );
  assert.ok(r.ok);
  assert.equal(r.data.firstName, "Sam");
  assert.equal(r.data.jerseyNumber, 12);
  assert.deepEqual(r.data.canPlay, ["short"]);
  assert.deepEqual(r.data.willingToPlay, ["pitcher"]);
});

test("player form: blank jersey is allowed, bad ones are not", () => {
  const base: [string, string][] = [["first_name", "A"], ["last_name", "B"], ["grade", "6"]];
  const blank = parsePlayerForm(fd(base));
  assert.ok(blank.ok && blank.data.jerseyNumber === null);
  assert.ok(!parsePlayerForm(fd([...base, ["jersey_number", "100"]])).ok);
  assert.ok(!parsePlayerForm(fd([["first_name", "A"], ["last_name", "B"], ["grade", "9"]])).ok);
});

test("sign up to player: experience decides can play vs willing", () => {
  const vet = playerFromSignup({ first_name: "A", last_name: "B", grade: 8, positions: ["catcher", "not_sure"], years_played: 3 });
  assert.deepEqual(vet.canPlay, ["catcher"]);
  assert.deepEqual(vet.willingToPlay, []);
  const rookie = playerFromSignup({ first_name: "C", last_name: "D", grade: 6, positions: ["left", "not_sure"], years_played: 0 });
  assert.deepEqual(rookie.canPlay, []);
  assert.deepEqual(rookie.willingToPlay, ["left"]);
});

test("game form: scores are both or neither", () => {
  const base: [string, string][] = [["game_date", "2027-03-15"], ["opponent", "Christiansburg"], ["home_away", "away"]];
  const r = parseGameForm(fd(base));
  assert.ok(r.ok && r.data.homeAway === "away" && r.data.teamRuns === null);
  assert.ok(!parseGameForm(fd([...base, ["team_runs", "5"]])).ok);
  const scored = parseGameForm(fd([...base, ["team_runs", "5"], ["opponent_runs", "3"], ["start_time", "16:30"]]));
  assert.ok(scored.ok && scored.data.teamRuns === 5 && scored.data.startTime === "16:30");
  assert.ok(!parseGameForm(fd([["game_date", "nope"], ["opponent", "X"]])).ok);
});
