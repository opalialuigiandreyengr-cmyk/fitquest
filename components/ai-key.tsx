"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { keySchema, type KeyInfo } from "@/lib/openrouter";
import { AiModel } from "./ai-model";
import { AiCore } from "./art/ai-core";
import { Icon } from "./icons";
import { RowButton, Rows } from "./rows";
import { ErrorText, Field, Panel, PanelTitle, Skeleton } from "./ui";

const PATH = "/api/ai/key";
const number = new Intl.NumberFormat("en-PH");
const Out = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="text-glow underline underline-offset-4">{children}</a>
);

export function AiKey() {
  const [saved, setSaved] = useState<boolean>();
  const [info, setInfo] = useState<KeyInfo>();
  const [typed, setTyped] = useState("");
  const [replacing, setReplacing] = useState(false);
  const [busy, setBusy] = useState<"save" | "check" | "delete">();
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");
  const [news, setNews] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setError("");
    api<{ saved: boolean }>(PATH).then(
      (r) => current && setSaved(r.saved),
      (e: Error) => current && setError(e.message),
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  async function run(kind: "save" | "check" | "delete", action: () => Promise<void>) {
    setBusy(kind);
    setError("");
    setNews("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(undefined);
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const key = keySchema.safeParse(typed);
    if (!key.success) return setError("That doesn't look like an OpenRouter key. It starts with sk-or-.");
    run("save", async () => {
      setInfo(await api<KeyInfo>(PATH, { method: "PUT", body: { key: key.data } }));
      setTyped("");
      setSaved(true);
      setReplacing(false);
      setSure(false);
      setNews("Key works and is saved.");
    });
  }

  const check = () =>
    run("check", async () => {
      setInfo(await api<KeyInfo>(PATH, { method: "POST" }));
      setNews("Key works.");
    });

  function remove() {
    if (!sure) return setSure(true);
    run("delete", async () => {
      await api(PATH, { method: "DELETE" });
      setSaved(false);
      setInfo(undefined);
      setSure(false);
      setNews("Key deleted from FitQuest. To switch it off everywhere, delete it on OpenRouter too.");
    });
  }

  if (saved === undefined) {
    return (
      <Panel lit className="space-y-4">
        <PanelTitle icon="key">AI key</PanelTitle>
        {error ? (
          <>
            <ErrorText>{error}</ErrorText>
            <button type="button" className="btn w-full" onClick={() => setAttempt((n) => n + 1)}>Try again</button>
          </>
        ) : (
          <Skeleton label="Loading" />
        )}
      </Panel>
    );
  }

  const entering = !saved || replacing;
  return (
    <Panel lit className="space-y-4">
      <PanelTitle icon="key">AI key</PanelTitle>
      <div className="flex items-center gap-4">
        <AiCore awake={saved} className="w-28 shrink-0" />
        <div>
          <p className="font-display text-2xl leading-tight font-semibold">{saved ? "System core awake" : "System core asleep"}</p>
          <p className="mt-1 text-mist">{saved ? "Your OpenRouter key is saved and locked." : "Add your OpenRouter key to wake it. Everything else works without it."}</p>
        </div>
      </div>

      {info && info.dailyLimit !== null && info.dailyLeft !== null && (
        <div className="readout">
          <p className="text-mist">Free AI requests left today</p>
          <p className="font-display text-3xl font-semibold tabular-nums">{number.format(info.dailyLeft)} <span className="text-lg text-mist">of {number.format(info.dailyLimit)}</span></p>
          <p className="text-base text-mist">Resets at 8 AM, Philippine time.</p>
        </div>
      )}
      {info?.trainingOff === false && (
        <p className="flex gap-3 text-base">
          <Icon name="warning" className="size-6 text-gold" />
          <span>Your OpenRouter account lets free models learn from what you send. You can turn that off in <Out href="https://openrouter.ai/settings/privacy">OpenRouter privacy settings</Out>, but some free models may then stop working.</span>
        </p>
      )}
      {info?.trainingOff && <p className="text-base text-mist">Your OpenRouter account stops free models from learning from what you send.</p>}

      {entering && (
        <form onSubmit={save} noValidate className="space-y-4">
          <ol className="list-decimal space-y-2 pl-6 marker:font-semibold marker:text-glow">
            <li>Open <Out href="https://openrouter.ai/keys">OpenRouter keys</Out> and sign in. A free account is enough.</li>
            <li>Create a new API key, name it FitQuest, and copy it. OpenRouter shows it only once.</li>
            <li>Paste it here. Don't send it to anyone in a chat or email.</li>
          </ol>
          <Field
            label="OpenRouter key"
            type="password"
            name="openrouter-key"
            placeholder="sk-or-…"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={typed}
            onChange={(e) => {
              setTyped(e.target.value);
              setError("");
            }}
          />
          <button className="btn btn-primary w-full" disabled={!!busy}>{busy === "save" ? "Checking with OpenRouter…" : "Check and save key"}</button>
        </form>
      )}

      <p role="status" className={news ? "text-gold" : "sr-only"}>{news}</p>
      <ErrorText>{error}</ErrorText>

      {saved && !replacing && (
        <>
          <AiModel />
          <Rows>
            <RowButton icon="check" label={busy === "check" ? "Checking…" : "Check my key"} disabled={!!busy} onClick={check} />
            <RowButton icon="edit" label="Replace key" disabled={!!busy} onClick={() => { setReplacing(true); setNews(""); setError(""); }} />
            <RowButton icon="close" danger label={sure ? "Tap again to delete" : "Delete key"} disabled={!!busy} onClick={remove} />
          </Rows>
        </>
      )}
      {replacing && <button type="button" className="text-link" disabled={!!busy} onClick={() => { setReplacing(false); setTyped(""); setError(""); }}>Keep the key I have</button>}
    </Panel>
  );
}

export function AiNotes() {
  return (
    <Panel className="space-y-4">
      <PanelTitle icon="health">Before you use AI</PanelTitle>
      <ul className="list-disc space-y-3 pl-5 marker:text-glow">
        <li>Your key is encrypted on the server. FitQuest never shows it again, not even to you.</li>
        <li>Meals you type or photograph for AI, and your chats with the coach, go to OpenRouter and the company running the model. Your name, email and health conditions are not added.</li>
        <li>In the Coach tab you choose whether the coach also sees your goals, today's log or your last 7 days. It starts at nothing.</li>
        <li>FitQuest only uses free models, so it never spends OpenRouter credits.</li>
        <li>Some free models may keep or learn from what you send, so leave out anything private.</li>
        <li>AI can be wrong, and it isn't a doctor. Your calorie and health limits stay in charge.</li>
      </ul>
    </Panel>
  );
}
