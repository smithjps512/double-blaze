# Welcome to Joe's: Status

Where the build stands. The plan is in [`build-plan.md`](./build-plan.md);
the client's asks are in [`brief.md`](./brief.md).

No em dashes anywhere in this document or any copy it generates.

---

## Done

**Step 1, floor core**, and **step 2, check-in**, in `apps/joes-diner`.

| Piece | Where |
| :---- | :---- |
| Rules: rotation (clipboard rule), seating suggestions, bar seats side by side, wait estimates | `src/lib/rotation.ts`, `seating.ts`, `bar.ts`, `wait.ts` |
| Every floor change and its events | `src/lib/floor.ts` |
| 35 unit tests, including a replayed shift with a mid-shift join, a pause, an override, and an undo | `src/lib/*.test.ts` |
| Database: `jd_` tables, RLS on with no policies (server only), append-only events, `jd_commit` | `supabase/migrations/0059_joes_diner.sql` |
| Staff screen: waitlist, 19 seats, rotation, seat in two taps, call and hold timer, skip, all here, no show, add a walk-in, guests left, table ready with code, undo, open and close the day | `/staff` |
| Counter check-in: waits before check-in, party size, table or bar with both waits, whole-party question, name, rules before and after, waiting list and "Now seating", resets itself | `/checkin` |
| Phone check-in from the QR code, then a private status page that updates itself, with "everyone is here now" and "leave the list" | `/join`, `/p/<link>` |
| Printable QR sign | `/qr` |
| Manager: sign in with the manager code, staff and 4-digit codes, pair a tablet to its screen, see and remove paired tablets | `/manager` |
| Demo mode with sample parties and servers when Supabase is not set | everywhere |

Run it: `npm run dev:joes`, then open http://localhost:3005. With no
Supabase variables it runs in demo mode.

Checked: `npm test` (35 pass), `next build`, and a browser click-through of
seating a party, marking a table ready with a code, counter check-in, phone
check-in to the status page, and the staff screen picking up both new
parties.

## Step 3, kitchen and bell (built 2026-11-29)

| Piece | Where |
| :---- | :---- |
| Kitchen tablet: 19 big tiles, tap a table when food is up, tap again when picked up, undo a mis-tap for a minute, coming-up counts (guests seated in the last 15 and 30 minutes, guests waiting) | `/kitchen` |
| Bell monitor: food that is up, oldest first, with server, party, and a running timer; a ding on new food, a different tone once per plate at 2 minutes; tiles turn red when late | `/bell` |
| Bell sounds: the manager records (microphone) or uploads a sound, plays it back, and picks one for food up and one for waited too long; the built-in dings stay as defaults | `/manager`, Bell sounds |
| Instant updates: after every change the server sends a Supabase Realtime "something changed" nudge (no data), and screens fetch at once; polling stays as the fallback | `src/lib/nudge.ts`, `usePoll.ts` |
| Database: `0062_joes_diner_ticket_undo` (voided mark on tickets), `0063_joes_diner_sounds` (sounds table, sound choice, private `joes-sounds` bucket) | `supabase/migrations/` |

Checked: 38 tests pass, `next build`, and a browser click-through of saving a
sound and choosing it, firing food at the kitchen, undoing and firing again,
the bell showing it, and pickup clearing it.

Applied 2026-11-29 (run by hand in the SQL editor, then checked): the
voided mark saves through `jd_commit`, the sounds table is server only, the
`joes-sounds` bucket is private (audio only, 2 MB), and deleting a sound
resets its choice to the built-in ding. Production redeployed with step 3.

The bell monitor needs one tap after it starts (browsers only allow sound
after a tap). A kiosk browser can be set to allow sound without one.

## Not yet

- **Step 4, table tablets:** welcome by name, menu, guests left (pilot),
  ready with code at the table.
- **Step 5, texts:** Twilio (Double Blaze account, Joe's subaccount),
  check-in, you're next, thank-you with review link. Phone numbers are not
  asked for at check-in until texts are on, so guests are never promised a
  text that will not come.
- **Today report** for the pilot.
- **Manager sign-in by email** instead of the shared manager code.

## Decisions made while building

- **Rules run once, in TypeScript; `jd_commit` saves the result and its
  events in one transaction** (instead of one SQL function per action). Same
  guarantee, no duplicate rules. The build plan is updated.
- **Polling every 2 seconds for now.** Realtime arrives with the bell.
- **"First available" does not put a small party at a 7-seat table when bar
  seats would do.** Found while clicking through the demo.
- **A party still in line never sees "Seating now";** short waits read "Any
  minute now" until they are called.
- **Table capacities are placeholders:** 4 seats, with 105 and 110 seating 7,
  until the real counts come back from Joe's.

## To go live (needs a person)

1. ~~Apply the database migrations.~~ Done 2026-11-26: `0059_joes_diner` and
   `0060_joes_diner_search_path` (applied under their first names, `0058_` and
   `0059_`, before `0058_bms_baseball` from main took that number) are on the Double Blaze project. Checked: 19
   seats (105 and 110 seat 7), RLS on all 10 `jd_` tables with no policies,
   `jd_commit` callable by the service role only, a rolled-back test commit
   saved rows and events, rejected a stale write, and the event log refused
   an edit. The advisor's "RLS enabled, no policy" notes on `jd_` tables are
   intended: only the app's server reads them.
2. ~~Create the Vercel project.~~ Done 2026-11-26: `joes-diner`, root
   directory `apps/joes-diner`, Vercel Authentication on everything except
   custom domains (like Find Me), with `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY` set. **Still to add by hand** in Vercel
   (Settings, Environment Variables, Production and Preview, type Sensitive),
   because they are secrets and should not pass through a chat:
   `SUPABASE_SERVICE_ROLE_KEY` and `JOES_MANAGER_CODE`. Until the service role
   key is set, the app runs in demo mode. `JOES_SESSION_SECRET` is optional
   (it falls back to the service role key). Later: a custom domain such as
   `joes.doubleblaze.solutions` and `NEXT_PUBLIC_SITE_URL`, so guests' phones
   can reach `/join` (preview and `.vercel.app` URLs ask for a Vercel login).
3. On `/manager`: add Joe's servers with their codes, then pair the staff
   tablet and the counter tablet.
4. Print the QR sign from `/qr`.
