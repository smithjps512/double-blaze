import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * The coach page is behind one shared password (ADMIN_PASSWORD). The cookie
 * holds an HMAC derived from it, never the password, so changing the
 * password signs everyone out.
 */

export const COOKIE = "bmsb_admin";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function password(): string {
  return process.env.ADMIN_PASSWORD ?? "";
}

export function adminConfigured(): boolean {
  return password().length >= 8;
}

function token(): string {
  return createHmac("sha256", password()).update("bmsb-admin-v1").digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ha = createHmac("sha256", "cmp").update(a).digest();
  const hb = createHmac("sha256", "cmp").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export function passwordMatches(attempt: string): boolean {
  return adminConfigured() && safeEqual(attempt, password());
}

export async function isAdmin(): Promise<boolean> {
  if (!adminConfigured()) return false;
  const value = (await cookies()).get(COOKIE)?.value ?? "";
  return value !== "" && safeEqual(value, token());
}

export async function signIn(): Promise<void> {
  (await cookies()).set(COOKIE, token(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function signOut(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/**
 * The team pages (roster, stats) are behind a shared team code (TEAM_CODE)
 * that coaches give to players and families. Not case sensitive, because
 * kids type it on phones. A signed-in coach can always see the team pages.
 */

export const TEAM_COOKIE = "bmsb_team";
const TEAM_MAX_AGE = 60 * 60 * 24 * 180; // the whole season

function teamCode(): string {
  return (process.env.TEAM_CODE ?? "").trim().toLowerCase();
}

export function teamConfigured(): boolean {
  return teamCode().length >= 4;
}

function teamToken(): string {
  return createHmac("sha256", teamCode()).update("bmsb-team-v1").digest("hex");
}

export function teamCodeMatches(attempt: string): boolean {
  return teamConfigured() && safeEqual(attempt.trim().toLowerCase(), teamCode());
}

export async function isTeamMember(): Promise<boolean> {
  if (await isAdmin()) return true;
  if (!teamConfigured()) return false;
  const value = (await cookies()).get(TEAM_COOKIE)?.value ?? "";
  return value !== "" && safeEqual(value, teamToken());
}

export async function teamSignIn(): Promise<void> {
  (await cookies()).set(TEAM_COOKIE, teamToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: TEAM_MAX_AGE,
  });
}

export async function teamSignOut(): Promise<void> {
  (await cookies()).delete(TEAM_COOKIE);
}
