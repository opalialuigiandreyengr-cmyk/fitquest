// Draws the creatures in sculpt.glsl and saves them as pictures in components/art/pictures.
// Usage: node scripts/art/render.cjs [size] [name ...]. Needs only the browser the tests use.
const { chromium } = require("playwright-core");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "../..");
const ALL = {
  golem: { kind: 0, tone: [0.18, 0.72, 1], yaw: 0.2, zoom: 1.82, camy: -0.3, lift: -0.16 },
  wolf: { kind: 1, tone: [0.7, 0.42, 1], yaw: 0.26, zoom: 1.66, camy: -0.1, lift: -0.12 },
  knight: { kind: 2, tone: [1, 0.24, 0.4], yaw: 0.22, zoom: 1.9, camy: -0.3, lift: 0.12 },
  wisp: { kind: 3, tone: [1, 0.74, 0.25], yaw: 0.16, zoom: 1.7, camy: -0.2, lift: -0.12 },
  hunter: { kind: 4, tone: [0.3, 0.78, 1], yaw: -0.3, zoom: 1.7, camy: 0.5, lift: 0.1 },
  // The weekly bosses.
  dragon: { kind: 8, tone: [1, 0.55, 0.15], yaw: 0.22, zoom: 1.8, camy: -0.3, lift: -0.08 },
  moth: { kind: 9, tone: [1, 0.42, 0.78], yaw: 0.14, zoom: 1.8, camy: -0.2, lift: -0.06 },
  toad: { kind: 10, tone: [1, 0.85, 0.25], yaw: 0.2, zoom: 1.72, camy: 0, lift: -0.35 },
  tortoise: { kind: 11, tone: [0.25, 0.95, 0.8], yaw: 0.2, zoom: 1.86, camy: -0.1, lift: -0.2 },
  // The shopkeeper.
  owl: { kind: 12, tone: [1, 0.78, 0.3], yaw: 0.12, zoom: 1.62, camy: 0, lift: -0.2 },
  // The main story: the guide, the one who waits at the end, and the places on the road.
  tala: { kind: 13, tone: [1, 0.78, 0.34], yaw: 0.24, zoom: 1.56, camy: 0, lift: -0.16 },
  king: { kind: 14, tone: [0.62, 0.95, 0.9], yaw: 0.12, zoom: 1.78, camy: -0.1, lift: -0.06 },
  ...Object.fromEntries(["village", "forest", "river", "pass", "dawn"].map((name, i) => [`place-${name}`, { kind: 7, scene: i + 1, tone: [1, 0.7, 0.3], yaw: 0, zoom: 1, camy: 0, lift: 0 }])),
  // The hero's face, for the portrait.
  vanguard: { kind: 6, look: 0, tone: [0.2, 0.72, 1], yaw: 0.3, zoom: 1.28, camy: 0.1, lift: -0.02 },
  ranger: { kind: 6, look: 1, tone: [0.25, 0.9, 0.75], yaw: 0.3, zoom: 1.28, camy: 0.1, lift: -0.02 },
  sentinel: { kind: 6, look: 2, tone: [0.45, 0.6, 1], yaw: 0.3, zoom: 1.28, camy: 0.1, lift: -0.02 },
  // Painted backgrounds: the sign-in scene, and the sky behind every screen.
  title: { kind: 7, gate: 1, moon: "vec2(.66,.72)", tone: [0.3, 0.78, 1], yaw: 0, zoom: 1, camy: 0, lift: 0 },
  night: { kind: 7, gate: 0, moon: "vec2(.42,.5)", tone: [0.3, 0.78, 1], yaw: 0, zoom: 1, camy: 0, lift: 0 },
};
// Each guardian has its own hall, lit by the colour of its gate.
for (const name of ["golem", "wolf", "knight", "wisp", "toad", "king"]) ALL[`hall-${name}`] = { kind: 5, tone: name === "toad" ? [0.35, 0.95, 0.4] : ALL[name].tone, yaw: 0, zoom: 1, camy: 0, lift: 0 };
// Gear from the shop: the hero from behind and each portrait in every outfit, and each blade by itself.
const OUTFITS = { wanderer: [1, 0.66, 0.3], wolf: [0.5, 0.92, 1], eclipse: [0.68, 0.38, 1], sun: [1, 0.8, 0.36] };
Object.entries(OUTFITS).forEach(([name, tone], i) => {
  for (const who of ["hunter", "vanguard", "ranger", "sentinel"]) ALL[`${who}-${name}`] = { ...ALL[who], outfit: i + 1, tone };
});
// The same hero as a woman.
for (const name of Object.keys(ALL)) if (/^(hunter|vanguard|ranger|sentinel)/.test(name)) ALL[`her-${name}`] = { ...ALL[name], form: 1 };
const BLADES = { light: ALL.hunter.tone, kampilan: [0.4, 0.85, 1], kalis: [1, 0.5, 0.16], frost: [0.4, 0.82, 1], moon: [0.72, 0.45, 1], dawn: [1, 0.8, 0.36] };
Object.entries(BLADES).forEach(([name, tone], blade) => { ALL[`blade-${name}`] = { ...ALL.hunter, blade, tone }; });
(async () => {
  const size = Number(process.argv[2]) || 900;
  const names = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(ALL);
  const out = process.env.OUT || path.join(ROOT, "components/art/pictures");
  fs.mkdirSync(out, { recursive: true });
  const source = fs.readFileSync(path.join(__dirname, "sculpt.glsl"), "utf8");
  const browser = await chromium.launch({ executablePath: process.env.CHROME || "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-watchdog"] });
  // Three at a time, so the computer stays usable.
  const queue = [...names];
  await Promise.all([1, 2, 3].map(async () => { for (let name; (name = queue.shift()); ) await draw(name); }));
  async function draw(name) {
    const { kind, look = 0, outfit = 0, form = 0, blade, gate = 0, scene = 0, moon = "vec2(0)", tone, yaw, zoom, camy, lift } = ALL[name];
    const f = (n) => n.toFixed(4);
    const frames = 1;
    const shader = `#version 300 es\n#define KIND ${kind}\n#define LOOK ${look}\n#define OUTFIT ${outfit}\n#define FORM ${form}\n${blade === undefined ? "" : `#define BLADE ${blade}\n`}#define GATE_ON ${gate}\n#define SCENE ${scene}\n#define MOON ${moon}\n#define YAW ${f(yaw)}\n#define ZOOM ${f(zoom)}\n#define CAMY ${f(camy)}\n#define LIFT ${f(lift)}\n${source}`;
    const page = await browser.newPage();
    page.setDefaultTimeout(0);
    const url = await page.evaluate(async ({ shader, size, tone, frames }) => {
      const big = size * 2; // Drawn at double size, then shrunk, for smooth edges.
      const canvas = Object.assign(document.createElement("canvas"), { width: big, height: big });
      const gl = canvas.getContext("webgl2");
      const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const program = gl.createProgram();
      gl.attachShader(program, make(gl.VERTEX_SHADER, "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}"));
      gl.attachShader(program, make(gl.FRAGMENT_SHADER, shader));
      gl.linkProgram(program); gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      // Two pictures at once: the flat colours, and the shapes that the ink lines are found from.
      gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
      const spots = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1];
      for (const spot of spots) {
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, big, big);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, spot, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0);
      }
      gl.drawBuffers(spots);
      gl.viewport(0, 0, big, big);
      const at = (name) => gl.getUniformLocation(program, name);
      gl.uniform2f(at("uSize"), big, big); gl.uniform2f(at("uShift"), 0, 0); gl.uniform3f(at("uTone"), ...tone);
      const hall = frames === 1 && /KIND [57]/.test(shader);
      const across = Math.min(5, frames);
      const sheet = Object.assign(document.createElement("canvas"), { width: size * across, height: size * Math.ceil(frames / across) });
      const pen = sheet.getContext("2d");
      pen.imageSmoothingQuality = "high";
      const color = new Uint8Array(big * big * 4), shape = new Uint8Array(big * big * 4);
      const page = Object.assign(document.createElement("canvas"), { width: big, height: big }), ink = page.getContext("2d");
      const reach = hall ? 1 : Math.max(1, Math.round(big / 520));
      gl.enable(gl.SCISSOR_TEST);
      for (let f = 0; f < frames; f++) {
        gl.uniform1f(at("uT"), (f / frames) * Math.PI * 2);
        for (let y = 0; y < big; y += 160) { gl.scissor(0, y, big, 160); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); await new Promise((r) => setTimeout(r)); }
        gl.readBuffer(spots[0]); gl.readPixels(0, 0, big, big, gl.RGBA, gl.UNSIGNED_BYTE, color);
        gl.readBuffer(spots[1]); gl.readPixels(0, 0, big, big, gl.RGBA, gl.UNSIGNED_BYTE, shape);
        const image = ink.createImageData(big, big);
        for (let y = 0; y < big; y++) for (let x = 0; x < big; x++) {
          const from = (y * big + x) * 4, to = ((big - 1 - y) * big + x) * 4;
          let line = false;
          for (const [dx, dy] of [[reach, 0], [-reach, 0], [0, reach], [0, -reach]]) {
            const k = (Math.min(big - 1, Math.max(0, y + dy)) * big + Math.min(big - 1, Math.max(0, x + dx))) * 4;
            // Outlines, edges between materials, steps in depth, and sharp folds.
            if (shape[k + 3] !== shape[from + 3] || Math.abs(shape[k + 2] - shape[from + 2]) > (hall ? 5 : 4)) line = true;
            else if (Math.abs(shape[k] - shape[from]) + Math.abs(shape[k + 1] - shape[from + 1]) > (hall ? 90 : 62)) line = true;
          }
          const seen = color[from + 3] || line;
          for (let c = 0; c < 3; c++) image.data[to + c] = line ? (hall ? color[from + c] * 0.45 : [9, 8, 26][c]) : color[from + c];
          image.data[to + 3] = seen ? 255 : 0;
        }
        ink.putImageData(image, 0, 0);
        pen.drawImage(page, (f % across) * size, Math.floor(f / across) * size, size, size);
      }
      return sheet.toDataURL("image/webp", hall ? 0.85 : 0.8);
    }, { shader, size, tone, frames });
    fs.writeFileSync(path.join(out, `${name}.webp`), Buffer.from(url.split(",")[1], "base64"));
    console.log(name, Math.round(fs.statSync(path.join(out, `${name}.webp`)).size / 1024), "KB");
  }
  await browser.close();
})();
