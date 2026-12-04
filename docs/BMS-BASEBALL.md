# BMS Baseball: tryout sign up

A friendly, no-login sign up page for Blacksburg Middle School baseball
tryouts (grades 6 to 8). Lives in `apps/bms-baseball`.

**Address:** `https://bmsbaseball.doubleblaze.solutions` (on the flyer and its
QR code). This is temporary, until the team has its own domain. The plan was a
plain `bms-baseball.vercel.app` address, but school web filters block
`*.vercel.app`, while students already reach `doubleblaze.solutions`. The
`vercel.app` address still works. When the real domain arrives: add it to the
Vercel project, regenerate the flyer (`docs/bms-baseball-flyer.html`), and
optionally make the old address redirect.

| Route | Who | What |
|---|---|---|
| `/` | Anyone with the link | Welcome page and the sign up form |
| `/admin` | Coach password | Counts by grade and position, filters, list, delete |
| `/admin/export` | Coach password | The filtered list as CSV (opens in Excel or Sheets) |
| `/admin/roster` | Coach password | Add players (by hand or from a sign up), jersey numbers, positions they can play and are willing to play |
| `/admin/games` | Coach password | The schedule, final scores, and phone-friendly box score entry for each game |
| `/team` | Team code | Record, team leaders, roster with positions, season hitting, results |
| `/team/players/<id>` | Team code | One player's season line and game by game stats |

The form asks for first and last name, grade, positions (pick any, including
"Not sure yet"), years played before this year (0 to 6+), and optionally where
they played, team names, and anything else for the coach.

## Privacy and spam

- Students are minors, so the table is server only: RLS on, no policies, no
  grants to `anon` or `authenticated`. Only this app's server (service role)
  touches it. No email or phone is collected.
- Spam: a hidden honeypot field and a minimum fill time. Bots get a fake
  success. Coaches can delete junk or duplicate rows on `/admin`.
- The page sets `noindex`, so it will not show up in search results.

## One-time setup

1. **Database:** apply `supabase/migrations/0058_bms_baseball.sql` to the
   shared Supabase project.
2. **Vercel:** new project `bms-baseball`, same Git repo, Root Directory
   `apps/bms-baseball`. Domains: `bmsbaseball.doubleblaze.solutions` (a
   specific subdomain wins over the `*.doubleblaze.solutions` wildcard on the
   sites project) and the default `bms-baseball.vercel.app`.
   Environment variables:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | shared project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | shared service role key |
| `ADMIN_PASSWORD` | the coach password, 8+ characters. Changing it signs everyone out |
| `TEAM_CODE` | the team code for players and families, 4+ characters, not case sensitive. Until it is set, `/team` says it opens after tryouts |

3. Open the page on a phone, submit a test sign up, see it on `/admin`,
   download the CSV, then delete the test row.

## Phase 2: the team (stats and roster)

Built after tryouts. Apply `supabase/migrations/0064_bms_baseball_team.sql`
(players, games, batting lines; same server-only rule as the sign ups) and set
`TEAM_CODE`.

- **Who enters stats:** the coach or a scorekeeper, from `/admin/games/<id>`,
  one card per player with plus and minus buttons. A line that cannot happen
  (more hits than at bats, doubles + triples + home runs more than hits) is
  flagged before it saves, and the database refuses it too. An all-zero line
  means "did not bat" and is not stored, so it does not count as a game.
- **Stats:** AB, H, 2B, 3B, HR, R, RBI, BB, K, HBP, SB, SF. The site works out
  AVG, OBP, SLG (and OPS in the code). Batting average and on-base leaders
  need one plate appearance per team game played. Formulas and tests are in
  `src/lib/stats.ts` and `stats.test.ts`.
- **Who sees it:** names and stats are behind the team code. A signed in
  coach can always see the team pages.

### The student side (Trail Crew)

Some players are building the rest of the site as a class project. Their team
folder is `docs/students/bms-baseball/`: the product plan uses their own list
of eight features, and the user stories for the two features already built
(hitting stats, player list and positions) are written out as worked examples.
The other six (player of the week, home page, schedule, what to bring,
practice information, team rules and baseball tips) are theirs to write
stories for, and get built from their approved stories. The schedule page can
read the same `bmsb_games` table the coach fills in.

## Local development

```bash
npm install
npm run dev -w @double-blaze/bms-baseball    # http://localhost:3005
npm test -w @double-blaze/bms-baseball
```
