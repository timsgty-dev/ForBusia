import { useEffect, useRef, type ReactNode } from "react";
import "../../styles/quest-coup.css";
import { makeOrderScene, type OrderView } from "../../lib/coupOrderScene";

/** The cellar of the orders over the whole screen of the chapter; the words lie on the table under it. */
export function OrderScene({ done, asleep, title, children }: OrderView & { title: string; children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c) return;
    const draw = makeOrderScene();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const tick = (now: number) => {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(canvas.clientWidth * scale);
      const height = Math.round(canvas.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
      if (width && height) draw(c, still ? 1 : now / 1000, width, height, { done, asleep });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [done, asleep]);

  return (
    <div className="os">
      <canvas ref={canvasRef} aria-hidden="true" />
      <p className="os-title">{title}</p>
      <div className="os-panel">{children}</div>
    </div>
  );
}

/** For the author menu: the cellar with two orders solved. */
export function OrderSceneShow({ onDone }: { onDone: () => void }) {
  return (
    <div className="os-show">
      <OrderScene done={2} asleep={false} title="Приказ 3 из 4">
        <button type="button" className="os-btn" onClick={onDone}>
          Закрыть
        </button>
      </OrderScene>
    </div>
  );
}
