"use client";

import { useState } from "react";
import { canRecord, featsFrom, weekGrid, weekStart } from "@/lib/feats";
import { guardianOn, MONSTERS, moveOf, MOVES, type MoveId } from "@/lib/workout";
import { guardianPicture } from "./art/monsters";
import { MoveFigure } from "./art/move-figure";
import { useGame } from "./game";
import { TONES } from "./gate-battle";
import { Icon } from "./icons";
import { openTab } from "./tabs";
import { Panel, PanelTitle, Skeleton } from "./ui";
import { useWorkouts } from "./use-workouts";

const MAP_WEEKS = 12;
const date = (day: string, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-PH", { ...options, timeZone: "UTC" }).format(Date.parse(day));
const amountOf = (id: MoveId, n: number | string) => `${n} ${moveOf(id).unit === "secs" ? "s" : "reps"}`;

/** Twelve weeks of cleared gates, one slanted cell a day. */
function GateMap({ day, trained, rested }: { day: string; trained: Set<string>; rested: Set<string> }) {
  const weeks = weekGrid(day, MAP_WEEKS);
  const count = weeks.flat().filter((d) => trained.has(d) || rested.has(d)).length;
  return (
    <div>
      <svg viewBox="0 0 320 190" role="img" aria-label={`${count} gates cleared in the last ${MAP_WEEKS} weeks`} className="w-full">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <text key={i} x="6" y={38 + i * 23.5} textAnchor="middle" fontSize="13" fill="#a9bfe3">{d}</text>)}
        {weeks.map((week, w) => {
          const x = 22 + w * 24.6;
          const month = date(week[0], { month: "short" });
          return (
            <g key={week[0]}>
              {(w === 0 || (month !== date(weeks[w - 1][0], { month: "short" }) && w < MAP_WEEKS - 1)) && <text x={x} y="14" fontSize="13" fill="#a9bfe3">{month}</text>}
              {week.map((d, i) => {
                const y = 23 + i * 23.5;
                const fill = trained.has(d) ? "#4cc3ff" : rested.has(d) ? "#ffc348" : "#173068";
                const box = `M${x + 4} ${y}H${x + 22}L${x + 18} ${y + 20}H${x}Z`;
                return d > day ? null : (
                  <g key={d}>
                    <path d={box} fill={fill} stroke={d === day ? "#fff" : "#070a1e"} strokeWidth={d === day ? 2 : 1.5} strokeLinejoin="round" />
                    {(trained.has(d) || rested.has(d)) && <path d={`M${x + 4} ${y}H${x + 22}L${x + 2.5} ${y + 8}Z`} fill="#fff" fillOpacity=".55" />}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <p aria-hidden className="mt-1 flex gap-5 text-base text-mist">
        <span className="flex items-center gap-2"><i className="map-key bg-glow" />Workout</span>
        <span className="flex items-center gap-2"><i className="map-key bg-gold" />Rest-day gate</span>
      </p>
    </div>
  );
}

/** Every cleared gate, and the best set of each move. */
export function WorkoutLog() {
  const { day, hero } = useGame();
  const [weeks, setWeeks] = useState(MAP_WEEKS);
  const [shown, setShown] = useState(3);
  const [allBests, setAllBests] = useState(false);
  const { past, failed, from } = useWorkouts(weeks);

  if (!past) {
    return (
      <Panel className="space-y-4">
        <PanelTitle icon="train">Workouts</PanelTitle>
        {failed ? <p role="status" className="text-mist">Your workouts couldn't be loaded. Reopen the app to try again.</p> : <Skeleton label="Loading your workouts" />}
      </Panel>
    );
  }

  const feats = hero.feats ?? featsFrom(past);
  const older = !!from && hero.startedOn < from;
  if (!feats.gates) {
    return (
      <Panel className="space-y-4">
        <PanelTitle icon="train">Workouts</PanelTitle>
        <p className="text-mist">Your workouts and personal records will show here. Clear your first gate to start.</p>
        <button type="button" className="btn btn-primary w-full" onClick={() => openTab("/quests")}>Go to today's gate</button>
      </Panel>
    );
  }

  const thisWeek = past.filter((p) => !p.rest && p.day >= weekStart(day)).length;
  const planned = hero.profile.trainingDays.length;
  const bests = (Object.keys(feats.best) as MoveId[])
    .filter(canRecord)
    .map((id) => ({ id, ...feats.best[id]! }))
    .sort((a, b) => b.day.localeCompare(a.day) || moveOf(a.id).name.localeCompare(moveOf(b.id).name));

  return (
    <>
      <Panel className="space-y-4">
        <PanelTitle icon="train">Workouts</PanelTitle>
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[["Gates", feats.gates], ["Minutes", feats.minutes], ["This week", planned ? `${thisWeek}/${planned}` : thisWeek]].map(([label, value]) => (
            <div key={label} className="readout flex flex-col-reverse justify-end px-1!">
              <dt className="text-base text-mist">{label}</dt>
              <dd className="font-display text-2xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <GateMap day={day} trained={new Set(past.filter((p) => !p.rest).map((p) => p.day))} rested={new Set(past.filter((p) => p.rest).map((p) => p.day))} />

        <ul aria-label="Past workouts" className="space-y-2">
          {past.slice(0, shown).map((p) => {
            const guardian = guardianOn(p.day, p.rest);
            const sets = p.workout.moves.reduce((n, m) => n + m.sets.length, 0);
            return (
              <li key={p.day}>
                <details className="past" style={{ "--tone": TONES[guardian] } as React.CSSProperties}>
                  <summary>
                    <span className="past-face"><img src={guardianPicture(guardian)} alt="" loading="lazy" draggable={false} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{p.day === day ? "Today" : date(p.day, { weekday: "short", month: "short", day: "numeric" })}</span>
                      <span className="block text-base leading-snug text-mist">{MONSTERS[guardian].name}, {sets} {sets === 1 ? "set" : "sets"}, {p.workout.minutes} min</span>
                    </span>
                    <Icon name="chevron" className="past-arrow size-5 text-mist" />
                  </summary>
                  <ul className="border-t border-line px-3 py-2">
                    {p.workout.moves.filter((m) => m.id in MOVES).map((m, i) => (
                      <li key={i} className="flex justify-between gap-4 py-1"><span>{moveOf(m.id as MoveId).name}</span><span className="text-right text-mist tabular-nums">{amountOf(m.id as MoveId, m.sets.join(", "))}</span></li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
        {past.length > shown
          ? <button type="button" className="btn w-full" onClick={() => setShown(shown + 10)}>Show more workouts</button>
          : older && <button type="button" className="btn w-full" onClick={() => { setWeeks(weeks + 12); setShown(shown + 10); }}>Look further back</button>}
        {failed && <p role="status" className="text-mist">Some workouts couldn't be loaded. Reopen the app to try again.</p>}
      </Panel>

      {bests.length > 0 && (
        <Panel className="space-y-4">
          <PanelTitle icon="record">Personal records</PanelTitle>
          <ul aria-label="Personal records" className="space-y-2">
            {bests.slice(0, allBests ? undefined : 4).map((b) => (
              <li key={b.id} className="record">
                <MoveFigure move={b.id} at={0.5} className="w-16 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{moveOf(b.id).name}</span>
                  <span className="block text-base text-mist">{b.day === day ? "Today" : date(b.day, { month: "short", day: "numeric", year: "numeric" })}</span>
                </span>
                <span className="font-display text-2xl font-bold whitespace-nowrap text-gold tabular-nums">{b.amount}<span className="ml-1 text-base font-medium">{moveOf(b.id).unit === "secs" ? "s" : "reps"}</span></span>
              </li>
            ))}
          </ul>
          {bests.length > 4 && <button type="button" className="btn w-full" aria-expanded={allBests} onClick={() => setAllBests(!allBests)}>{allBests ? "Show fewer" : `Show all ${bests.length}`}</button>}
          <p className="text-base text-mist">Your best single set of each move. Good form counts more than a higher number.</p>
        </Panel>
      )}
    </>
  );
}
