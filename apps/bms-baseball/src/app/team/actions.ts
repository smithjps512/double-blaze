"use server";

import { redirect } from "next/navigation";
import { teamCodeMatches, teamSignIn, teamSignOut } from "@/lib/admin-auth";

export async function teamLogin(_prev: string | null, formData: FormData): Promise<string | null> {
  const attempt = String(formData.get("code") ?? "");
  if (!teamCodeMatches(attempt)) {
    await new Promise((r) => setTimeout(r, 800));
    return "That code didn't work. Check with your coach!";
  }
  await teamSignIn();
  redirect("/team");
}

export async function teamLogout(): Promise<void> {
  await teamSignOut();
  redirect("/team");
}
