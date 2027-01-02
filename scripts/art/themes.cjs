// Writes app/themes.css: every blue of the app, turned to the colour of each theme. Usage: node scripts/art/themes.cjs
// In styles and drawings a blue is written as var(--x0a1738), after its own value in the blue theme. Lightness never
// changes, so text stays as easy to read. Golds, reds and the colours of the stats are the same in every theme.
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
/** `hue` is where the blues go, `deep` is for the dark ones when that looks better, and `turn` is the same for the painted skies, in degrees. */
const THEMES = {
  pink: { hue: 350, deep: 336, turn: 98, more: { "--color-alert": "#ffb07a" } },
  violet: { hue: 303, turn: 42 },
  green: { hue: 166, turn: -62 },
};
const NAMED = { "--color-void": "#04070f", "--color-deep": "#0b1738", "--color-line": "#2a4c8f", "--color-glow": "#4cc3ff", "--color-ice": "#e3f3ff", "--color-mist": "#a9bfe3" };
const files = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : /\.(tsx?|css)$/.test(f.name) && f.name !== "themes.css" ? [`${dir}/${f.name}`] : []));
/** Behind the hero's face, from LOOKS in hunter-portrait.tsx. */
const FACE = ["#1746a8", "#2f86ff", "#0b5a6b", "#15a08f", "#3a2f8f", "#6a5be0"];
const used = [...new Set([...files("app"), ...files("components")].flatMap((f) => fs.readFileSync(path.join(ROOT, f), "utf8").match(/var\(--x[0-9a-f]{6}/g) ?? []).concat(FACE.map((c) => `var(--x${c.slice(1)}`)))].map((v) => `#${v.slice(-6)}`).sort();

const flat = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const bent = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
function toLch(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => flat(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(a, B), (Math.atan2(B, a) * 180) / Math.PI];
}
/** The colour as hex, a little greyer when a screen can't show it so bright. */
function toHex(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180), b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  if (rgb.some((c) => c < -0.0005 || c > 1.0005) && C > 0.002) return toHex(L, C - 0.002, h);
  return `#${rgb.map((c) => Math.round(bent(Math.min(1, Math.max(0, c))) * 255).toString(16).padStart(2, "0")).join("")}`;
}
const turned = (hex, { hue, deep = hue }) => { const [L, C, h] = toLch(hex), k = Math.min(1, Math.max(0, (L - 0.3) / 0.4)); return toHex(L, C, deep + (hue - deep) * k + (((h + 360) % 360) - 255) * 0.3); };

const block = (where, lines) => `${where} {\n${lines.map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}\n`;
fs.writeFileSync(path.join(ROOT, "app/themes.css"), "/* Made by scripts/art/themes.cjs. Run it again after using a new blue. */\n"
  + block("html", used.map((c) => [`--x${c.slice(1)}`, c]))
  + Object.entries(THEMES).map(([name, { turn, more = {}, ...to }]) => block(`html[data-theme="${name}"]`, [
    ["--turn", `${turn}deg`],
    ...Object.entries({ ...Object.fromEntries(Object.entries(NAMED).map(([k, c]) => [k, turned(c, to)])), ...more }),
    ...used.map((c) => [`--x${c.slice(1)}`, turned(c, to)]),
  ])).join(""));
console.log(used.length, "blues");
