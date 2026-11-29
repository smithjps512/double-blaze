import { access } from "@/lib/auth";
import { fail } from "@/lib/service";
import { getStore } from "@/lib/store";

/** Serve a bell sound to the bell monitor, the kitchen, staff, or the manager. */

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const a = await access(["bell", "kitchen", "staff"]);
  if (!a.ok) return fail("Not set up for sounds.", 401);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail("No such sound.", 404);
  const file = await getStore().getSoundFile(id);
  if (!file) return fail("No such sound.", 404);
  return new Response(Buffer.from(file.bytes), {
    headers: {
      "content-type": file.mime,
      "content-length": String(file.bytes.byteLength),
      // A sound never changes once saved (a new recording gets a new id).
      "cache-control": "private, max-age=86400, immutable",
    },
  });
}
