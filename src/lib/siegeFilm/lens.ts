import { clamp, type Stage } from "../bureauFinal/stage";

/* What the camera itself does to a finished picture: blur of a fast move, broken signal, colours that part. */

export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 3.7) * 43758.5453;
  return x - Math.floor(x);
};

export function makeLens(s: Stage) {
  /** Works in the pixels of the canvas, over what is already drawn. */
  const raw = (body: (w: number, h: number) => void) => {
    const { c } = s;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    body(c.canvas.width, c.canvas.height);
    c.restore();
  };
  return {
    /** The blur of flying forward: 0…1. */
    rush(k: number, x = 0.5, y = 0.5) {
      if (k <= 0.02) return;
      raw((w, h) => {
        for (let i = 1; i <= 3; i += 1) {
          const z = 1 + k * 0.05 * i;
          s.c.globalAlpha = 0.34;
          s.c.drawImage(s.c.canvas, (w - w * z) * x, (h - h * z) * y, w * z, h * z);
        }
      });
    },
    /** The blur of a whip pan; the sign is the way. */
    whip(k: number) {
      if (Math.abs(k) <= 0.02) return;
      raw((w, h) => {
        for (let i = 1; i <= 5; i += 1) {
          s.c.globalAlpha = 0.45;
          s.c.drawImage(s.c.canvas, w * k * 0.07 * i, 0, w, h);
        }
      });
    },
    /** Red and blue part. */
    split(k: number) {
      if (k <= 0.03) return;
      raw((w, h) => {
        s.c.globalCompositeOperation = "lighter";
        s.c.globalAlpha = 0.3 * clamp(k);
        s.c.drawImage(s.c.canvas, w * 0.022 * k, 0, w, h);
        s.c.drawImage(s.c.canvas, -w * 0.022 * k, 0, w, h);
      });
    },
    /** The signal tears into strips. */
    tear(k: number, t: number) {
      if (k <= 0.03) return;
      raw((w, h) => {
        const seed = Math.floor(t * 20);
        for (let i = 0; i < 4 + k * 12; i += 1) {
          const y = rnd(seed + i * 13) * h * 0.95;
          const tall = (0.006 + rnd(seed + i * 7) * 0.05) * h;
          const shift = (rnd(seed + i * 3) - 0.5) * w * 0.32 * k;
          s.c.drawImage(s.c.canvas, 0, y, w, tall, shift, y, w, tall);
          s.c.fillStyle = i % 2 ? `rgba(255,31,61,${0.22 * k})` : `rgba(80,220,255,${0.14 * k})`;
          s.c.fillRect(0, y, w, 2);
        }
      });
    },
  };
}
export type Lens = ReturnType<typeof makeLens>;
