"use client";

import { useActionState } from "react";
import { teamLogin } from "./actions";

export function TeamCodeForm() {
  const [error, action, pending] = useActionState(teamLogin, null);
  return (
    <form action={action} className="mt-6 space-y-3">
      <label htmlFor="code" className="block font-semibold">
        Team code
      </label>
      <input
        id="code"
        name="code"
        required
        autoComplete="off"
        autoCapitalize="none"
        className="focus-ring w-full rounded-xl border-2 border-bms/20 bg-white px-4 py-3 text-lg"
      />
      {error && (
        <p role="alert" className="font-semibold text-stitch">
          {error}
        </p>
      )}
      <button
        disabled={pending}
        className="focus-ring w-full rounded-full bg-bms px-6 py-3 text-lg font-bold text-white hover:bg-bms-dark disabled:opacity-70"
      >
        {pending ? "Checking..." : "Let me in ⚾"}
      </button>
    </form>
  );
}
