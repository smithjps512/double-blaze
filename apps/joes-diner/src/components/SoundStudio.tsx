"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { chime, unlockSound } from "./chime";

/**
 * The manager records a bell sound with the device's microphone (a voice,
 * a hummed tune, a tap on a glass) or uploads a sound file, plays it back,
 * and saves it. Recordings stop on their own at 15 seconds.
 */

const MAX_SECONDS = 15;
const MAX_BYTES = 2 * 1024 * 1024;

export function SoundStudio() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [clip, setClip] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const take = (blob: Blob) => {
    if (url) URL.revokeObjectURL(url);
    setClip(blob);
    setUrl(URL.createObjectURL(blob));
  };

  const start = async () => {
    setMessage(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setMessage("This browser cannot record. Upload a sound file instead.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const parts: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        take(new Blob(parts, { type: rec.mimeType || type || "audio/webm" }));
        setRecording(false);
        if (timer.current) clearInterval(timer.current);
      };
      recorder.current = rec;
      rec.start();
      setRecording(true);
      setSeconds(0);
      const began = Date.now();
      timer.current = setInterval(() => {
        const s = Math.floor((Date.now() - began) / 1000);
        setSeconds(s);
        if (s >= MAX_SECONDS) stop();
      }, 250);
    } catch {
      setMessage("The microphone is blocked. Allow it in the browser settings, or upload a file.");
    }
  };

  const stop = () => {
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
  };

  const save = async () => {
    if (!clip) return;
    if (clip.size > MAX_BYTES) {
      setMessage("That sound is too big. Keep it under 2 MB (about 15 seconds).");
      return;
    }
    setBusy(true);
    const form = new FormData();
    form.set("name", name.trim() || "New sound");
    form.set("file", clip, "sound");
    const res = await fetch("/api/sounds", { method: "POST", body: form }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) {
      setMessage(data.error ?? "Could not save. Check the connection.");
      return;
    }
    setMessage("Saved. Choose it below for food up or for waited too long.");
    setClip(null);
    setUrl(null);
    setName("");
    router.refresh();
  };

  return (
    <div className="mt-4 space-y-3 rounded-2xl bg-cream p-4">
      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button type="button" className="btn-primary" onClick={start}>
            ● Record
          </button>
        ) : (
          <button type="button" className="btn-dark" onClick={stop}>
            ■ Stop ({MAX_SECONDS - seconds}s left)
          </button>
        )}
        <span className="text-muted">or</span>
        <label className="btn-light cursor-pointer">
          Upload a file
          <input
            type="file"
            accept="audio/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                take(f);
                if (!name) setName(f.name.replace(/\.[^.]+$/, "").slice(0, 40));
              }
              e.target.value = "";
            }}
          />
        </label>
        <button type="button" className="btn-small bg-white" onClick={async () => { await unlockSound(); chime("ready"); }}>
          Hear the built-in ding
        </button>
      </div>
      {url && (
        <div className="flex flex-wrap items-center gap-3">
          <audio src={url} controls className="h-10" />
          <input className="field max-w-xs py-2 text-base" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Name it, e.g. Joe says order up" aria-label="Sound name" />
          <button type="button" className="btn-dark" disabled={busy} onClick={save}>
            {busy ? "Saving..." : "Save sound"}
          </button>
        </div>
      )}
      {message && <p className="font-bold text-joe">{message}</p>}
    </div>
  );
}
