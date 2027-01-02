"use client";

import { useEffect, useMemo, useState } from "react";
import type { Activity } from "@/lib/activity";
import { handOver } from "@/lib/hand-over";
import { PATHS } from "@/lib/profile";
import { hideEnds } from "@/lib/share-route";
import { useHeroLook } from "./art/hunter-portrait";
import { drawWalk, PICTURE } from "./art/walk-picture";
import { useSession } from "./session";
import { Sheet } from "./sheet";
import { ErrorText } from "./ui";

type Look = "streets" | "line" | "none";
const LOOKS: Record<Look, string> = { streets: "Street map", line: "Line only", none: "No route" };

/** Makes a picture of a recorded walk, run or ride, and hands it to the phone's share sheet. */
export function ShareWalk({ act, route, onClose }: { act: Activity; route: [number, number][]; onClose: () => void }) {
  const session = useSession();
  const hero = session.status === "ready" ? session.hero : undefined;
  const { src, sky, ray } = useHeroLook(hero?.profile.path ?? "vanguard");
  const level = hero?.progress.level, path = hero?.profile.path;
  const [look, setLook] = useState<Look>(route.length > 1 ? "streets" : "none");
  const [hide, setHide] = useState(true);
  const [made, setMade] = useState<{ key: string; file: File; url: string; streets: boolean }>();
  const [failed, setFailed] = useState<{ key: string; text: string }>();
  const parts = useMemo(() => (look === "none" || route.length < 2 ? [] : hide ? hideEnds(route, act.id) : [route]), [look, hide, route, act.id]);
  const key = `${look} ${hide}`, ready = made?.key === key;
  const gone = look !== "none" && !parts.length;

  useEffect(() => {
    if (!level || !path) return;
    let stale = false;
    drawWalk({ act, parts, ends: !hide, streets: look === "streets", hero: { src, sky, ray, line: `Level ${level} ${PATHS[path].label}` } }).then(
      ({ file, streets }) => { if (!stale) setMade({ key, file, streets, url: URL.createObjectURL(file) }); },
      (e: Error) => { if (!stale) setFailed({ key, text: e.message }); },
    );
    return () => { stale = true; };
  }, [act, parts, hide, look, key, src, sky, ray, level, path]);
  useEffect(() => () => { if (made) URL.revokeObjectURL(made.url); }, [made]);

  return (
    <Sheet title="Share picture" onClose={onClose}>
      <div className="relative mx-auto w-full max-w-88" style={{ aspectRatio: `${PICTURE.width} / ${PICTURE.height}` }}>
        {made ? <img src={made.url} alt="Your picture to share" className={`size-full transition-opacity ${ready ? "" : "opacity-40"}`} /> : <div className="bone size-full" />}
      </div>
      <p role="status" className="text-center text-base text-mist">
        {failed?.key === key ? "" : !ready ? "Drawing your picture…"
          : gone ? "This route stays close to where it began or ended, so none of it is shown."
          : look === "streets" && !made.streets ? "The street map couldn't load, so this shows the line only."
          : "Your name and start time are not in the picture."}
      </p>
      {failed?.key === key && <ErrorText>{failed.text}</ErrorText>}
      {route.length > 1 && (
        <>
          <div role="group" aria-label="What to show" className="grid grid-cols-3 gap-2">
            {(Object.keys(LOOKS) as Look[]).map((l) => <button key={l} type="button" className="kind min-h-12!" aria-pressed={look === l} onClick={() => setLook(l)}>{LOOKS[l]}</button>)}
          </div>
          {look !== "none" && (
            <label className="switch-row">
              <span className="flex-1"><span className="block font-medium">Hide where I started and ended</span><span className="block text-base text-mist">{hide ? "Keeps your home private. Best left on." : "People may see where you live. Only share this with someone you trust."}</span></span>
              <input type="checkbox" role="switch" className="switch" checked={hide} onChange={(e) => setHide(e.target.checked)} />
            </label>
          )}
        </>
      )}
      {/* Made before the tap, because phones only open the share sheet straight after one. */}
      <button type="button" className="btn btn-primary w-full" disabled={!ready} onClick={() => { if (made) void handOver(made.file); }}>{ready || failed?.key === key ? "Share or save" : "Drawing…"}</button>
    </Sheet>
  );
}
