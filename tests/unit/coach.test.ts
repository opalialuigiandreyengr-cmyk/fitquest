import { afterEach, describe, expect, it, vi } from "vitest";
import { answerNote, cardLine, claimsLogged, coachMessages, coachSchema, plainText, readCards, urgentNote, type Share } from "@/lib/coach";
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
