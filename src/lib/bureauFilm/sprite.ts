import { defs } from "./art";

/*
 * Turns the SVG drawings of the film into canvas pictures. The browser's own "SVG as an image"
 * would lose the web fonts and draws differently on iPhones, so the few elements that art.ts uses
 * are painted here.
 */

export type Box = readonly [x: number, y: number, w: number, h: number];
export type Sprite = { image: HTMLCanvasElement; box: Box };

const NS = "http://www.w3.org/2000/svg";
let host: SVGSVGElement | null = null;

/** getBBox works only inside the page: a drawing stays here while it is painted. */
function openHost() {
  if (host?.isConnected) return host;
  host = document.createElementNS(NS, "svg");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none";
  document.body.append(host);
  return host;
}
export function closeSprites() {
  host?.remove();
  host = null;
}

const num = (el: Element, name: string, otherwise = 0) => {
  const value = el.getAttribute(name);
  return value === null ? otherwise : Number(value);
};

/** The same colour without the colour. */
function dull(color: string): string {
  const hex = color.length === 4 ? [...color.slice(1)].map((one) => one + one).join("") : color.slice(1, 7);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = Math.round((0.299 * r + 0.587 * g + 0.114 * b) * 0.76 + 14);
  return `rgb(${light - 3},${light},${light + 5})`;
}

type Look = { grey: boolean };

function shapeOf(el: Element): Path2D | null {
  if (el.tagName === "path") return new Path2D(el.getAttribute("d") ?? "");
  const path = new Path2D();
  if (el.tagName === "circle") path.arc(num(el, "cx"), num(el, "cy"), num(el, "r"), 0, 7);
  else if (el.tagName === "ellipse") path.ellipse(num(el, "cx"), num(el, "cy"), num(el, "rx"), num(el, "ry"), 0, 0, 7);
  else if (el.tagName === "rect") {
    const [x, y, w, h] = ["x", "y", "width", "height"].map((name) => num(el, name));
    const r = Math.min(num(el, "rx"), w / 2, h / 2);
    path.moveTo(x + r, y);
    path.arcTo(x + w, y, x + w, y + h, r);
    path.arcTo(x + w, y + h, x, y + h, r);
    path.arcTo(x, y + h, x, y, r);
    path.arcTo(x, y, x + w, y, r);
    path.closePath();
  } else return null;
  return path;
}

const PATTERN_SCALE = 3;

function paintOf(c: CanvasRenderingContext2D, el: SVGGraphicsElement, value: string, look: Look): string | CanvasGradient | CanvasPattern | null {
  const id = /^url\(#(.+)\)$/.exec(value)?.[1];
  if (!id) return look.grey && value.startsWith("#") ? dull(value) : value;
  const source = host?.querySelector(`[id="${id}"]`);
  if (!source) return null;
  if (source.tagName === "pattern") {
    const tile = document.createElement("canvas");
    tile.width = num(source, "width") * PATTERN_SCALE;
    tile.height = num(source, "height") * PATTERN_SCALE;
    const inside = tile.getContext("2d");
    if (!inside) return null;
    inside.scale(PATTERN_SCALE, PATTERN_SCALE);
    for (const child of source.children) paint(inside, child as SVGGraphicsElement, look);
    const pattern = c.createPattern(tile, "repeat");
    pattern?.setTransform(new DOMMatrix().scale(1 / PATTERN_SCALE));
    return pattern;
  }
  const { x, y, width, height } = el.getBBox();
  const at = (name: string, from: number, size: number) => from + num(source, name) * size;
  const gradient =
    source.tagName === "radialGradient"
      ? c.createRadialGradient(x + width / 2, y + height / 2, 0, x + width / 2, y + height / 2, Math.max(width, height) / 2)
      : c.createLinearGradient(at("x1", x, width), at("y1", y, height), at("x2", x, width), at("y2", y, height));
  for (const stop of source.children) {
    const color = stop.getAttribute("stop-color") ?? "#000";
    const hex = color.length === 4 ? `#${[...color.slice(1)].map((one) => one + one).join("")}` : color;
    const alpha = Math.round(num(stop, "stop-opacity", 1) * 255).toString(16).padStart(2, "0");
    gradient.addColorStop(num(stop, "offset"), look.grey ? dull(hex) : hex + alpha);
  }
  return gradient;
}

function write(c: CanvasRenderingContext2D, el: SVGGraphicsElement) {
  const text = el.textContent ?? "";
  const style = `${el.getAttribute("font-style") ?? "normal"} ${el.getAttribute("font-weight") ?? "400"}`;
  c.font = `${style} ${num(el, "font-size")}px "${el.getAttribute("font-family")}", Georgia, serif`;
  const gap = num(el, "letter-spacing");
  const letters = [...text];
  const full = c.measureText(text).width + gap * (letters.length - 1);
  let x = num(el, "x") - full / 2;
  c.textAlign = "left";
  if (!gap) return c.fillText(text, x, num(el, "y"));
  for (const letter of letters) {
    c.fillText(letter, x, num(el, "y"));
    x += c.measureText(letter).width + gap;
  }
}

function paint(c: CanvasRenderingContext2D, el: SVGGraphicsElement, look: Look) {
  c.save();
  const moved = el.transform?.baseVal.consolidate()?.matrix;
  if (moved) c.transform(moved.a, moved.b, moved.c, moved.d, moved.e, moved.f);
  c.globalAlpha *= num(el, "opacity", 1);
  if (el.tagName === "g") {
    for (const child of el.children) paint(c, child as SVGGraphicsElement, look);
  } else {
    const fill = el.getAttribute("fill") ?? "none";
    const stroke = el.getAttribute("stroke") ?? "none";
    const shape = shapeOf(el);
    if (fill !== "none") {
      c.fillStyle = paintOf(c, el, fill, look) ?? "transparent";
      if (shape) c.fill(shape);
      else write(c, el);
    }
    if (shape && stroke !== "none") {
      c.strokeStyle = paintOf(c, el, stroke, look) ?? "transparent";
      c.globalAlpha *= num(el, "stroke-opacity", 1);
      c.lineWidth = num(el, "stroke-width", 1);
      c.lineCap = el.getAttribute("stroke-linecap") === "round" ? "round" : "butt";
      c.lineJoin = el.getAttribute("stroke-linejoin") === "round" ? "round" : "miter";
      c.setLineDash((el.getAttribute("stroke-dasharray") ?? "").split(" ").filter(Boolean).map(Number));
      c.stroke(shape);
    }
  }
  c.restore();
}

/** Paints a drawing once; `scale` — pixels in one unit of the film. */
export function makeSprite(drawing: string, box: Box, scale: number, grey = false): Sprite {
  const [x, y, w, h] = box;
  const image = document.createElement("canvas");
  image.width = Math.max(1, Math.round(w * scale));
  image.height = Math.max(1, Math.round(h * scale));
  const c = image.getContext("2d");
  if (!c) return { image, box };
  const page = openHost();
  page.innerHTML = `<defs>${defs}</defs><g>${drawing}</g>`;
  c.scale(scale, scale);
  c.translate(-x, -y);
  const root = page.lastElementChild;
  if (root) for (const child of root.children) paint(c, child as SVGGraphicsElement, { grey });
  page.replaceChildren();
  return { image, box };
}
