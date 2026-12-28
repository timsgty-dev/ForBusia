import { makeSet } from "./set";

/** The new boss as «Бунт» leaves him: the hat with thread on it, no sprout; head and shoulders. */
export function drawImpostor(c: CanvasRenderingContext2D, width: number, height: number) {
  const { s, boss } = makeSet();
  s.frame(c, width, height, () => {
    const back = s.c.createRadialGradient(180, 300, 20, 180, 320, 380);
    back.addColorStop(0, "#7a5330");
    back.addColorStop(1, "#140b07");
    s.c.fillStyle = back;
    s.c.fillRect(-100, -200, 560, 1040);
    s.camera(0, -255, 3.1, 0, () => boss.standing({ t: 0, four: 1, hat: {}, boots: false, button: true }));
  });
}
