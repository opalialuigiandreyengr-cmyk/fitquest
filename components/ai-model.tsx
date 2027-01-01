"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { AUTO_MODEL, type FreeModel } from "@/lib/openrouter";
import { Choices, ErrorText } from "./ui";

/** Chooses which free model answers. The list comes from OpenRouter because it changes often. */
export function AiModel() {
  const [data, setData] = useState<{ model: string; models: FreeModel[] }>();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    api<{ model: string; models: FreeModel[] }>("/api/ai/model").then(
      (r) => current && (setData(r), setError("")),
      (e: Error) => current && setError(e.message),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  if (!data) {
    return error ? (
      <div>
        <ErrorText>{error}</ErrorText>
        <button type="button" className="text-link" onClick={() => setAttempt((n) => n + 1)}>Load the models again</button>
      </div>
    ) : (
      <p role="status" className="text-mist">Loading AI models…</p>
    );
  }

  const { model, models } = data;
  const gone = model !== AUTO_MODEL && !models.some((m) => m.id === model);
  const name = model === AUTO_MODEL ? "Automatic" : (models.find((m) => m.id === model)?.name ?? model);

  async function choose(next: string) {
    const before = data;
    setData({ models, model: next });
    setError("");
    try {
      await api("/api/ai/model", { method: "PUT", body: { model: next } });
    } catch (e) {
      setData(before);
      setError((e as Error).message);
    }
  }

  return (
    <div className="space-y-3">
      <div className="readout flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-mist">AI model</p>
          <p className="font-medium break-words">{name}</p>
        </div>
        <button type="button" className="btn shrink-0 px-4!" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Done" : "Change"}</button>
      </div>
      {gone && <p className="text-gold">This model isn't on today's free list. Choose another one.</p>}
      {open && (
        <Choices
          label="Free models today"
          hint="Automatic is the best start. If answers are slow or odd, try another. For photos, a model that can't see them is swapped for Automatic."
          columns="grid-cols-1"
          value={model}
          onChange={(v) => choose(v as string)}
          options={Object.fromEntries([
            [AUTO_MODEL, { label: "Automatic", hint: "OpenRouter picks a free model each time" }],
            ...models.map((m) => [m.id, { label: m.name, hint: m.photos ? "Reads photos too" : undefined }]),
          ])}
        />
      )}
      <ErrorText>{error}</ErrorText>
    </div>
  );
}
