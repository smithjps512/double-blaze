-- BMS Baseball, phase 2: the team. Roster, games, and hitting stats.
-- See docs/BMS-BASEBALL.md.
--
-- Same rule as bmsb_signups (0058): players are minors, so every table is
-- server only. RLS is on with no policies and anon/authenticated get no
-- grants. The app reads and writes with the service role; the coach pages
-- are behind ADMIN_PASSWORD and the team pages behind TEAM_CODE.

create table if not exists public.bmsb_players (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(first_name) between 1 and 50),
  last_name text not null check (char_length(last_name) between 1 and 50),
  jersey_number smallint check (jersey_number between 0 and 99),
  grade smallint not null check (grade in (6, 7, 8)),
  -- Positions they play now, and positions they are willing to try.
  can_play text[] not null default '{}' check (cardinality(can_play) <= 10),
  willing_to_play text[] not null default '{}' check (cardinality(willing_to_play) <= 10),
  signup_id uuid references public.bmsb_signups (id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create unique index if not exists bmsb_players_signup_idx on public.bmsb_players (signup_id) where signup_id is not null;

create table if not exists public.bmsb_games (
  id uuid primary key default gen_random_uuid(),
  game_date date not null,
  start_time time,
  opponent text not null check (char_length(opponent) between 1 and 80),
  home_away text not null default 'home' check (home_away in ('home', 'away')),
  location text check (char_length(location) <= 120),
  team_runs smallint check (team_runs between 0 and 99),
  opponent_runs smallint check (opponent_runs between 0 and 99),
  created_at timestamptz not null default now()
);

create index if not exists bmsb_games_date_idx on public.bmsb_games (game_date);

-- One hitting line per player per game. The checks mirror validateLine in
-- apps/bms-baseball/src/lib/stats.ts so a bad line fails in both places.
create table if not exists public.bmsb_batting (
  game_id uuid not null references public.bmsb_games (id) on delete cascade,
  player_id uuid not null references public.bmsb_players (id) on delete cascade,
  ab smallint not null default 0 check (ab between 0 and 15),
  h smallint not null default 0 check (h between 0 and 15),
  doubles smallint not null default 0 check (doubles between 0 and 15),
  triples smallint not null default 0 check (triples between 0 and 15),
  hr smallint not null default 0 check (hr between 0 and 15),
  r smallint not null default 0 check (r between 0 and 15),
  rbi smallint not null default 0 check (rbi between 0 and 30),
  bb smallint not null default 0 check (bb between 0 and 15),
  so smallint not null default 0 check (so between 0 and 15),
  hbp smallint not null default 0 check (hbp between 0 and 15),
  sb smallint not null default 0 check (sb between 0 and 15),
  sf smallint not null default 0 check (sf between 0 and 15),
  updated_at timestamptz not null default now(),
  primary key (game_id, player_id),
  check (h <= ab),
  check (so <= ab),
  check (doubles + triples + hr <= h)
);

create index if not exists bmsb_batting_player_idx on public.bmsb_batting (player_id);

alter table public.bmsb_players enable row level security;
alter table public.bmsb_games enable row level security;
alter table public.bmsb_batting enable row level security;
revoke all on public.bmsb_players, public.bmsb_games, public.bmsb_batting from anon, authenticated;
