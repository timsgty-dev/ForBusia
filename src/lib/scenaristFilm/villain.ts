import parts from "../../assets/quest/villain/man.json";
import manUrl from "../../assets/quest/villain/man.bin?url";
import { clamp, lerp, smooth, type C } from "../editorFilm/art";

/*
 * The man of «Сценарист», alive. scripts/scenarist-film/villain sculpts him (the hat, the
 * turned-up collar, the red scarf, the gloves; under the brim only darkness) into meshes with
 * bones; here they are posed and drawn every frame, so nothing of him is ever a still picture.
 * He is painted the way the rest of the film is drawn: flat tones with a soft edge between
 * light and shade, no shine of a 3D model. How he moves is in acting.ts.
 * His own space is in metres: y up, 0 the waist, he faces +z, his right hand is at x < 0.
 */

export type V3 = readonly [number, number, number];
/** A colour and how strong it is; from a place (metres) or from a direction. */
export type Lamp = { color: string; power: number; from: V3; far?: boolean };
export type Hand = {
  /** Where the wrist is. */
  at: V3;
  /** Where the fingers point, where the back of the hand looks. */
  fwd: V3;
  nor: V3;
  /** How bent every finger is, 0…1.3; the thumb; how spread they are. */
  curl: readonly [number, number, number, number];
  thumb: number;
  spread: number;
  /** Where the elbow wants to go. */
  elbow: V3;
};
export type Pose = {
  /** He as a whole: moved, turned. */
  at: V3;
  turn: number;
  /** The chest over the hips: bent forward, turned, bent aside. */
  bend: number;
  twist: number;
  tilt: number;
  /** The head on the chest: turned, down, aside. */
  look: number;
  nod: number;
  cock: number;
  /** The shoulders raised, metres. */
  shrug: readonly [right: number, left: number];
  right: Hand;
  left: Hand;
  /** The cloth: where it is carried (metres at the hem), how hard the wind is. */
  drag: V3;
  wind: number;
  /** The steps when he walks. */
  step: number;
};
export type View = { eye: V3; at: V3; fov: number };
export type Shown = {
  view: View;
  /** The width of the picture to its height. */
  wide: number;
  /** The middle of the picture and its lower edge, its height. */
  x: number;
  y: number;
  h: number;
  t: number;
  lamps: readonly Lamp[];
  /** The colour of the dark round him: it lies in all his shadows. */
  shade: string;
  /** Below this height he goes away into the dark: from, to (metres). */
  fade?: readonly [number, number];
  /** With him: the typewriter (and the key that is down), the cup in his right hand. */
  machine?: boolean;
  key?: readonly [number, number];
  cup?: boolean;
  /** Only his hands, or the left one alone. */
  hands?: boolean | "left";
};
export type DrawMan = (c: C, pose: Pose, o: Shown) => void;

/* ---------- the mesh ---------- */

let mesh: ArrayBuffer | null = null;
let loading: Promise<unknown> | null = null;
/** Called ahead; until it has come he is not drawn. */
export function loadVillain() {
  loading ??= fetch(manUrl)
    .then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      mesh = await r.arrayBuffer();
    })
    .catch(() => {
      loading = null;
    });
  return loading;
}

/* ---------- places and turns ---------- */

/** Columns x, y, z and the place, one after another: 12 numbers. */
type M = number[];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const plus = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => {
  const n = Math.hypot(...a) || 1;
  return [a[0] / n, a[1] / n, a[2] / n];
};
const frame = (x: V3, y: V3, z: V3, at: V3): M => [...x, ...y, ...z, ...at];
const turned = (m: M, v: V3): V3 => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
const placed = (m: M, v: V3): V3 => plus(turned(m, v), [m[9], m[10], m[11]]);
const times = (a: M, b: M): M => frame(turned(a, [b[0], b[1], b[2]]), turned(a, [b[3], b[4], b[5]]), turned(a, [b[6], b[7], b[8]]), placed(a, [b[9], b[10], b[11]]));
const move = (v: V3): M => [1, 0, 0, 0, 1, 0, 0, 0, 1, ...v];
const turnX = (a: number): M => [1, 0, 0, 0, Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0];
const turnY = (a: number): M => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0];
const turnZ = (a: number): M => [Math.cos(a), Math.sin(a), 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 1, 0, 0, 0];
/** Turned about a point. */
const about = (p: V3, ...turns: M[]) => times(turns.reduce(times, move(p)), move([-p[0], -p[1], -p[2]]));

const UPPER = 0.29;
const FORE = 0.27;

/** The bones of one hand. The mesh is of the right one; the left one is its mirror (x turned over). */
const fingerBones = (palm: M, h: Hand, fore: M): M[] => {
  const bones: M[] = [palm];
  for (let k = 0; k < 4; k += 1) {
    const base: V3 = [0.0315 - k * 0.0208, 0.093 - 0.0035 * Math.abs(k - 1.2) ** 2, 0.002];
    const len = [0.92, 1.04, 0.98, 0.78][k];
    // the mesh has every finger a little bent already
    const c = h.curl[k] - 0.12;
    let m = times(palm, about(base, turnZ(-(1.2 - k) * (h.spread - 0.07)), turnX(-c * 0.95)));
    bones.push(m);
    m = times(m, about([base[0], base[1] + 0.044 * len, base[2] - 0.004], turnX(-c * 1.25)));
    bones.push(m);
    m = times(m, about([base[0], base[1] + 0.072 * len, base[2] - 0.011], turnX(-c * 0.8)));
    bones.push(m);
  }
  const c = h.thumb - 0.2;
  const first = times(palm, about([0.033, 0.03, -0.006], turnY(c * 0.9), turnZ(c * 0.45)));
  bones.push(first, times(first, about([0.061, 0.058, -0.02], turnZ(c * 0.9), turnX(-c * 0.5))));
  bones.push(fore);
  return bones;
};

const skeleton = (pose: Pose) => {
  const hips = times(move(pose.at), turnY(pose.turn));
  const chest = times(hips, about([0, 0.02, 0], turnY(pose.twist), turnX(pose.bend), turnZ(pose.tilt)));
  const head = times(chest, about([0, 0.53, -0.01], turnY(pose.look), turnX(pose.nod), turnZ(pose.cock)));
  const shoulder = (side: number, up: number) => times(chest, about([side * 0.03, 0.44, 0], turnZ(side * up * 5.2), turnY(-side * up * 1.5)));
  const shoulders = [shoulder(-1, pose.shrug[0]), shoulder(1, pose.shrug[1])];
  const legs = [-1, 1].map((side) => times(hips, about([side * 0.09, -0.15, 0], turnX(side * pose.step))));

  const arm = (h: Hand, side: number, clavicle: M) => {
    const from = placed(clavicle, [side * 0.202, 0.392, 0]);
    let to = placed(hips, h.at);
    const way = sub(to, from);
    const far = Math.min(Math.hypot(...way), (UPPER + FORE) * 0.985);
    const dir = unit(way);
    to = plus(from, dir, far);
    // the elbow lies on the circle the two lengths allow, on the side it wants
    const along = (UPPER ** 2 - FORE ** 2 + far ** 2) / (2 * far);
    const off = Math.sqrt(Math.max(0, UPPER ** 2 - along ** 2));
    const want = turned(hips, h.elbow);
    const pole = unit(plus(want, dir, -dot(want, dir)));
    const elbow = plus(plus(from, dir, along), pole, off);
    const fwd = unit(turned(hips, h.fwd));
    const nor0 = turned(hips, h.nor);
    const nor = unit(plus(nor0, fwd, -dot(nor0, fwd)));
    const limb = (a: V3, b: V3, bind: number, z0: V3): M => {
      const y = unit(sub(a, b));
      const z = unit(plus(z0, y, -dot(z0, y)));
      return times(frame(cross(y, z), y, z, a), move([0, -bind, 0]));
    };
    const upper = limb(from, elbow, 0, pole);
    const fore = limb(elbow, to, -UPPER, unit(plus(pole, nor, 0.6)));
    // the hand, and the flared end of the glove that stays on the sleeve
    const x = cross(fwd, nor);
    const mirror = side < 0 ? 1 : -1;
    const palm = frame([x[0] * mirror, x[1] * mirror, x[2] * mirror], fwd, nor, to);
    const fy = unit(sub(to, elbow));
    const fz = unit(plus(nor, fy, -dot(nor, fy)));
    const fx = cross(fy, fz);
    return { sleeve: [upper, fore], hand: fingerBones(palm, h, frame([fx[0] * mirror, fx[1] * mirror, fx[2] * mirror], fy, fz, to)), palm };
  };
  return { body: [hips, chest, head, ...shoulders], legs: [hips, hips, hips, ...legs], right: arm(pose.right, -1, shoulders[0]), left: arm(pose.left, 1, shoulders[1]) };
};

/* ---------- the paint ---------- */

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in float aShade; layout(location=3) in vec3 aBone;
uniform mat4x3 uBone[16]; uniform mat4 uView; uniform vec3 uFrom, uSize, uDrag; uniform float uWind, uTime; uniform int uCloth; uniform vec2 uKey;
out vec3 vBind, vPos, vNor; out float vShade;
void main(){
  vec3 b=uFrom+aPos*uSize, p=b, n=aNor;
  int i=int(aBone.x+.5), j=int(aBone.y+.5);
  if(uCloth==3){ if(abs(aBone.x-uKey.x)<.5||abs(aBone.x-uKey.y)<.5) p.y-=.009; i=0; j=0; }
  vec3 carry=vec3(0);
  if(uCloth==1){ // the coat: the lower the freer, and the wave runs down it and round him
    float s=smoothstep(.22,-1.,b.y), a=atan(b.x,b.z), ph=a*3.+b.y*6.5-uTime*4.2, ph2=a*5.-b.y*4.+uTime*2.7;
    float w=(sin(ph)+.5*sin(ph2))*uWind*.06*s;
    p.xz+=normalize(b.xz+1e-4)*w; carry=uDrag*pow(s,1.4);
    n+=vec3(normalize(b.xz+1e-4).yx*vec2(1,-1)*cos(ph),0.).xzy*uWind*.55*s;
    // the edge of the open front lives even when he only breathes
    float e=smoothstep(.10,.0,abs(abs(b.x)-.10))*step(0.,b.z)*smoothstep(.44,.2,b.y)*(1.-s);
    p.z+=e*.012*uWind*sin(uTime*3.1+b.y*9.+sign(b.x));
  }
  if(uCloth==2){ // the ends of the scarf
    float k=smoothstep(.46,.12,b.y); float ph=b.y*13.+uTime*4.6+sign(b.z)*1.3;
    p.z+=sign(b.z)*(.5+.5*sin(ph))*uWind*.045*k*k; p.x+=sin(ph*.7+1.)*uWind*.035*k*k; carry=uDrag*.7*k*k;
    n.x+=cos(ph)*uWind*.5*k;
  }
  mat4x3 A=uBone[i], B=uBone[j]; float w=aBone.z;
  vPos=mix(A*vec4(p,1.),B*vec4(p,1.),w)+carry;
  vNor=mix(mat3(A)*n,mat3(B)*n,w); vBind=b; vShade=aShade;
  gl_Position=uView*vec4(vPos,1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 vBind, vPos, vNor; in float vShade; out vec4 o;
uniform vec3 uColor, uInside, uShadeColor, uEye; uniform int uKind, uCount; uniform vec4 uLamp[4]; uniform vec3 uLight[4]; uniform vec2 uFade; uniform float uFlip, uGloss, uTime;
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){
  bool front=gl_FrontFacing==(uFlip>0.);
  vec3 n=normalize(vNor)*(front?1.:-1.), v=normalize(uEye-vPos);
  vec3 col=front?uColor:uInside; vec3 b=vBind; float gloss=uGloss, dark=1.;
  if(uKind==1){ // the waistcoat, and the shirt where it opens
    if(b.z>0.&&b.y>.235&&abs(b.x)<.062*(b.y-.235)/.2) col=vec3(.40,.36,.33);
    else col+=.035*smoothstep(.10,.04,abs(fract(b.x*30.)-.5));
  }
  if(uKind==5){ // the head: hair, the back of the neck, and where the face should be nothing
    float face=smoothstep(-.03,.012,b.z-.35*min(0.,b.y-.60));
    col=mix(b.y>.585?vec3(.085,.062,.052):vec3(.20,.125,.095),vec3(0),face); dark=1.-face;
  }
  if(uKind==9){ // the typewriter's keys
    col=n.y>.75?uColor:uColor*.25;
  }
  // the edge of the light is drawn by hand: it wanders a little over the cloth
  float hand_=(noise(b*34.)+.5*noise(b*80.)-.75)*.16*(uKind==2||uKind==9?0.:1.);
  float ao=smoothstep(.10,.85,vShade);
  vec3 c=col*uShadeColor*(.55+.45*ao)*(.8+.2*n.y);
  for(int i=0;i<uCount;i++){
    vec3 d=uLamp[i].xyz-vPos*(1.-uLamp[i].w); float far=uLamp[i].w>.5?1.:1.35/(.35+dot(d,d)); vec3 l=normalize(d);
    float x=dot(n,l)+hand_-.30*(1.-ao);
    float tone=.60*smoothstep(.02,.17,x)+.40*smoothstep(.46,.66,x);
    c+=col*uLight[i]*far*tone*(.35+.65*ao);
    float s=pow(max(dot(n,normalize(l+v)),0.),22.)*gloss; c+=uLight[i]*min(far,1.4)*smoothstep(.30,.48,s)*.22*step(0.,x);
  }
  c*=dark;
  if(uKind==5){ // no face: only where the dark ends, and a little less of it at the chin
    float e=1.-abs(dot(n,v)); c+=(1.-dark)*uShadeColor*(.05+.16*smoothstep(.65,.56,b.y)+.42*smoothstep(.45,.95,e+hand_*.6)*smoothstep(.70,.60,b.y));
  }
  float a=smoothstep(uFade.y,uFade.x,vPos.y+.03*noise(vec3(vPos.x*9.,0.,uTime*.3)));
  c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.82)*.9); // nothing burns out
  o=vec4(c*a,a);
}`;

/* ---------- what is turned on a lathe ---------- */

type Piece = { data: Float32Array; faces: number[] };
/** A round thing: pairs of the distance from the middle and the height. */
const lathe = (line: readonly (readonly [number, number])[], n = 20, put: (p: V3) => V3 = (p) => p, bone = 0): Piece => {
  const data: number[] = [];
  const faces: number[] = [];
  line.slice(1).forEach((b, k) => {
    const a = line[k];
    const slope = Math.atan2(a[0] - b[0], b[1] - a[1]);
    const o = put([0, 0, 0]);
    for (let i = 0; i <= n; i += 1) {
      const w = (i / n) * Math.PI * 2;
      for (const [r, y] of [a, b]) {
        const p = put([Math.cos(w) * r, y, Math.sin(w) * r]);
        const q = sub(put([Math.cos(w) * Math.cos(slope), Math.sin(slope), Math.sin(w) * Math.cos(slope)]), o);
        data.push(...p, ...q, 1, bone, 0, 0);
      }
      if (i < n) {
        const at = data.length / 10 - 2;
        faces.push(at, at + 1, at + 2, at + 2, at + 1, at + 3);
      }
    }
  });
  return { data: new Float32Array(data), faces };
};
const joined = (pieces: readonly Piece[]): Piece => {
  const faces: number[] = [];
  let at = 0;
  for (const p of pieces) {
    for (const f of p.faces) faces.push(f + at);
    at += p.data.length / 10;
  }
  const data = new Float32Array(at * 10);
  at = 0;
  for (const p of pieces) {
    data.set(p.data, at);
    at += p.data.length;
  }
  return { data, faces };
};
/** Lying along x. */
const lying = (at: V3) => (p: V3): V3 => [at[0] + p[1], at[1] + p[0], at[2] + p[2]];

/** The middle of a key on the typewriter (its own space). */
export const keyAt = (row: number, i: number): V3 => [(row - 1.5) * -0.0075 + (i - 5) * 0.0282, 0.052 + row * 0.0165, -0.152 + row * 0.0305];
/** Where the typewriter stands. */
export const MACHINE: V3 = [0, -0.02, 0.53];

const details = () => {
  const keys: Piece[] = [];
  for (let row = 0; row < 4; row += 1) {
    for (let i = 0; i < 11; i += 1) {
      const k = keyAt(row, i);
      keys.push(lathe([[0.004, -0.03], [0.004, -0.003], [0.0118, -0.003], [0.0118, 0.002], [0, 0.0026]], 10, (p) => plus(k, [p[0], p[1], p[2] - p[1] * 0.2]), row * 11 + i));
    }
  }
  const metal = joined([
    lathe([[0, -0.2], [0.006, -0.2], [0.006, 0.2], [0, 0.2]], 10, lying([0, 0.15, 0.07])),
    lathe([[0, -0.15], [0.0026, -0.15], [0.0026, 0.15], [0, 0.15]], 8, lying([0, 0.19, 0.06])),
    lathe([[0, -0.172], [0.009, -0.172], [0.009, 0.172], [0, 0.172]], 8, lying([0, 0.128, 0.092])),
    // the bowl of the type bars
    ...Array.from({ length: 17 }, (_, i) => {
      const a = (i - 8) * 0.14;
      return lathe([[0.0026, 0.02], [0.0026, 0.082]], 5, (p) => [Math.sin(a) * p[1] + p[0] * Math.cos(a), 0.088 + p[1] * 0.38 + p[2], -0.004 - Math.cos(a) * p[1] + p[0] * Math.sin(a)]);
    }),
  ]);
  const dark = joined([
    lathe([[0, -0.16], [0.0195, -0.16], [0.0195, 0.16], [0, 0.16]], 18, lying([0, 0.15, 0.07])),
    lathe([[0, -0.2], [0.0175, -0.2], [0.0175, -0.176], [0, -0.176]], 14, lying([0, 0.15, 0.07])),
    lathe([[0, 0.176], [0.0175, 0.176], [0.0175, 0.2], [0, 0.2]], 14, lying([0, 0.15, 0.07])),
  ]);
  const sheet: number[] = [];
  const faces: number[] = [];
  for (let i = 0; i <= 10; i += 1) {
    const y = i * 0.02;
    for (const x of [-0.105, 0.105]) sheet.push(x, 0.15 + y, 0.0475 + 0.02 * smooth(clamp(y / 0.05)) + y * 0.2 + y * y * 0.9, 0, 0.25, -1, 1, 0, 0, 0);
    if (i < 10) faces.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  return { keys: joined(keys), metal, dark, paper: { data: new Float32Array(sheet), faces } };
};
const cupShape = () => lathe([[0, -0.042], [0.03, -0.042], [0.036, -0.02], [0.045, 0.042], [0.042, 0.042], [0.033, -0.018], [0, -0.03]], 28);

/* ---------- the stage ---------- */

type Solid = { vao: WebGLVertexArrayObject; count: number; from: V3; size: V3; kind: number; color: V3; inside: V3; gloss: number; cloth: number };
const hex = (color: string): V3 => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255) as unknown as V3;
/** The colours of him: as dark and as few as everything else in the film. */
const LOOK: Record<string, [color: string, inside: string, gloss: number, kind: number, cloth: number]> = {
  coat: ["#5d4a3f", "#5a1218", 0, 0, 1],
  inner: ["#34313c", "#1a181e", 0, 1, 0],
  scarf: ["#7e2027", "#541318", 0, 0, 2],
  hat: ["#4a3f3c", "#2a2221", 0, 0, 0],
  band: ["#84191f", "#a01c24", 0, 0, 0],
  skull: ["#302420", "#000000", 0, 5, 0],
  legs: ["#26232b", "#26232b", 0, 0, 0],
  brass: ["#9a7440", "#c08f45", 1, 0, 1],
  sleeve: ["#5d4a3f", "#2c1f18", 0, 0, 0],
  hand: ["#2b2427", "#140f0f", 0.8, 0, 0],
  machine: ["#33463c", "#33463c", 0.8, 0, 0],
  keys: ["#b5a98f", "#b5a98f", 0, 9, 3],
  metal: ["#8a8682", "#8a8682", 1, 0, 0],
  dark: ["#1d1b1d", "#1d1b1d", 0.5, 0, 0],
  paper: ["#cfc5ad", "#c2b69a", 0, 2, 0],
  cup: ["#c9c0ae", "#4a2c1a", 0.6, 0, 0],
};

const build = (data: ArrayBuffer) => {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  const names = ["uBone", "uView", "uFrom", "uSize", "uDrag", "uWind", "uTime", "uCloth", "uKey", "uColor", "uInside", "uShadeColor", "uEye", "uKind", "uCount", "uLamp", "uLight", "uFade", "uFlip", "uGloss"] as const;
  const at = Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(program, n)])) as Record<(typeof names)[number], WebGLUniformLocation | null>;
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const solids: Record<string, Solid> = {};
  const look = (name: string) => {
    const [color, inside, gloss, kind, cloth] = LOOK[name];
    return { color: hex(color), inside: hex(inside), gloss, kind, cloth };
  };
  const arrays = (points: ArrayBufferView, faces: ArrayBufferView) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW);
    for (let i = 0; i < 4; i += 1) gl.enableVertexAttribArray(i);
    return vao;
  };
  for (const p of parts) {
    const vao = arrays(new Uint8Array(data, p.at, p.n * 16), new Uint16Array(data, p.faces, p.tris * 3));
    gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 16, 0);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, 16, 8);
    gl.vertexAttribPointer(2, 1, gl.UNSIGNED_BYTE, true, 16, 11);
    gl.disableVertexAttribArray(3);
    // the bones: whole numbers, and the share of the second as a part of 255 (see the shader of the wide ones)
    const bones = new Float32Array(p.n * 3);
    const bytes = new Uint8Array(data, p.at, p.n * 16);
    for (let i = 0; i < p.n; i += 1) bones.set([bytes[i * 16 + 12], bytes[i * 16 + 13], bytes[i * 16 + 14] / 255], i * 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, bones, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
    solids[p.name] = { vao, count: p.tris * 3, from: p.from as unknown as V3, size: p.size as unknown as V3, ...look(p.name) };
  }
  const { keys, metal, dark, paper } = details();
  for (const [name, piece] of Object.entries({ keys, metal, dark, paper, cup: cupShape() })) {
    const vao = arrays(piece.data, new Uint16Array(piece.faces));
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 40, 24);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 40, 28);
    solids[name] = { vao, count: piece.faces.length, from: [0, 0, 0], size: [1, 1, 1], ...look(name) };
  }
  return { canvas, gl, at, solids };
};

export function makeVillain(): DrawMan {
  let stage: ReturnType<typeof build> = null;

  return (c, pose, o) => {
    if (!mesh) return;
    if (!stage || stage.gl.isContextLost()) stage = build(mesh);
    if (!stage) return;
    const { canvas, gl, at, solids } = stage;
    const m = c.getTransform();
    const high = Math.max(16, Math.min(1400, Math.ceil(Math.hypot(m.a, m.b) * o.h)));
    const width = Math.max(16, Math.ceil(high * o.wide));
    if (canvas.width < width || canvas.height < high) {
      canvas.width = Math.max(canvas.width, width);
      canvas.height = Math.max(canvas.height, high);
    }
    gl.viewport(0, 0, width, high);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // the eye
    const { eye, at: to, fov } = o.view;
    const f = unit(sub(to, eye));
    const r = unit(cross(f, [0, 1, 0]));
    const u = cross(r, f);
    const sy = 2 / fov;
    const sx = sy / o.wide;
    const near = 0.15;
    const far = 12;
    const zk = (far + near) / (far - near);
    const zc = (-2 * far * near) / (far - near);
    const d: V3 = [-dot(r, eye), -dot(u, eye), -dot(f, eye)];
    const view = [0, 1, 2].flatMap((i) => [r[i] * sx, u[i] * sy, f[i] * zk, f[i]]);
    gl.uniformMatrix4fv(at.uView, false, [...view, d[0] * sx, d[1] * sy, d[2] * zk + zc, d[2]]);
    gl.uniform3f(at.uEye, ...eye);
    gl.uniform3f(at.uShadeColor, ...hex(o.shade));
    gl.uniform2f(at.uFade, ...(o.fade ?? [-4, -5]));
    gl.uniform1f(at.uTime, o.t);
    gl.uniform3f(at.uDrag, ...pose.drag);
    gl.uniform1f(at.uWind, pose.wind);
    gl.uniform2f(at.uKey, ...(o.key ?? [-1, -1]));
    const lamps = o.lamps.filter((l) => l.power > 0.01).slice(0, 4);
    gl.uniform1i(at.uCount, lamps.length);
    if (lamps.length) {
      gl.uniform4fv(at.uLamp, lamps.flatMap((l) => [...l.from, l.far ? 1 : 0]));
      gl.uniform3fv(at.uLight, lamps.flatMap((l) => hex(l.color).map((v) => v * l.power)));
    }

    const draw = (name: string, bones: readonly M[], flip = 1) => {
      const s = solids[name];
      gl.bindVertexArray(s.vao);
      gl.uniformMatrix4x3fv(at.uBone, false, bones.flat());
      gl.uniform3f(at.uFrom, ...s.from);
      gl.uniform3f(at.uSize, ...s.size);
      gl.uniform3f(at.uColor, ...s.color);
      gl.uniform3f(at.uInside, ...s.inside);
      gl.uniform1f(at.uGloss, s.gloss);
      gl.uniform1i(at.uKind, s.kind);
      gl.uniform1i(at.uCloth, s.cloth);
      gl.uniform1f(at.uFlip, flip);
      gl.drawElements(gl.TRIANGLES, s.count, gl.UNSIGNED_SHORT, 0);
    };
    const b = skeleton(pose);
    if (!o.hands) {
      for (const name of ["coat", "inner", "scarf", "hat", "band", "skull", "brass"]) draw(name, b.body);
      draw("legs", b.legs);
    }
    if (o.hands !== "left") {
      draw("sleeve", b.right.sleeve);
      draw("hand", b.right.hand);
    }
    draw("sleeve", b.left.sleeve);
    draw("hand", b.left.hand, -1);
    if (o.machine) for (const name of ["machine", "keys", "metal", "dark", "paper"]) draw(name, [move(MACHINE)]);
    if (o.cup) {
      const middle = placed(b.right.palm, [0.004, 0.098, -0.06]);
      draw("cup", [times(move(middle), turnZ(lerp(0, 0.12, clamp((middle[1] - 0.1) * 4))))]);
    }
    gl.bindVertexArray(null);

    c.save();
    c.translate(o.x, o.y - o.h);
    c.imageSmoothingEnabled = true;
    c.drawImage(canvas, 0, canvas.height - high, width, high, (-o.h * o.wide) / 2, 0, o.h * o.wide, o.h);
    c.restore();
  };
}
