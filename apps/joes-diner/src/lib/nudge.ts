import "server-only";

/**
 * After every change to the floor, tell every open screen "something
 * changed" over Supabase Realtime, so the bell chimes within a second
 * instead of waiting for the next poll. The message carries no floor data,
 * only the new version number; screens then fetch through the app's own
 * routes, which check who is asking. If Realtime is down, screens still poll.
 */

export const FLOOR_TOPIC = "joes-floor";

export async function nudge(version: number): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  try {
    await fetch(`${url}/realtime/v1/api/broadcast`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: key, authorization: `Bearer ${key}` },
      body: JSON.stringify({ messages: [{ topic: FLOOR_TOPIC, event: "changed", payload: { version } }] }),
      signal: AbortSignal.timeout(1500),
    });
  } catch {
    // Polling covers a missed nudge.
  }
}
