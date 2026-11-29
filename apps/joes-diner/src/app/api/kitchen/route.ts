import { access } from "@/lib/auth";
import { UNDO_WINDOW_MS } from "@/lib/floor";
import { body, fail, failure, json, loadToday, str } from "@/lib/service";
import { getStore, run } from "@/lib/store";
import { kitchenView } from "@/lib/views";

/** The kitchen tablet (tap a table when food is up) and the bell monitor (read only). */

export const dynamic = "force-dynamic";

export async function GET() {
  const a = await access(["kitchen", "bell", "staff"]);
  if (!a.ok) return fail("This screen is not set up for the kitchen or the bell.", 401);
  try {
    const [state, sounds] = await Promise.all([loadToday(), getStore().soundChoice()]);
    return json(kitchenView(state, Date.now(), UNDO_WINDOW_MS / 1000, sounds));
  } catch (e) {
    return failure(e);
  }
}

export async function POST(req: Request) {
  const a = await access(["kitchen", "staff"]);
  if (!a.ok) return fail("This tablet is not set up for the kitchen.", 401);
  const b = await body(req);
  const type = str(b.type, 30);
  try {
    if (type === "food_ready") await run({ type, seatCode: str(b.seatCode, 10) }, a.device?.id);
    else if (type === "food_picked_up" || type === "undo_food_ready") await run({ type, ticketId: str(b.ticketId, 60) }, a.device?.id);
    else return fail("Unknown action.");
    return json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
