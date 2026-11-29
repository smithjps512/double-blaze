import { test } from "node:test";
import assert from "node:assert/strict";
import { harness } from "./test-helpers";
import { kitchenView } from "./views";

test("the kitchen view lists food that is up, oldest first, and the coming-up counts", () => {
  const h = harness();
  h.run({ type: "open_shift" });
  h.run({ type: "server_join", staffId: "s1", name: "Ann" });
  const a = h.run({ type: "check_in", name: "A", size: 4, choice: "table", source: "counter", allHere: true }).visitId!;
  h.run({ type: "seat", visitId: a, seatCodes: ["101"] });
  const b = h.run({ type: "check_in", name: "B", size: 2, choice: "table", source: "counter", allHere: true }).visitId!;
  h.run({ type: "seat", visitId: b, seatCodes: ["102"] });
  h.run({ type: "check_in", name: "C", size: 3, choice: "table", source: "counter", allHere: true });
  h.minutes(10);
  h.run({ type: "food_ready", seatCode: "102" });
  h.minutes(1);
  h.run({ type: "food_ready", seatCode: "101" });
  const k = kitchenView(h.state, h.clock.now, 60, { ready: "x", late: null });
  assert.deepEqual(k.ready.map((r) => r.seatCode), ["102", "101"]);
  assert.equal(k.ready[0].server, "Ann");
  assert.deepEqual(k.comingUp, { guests15: 6, guests30: 6, waitingGuests: 3, waitingParties: 1 });
  assert.equal(k.seats.find((s) => s.code === "103")!.seated, false);
  assert.deepEqual(k.sounds, { ready: "x", late: null });
});
