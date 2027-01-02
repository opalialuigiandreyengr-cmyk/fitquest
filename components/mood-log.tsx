"use client";

import { useState } from "react";
import { urgentNote } from "@/lib/coach";
import { MOODS, moodReply, NOTE_MAX, type Mood } from "@/lib/mood";
import { MoodWisp } from "./art/mood-wisp";
import { useGame } from "./game";
import { ErrorText, Panel, PanelTitle } from "./ui";

/** One tap for how today feels, and a note for anyone who wants to add why. */
export function MoodLog() {
  const { saved, saveMood } = useGame();
  // Shown right away, until the save arrives.
  const [tapped, setTapped] = useState<number>();
  const [text, setText] = useState<string>();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  // The water panel shows the loading state.
  if (saved === undefined) return null;

  const mood = saved?.mood;
  const level = tapped ?? mood?.level;
  const note = text ?? mood?.note ?? "";
  const changed = note.trim() !== (mood?.note ?? "");
  const urgent = urgentNote(note);

  async function send(what: string, next: Mood | null) {
    setBusy(what);
    setError("");
    try {
      await saveMood(next);
      if (what !== "level") setText(undefined);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setTapped(undefined);
      setBusy("");
    }
  }

  return (
    <Panel className="space-y-4">
      <PanelTitle icon="mood">How do you feel?</PanelTitle>
      <div role="group" aria-label="How do you feel today?" className="grid grid-cols-5 gap-1.5">
        {MOODS.map((label, i) => (
          <button key={label} type="button" className="mood" aria-pressed={level === i + 1} disabled={!!busy}
            onClick={() => { setTapped(i + 1); send("level", { level: i + 1, note: mood?.note }); }}>
            <MoodWisp level={i + 1} className="mx-auto w-full max-w-14" />{label}
          </button>
        ))}
      </div>
      <p role="status" className={level ? "" : "text-mist"}>{level ? moodReply(level) : "Tap one. There is no wrong answer, and no XP for it."}</p>

      {mood && (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); send("note", { level: mood.level, note }); }}>
          <label className="block">
            <span className="mb-1.5 block font-medium">Note <span className="text-mist">(if you like)</span></span>
            <textarea className="field min-h-20 py-2.5" rows={2} maxLength={NOTE_MAX} placeholder="What made today like this?" value={note} onChange={(e) => { setText(e.target.value); setError(""); }} />
          </label>
          {urgent && <p role="alert" className="chat-note">{urgent.note}</p>}
          {changed && <button className="btn btn-primary w-full" disabled={!!busy}>{busy === "note" ? "Saving…" : "Save note"}</button>}
        </form>
      )}
      <ErrorText>{error}</ErrorText>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="text-base text-mist">The AI coach never sees this.</p>
        {mood && <button type="button" className="text-link" disabled={!!busy} onClick={() => send("remove", null)}>{busy === "remove" ? "Removing…" : "Remove today's mood"}</button>}
      </div>
    </Panel>
  );
}
