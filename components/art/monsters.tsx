import { useId } from "react";
import type { MonsterId } from "@/lib/workout";

/** One facet: its shape on the lit left side, then the colours for the left and right sides. */
type Facet = [d: string, lit: string, dark: string];

/** Draws facets on the left and their darker mirror image on the right. */
const Mirrored = ({ facets }: { facets: Facet[] }) => (
  <>
    <g transform="matrix(-1 0 0 1 300 0)">{facets.map(([d, , dark]) => <path key={d} d={d} fill={dark} />)}</g>
    <g>{facets.map(([d, lit]) => <path key={d} d={d} fill={lit} />)}</g>
  </>
);
const Both = ({ children }: { children: React.ReactNode }) => <>{children}<g transform="matrix(-1 0 0 1 300 0)">{children}</g></>;

const GOLEM: Facet[] = [
  ["M6 210 30 150 62 128 74 176 64 300H0Z", "#2b4463", "#131f33"],
  ["M30 150 62 128 74 176 44 196Z", "#4f7096", "#22344f"],
  ["M6 210 44 196 52 300H0Z", "#3a587c", "#18263c"],
  ["M52 138 70 92 104 96 124 128 112 172 74 178Z", "#567aa3", "#273c5a"],
  ["M70 92 104 96 96 122 64 124Z", "#86aed6", "#3c577b"],
  ["M62 124 96 122 88 160 74 178Z", "#6a90ba", "#2e4668"],
  ["M70 92 60 62 86 78 96 54 104 96Z", "#41618a", "#1c2d47"],
  ["M96 54 86 78 104 96Z", "#9cc2e6", "#4a6a92"],
  ["M74 178 112 166 150 158V300H80Z", "#2f4b6d", "#16243a"],
  ["M112 166 150 158V192L122 206Z", "#4d719a", "#213450"],
  ["M84 214 122 206 150 224V262L96 258Z", "#3c5d84", "#1b2b43"],
  ["M96 258 150 262V300H98Z", "#243a57", "#101a2b"],
  ["M110 146 104 106 120 74 150 66V160L124 164Z", "#3b5b81", "#1b2b44"],
  ["M104 106 120 74 150 66V98L122 106Z", "#7ea6ce", "#385277"],
  ["M104 106 122 106 150 98V112L116 122Z", "#15233a", "#0b1322"],
  ["M116 122 150 112V136L126 142Z", "#4a6c94", "#20324d"],
  ["M110 146 126 142 150 148V166L122 162Z", "#2a4362", "#121d30"],
  ["M120 74 112 46 130 58 138 34 150 66Z", "#5d83ad", "#293f5f"],
  ["M138 34 130 58 150 66Z", "#a8cdef", "#4f7099"],
];

const WOLF: Facet[] = [
  ["M150 84 96 44 60 96 34 88 42 130 8 138 34 172 4 204 42 218 24 262 70 256 84 300H150Z", "#1c2b4a", "#0b1222"],
  ["M60 96 34 88 42 130 74 140ZM42 130 8 138 34 172 70 168ZM34 172 4 204 42 218 76 200Z", "#34507f", "#16233d"],
  ["M42 218 24 262 70 256 92 226ZM96 44 60 96 74 140 104 110Z", "#2a4069", "#121c32"],
  ["M104 110 86 20 138 78 150 96Z", "#3f5f94", "#1b2a48"],
  ["M104 98 94 42 128 80Z", "#0d1526", "#070c18"],
  ["M104 110 128 86 150 92V138L118 142Z", "#6d90c4", "#2d4269"],
  ["M104 110 118 142 100 168 78 150Z", "#4b6da2", "#1f3052"],
  ["M78 150 100 168 108 204 84 190 64 196Z", "#7c9fd1", "#31476f"],
  ["M118 142 150 138V190L128 196 100 168Z", "#587bb0", "#243659"],
  ["M100 168 128 196 130 222 108 204Z", "#3a5788", "#182643"],
  ["M128 196 150 186V226L132 224Z", "#8fb0de", "#3a527c"],
  ["M134 214 150 210V232L138 228Z", "#0a101d", "#05080f"],
  ["M108 204 130 222 138 230 150 234V246L124 244Z", "#1a2743", "#0a101f"],
  ["M116 246 150 248V274L128 268Z", "#34507f", "#152139"],
];

const KNIGHT: Facet[] = [
  ["M40 300 20 190 66 150 108 166 96 300Z", "#1a2138", "#0b0e1b"],
  ["M12 176 40 128 92 118 116 150 104 178 54 200Z", "#47547e", "#1d2440"],
  ["M12 176 40 128 92 118 84 142 46 158Z", "#8191c4", "#38446d"],
  ["M40 128 30 86 62 120ZM66 122 64 84 88 118Z", "#a9b7e4", "#4a5887"],
  ["M12 176 54 200 50 226 20 208Z", "#323d61", "#151a2f"],
  ["M104 178 116 150 150 162V300H92Z", "#303b60", "#141a30"],
  ["M116 150 150 162V214L112 192Z", "#5d6da0", "#262f52"],
  ["M112 192 150 214V252L104 234Z", "#434f7c", "#1b2240"],
  ["M104 234 150 252V300H96Z", "#272f50", "#101527"],
  ["M108 128 104 82 124 52 150 42V166L124 156Z", "#4d5b8c", "#202846"],
  ["M104 82 124 52 150 42V84L118 92Z", "#8f9fd2", "#3d4a77"],
  ["M104 92 150 88V106L112 110Z", "#080b16", "#05070e"],
  ["M112 110 150 106V166L124 156Z", "#6676ab", "#2a3459"],
  ["M112 110 126 108 134 158 124 156Z", "#3a466f", "#181e37"],
  ["M110 78 84 70 62 40 66 2 82 34 104 50 122 54Z", "#cfd8f5", "#6674a5"],
  ["M110 78 84 70 62 40 66 22 88 54Z", "#8e9ccb", "#3f4b78"],
  ["M144 44 138 18 150 2V42Z", "#8f7bff", "#4a3bb0"],
];

const WISP: Facet[] = [
  ["M150 40 104 62 76 112 70 168 40 206 66 214 52 256 92 244 100 290 126 262 150 300Z", "#2b3f86", "#141d48"],
  ["M104 62 76 112 70 168 98 176 108 112Z", "#5d7ae0", "#2a3a86"],
  ["M150 40 104 62 108 112 150 84Z", "#90a9ff", "#4257b0"],
  ["M70 168 40 206 66 214 98 176Z", "#425bb8", "#1d2963"],
  ["M98 176 66 214 52 256 92 244 112 200Z", "#364ca1", "#182254"],
  ["M108 112 150 84V190L112 200 98 176Z", "#0c1230", "#080c22"],
  ["M112 200 150 190V300L126 262 100 290 92 244Z", "#4662c6", "#1f2c6c"],
  ["M150 190 128 204 150 250Z", "#7f9bff", "#3549a0"],
];

/** The gate's guardian, drawn for this app. Its eyes and cracks glow. Use inside a 300 by 300 space. */
export function Monster({ id, className = "" }: { id: MonsterId; className?: string }) {
  const uid = useId();
  const url = (name: string) => `url(#${uid}${name})`;
  const hot = { golem: "#4cc3ff", wolf: "#b18cff", knight: "#ff5f86", wisp: "#ffcb5c" }[id];
  return (
    <svg viewBox="-20 -20 340 330" aria-hidden className={`monster ${className}`}>
      <defs>
        <radialGradient id={`${uid}aura`}><stop stopColor={hot} stopOpacity=".5" /><stop offset=".6" stopColor={hot} stopOpacity=".14" /><stop offset="1" stopColor={hot} stopOpacity="0" /></radialGradient>
        <radialGradient id={`${uid}eye`}><stop stopColor={hot} stopOpacity=".95" /><stop offset="1" stopColor={hot} stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="150" cy="150" rx="168" ry="160" fill={url("aura")} className="monster-aura" />

      {id === "golem" && (
        <>
          <Mirrored facets={GOLEM} />
          <path d="M150 206 166 226 150 252 134 226Z" fill="#dff5ff" /><path d="M150 206V252L134 226Z" fill={hot} />
          <path d="M134 226 112 220 98 234M166 226 190 216 200 232M150 252 144 276M84 110 92 130 82 150M218 108 208 128 214 146" fill="none" stroke={hot} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="150" cy="228" r="46" fill={url("eye")} opacity=".55" />
          <Both><ellipse cx="129" cy="111" rx="26" ry="15" fill={url("eye")} /><path d="M115 110 141 105 138 114 120 117Z" fill="#effaff" /></Both>
          <path d="M104 106 120 74 112 46 130 58 138 34 150 66M70 92 60 62 86 78 96 54 104 96M30 150 62 128" fill="none" stroke="#c4e4ff" strokeOpacity=".7" strokeWidth="1.5" strokeLinejoin="round" />
        </>
      )}
      {id === "wolf" && (
        <>
          <Mirrored facets={WOLF} />
          <Both>
            <ellipse cx="120" cy="134" rx="28" ry="16" fill={url("eye")} />
            <path d="M104 126 138 140 128 145 112 140Z" fill="#f6edff" />
            <path d="M116 245 124 266 130 246ZM136 247 140 258 145 248Z" fill="#eef4ff" />
            <path d="M124 270 128 256 134 270Z" fill="#c9d6f2" />
          </Both>
          <path d="M104 110 86 20 138 78M60 96 34 88 42 130 8 138 34 172 4 204" fill="none" stroke="#bcd0ff" strokeOpacity=".7" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M150 100V182" stroke="#dce8ff" strokeOpacity=".35" strokeWidth="2" />
        </>
      )}
      {id === "knight" && (
        <>
          <path d="M252 296 262 20 276-8 290 20 284 296Z" fill="#232b49" /><path d="M262 20 276-8V296H252Z" fill="#aab8e6" /><path d="M276-8 290 20 284 296H276Z" fill="#4a5887" />
          <path d="M276 30V220" stroke={hot} strokeWidth="2.5" strokeDasharray="14 8" />
          <Mirrored facets={KNIGHT} />
          <Both><ellipse cx="130" cy="99" rx="28" ry="14" fill={url("eye")} /><path d="M114 97 143 96 138 103 120 104Z" fill="#fff0f4" /></Both>
          <path d="M132 118V146M140 118V152M160 118V152M168 118V146" stroke="#05070e" strokeWidth="3.5" />
          <path d="M150 176 162 196 150 220 138 196Z" fill={hot} /><path d="M150 176V220L138 196Z" fill="#ffd0dc" />
          <circle cx="150" cy="198" r="34" fill={url("eye")} opacity=".5" />
          <path d="M66 2 62 40 84 70 110 78M124 52 150 42M12 176 40 128 92 118" fill="none" stroke="#e4eaff" strokeOpacity=".75" strokeWidth="1.5" strokeLinejoin="round" />
        </>
      )}
      {id === "wisp" && (
        <>
          <Mirrored facets={WISP} />
          <Both>
            <ellipse cx="130" cy="138" rx="24" ry="18" fill={url("eye")} />
            <path d="M116 134C122 146 136 146 142 136 136 138 124 138 116 134Z" fill="#fff3d6" />
            <path className="monster-hand" d="M30 176 14 164 20 182 4 186 24 194 20 210 38 196Z" fill="#90a9ff" />
          </Both>
          <path d="M138 166C144 160 156 160 162 166 158 174 142 174 138 166Z" fill={hot} fillOpacity=".7" />
          <path d="M150 40 104 62 76 112 70 168 40 206" fill="none" stroke="#dfe6ff" strokeOpacity=".7" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M206 30H222L206 48H222M232 4H244L232 18H244" fill="none" stroke={hot} strokeWidth="3" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}
