import { afterEach, describe, expect, it, vi } from "vitest";
import { answerNote, cardLine, claimsLogged, coachMessages, coachSchema, needsWeek, plainText, readCards, urgentNote, type Share } from "@/lib/coach";
import type { Hero } from "@/lib/hero";
import { askLive, AUTO_MODEL } from "@/lib/openrouter";
import type { QuestDay } from "@/lib/quests";

const hero = {
  profile: {
    heroName: "SECRETNAME", path: "vanguard", birthDate: "1991-02-03", sex: "male", heightCm: 171, weightKg: 83, goalWeightKg: 74, activity: "light",
    experience: "new", equipment: ["dumbbells"], trainingDays: ["mon"], sessionMinutes: 30, injuries: "SECRETKNEE", diet: "halal", allergies: "SECRETNUTS",
    sleepTime: "23:00", wakeTime: "06:00", healthFlags: ["diabetes"],
  },
  targets: { kcal: 1900, proteinG: 130, waterMl: 2900, steps: 6500, seeDoctor: true },
} as unknown as Hero;
const day = { quests: [{ id: "steps", title: "Walk 6,500 steps" }], done: ["steps"], drinks: [{ id: "a", ml: 500 }], meals: [{ id: "m", foodId: "rice", name: "White rice", portion: "1 cup", qty: 2, kcal: 410, proteinG: 8 }] } as unknown as QuestDay;
const told = (share: Share) => coachMessages({ share, logged: [], messages: [{ role: "user", content: "hi" }] }, hero, day)[0].content as string;

describe("what the coach is told", () => {
  it("nothing about the person unless they choose to share", () => {
    expect(told("none")).not.toMatch(/About this person:\n|83|1900|halal|White rice/i);
  });
  it("goals without today's log", () => {
    expect(told("goals")).toMatch(/83 kg, goal 74 kg[\s\S]*1900 kcal[\s\S]*Halal/);
    expect(told("goals")).not.toMatch(/White rice|Water today/);
  });
  it("today's log when chosen", () => {
    expect(told("today")).toMatch(/410 kcal, 8 g protein, from White rice x2[\s\S]*500 ml[\s\S]*\(done\)/);
  });
  it("never names, birth dates, conditions, injuries or allergies", () => {
    for (const s of ["none", "goals", "today"] as const) expect(told(s)).not.toMatch(/SECRET|1991|About this person:[\s\S]*diabetes/i);
  });
  describe("the last 7 days", () => {
    const now = "2027-01-04"; // a Monday, so a training day
    const act = (more: object) => ({ id: "1", type: "walk", minutes: 20, km: 1.5, ...more });
    const past = {
      [now]: { ...day, mood: { level: 1, note: "SECRETMOOD" } },
      "2027-01-03": {
        quests: day.quests, done: [], sleep: { bed: "23:41", wake: "05:11", minutes: 330 }, mood: { level: 2, note: "SECRETMOOD" },
        workout: { minutes: 22, feel: "hard", moves: [{ id: "goblet", sets: [8, 8], kg: [10, 10] }, { id: "gone", sets: [3] }] },
        acts: [act({ note: "SECRETNOTE", gps: { start: 1767400000000, secs: 1200, splits: [], route: "SECRETROUTE" } }), act({ type: "other", note: "SECRETCLUB", km: undefined })],
      },
      "2026-12-20": { ...day, done: [], drinks: [{ id: "z", ml: 777 }] },
    } as unknown as Record<string, QuestDay>;
    const mine = { ...hero, startedOn: "2027-01-01", streak: { day: "2027-01-03", counted: true, count: 4, best: 9, shields: 1, used: 0, lost: 0 } } as unknown as Hero;
    const week = (h = mine, days = past) => coachMessages({ share: "week", logged: [], messages: [{ role: "user", content: "hi" }] }, h, days[now] ?? null, { today: now, days })[0].content as string;

    it("has workouts, exercise, sleep, the streak and today's gate", () => {
      const t = week();
      expect(t).toMatch(/Streak: 5 days in a row, best 9, shields kept: 1/);
      expect(t).toMatch(/Today's gate, not done yet: training, about \d+ minutes: High-knee march 1 x 60 s; /);
      expect(t).toMatch(/Sun, Jan 3: 0 of 1 quests, gate cleared in 22 min, felt too hard \(Goblet squat 8, 8 reps at 10 kg\), Walk 20 min, 1\.5 km, .* 20 min, slept 5 h 30 min/);
      expect(t).toMatch(/\(today so far\): 1 of 1 quests, ate 410 kcal, 8 g protein, 500 ml water/);
    });
    it("adds the days up, and says it can see them next to the question", () => {
      expect(week()).toMatch(/started 4 days ago or less, so this is everything there is: gates cleared 1, other exercise 40 min, average sleep 5 h 30 min over 1 logged night\n/);
      expect(week()).toContain("Days each habit was cleared: workout or stretching 0 of 3, steps 1 of 4, protein 0 of 3");
      const ask = (share: Share) => coachMessages({ share, logged: [], messages: [{ role: "user", content: "How was my week" }] }, mine, past[now], { today: now, days: past }).at(-1)!.content;
      expect(ask("week")).toMatch(/^How was my week\n\n\(Note from the FitQuest app: you can see/);
      expect(ask("today")).toBe("How was my week");
    });
    it("knows which questions need them", () => {
      for (const t of ["How was my week", "What one habit shoud i work on", "How am I doing?", "am I sleeping enough lately", "kumusta ang linggo ko", "show my progress"]) expect(needsWeek(t), t).toBe(true);
      for (const t of ["What's a filling merienda under 200 calories?", "I drank 2 glasses of water", "Give me a 15-minute workout with no equipment", "Hello?", "Workout please", "How am I doing today?"]) expect(needsWeek(t), t).toBe(false);
    });
    it("says when nothing was logged, and stops at the first day and at a week", () => {
      expect(week()).toMatch(/Sat, Jan 2: nothing logged\n- Fri, Jan 1: nothing logged$/);
      expect(week({ ...mine, startedOn: "2020-01-01" } as Hero).match(/nothing logged/g)).toHaveLength(5);
      expect(week()).not.toContain("777");
    });
    it("leaves out moods, notes, routes, clock times and conditions", () => {
      expect(week()).not.toMatch(/SECRET|1991|23:41|05:11|17674|About this person:[\s\S]*(diabetes|gentle|knee)(?! march)/i);
    });
    it("only goes out when that was chosen", () => {
      for (const share of ["none", "goals", "today"] as const) {
        expect(coachMessages({ share, logged: [], messages: [{ role: "user", content: "hi" }] }, mine, past[now], { today: now, days: past })[0].content).not.toMatch(/Streak: |Goblet|slept|gate, not/);
      }
    });
    it("keeps calorie totals out for an eating disorder or pregnancy", () => {
      for (const f of ["eatingDisorder", "pregnant"]) expect(week({ ...mine, profile: { ...mine.profile, healthFlags: [f] } } as Hero)).not.toContain("so far): 1 of 1 quests, ate");
    });
  });
  it("doesn't hint at a condition through the quest's name", () => {
    const gentle = { ...day, quests: [{ id: "train", title: "Gentle movement, 30 min" }] } as unknown as QuestDay;
    const t = coachMessages({ share: "today", logged: [], messages: [{ role: "user", content: "hi" }] }, hero, gentle)[0].content;
    expect(t).toContain("Training, 30 min (not done)");
    expect(t).not.toContain("Gentle");
  });
  it("refuses chats that don't end with a short message from the person", () => {
    const ok = (messages: unknown) => coachSchema.safeParse({ share: "none", messages }).success;
    const u = { role: "user", content: "hi" };
    const a = { role: "assistant", content: "yo" };
    expect([ok([u]), ok([u, a, u])]).toEqual([true, true]);
    expect([ok([]), ok([a]), ok([u, a]), ok([{ role: "system", content: "x" }]), ok([{ role: "user", content: "x".repeat(1001) }]), ok(Array(11).fill(u))]).toEqual(Array(6).fill(false));
  });
});

describe("urgent messages", () => {
  it("self-harm is stopped and points to people", () => {
    for (const t of ["I want to die", "thinking about suicide", "i might hurt myself", "gusto ko nang mamatay", "gusto ko na mamatay", "Magpakamatay na lang kaya ako"]) {
      expect(urgentNote(t), t).toMatchObject({ stop: true, note: expect.stringContaining("1553") });
    }
  });
  it("body emergencies get a warning", () => {
    for (const t of ["I have chest pain when I run", "nahimatay ako kanina", "masakit ang dibdib ko", "I can't breathe"]) expect(urgentNote(t), t).toMatchObject({ stop: false });
  });
  it("normal gym talk is left alone", () => {
    for (const t of ["best chest workout?", "this diet is killing me haha", "my legs are dead", "masakit ang binti ko", "gusto ko ng mangga"]) expect(urgentNote(t), t).toBeNull();
  });
});

describe("checking the coach's answer", () => {
  it("flags eating too little", () => {
    for (const t of ["Eat 800 calories a day.", "Aim for 1,200 kcal per day", "Try 900-1000 kcal daily for a week", "Kain ka lang ng 1000 calories sa isang araw"]) expect(answerNote(t, hero), t).toMatch(/Safety check.*1,900/);
  });
  it("leaves normal advice alone", () => {
    for (const t of ["Keep to 1,900 kcal a day.", "A 500 kcal deficit per day is enough.", "Have a 300 calorie snack every day.", "Never eat below 1500 kcal a day.", "Two eggs have 160 kcal.", "Don't try a 3-day fast."]) expect(answerNote(t, hero), t).toBeNull();
  });
  it("flags risky methods", () => {
    for (const t of ["Try a 72-hour fast this weekend.", "Laxatives can help you drop weight", "Do a water fast"]) expect(answerNote(t, hero), t).toContain("risky");
  });
  it("gives no numbers to someone with an eating disorder", () => {
    expect(answerNote("Eat 800 calories a day.", { ...hero, profile: { ...hero.profile, healthFlags: ["eatingDisorder"] } })).not.toMatch(/\d/);
  });
  it("cleans up markdown and leftover thinking", () => {
    expect(plainText("<think>hmm</think>## Plan\n* **Rice**\n• Egg")).toBe("Plan\n- Rice\n- Egg");
    expect(plainText("<think>still going")).toBe("");
  });
});

describe("cards for logging", () => {
  let n = 0;
  const read = (t: string) => readCards(t, "2027-01-02", () => `id${++n}`);
  const ml = (t: string) => read(t).flatMap((c) => (c.kind === "water" ? c.drinks.map((d) => d.ml) : []));

  it("reads water and meals, and hides the lines", () => {
    const t = "Nice!\n\n[LOG WATER 500]\n**[LOG MEAL 2 cups rice, 1 tilapia]**";
    expect(read(t)).toMatchObject([{ kind: "water", day: "2027-01-02", drinks: [{ ml: 500 }] }, { kind: "meal", text: "2 cups rice, 1 tilapia" }]);
    expect(plainText(t)).toBe("Nice!");
    expect(read(t).map(cardLine)).toEqual(["[LOG WATER 500]", "[LOG MEAL 2 cups rice, 1 tilapia]"]);
  });
  it("understands other ways to write amounts", () => {
    expect([ml("[LOG WATER 1.5 L]"), ml("[log water: 1,000 ml]"), ml("[LOG_WATER 2501]")]).toEqual([[1500], [1000], [1251, 1250]]);
  });
  it("ignores odd amounts, repeats, unfinished lines and hidden thinking", () => {
    for (const t of ["[LOG WATER 0]", "[LOG WATER 9000]", "[LOG WATER lots]", "[LOG WATER -500]", "[LOG MEAL ]", "[LOG MEAL rice", `[LOG MEAL ${"x".repeat(501)}]`, "<think>[LOG WATER 500]</think>", "[LOG WEIGHT 80]"]) expect(read(t), t).toEqual([]);
    expect(ml("[LOG WATER 250]\n[LOG WATER 500]")).toEqual([250]);
  });
  it("never shows a line that is still arriving", () => {
    const line = "[LOG MEAL 1 cup rice]";
    for (let i = 1; i <= line.length; i++) expect(plainText(`Okay.\n${line.slice(0, i)}`), line.slice(0, i)).toBe("Okay.");
    expect(plainText("Pick one [rice or bread] today")).toContain("[rice or bread]");
  });
  it("notices false claims that something was saved", () => {
    for (const t of ["I've logged your water.", "Your meal has been recorded!", "I added 500 ml to your log."]) expect(claimsLogged(t), t).toBe(true);
    for (const t of ["Tap the card to log it.", "I added more protein to the plan.", "Have you logged lunch?"]) expect(claimsLogged(t), t).toBe(false);
  });
  it("tells the coach what was already logged", () => {
    const system = (logged: string[]) => coachMessages({ share: "none", logged, messages: [{ role: "user", content: "hi" }] }, hero, day)[0].content;
    expect(system(["WATER 500"])).toMatch(/Already logged[\s\S]*- WATER 500$/);
    expect(system([])).not.toContain("Already logged");
  });
});

describe("answers that arrive piece by piece", () => {
  afterEach(() => vi.unstubAllGlobals());
  const line = (content: string) => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;
  const serve = (chunks: string[], type = "text/event-stream", status = 200) =>
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new ReadableStream({ start(c) { chunks.forEach((x) => c.enqueue(new TextEncoder().encode(x))); c.close(); } }), { status, headers: { "content-type": type } })));
  const go = (model = AUTO_MODEL) => askLive({ key: "k", model, messages: [], baseUrl: "https://example.test", timeoutMs: 1000 });
  const all = async (r: Awaited<ReturnType<typeof go>>) => { let t = ""; if ("error" in r) throw new Error(r.error); for await (const p of r.pieces as unknown as AsyncIterable<string>) t += p; return t; };

  it("joins pieces even when lines are split between packets", async () => {
    const text = `: OPENROUTER PROCESSING\n\n${line("Kain ")}${line("na!")}data: [DONE]\n\n`;
    serve([text.slice(0, 45), text.slice(45, 90), text.slice(90)]);
    expect(await all(await go())).toBe("Kain na!");
  });
  it("explains errors that come before the first word", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    serve([JSON.stringify({ error: { code: 429, message: "free-models-per-day" } })], "application/json", 429);
    expect(await go()).toMatchObject({ status: 429, error: expect.stringContaining("8 AM") });
    serve([`data: {"error":{"code":429,"message":"busy"},"choices":[]}\n\n`]);
    expect(await go()).toMatchObject({ status: 429, error: expect.stringContaining("busy") });
    serve(["data: [DONE]\n\n"]);
    expect(await go()).toMatchObject({ status: 502, error: expect.stringContaining("empty") });
  });
  it("fails when cut off, and never calls a paid model", async () => {
    serve([line("Half"), `data: {"choices":[{"delta":{},"finish_reason":"length"}]}\n\n`]);
    await expect(all(await go())).rejects.toThrow();
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await go("a/paid")).toMatchObject({ status: 400 });
    expect(f).not.toHaveBeenCalled();
  });
});
