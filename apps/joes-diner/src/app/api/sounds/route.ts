import { isManager } from "@/lib/auth";
import { fail, failure, json } from "@/lib/service";
import { getStore } from "@/lib/store";

/** The manager adds a bell sound: recorded on the manager page, or an uploaded file. */

export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024;

/** "audio/webm;codecs=opus" to "audio/webm". */
function baseMime(type: string): string {
  return type.split(";")[0].trim().toLowerCase();
}

export async function POST(req: Request) {
  if (!(await isManager())) return fail("Sign in on the manager page first.", 401);
  try {
    const form = await req.formData();
    const file = form.get("file");
    const name = String(form.get("name") ?? "").trim().slice(0, 40) || "New sound";
    if (!(file instanceof Blob) || file.size === 0) return fail("Record or choose a sound first.");
    if (file.size > MAX_BYTES) return fail("That sound is too big. Keep it under 2 MB (about 15 seconds).");
    const mime = baseMime(file.type || "");
    if (!mime.startsWith("audio/")) return fail("That file is not a sound. Try an MP3, M4A, or WAV.");
    const sound = await getStore().addSound({ name, mime, bytes: new Uint8Array(await file.arrayBuffer()) });
    return json({ ok: true, sound });
  } catch (e) {
    return failure(e);
  }
}
