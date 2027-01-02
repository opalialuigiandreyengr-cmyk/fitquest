"use client";

import { PHONE_KEY } from "./client";

const KEY = `${PHONE_KEY}sound`;
export const soundOn = () => localStorage.getItem(KEY) !== "off";
export const setSound = (on: boolean) => localStorage.setItem(KEY, on ? "on" : "off");

let audio: AudioContext | undefined;

/** Phones only allow sound after a tap, so call this from one. */
export function wakeSound() {
  try {
    // Plays over the person's own music instead of stopping it.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    // No sound is fine. Everything is also shown on screen.
  }
}

function tone(from: number, to: number, start: number, length: number, volume: number, type: OscillatorType = "triangle") {
  const at = audio!.currentTime + start;
  const note = audio!.createOscillator();
  const level = audio!.createGain();
  note.type = type;
  note.frequency.setValueAtTime(from, at);
  note.frequency.exponentialRampToValueAtTime(to, at + length);
  level.gain.setValueAtTime(volume, at);
  level.gain.exponentialRampToValueAtTime(0.001, at + length);
  note.connect(level).connect(audio!.destination);
  note.start(at);
  note.stop(at + length);
}

const SOUNDS = {
  hit: () => { tone(900, 90, 0, 0.16, 0.16, "sawtooth"); tone(160, 40, 0.06, 0.3, 0.4, "sine"); },
  tick: () => tone(660, 660, 0, 0.08, 0.14),
  go: () => { tone(660, 660, 0, 0.1, 0.22); tone(990, 990, 0.12, 0.25, 0.22); },
  win: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, i * 0.11, 0.5, 0.18)),
};
export function play(name: keyof typeof SOUNDS) {
  if (audio?.state !== "running" || !soundOn()) return;
  SOUNDS[name]();
}
