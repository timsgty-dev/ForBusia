/*
 * What makes the pictures of the hack look like a film: light that spills from
 * bright things, grain, dark edges, and things drifting close to the eye.
 */

type Ctx = CanvasRenderingContext2D;

const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1) * 43758.5453;
  return x - Math.floor(x);
};

let near: HTMLCanvasElement | undefined;
let far: HTMLCanvasElement | undefined;
let grain: HTMLCanvasElement | undefined;

function sized(canvas: HTMLCanvasElement | undefined, w: number, h: number) {
  const out = canvas ?? document.createElement("canvas");
  if (out.width !== w || out.height !== h) Object.assign(out, { width: w, height: h });
  return out;
}

/** Laid over a finished frame. `w` and `h` are in the units of the picture. */
export function cinematic(ctx: Ctx, w: number, h: number, t: number) {
  // the glow: the frame made small, its darks crushed, and added back
  near = sized(near, Math.round(w / 4), Math.round(h / 4));
  far = sized(far, Math.round(w / 14), Math.round(h / 14));
  const a = near.getContext("2d");
  const b = far.getContext("2d");
  if (!a || !b) return;
  a.globalCompositeOperation = "copy";
  a.drawImage(ctx.canvas, 0, 0, near.width, near.height);
  a.globalCompositeOperation = "multiply";
  a.drawImage(near, 0, 0);
  b.globalCompositeOperation = "copy";
  b.drawImage(near, 0, 0, far.width, far.height);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.imageSmoothingEnabled = true;
  ctx.globalAlpha = 0.32;
  ctx.drawImage(near, 0, 0, w, h);
  ctx.globalAlpha = 0.4;
  ctx.drawImage(far, 0, 0, w, h);
  ctx.restore();

  const edge = ctx.createRadialGradient(w / 2, h * 0.46, w * 0.42, w / 2, h * 0.5, h * 0.68);
  edge.addColorStop(0, "rgba(0, 0, 0, 0)");
  edge.addColorStop(1, "rgba(0, 0, 0, 0.55)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, w, h);

  if (!grain) {
    grain = sized(undefined, 180, 180);
    const g = grain.getContext("2d");
    if (g) {
      const dots = g.createImageData(180, 180);
      for (let i = 0; i < dots.data.length; i += 4) {
        const v = Math.floor(rnd(i) * 255);
        dots.data.set([v, v, v, 20], i);
      }
      g.putImageData(dots, 0, 0);
    }
  }
  // the grain jumps twelve times a second, as on old film
  const frame = Math.floor(t * 12);
  for (let x = -Math.floor(rnd(frame) * 180); x < w; x += 180) {
    for (let y = -Math.floor(rnd(frame + 7) * 180); y < h; y += 180) ctx.drawImage(grain, x, y);
  }
}

/** Big soft specks drifting near the eye: they give the picture depth. */
export function motes(ctx: Ctx, w: number, h: number, t: number, rgb: string, count = 14) {
  for (let i = 0; i < count; i += 1) {
    const r = 3 + rnd(i + 3) ** 2 * 13;
    const x = (rnd(i) * w + Math.sin(t * 0.35 + i) * 26 + w) % w;
    const y = h + 30 - ((t * (7 + rnd(i + 9) * 16) + rnd(i + 1) * h) % (h + 60));
    const soft = ctx.createRadialGradient(x, y, 0, x, y, r);
    soft.addColorStop(0, `rgba(${rgb}, ${0.1 + rnd(i + 5) * 0.22})`);
    soft.addColorStop(0.65, `rgba(${rgb}, 0.06)`);
    soft.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = soft;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

/** Slow beams of light falling from one point. */
export function shafts(ctx: Ctx, x: number, y: number, long: number, t: number, rgb: string, strength: number) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 7; i += 1) {
    const a = Math.PI / 2 + (i - 3) * 0.24 + Math.sin(t * 0.23 + i * 2) * 0.09;
    const wide = 0.035 + rnd(i) * 0.05;
    const beam = ctx.createLinearGradient(x, y, x + Math.cos(a) * long, y + Math.sin(a) * long);
    beam.addColorStop(0, `rgba(${rgb}, ${strength * (0.6 + 0.4 * Math.sin(t * 0.7 + i * 3))})`);
    beam.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a - wide) * long, y + Math.sin(a - wide) * long);
    ctx.lineTo(x + Math.cos(a + wide) * long, y + Math.sin(a + wide) * long);
    ctx.fill();
  }
  ctx.restore();
}

/** Bright broken strokes on water under a light at `x`. */
export function glitter(ctx: Ctx, x: number, top: number, bottom: number, t: number, rgb: string) {
  for (let i = 0; i < 34; i += 1) {
    const p = i / 34;
    const y = top + p ** 1.4 * (bottom - top);
    const wide = (8 + p * 62) * (0.4 + 0.6 * Math.abs(Math.sin(t * 1.7 + i * 2.1)));
    ctx.fillStyle = `rgba(${rgb}, ${(1 - p) * 0.55})`;
    ctx.fillRect(x - wide / 2 + Math.sin(t * 1.1 + i) * (4 + p * 16), y, wide, 1.6 + p * 1.6);
  }
}
