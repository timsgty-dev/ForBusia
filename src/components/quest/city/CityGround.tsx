import { memo, useEffect, useRef, useState } from "react";
import { toyView } from "../../../data/toyMap";
import { groundSvg } from "./art";

/** Sharp enough for the closest zoom on a phone, small enough for its memory. */
const WIDTH = 3600;

/**
 * Hundreds of houses are drawn into a picture once, then the picture is only moved:
 * redrawing them on every touch would be too slow on a phone.
 */
export const CityGround = memo(function CityGround({ lit, grey, night, places }: { lit: string; grey: boolean; night: boolean; places: readonly { x: number; y: number }[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stale = false;
    const image = new Image();
    const url = URL.createObjectURL(new Blob([groundSvg(new Set(lit.split(" ")), night, WIDTH, places, grey)], { type: "image/svg+xml" }));
    image.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = ref.current;
      if (stale || !canvas) return;
      canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
      setReady(true);
    };
    image.src = url;
    return () => {
      stale = true;
    };
  }, [lit, grey, night, places]);
  return (
    <canvas
      ref={ref}
      className={`ct-ground${ready ? " is-ready" : ""}`}
      width={WIDTH}
      height={Math.round((WIDTH * toyView.h) / toyView.w)}
      style={{ width: toyView.w, height: toyView.h }}
    />
  );
});
