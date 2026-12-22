import { useEffect, useRef, useState } from "react";
import { versions, type VersionId } from "../../config/questTalk";
import { drawPlay, playCues, STAGE } from "../../lib/shadowTheatre";
import { sfxLampOn, whenSoundReady } from "../../lib/sfx";

/** One shadow play on the wall, from the first second to the last. */
export function ShadowPlay({ id, onEnd }: { id: VersionId; onEnd: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const play = versions.find((version) => version.id === id)!;
  const [line, setLine] = useState("");

  useEffect(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const scale = Math.min(2, window.devicePixelRatio || 1) * Math.min(1.4, canvas.clientWidth / STAGE.w || 1);
    canvas.width = Math.round(STAGE.w * scale);
    canvas.height = Math.round(STAGE.h * scale);

    const cues = [...playCues[id]];
    const hush: (() => void)[] = [];
    let frame = 0;
    let begin = 0;
    const tick = (now: number) => {
      const t = Math.max(0, (now - begin) / 1000);
      while (cues.length && cues[0][0] <= t) {
        const stop = cues.shift()![1]();
        if (stop) hush.push(stop);
      }
      drawPlay(c, id, Math.min(t, play.length));
      setLine(play.lines.find(({ from, to }) => t >= from && t < to)?.text ?? "");
      if (t >= play.length) {
        endRef.current();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    const cancel = whenSoundReady(() => {
      sfxLampOn();
      begin = performance.now();
      frame = requestAnimationFrame(tick);
    });
    return () => {
      cancel();
      cancelAnimationFrame(frame);
      hush.forEach((stop) => stop());
    };
  }, [id, play]);

  return (
    <figure className="tk-play">
      <canvas ref={canvasRef} role="img" aria-label={`Театр теней: ${play.title}`} />
      <figcaption aria-live="polite">{line}</figcaption>
    </figure>
  );
}
