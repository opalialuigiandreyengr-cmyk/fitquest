const TONES = [
  { body: "#5b6ea8", light: "#8fa3dc", dark: "#3c4b80" },
  { body: "#3f78d8", light: "#86b4ff", dark: "#2752a3" },
  { body: "#1fa39a", light: "#7fe3d4", dark: "#13736e" },
  { body: "#4fae3c", light: "#b5ec8a", dark: "#327a28" },
  { body: "#f0a020", light: "#ffe08a", dark: "#b5651a" },
];
const INK = "#070a1e";

/** A small spirit whose flame rises with the mood. Level 1 is rough, 5 is great. */
export function MoodWisp({ level, className = "" }: { level: number; className?: string }) {
  const i = Math.min(5, Math.max(1, Math.round(level))) - 1;
  const t = TONES[i];
  // The flame droops to one side on low days and stands tall on good ones.
  const tip = [
    "M50 34C40 30 28 33 22 42 30 41 30 46 27 52",
    "M50 30C44 22 33 20 25 25 33 27 32 36 27 46",
    "M50 30C50 20 46 13 38 9 39 20 31 30 25 42",
    "M50 30C55 20 53 10 47 3 45 16 32 26 24 42",
    "M50 30C60 22 59 10 50 0 47 15 30 24 23 42",
  ][i];
  return (
    <svg viewBox="0 0 100 104" aria-hidden className={className}>
      <ellipse cx="50" cy="98" rx="26" ry="5" fill={INK} opacity=".5" />
      <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
        <path d={`${tip}C14 62 18 94 50 94S86 64 76 46C73 40 66 37 50 30Z`} fill={t.body} />
      </g>
      <path d="M75 50C84 68 78 91 50 91 40 91 33 88 28 83 62 90 76 74 75 50Z" fill={t.dark} />
      <path d="M31 47C23 57 23 66 25 73 29 62 34 55 42 50 38 47 35 46 31 47Z" fill={t.light} />
      {i === 4 && <path d="M14 20 17 26 23 29 17 32 14 38 11 32 5 29 11 26ZM84 12 86 17 91 19 86 21 84 26 82 21 77 19 82 17Z" fill="#ffe6a3" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />}
      {/* Eyes */}
      {i === 4 ? <path d="M32 63Q38 54 44 63M56 63Q62 54 68 63" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" /> : (
        <>
          <ellipse cx="38" cy="62" rx="6" ry={i === 0 ? 5 : 7.5} fill={INK} /><ellipse cx="62" cy="62" rx="6" ry={i === 0 ? 5 : 7.5} fill={INK} />
          <circle cx="40" cy={i === 0 ? 61 : 59} r="2.3" fill="#fff" /><circle cx="64" cy={i === 0 ? 61 : 59} r="2.3" fill="#fff" />
        </>
      )}
      {i < 2 && <path d={i ? "M30 52 42 50M70 52 58 50" : "M29 55 43 49M71 55 57 49"} stroke={INK} strokeWidth="4" strokeLinecap="round" />}
      {i === 0 && <path d="M69 68C73 74 73 79 69 80S64 75 69 68Z" fill="#bfeaff" stroke={INK} strokeWidth="2" />}
      {i > 2 && <path d="M26 71 33 70M67 70 74 71" stroke="#ff8a6a" strokeWidth="4" strokeLinecap="round" />}
      {/* Mouth */}
      {i < 4 ? <path d={["M42 81Q50 73 58 81", "M43 78Q50 74 57 78", "M43 76H57", "M41 74Q50 83 59 74"][i]} fill="none" stroke={INK} strokeWidth="4.5" strokeLinecap="round" />
        : <path d="M39 71H61C61 88 39 88 39 71Z" fill="#8a1f2c" stroke={INK} strokeWidth="4" strokeLinejoin="round" />}
    </svg>
  );
}
