"use client";

import { useEffect, useRef } from "react";
import { useEffects } from "@/lib/effects";

/**
 * How each drawing moves. `d` is how far the picture at `u` has moved (0 to 1, from the top left) at time `t`.
 * One sharp drawing is bent on the graphics chip, so it moves as smoothly as the screen can show.
 */
const MOVES = {
  golem: `
    float side = smoothstep(.2, .34, abs(u.x - .47));
    d.y -= .013 * b * (1. - u.y) * 1.5;
    d.x += (u.x - .47) * .035 * b * near(u, vec2(.47, .52), .3);
    d.y -= .014 * sin(t * 1.7 - .9) * side;
    d.x += .007 * sin(t * .85) * near(u, vec2(.46, .24), .15);`,
  wolf: `
    d += vec2(.007 * sin(t * .9), -.012 * b) * near(u, vec2(.46, .44), .36);
    vec2 c = u - vec2(.46, .4); float r = length(c), a = atan(c.y, c.x);
    float mane = smoothstep(.17, .44, r) * (1. - smoothstep(.5, .64, u.y));
    d += vec2(-c.y, c.x) / max(r, .01) * .019 * sin(t * 2.7 - r * 10. + a * 3.) * mane;
    d += c * .03 * sin(t * 1.7 + .6) * mane;
    d.y += .024 * (.5 + .5 * sin(t * 1.7 + 1.)) * smoothstep(.5, .56, u.y) * (1. - smoothstep(.62, .74, u.y)) * exp(-pow((u.x - .445) / .085, 2.));`,
  knight: `
    d.y -= .011 * b * (1. - u.y) * 1.6;
    d.x += (u.x - .5) * .022 * b * near(u, vec2(.48, .6), .28);
    d.x += .009 * sin(t * .9) * near(u, vec2(.47, .22), .24);
    d.x += .02 * sin(t * 2.3 + u.y * 9.) * smoothstep(.5, 1., u.y) * (1. - smoothstep(.2, .3, u.x));`,
  wisp: `
    d.y += .018 * sin(t * 1.3);
    float hem = smoothstep(.5, .92, u.y);
    d.x += .03 * sin(t * 2.3 + u.y * 11. + u.x * 4.) * hem;
    d.y += .012 * sin(t * 2. + u.x * 16.) * hem;
    d.x += .02 * sin(t * 1.3 - .6) * smoothstep(.2, .0, u.y);
    d.y += .028 * sin(t * 2.1) * near(u, vec2(.1, .5), .14) + .028 * sin(t * 2.1 + 2.) * near(u, vec2(.87, .42), .14);
    d.y -= (u.y - .3) * blink * 2.5 * step(abs(u.y - .3), .045) * near(u, vec2(.48, .3), .12);`,
  dragon: `
    float wing = smoothstep(.16, .36, abs(u.x - .55)) * (1. - smoothstep(.55, .75, u.y));
    d += vec2((u.x - .55) * -.07 * sin(t * 1.9), .026 * sin(t * 1.9 - .5)) * wing;
    d.x += (u.x - .47) * .035 * b * near(u, vec2(.48, .7), .22);
    d += vec2(.012 * sin(t * .9), -.01 * b) * near(u, vec2(.48, .28), .2);
    d.y += .016 * (.5 + .5 * sin(t * 1.3)) * near(u, vec2(.43, .44), .06);`,
  moth: `
    d.y += .016 * sin(t * 1.3);
    float wing = smoothstep(.1, .3, abs(u.x - .47)) * (1. - smoothstep(.75, .9, u.y)) * smoothstep(.12, .24, u.y);
    d.x += (u.x - .47) * .15 * sin(t * 2.6) * wing;
    d.y += .016 * cos(t * 2.6) * wing;
    d.x += .016 * sin(t * 2.1 + u.x * 6.) * smoothstep(.18, .02, u.y);
    d.x += .016 * sin(t * 1.7 + u.y * 9.) * smoothstep(.72, 1., u.y);`,
  toad: `
    d += vec2((u.x - .48) * .075, .014) * b * near(u, vec2(.48, .68), .25);
    d.y -= .012 * b * (1. - u.y) * 1.5;
    d.x += .014 * sin(t * 2.2) * near(u, vec2(.49, .55), .09);
    d.y -= (u.y - .25) * blink * 2.2 * step(abs(u.y - .25), .05) * (near(u, vec2(.31, .25), .1) + near(u, vec2(.63, .25), .1));`,
  tortoise: `
    d.y -= .013 * b * (1. - u.y) * 1.4;
    d += vec2(.017 * sin(t * .7), .01 * sin(t * .9)) * near(u, vec2(.45, .45), .2);
    d.x += .006 * sin(t * .7) * smoothstep(.6, .9, u.y);`,
  owl: `
    d.y -= .009 * b * (1. - u.y) * 1.5;
    d.x += .012 * sin(t * .9) * near(u, vec2(.49, .3), .24);
    d.y += .02 * sin(t * 2.1) * near(u, vec2(.81, .36), .14);
    d.y -= (u.y - .31) * blink * 2.2 * step(abs(u.y - .31), .05) * (near(u, vec2(.4, .31), .07) + near(u, vec2(.56, .31), .07));`,
  tala: `
    d.y -= .008 * b * (1. - u.y) * 1.3;
    d.x += .008 * sin(t * .8) * near(u, vec2(.45, .32), .22);
    float hair = smoothstep(.34, .8, u.y) * (near(u, vec2(.3, .66), .12) + near(u, vec2(.63, .66), .12));
    d.x += .016 * sin(t * 1.9 - u.y * 7.) * hair;
    d.x += .022 * sin(t * 1.5) * smoothstep(.18, .44, u.y) * near(u, vec2(.8, .34), .11);
    d.y -= (u.y - .365) * blink * 2.2 * step(abs(u.y - .365), .045) * (near(u, vec2(.41, .365), .06) + near(u, vec2(.53, .365), .06));`,
  king: `
    d.y -= .012 * b * (1. - u.y) * 1.3;
    d += vec2(.006 * sin(t * .6), .008 * sin(t * .6 + 1.)) * near(u, vec2(.5, .3), .3);
    d.x += .012 * sin(t * 1.3 + u.y * 8.) * smoothstep(.65, 1., u.y) * (1. - smoothstep(.55, .7, u.x));
    d.y -= (u.y - .31) * blink * 2. * step(abs(u.y - .31), .04) * near(u, vec2(.51, .31), .12);`,
  hunter: `
    d.y -= .007 * b * (1. - u.y);
    d.x += .017 * sin(t * 3.1 - u.y * 15. + u.x * 7.) * smoothstep(.45, .24, u.y) * (1. - smoothstep(.66, .74, u.x));
    d.x += .018 * sin(t * 2.2 + u.y * 8. + u.x * 7.) * smoothstep(.52, 1., u.y) * (1. - smoothstep(.66, .76, u.x));
    d.y -= .014 * sin(t * 1.7 - .6) * smoothstep(.68, .8, u.x);`,
  face: `
    d.y -= .008 * b * (1. - smoothstep(.5, 1., u.y) * .3);
    d.x += (u.x - .5) * .018 * b * smoothstep(.6, .9, u.y);
    d.x += .012 * sin(t * 2.4 - u.y * 12. + u.x * 8.) * smoothstep(.3, .05, u.y);
    d += vec2(.009, .006) * sin(t * 2.4 + u.x * 9. + u.y * 9.) * smoothstep(.14, .32, abs(u.x - .47)) * (1. - smoothstep(.36, .5, u.y));`,
};
export type Motion = keyof typeof MOVES;

const shader = (motion: Motion) => `precision highp float;
varying vec2 at; uniform sampler2D art; uniform float t; uniform float fade;
float near(vec2 u, vec2 c, float r) { vec2 k = (u - c) / r; return exp(-dot(k, k)); }
void main() {
  vec2 u = at, d = vec2(0.);
  float b = sin(t * 1.7);
  float blink = smoothstep(.97, 1., sin(t * 1.15));
  ${MOVES[motion]}
  vec2 from = u - d;
  vec4 c = texture2D(art, from) * step(0., from.x) * step(from.x, 1.) * step(0., from.y) * step(from.y, 1.);
  gl_FragColor = c * (fade > 0. ? 1. - smoothstep(fade, .97, u.y) : 1.);
}`;

/** A drawing that breathes and sways. Shows the plain picture with effects off, or where the phone can't do it. */
export function Living({ src, under, motion, fade = 0, className = "" }: { src: string; /** A second picture of the same size, behind the first. They move as one. */ under?: string; motion: Motion; /** Where it starts melting into the dark, from 0 to 1. */ fade?: number; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const effects = useEffects();

  useEffect(() => {
    if (!effects) return;
    const holder = box.current!;
    const pictures = [...holder.querySelectorAll("img")];
    const show = (how: string) => pictures.forEach((p) => { p.style.visibility = how; });
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false });
    if (!gl) return;
    let frame = 0;
    let ready = false;
    let seen = true;
    let gone = false;
    const still = () => {
      gone = true;
      cancelAnimationFrame(frame);
      canvas.remove();
      show("");
    };

    const build = (type: number, text: string) => {
      const part = gl.createShader(type)!;
      gl.shaderSource(part, text);
      gl.compileShader(part);
      return part;
    };
    const program = gl.createProgram();
    gl.attachShader(program, build(gl.VERTEX_SHADER, "attribute vec2 p; varying vec2 at; void main() { at = vec2(p.x + 1., 1. - p.y) / 2.; gl_Position = vec4(p, 0., 1.); }"));
    gl.attachShader(program, build(gl.FRAGMENT_SHADER, shader(motion)));
    gl.bindAttribLocation(program, 0, "p");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return still();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(program, "fade"), fade);
    const time = gl.getUniformLocation(program, "t");

    function tick(now: number) {
      frame = 0;
      if (gone || !seen) return;
      const size = Math.min(1000, Math.round(holder.clientWidth * Math.min(3, devicePixelRatio || 1)));
      if (size) {
        if (canvas.width !== size) {
          canvas.width = canvas.height = size;
          gl!.viewport(0, 0, size, size);
        }
        gl!.uniform1f(time, (now / 1000) % 3600);
        gl!.drawArrays(gl!.TRIANGLES, 0, 3);
        show("hidden");
      }
      frame = requestAnimationFrame(tick);
    }
    const wake = () => { if (ready && !frame && !gone) frame = requestAnimationFrame(tick); };

    Promise.all(pictures.map((p) => p.decode())).then(() => {
      if (gone) return;
      let art: TexImageSource = pictures[0];
      if (pictures.length > 1) {
        const both = Object.assign(document.createElement("canvas"), { width: pictures[0].naturalWidth, height: pictures[0].naturalHeight });
        const pen = both.getContext("2d")!;
        for (const p of pictures) pen.drawImage(p, 0, 0, both.width, both.height);
        art = both;
      }
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art);
      for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
      holder.append(canvas);
      ready = true;
      wake();
    }, still);
    // Rests while it is off the screen.
    const watch = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen) wake();
    });
    watch.observe(holder);
    canvas.addEventListener("webglcontextlost", still);
    return () => {
      watch.disconnect();
      canvas.removeEventListener("webglcontextlost", still);
      still();
      // Phones allow only a few of these at once.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [effects, src, under, motion, fade]);

  return (
    <div ref={box} aria-hidden className={`living ${className}`}>
      {under && <img src={under} alt="" draggable={false} />}
      <img src={src} alt="" draggable={false} style={fade ? { maskImage: `linear-gradient(#000 ${fade * 100}%, transparent 97%)`, WebkitMaskImage: `linear-gradient(#000 ${fade * 100}%, transparent 97%)` } : undefined} />
    </div>
  );
}
