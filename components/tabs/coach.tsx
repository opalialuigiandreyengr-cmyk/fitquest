"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { isFull, type ChatInfo, type ChatList } from "@/lib/chats";
import { api } from "@/lib/client";
import { CHAT, needsWeek, SHARE, type Share } from "@/lib/coach";
import { AiCore } from "../art/ai-core";
import { PlanCard } from "../plan-card";
import { RestCard } from "../rest-card";
import { CoachCard } from "../coach-card";
import { answer, newChat, openChat, say, setShare, stopAnswer, useChat } from "../coach-chat";
import { ChatHistory, whenText } from "../chat-history";
import { useGame } from "../game";
import { Icon } from "../icons";
import { RowLink, Rows } from "../rows";
import { Choices, ErrorText } from "../ui";

/** These need the last days to be answered well. */
const WEEK_IDEAS = ["How was my week?", "Should I train hard or go easy today?", "What one habit should I work on?"];
const IDEAS = ["What's a filling merienda under 200 calories?", "Give me a 15-minute workout with no equipment", "I feel lazy today. Help me start", "I'm busy lately. Make my workouts shorter", "I slept badly. Should I rest today?", "I drank 2 glasses of water"];

export default function CoachTab() {
  const { uid } = useGame();
  const { id, messages, share, busy, error, saveError } = useChat(uid);
  const [hasKey, setHasKey] = useState<boolean>();
  const [options, setOptions] = useState(false);
  const [history, setHistory] = useState(false);
  const [recent, setRecent] = useState<ChatInfo[]>([]);
  const [problem, setProblem] = useState("");
  const empty = messages.length === 0;
  const last = messages[messages.length - 1];
  const asked = messages.findLast((m) => m.role === "user");

  useEffect(() => {
    // If this check fails, sending a message explains the problem instead.
    api<{ saved: boolean }>("/api/ai/key").then((r) => setHasKey(r.saved), () => {});
  }, []);

  // An empty chat offers the latest ones, such as after being signed out.
  useEffect(() => {
    if (!empty || history) return;
    let current = true;
    api<ChatList>("/api/chats").then((r) => current && setRecent(r.chats.slice(0, 3)), () => {});
    return () => {
      current = false;
    };
  }, [empty, history, id]);

  async function attempt(action: () => Promise<void>) {
    setProblem("");
    near.current = true;
    try {
      await action();
      setOptions(false);
    } catch (e) {
      setProblem((e as Error).message);
    }
  }

  // Follow the newest words, unless the person has scrolled up to read.
  const near = useRef(true);
  useEffect(() => {
    const look = () => {
      near.current = document.documentElement.scrollHeight - innerHeight - scrollY < 160;
    };
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);
  useLayoutEffect(() => {
    if (messages.length && near.current) window.scrollTo(0, document.documentElement.scrollHeight);
  }, [messages, busy, error]);

  const sharing = (
    <Choices
      label="What may the coach see?"
      hint="It goes to OpenRouter and a free AI model, which may keep it. Your name, email, health conditions, injuries, allergies, mood and routes are never added."
      columns="grid-cols-1"
      options={SHARE}
      value={share}
      onChange={(v) => setShare(v as Share)}
    />
  );

  return (
    <div className="chat">
      <header className="flex items-center gap-3">
        <AiCore awake={hasKey !== false} className="w-12 shrink-0" />
        <h1 className="min-w-0 flex-1 font-display text-2xl leading-tight font-bold">Coach</h1>
        {!empty && <button type="button" className="sheet-nav" aria-label="New chat" onClick={() => attempt(newChat)}><Icon name="add" /></button>}
        <button type="button" className="sheet-nav" aria-label="Past chats" onClick={() => setHistory(true)}><Icon name="recent" /></button>
        {hasKey !== false && !empty && (
          <button type="button" className="sheet-nav" aria-label="Coach options" aria-expanded={options} onClick={() => { setOptions(!options); window.scrollTo(0, 0); }}>
            <Icon name={options ? "close" : "settings"} />
          </button>
        )}
      </header>
      <p className="-mt-3 text-base text-mist">Can see: {SHARE[share].label.toLowerCase()}</p>
      <ErrorText>{problem}</ErrorText>

      {hasKey === false ? (
        <div className="space-y-4">
          <p>The coach needs your OpenRouter key first. Everything else in FitQuest works without it.</p>
          <Link href="/settings/ai" transitionTypes={["push"]} className="btn btn-primary w-full">Open AI settings</Link>
        </div>
      ) : (
        <>
          {options && messages.length > 0 && (
            <div className="space-y-4">
              {sharing}
              <Rows>
                <RowLink href="/settings/ai" icon="ai" label="AI model and key" />
              </Rows>
            </div>
          )}

          {messages.length === 0 && (
            <>
              <p>Ask about food, workouts or staying on track, in English or Filipino.</p>
              {recent.length > 0 && (
                <div className="space-y-2">
                  <p className="font-medium">Continue a chat</p>
                  {recent.map((c) => (
                    <button key={c.id} type="button" className="food-row" onClick={() => attempt(() => openChat(c.id))}>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{c.title}</span>
                        <span className="block text-base leading-snug text-mist">{whenText(c.at)}</span>
                      </span>
                      <Icon name="chevron" className="size-5 text-mist" />
                    </button>
                  ))}
                </div>
              )}
              {sharing}
              <div className="space-y-2">
                <p className="font-medium">Try asking</p>
                {(share === "week" ? [...WEEK_IDEAS, IDEAS.at(-1)!] : IDEAS).map((idea) => (
                  <button key={idea} type="button" className="food-row" onClick={() => say(idea)}><span className="flex-1">{idea}</span><Icon name="chevron" className="size-5 text-mist" /></button>
                ))}
              </div>
              <p className="text-base text-mist">The coach is AI. It can be wrong, and it isn't a doctor. Tell it what you ate or drank and it can offer to log it. It can also offer other training days, shorter workouts or a rest today. Nothing is saved until you tap. Chats save to your account by themselves, and you can delete them anytime.</p>
            </>
          )}

          {messages.length > 0 && (
            <ol aria-label="Chat" className="flex flex-col gap-4">
              {messages.map((m) => (
                <li key={m.id} className="flex flex-col gap-2">
                  {m.text && <p className={m.role === "user" ? "chat-mine" : "chat-coach"}><span className="sr-only">{m.role === "user" ? "You: " : "Coach: "}</span>{m.text}</p>}
                  {m.note && <p role="alert" className="chat-note flex gap-3"><Icon name="warning" className="size-6 text-gold" /><span>{m.note}</span></p>}
                  {/* They appear once the answer is complete. */}
                  {!(busy && m === last) && m.cards?.map((c) => (c.kind === "plan" ? <PlanCard key={c.kind} messageId={m.id} card={c} /> : c.kind === "rest" ? <RestCard key={c.kind} messageId={m.id} card={c} /> : <CoachCard key={c.kind} messageId={m.id} card={c} />))}
                </li>
              ))}
            </ol>
          )}
          {busy && last?.role === "user" && <div role="status" className="chat-coach"><span className="sr-only">The coach is thinking</span><span aria-hidden className="dots"><i /><i /><i /></span></div>}
          <p role="status" className="sr-only">{!busy && last?.role === "assistant" ? "The coach has answered." : ""}</p>
          {error && (
            <div>
              <ErrorText>{error}</ErrorText>
              {last?.role === "user" && <button type="button" className="text-link" onClick={() => answer()}><Icon name="undo" className="size-5" />Try again</button>}
            </div>
          )}
          {!busy && !error && share !== "week" && asked && !asked.kept && needsWeek(asked.text) && !isFull(messages) && (
            <div className="chat-note space-y-2">
              <p>The coach can't see your past days yet, only {share === "none" ? "what you type" : SHARE[share].label.toLowerCase().replace("my", "your")}. To answer this well, it needs your goals and weight, workouts, exercise, sleep, streak, and food and water from the last 7 days. They go to a free AI model, which may keep them.</p>
              <button type="button" className="btn btn-primary w-full" onClick={() => { near.current = true; setShare("week"); say(asked.text); }}>Share 7 days and ask again</button>
            </div>
          )}
          {saveError && (
            <div className="chat-note space-y-1">
              <p role="alert">{saveError}</p>
              <button type="button" className="text-link" onClick={() => setHistory(true)}><Icon name="recent" className="size-5" />See past chats</button>
            </div>
          )}
          {isFull(messages) && !busy
            ? <div className="chat-box flex-col items-stretch!"><p>This chat has reached its limit. It stays in your past chats.</p><button type="button" className="btn btn-primary" onClick={() => attempt(newChat)}>Start a new chat</button></div>
            : <Composer busy={busy} onSend={(text) => { near.current = true; setOptions(false); setProblem(""); say(text); }} />}
        </>
      )}
      {history && <ChatHistory openId={empty ? undefined : id} onOpen={() => { near.current = true; setOptions(false); setProblem(""); }} onClose={() => setHistory(false)} />}
    </div>
  );
}

function Composer({ busy, onSend }: { busy: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const box = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);

  // Grows with the text.
  useLayoutEffect(() => {
    const el = field.current!;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [text]);

  // An iPhone's keyboard covers the page instead of shrinking it, so lift the box by its height.
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const place = () => {
      const covered = window.innerHeight - view.height - view.offsetTop;
      const typing = document.activeElement === field.current && window.innerHeight - view.height > 120;
      box.current!.style.bottom = typing ? `${Math.max(0, covered)}px` : "";
      document.documentElement.toggleAttribute("data-typing", typing);
    };
    view.addEventListener("resize", place);
    view.addEventListener("scroll", place);
    return () => {
      view.removeEventListener("resize", place);
      view.removeEventListener("scroll", place);
      document.documentElement.removeAttribute("data-typing");
    };
  }, []);

  function submit() {
    if (busy || !text.trim()) return;
    onSend(text.trim());
    setText("");
  }

  return (
    <form ref={box} className="chat-box" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <textarea
        ref={field}
        className="field min-w-0 flex-1"
        rows={1}
        maxLength={CHAT.max}
        aria-label="Message to the coach"
        placeholder="Ask your coach"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // On a phone, return makes a new line.
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) {
            e.preventDefault();
            submit();
          }
        }}
      />
      {busy
        ? <button type="button" className="btn w-12 shrink-0 px-0!" aria-label="Stop the answer" onClick={stopAnswer}><Icon name="stop" /></button>
        : <button className="btn btn-primary w-12 shrink-0 px-0!" aria-label="Send" disabled={!text.trim()}><Icon name="send" /></button>}
    </form>
  );
}
