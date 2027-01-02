import type { Progress } from "./game";
import { goalOf, showsBmi } from "./body";
import type { Hero } from "./hero";
import { applyReward } from "./quests";

/**
 * The main story. Every quest ever cleared lights one lantern, and lanterns open chapters. It leads toward the goal the
 * owner chose, but the road is measured in quests and never in kilos, so the scale can't hold it back or speed it up.
 */
export const PLACES = ["village", "forest", "river", "pass", "dawn", "golem", "knight", "king"] as const;
export type Place = (typeof PLACES)[number];
export const CAST = { hero: "", tala: "Tala", wisp: "Drowse Wisp", golem: "Cragborn", toad: "King Gulpgut", wolf: "Duskfang", owl: "The shopkeeper", knight: "Ironhorn Knight", king: "The Idle King" } as const;
export type Who = keyof typeof CAST | "";
/** Who speaks, or nobody, and what is said. `{name}` is the hero and `{goal}` what they came for. */
export type Line = readonly [who: Who, text: string];
export type Chapter = { title: string; at: number; place: Place; lines: readonly Line[] };

export const CHAPTERS: readonly Chapter[] = [
  { title: "The village that waits", at: 0, place: "village", lines: [
    ["", "Dusk. Every house has a light on, and nobody is outside."],
    ["tala", "You're awake? Good. Hardly anyone is, these days."],
    ["hero", "What happened here?"],
    ["tala", "A king in the mountains sends out one small word, every night. The word is \"later\"."],
    ["tala", "Later, I'll walk. Later, I'll rest. Later, I'll begin. One by one, they sat down to wait, and they are waiting still."],
    ["hero", "And you?"],
    ["tala", "I'm Tala. I keep the lanterns on the road to Dawnpeak. They've all gone out."],
    ["tala", "I can't light them alone. They only burn for a promise somebody kept."],
    ["hero", "What kind of promise?"],
    ["tala", "A small one. A glass of water. A walk. An early night. Each quest you clear lights one lantern."],
    ["hero", "My name is {name}. I came to {goal}."],
    ["tala", "Then it waits for you at the top, {name}. Let's light the first one."],
  ] },
  { title: "Something in the trees", at: 10, place: "forest", lines: [
    ["", "Ten lanterns burn behind you. Ahead, the forest breathes out a slow, sleepy fog."],
    ["wisp", "Oh. You're still walking. How tiring that must be."],
    ["hero", "Who's there?"],
    ["wisp", "Only a yawn with a coat on. Sit with me. Start again on Monday. Everyone starts on Monday."],
    ["tala", "Don't argue with it, {name}. It has a good answer for everything."],
    ["hero", "I'm not going to argue. I'm going to take ten more steps."],
    ["wisp", "Ten? That's hardly anything."],
    ["hero", "I know. That's why I can do it."],
    ["", "Ten steps. Then ten more. The fog thins, and the yawn is somewhere behind you, talking to itself."],
    ["tala", "You found the trick sooner than I did. Small enough to start. That's all it ever takes."],
  ] },
  { title: "The stone that asks", at: 25, place: "golem", lines: [
    ["", "The road ends at a gate. What you took for a wall opens its eyes."],
    ["golem", "MANY COME. STRONG FOR ONE DAY. I DO NOT OPEN FOR ONE DAY."],
    ["hero", "I've been at it for longer than that."],
    ["golem", "THEN LIFT YOUR HAND. THE ONE THAT WANTED TO STAY IN BED."],
    ["", "You lift it. It's heavier than it looks, and steadier than it used to be."],
    ["golem", "HM. A MOUNTAIN IS MADE BY RAIN. LITTLE. OFTEN."],
    ["tala", "I think it likes you."],
    ["golem", "I AM A ROCK. I LIKE NO ONE. GO THROUGH, {name}. WATCH THE STEP."],
  ] },
  { title: "The toll at the bridge", at: 50, place: "river", lines: [
    ["", "Moonlight on the water. On the bridge sits a toad in a very small crown."],
    ["toad", "Halt! Everybody pays King Gulpgut. One supper, or you swim."],
    ["hero", "You want my dinner?"],
    ["toad", "All of it! Hungry travellers turn around so much faster. It's excellent business."],
    ["tala", "{name}, you don't have to go hungry to climb this mountain. Nobody gets far on empty."],
    ["hero", "Then here's my offer. I'll share. Rice, fish, something green. We both eat, and we both get up after."],
    ["toad", "Share? Nobody has ever... Is that fish fresh?"],
    ["", "He eats slowly, for the first time in years. When you leave, he is still looking at his plate, and not at yours."],
    ["toad", "Go on, then. But tell no one I said thank you."],
  ] },
  { title: "The one who runs alone", at: 80, place: "forest", lines: [
    ["", "For three nights something has kept pace with you between the trees."],
    ["wolf", "You stopped to sleep. I heard you. I never stop."],
    ["hero", "Never?"],
    ["wolf", "If I slow down, what I ran from will catch me."],
    ["tala", "What did you run from?"],
    ["wolf", "I... don't remember any more."],
    ["hero", "Lie down by the lantern. I'll keep watch. Rest is part of the road too."],
    ["", "The wolf turns around three times, and is asleep before you finish the sentence."],
    ["tala", "You know, you could take your own advice tonight."],
    ["hero", "I was about to. Wake me when it's light."],
  ] },
  { title: "The day you fell behind", at: 120, place: "pass", lines: [
    ["", "Snow. You wake late, and yesterday is a blank on the map."],
    ["hero", "I missed a day, Tala. I was doing so well, and I just stopped."],
    ["tala", "Look back down the road."],
    ["hero", "I don't want to see it."],
    ["tala", "Look anyway."],
    ["", "Far below, through the snow, a line of small gold lights runs all the way down to the village. Every one is still burning."],
    ["tala", "A missed day doesn't put a single one out. It never has."],
    ["hero", "I thought I'd have to start over."],
    ["tala", "That's the king's word again, in a different coat. You don't start over, {name}. You go on from here."],
    ["hero", "From here, then."],
  ] },
  { title: "An honest price", at: 170, place: "village", lines: [
    ["", "A lit window, high on the mountain. You know that hat."],
    ["owl", "My best customer! Come in, come in. I have something that isn't for sale."],
    ["hero", "Then why show me?"],
    ["owl", "Because someone asked me for it last week, and offered a whole year for it. A shortcut. All the way to the top, overnight."],
    ["hero", "What did you tell them?"],
    ["owl", "That I sell it every winter, and every spring I find it lying at the bottom of the mountain."],
    ["tala", "He's being kind. He means it doesn't work."],
    ["owl", "I mean that what you build slowly is the only thing nobody can carry off. Here, tea. That one is free."],
    ["hero", "I wasn't going to ask for the shortcut."],
    ["owl", "I know. That's why you get the tea."],
  ] },
  { title: "The iron vow", at: 230, place: "knight", lines: [
    ["", "The last hall before the throne. A knight kneels at the gate, sword in the floor."],
    ["knight", "I climbed this in nine days. No sleep. No supper. No mercy."],
    ["hero", "And what did you find?"],
    ["knight", "That I couldn't stand up again. So I told myself I was guarding something."],
    ["tala", "You were the hunter before {name}. I lit your lanterns too."],
    ["knight", "Are they... out?"],
    ["tala", "Not one."],
    ["hero", "Come down the slow way. There's a wolf who needs company and a toad who can cook now."],
    ["", "Iron creaks. The knight leaves the sword where it is, and takes the first easy step in years."],
    ["knight", "He'll be gentle with you, hunter. That's how he wins. Be careful of gentle."],
  ] },
  { title: "The Idle King", at: 300, place: "king", lines: [
    ["", "No guards. No locks. Only a throne, and someone who has not got up from it in a hundred years."],
    ["king", "Ah. {name}. You must be exhausted. There's a chair."],
    ["hero", "I'm here about the word you've been sending."],
    ["king", "\"Later.\" It's the kindest word I know. Nobody ever failed at something they'll do later."],
    ["tala", "Nobody ever did it, either."],
    ["king", "I had a mountain to climb once. I wanted to be ready first. I'm still getting ready."],
    ["hero", "You think I was ready?"],
    ["king", "Weren't you?"],
    ["hero", "No. I was tired, and busy, and I drank a glass of water anyway. Then I did it again the next day."],
    ["", "Three hundred lanterns shine in at the door. For the first time, the light reaches the throne."],
    ["king", "...How big was the glass?"],
    ["hero", "Small. Here. I'll hold the crown."],
  ] },
  { title: "Dawnpeak", at: 400, place: "dawn", lines: [
    ["", "The path runs out of mountain. Above you there is only morning."],
    ["tala", "Four hundred promises. I counted every one."],
    ["hero", "It's quieter than I thought it would be."],
    ["tala", "Listen."],
    ["", "Far below, a door opens. Then another. The village is getting up."],
    ["tala", "You came here to {goal}. Some of that the mountain gives in its own time, and it may not be done yet."],
    ["tala", "But look who climbed it. Somebody who keeps promises on ordinary days."],
    ["hero", "So what happens now?"],
    ["tala", "Now? The same small thing as yesterday. Only with a better view."],
    ["", "You lift the last lantern to its hook. Then you look for the next road, because of course there is one."],
  ] },
];

/** What finishing a chapter pays, once each. */
export const CHAPTER_REWARD = { xp: 40, gold: 30 };
/** The hero's `story`: how many chapters are finished. They go in order. */
export type Story = { read: number };

type Needs = Pick<Hero, "tally" | "story">;
export const lanternsOf = (h: Needs) => h.tally?.quests ?? 0;
const readOf = (h: Needs) => Math.min(h.story?.read ?? 0, CHAPTERS.length);

/** Where the hero is. `next` is the chapter to read or reach, missing once all are finished. */
export function storyNow(h: Needs) {
  const lit = lanternsOf(h), read = readOf(h), next = CHAPTERS[read] as Chapter | undefined;
  const from = read ? CHAPTERS[read - 1].at : 0;
  return { lit, read, next, ready: !!next && lit >= next.at, left: next ? Math.max(0, next.at - lit) : 0, part: next && next.at > from ? Math.min(1, Math.max(0, (lit - from) / (next.at - from))) : 1 };
}

/** What someone came for, in words that fit "I came to ...". No weight for those it could harm. */
export function aimOf(p: Hero["profile"]): string {
  if (!showsBmi(p)) return "take good care of myself";
  return { lose: "feel lighter and stronger", muscle: "grow stronger", fit: "stay strong" }[goalOf(p)];
}
export const fill = (text: string, name: string, aim: string, speaker: Who) =>
  text.replaceAll("{name}", speaker === "golem" ? name.toUpperCase() : name).replaceAll("{goal}", speaker === "hero" ? aim : aim.replace("myself", "yourself"));

/** Pays for a finished chapter. Null when it already was, and a text says why it can't be. */
export function finishChapter(h: Needs & { progress: Progress }, chapter: number): { progress: Progress; story: Story } | string | null {
  const { read, ready } = storyNow(h);
  if (chapter <= read) return null;
  if (chapter !== read + 1 || !ready) return "That chapter isn't open yet.";
  return { progress: applyReward(h.progress, CHAPTER_REWARD, 1), story: { read: chapter } };
}
