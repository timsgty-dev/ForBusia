import { useLayoutEffect, useRef, type SVGProps } from "react";
import { tramAt } from "../../../lib/cityTram";
import type { View } from "./useCityView";

/** Carries its children along the line of tram 2, past React: it moves every frame. */
export function CityTram({ view: { x, y, k }, ...props }: { view: View } & SVGProps<SVGGElement>) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const step = () => {
      const at = tramAt(Date.now());
      ref.current?.setAttribute("transform", `translate(${at.x * k} ${at.y * k})`);
      if (!still) frame = requestAnimationFrame(step);
    };
    step();
    return () => cancelAnimationFrame(frame);
  }, [k]);
  return (
    <g transform={`translate(${-x * k} ${-y * k})`}>
      <g ref={ref} {...props} />
    </g>
  );
}
