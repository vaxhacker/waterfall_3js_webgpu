/* One ray of the small circle over a morphing surface. A ray leaves the position at a true angle and is
   followed until its length on the surface is the radius, or until it meets an edge of the surface.

   Its course is straight in the first shape's own terms: a line in the disc's plane, a great circle on
   the sphere, and a straight line in the coordinates elsewhere. It is never brought back into range on
   the way, so a seam that opened stays an edge and the ray keeps its direction. */

import { wrapPosition, type ShapeInfo } from '@waterfallsim/donut/math/shapes';

interface UV { u: number; v: number }
type XYZ = readonly number[];

const D = Math.PI / 180;
const DISC = 1.2;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Kept in range. A rounding error away from an edge is on it. */
const within = (x: number, a: { min: number; max: number }) => {
  const near = 1e-12 * (a.max - a.min);
  return x <= a.min + near ? a.min : x >= a.max - near ? a.max : x;
};
const apart = (p: XYZ, q: XYZ) => {
  const x = p[0]! - q[0]!, y = p[1]! - q[1]!, z = p[2]! - q[2]!;
  return Math.sqrt(x * x + y * y + z * z);
};

/** A place on a ray. `out` says that the ray itself has left the surface here and is held at its edge. */
interface Place extends UV { out: boolean }
interface Model {
  move(x: number, y: number, r: number): Place;
  at(p: UV): XYZ;
}

/** The radius of the ring that the row at v opens into, or 0 where every angle still meets there. */
function openRing(shape: ShapeInfo, v: number): number {
  const steps = 96;
  let round = 0, last = shape.point(shape.u.min, v);
  for (let i = 1; i <= steps; i++) {
    const next = shape.point(shape.u.min + ((shape.u.max - shape.u.min) * i) / steps, v);
    round += apart(last, next);
    last = next;
  }
  return round < 1e-9 ? 0 : round / (2 * Math.PI);
}

/** How rays run on each family. x is east and y is north (on the disc family the two axes of its plane). */
function modelOf(shape: ShapeInfo, start: UV): Model {
  const { u, v } = shape;
  const at = (p: UV) => { const q = wrapPosition(shape, p); return shape.point(q.u, q.v); };
  // Keep to the piece of surface the ray is on. A coordinate that does not wrap ends at its limits.
  const hold = (U: number, V: number): Place => {
    const p = { u: u.wraps ? U : within(U, u), v: v.wraps ? V : within(V, v) };
    return { ...p, out: Math.abs(p.u - U) > 1e-12 * (u.max - u.min) || Math.abs(p.v - V) > 1e-12 * (v.max - v.min) };
  };
  switch (shape.family) {
    case 'disc': {
      // Where the centre has opened, the plane gets a hole of that size.
      const hole = Math.min(DISC, openRing(shape, 0)), q = hole + DISC * start.v;
      const ca = Math.cos(start.u * D), sa = Math.sin(start.u * D);
      return { at, move(x, y, r) {
        const X = q + r * (x * ca + y * sa), Y = r * (y * ca - x * sa), far = Math.hypot(X, Y);
        let turn = far < 1e-15 ? 0 : Math.atan2(Y, X) / D;
        // Straight through a centre that is whole, either way round will do. Take the one in range.
        if (!u.wraps && Math.abs(Y) < 1e-12 && X < 0 && start.u + turn > u.max) turn = -180;
        // From the centre itself every angle is at hand.
        if (q < 1e-12 && !u.wraps) turn = ((((start.u + turn - u.min) % 360) + 360) % 360) + u.min - start.u;
        return hold(start.u + turn, (far - hole) / DISC);
      } };
    }
    case 'sphere': {
      // An opened pole leaves a cap out. Never more than a third of the way, so some sphere remains.
      const top = Math.min(Math.PI / 3, openRing(shape, 0)), foot = Math.min(Math.PI / 3, openRing(shape, 180));
      const span = Math.PI - top - foot, T = top + (start.v / 180) * span;
      const st = Math.sin(T), ct = Math.cos(T);
      const pole = st < 1e-9;
      return { at, move(x, y, r) {
        if (pole) {
          // Any two directions at right angles do at a pole. Take the ones the sphere itself takes.
          const turn = Math.atan2(ct > 0 ? y : -y, x) / D, way = u.wraps ? turn : ((turn % 360) + 360) % 360;
          const down = (r * Math.hypot(x, y) / span) * 180;
          return hold(way, ct > 0 ? down : 180 - down);
        }
        // Each half turn of a great circle comes out opposite, further round the same way.
        const w = Math.hypot(x, y) || 1, halves = Math.floor((r * w) / Math.PI), rest = r * w - halves * Math.PI;
        const c = Math.cos(rest), s = Math.sin(rest), sign = halves % 2 ? -1 : 1;
        const X = c * st - s * (y / w) * ct, Y = s * (x / w), Z = sign * (c * ct + s * (y / w) * st);
        let turn = Math.atan2(Y, X) / D + (x < 0 ? -180 : 180) * halves;
        if (!u.wraps && Math.abs(Y) < 1e-12 && X < 0 && start.u + turn > u.max) turn -= 360;
        return hold(start.u + turn, ((Math.acos(clamp(Z, -1, 1)) - top) / span) * 180);
      } };
    }
    default: {
      // In shares of each coordinate's range, so that degrees and plain numbers can be compared.
      const wide = u.max - u.min, tall = v.max - v.min;
      return { at, move: (x, y, r) => hold(start.u + r * x * wide, start.v + r * y * tall) };
    }
  }
}

/** How far the directions at the position are felt out. The same for every size, so all circles round one
 *  position leave it along the same rays. */
const STEP = 2e-5;

interface Frame { shape: ShapeInfo; u: number; v: number; model: Model; here: XYZ; e: number; n: number; shear: number }
/** The last position's own directions, shared by every angle of one circle. */
let lastFrame: Frame | undefined;

function frameOf(shape: ShapeInfo, at: UV): Frame {
  if (lastFrame && lastFrame.shape === shape && lastFrame.u === at.u && lastFrame.v === at.v) return lastFrame;
  const model = modelOf(shape, at), here = model.at(at), h = STEP;
  // The tangents along the model's east and north. At an edge only one side can move.
  const tangent = (x: number, y: number) => {
    const a = model.move(x, y, h), b = model.move(-x, -y, h);
    const p = a.out ? here : model.at(a), q = b.out ? here : model.at(b);
    const span = Math.max(1, Number(!a.out) + Number(!b.out)) * h;
    return [0, 1, 2].map((k) => (p[k]! - q[k]!) / span);
  };
  const E = tangent(1, 0), N = tangent(0, 1);
  const inner = (p: number[], q: number[]) => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
  // Where one direction has collapsed to a point there is no angle to be true to, so the ray sets out as
  // if both were alike. Its length is measured on the way, not worked out from this.
  const east = Math.sqrt(inner(E, E)), north = Math.sqrt(inner(N, N)), big = Math.max(east, north, 1e-3);
  const size = (x: number) => (x < 1e-5 * big ? big : Math.max(x, 1e-3 * big));
  const e = size(east), shear = inner(E, N) / e;
  const n = size(Math.sqrt(Math.max(0, north * north - shear * shear)));
  lastFrame = { shape, u: at.u, v: at.v, model, here, e, n, shear };
  return lastFrame;
}

/** A piece of the ray is short enough when halving it changes its length by less than this share. */
const BEND = 0.001;
/** The end is right when the length is short of the radius by no more than this share of it. */
const CLOSE = 1e-4;
/** A ray that would need more turns than this to reach its length is going round a point. */
const TURNS_MOST = 20;
/** The most pieces one ray is followed in. */
const PIECES_MOST = 20000;

/** Where the ray at angle (c, s) ends: `size` along the surface, or at an edge of the surface. */
export function rayEnd(shape: ShapeInfo, at: UV, size: number, c: number, s: number): UV {
  if (!(size > 0)) return { u: at.u, v: at.v };
  const { model, here, e, n, shear } = frameOf(shape, at);
  const y = s / n, x = (c - y * shear) / e;
  const go = (r: number) => model.move(x, y, r);
  const du = (shape.u.max - shape.u.min) / (8 * (shape.detail?.u ?? 3)), dv = (shape.v.max - shape.v.min) / (8 * (shape.detail?.v ?? 3));
  // Halving never straightens a crease, such as the line where a staggered morph sets off. A piece
  // this short may bend as it likes. Only a gap is still longer when the step is as good as nothing.
  const tiny = size * 1e-5;
  // At a pole or a centre the angle of the position means nothing. The ray has its own from the start.
  const start = { u: go(size * 1e-9).u, v: at.v };
  let r = 0, from: Place = { ...start, out: false }, p = here, left = size;
  let step = size / 3, speed = 1, most = Infinity;
  for (let i = 0; i < PIECES_MOST; i++) {
    step = Math.min(step, most - r);
    if (!(step > 1e-13 * Math.max(size, r))) break;
    const half = go(r + step / 2), to = go(r + step);
    if (to.out && !from.out && most === Infinity) {
      // Find where the ray meets the edge, and take the piece up to there by itself.
      let a = 0, b = step;
      for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (go(r + m).out) b = m; else a = m; }
      if (a > 1e-9 * size && a < step * (1 - 1e-9)) { step = a; continue; }
      // From here it can only slide along the edge, for what is left at the speed it had.
      from = { ...from, out: true };
      most = r + left / speed;
      step = Math.max(step, left / speed / 4);
      continue;
    }
    // No piece may step over a ripple or a wave of the morph.
    const wide = Math.max(Math.abs(half.u - from.u), Math.abs(to.u - half.u)) * 2 / du;
    const tall = Math.max(Math.abs(half.v - from.v), Math.abs(to.v - half.v)) * 2 / dv;
    const fine = step < size * 1e-9;
    if (Math.max(wide, tall) > 1 && !fine) { step /= Math.min(16, Math.max(2, Math.max(wide, tall) * 1.01)); continue; }
    const m = model.at(half), q = model.at(to);
    const near = apart(p, m), sum = near + apart(m, q), bend = sum - apart(p, q);
    if (bend > BEND * sum && sum > tiny) {
      if (fine) break; // The surface has a gap here. The ray ends in front of it.
      step /= 2;
      continue;
    }
    if (fine && sum > tiny) break;
    const length = sum + bend / 3;
    if (length <= left && left - length <= CLOSE * size) { from = to; break; }
    if (length > left) {
      // The end is placed by the speed over this piece, so that has to be nearly even.
      if (!fine && Math.abs(sum - 2 * near) > 0.03 * sum) { step /= 2; continue; }
      // Length along this piece as a curve through its start, middle and end.
      const first = near + bend / 6, a = 2 * length - 4 * first, b = 4 * first - length;
      const aim = Math.max(left - (CLOSE / 2) * size, left / 2);
      const f = (2 * aim) / (b + Math.sqrt(Math.max(0, b * b + 4 * a * aim)));
      // Then that shorter piece is measured in its turn.
      step *= clamp(f, 1e-3, 1);
      continue;
    }
    if (length > tiny) speed = length / step;
    left -= length;
    r += step;
    p = q;
    if (from.out && !to.out) most = Infinity; // It ran past the edge of an opened centre and is off it.
    from = to;
    // Round and round with next to nothing gained: the surface has collapsed along this ray.
    const turns = Math.max(Math.abs(from.u - start.u) / (shape.u.max - shape.u.min), Math.abs(from.v - start.v) / (shape.v.max - shape.v.min));
    if (turns > 1 && size - left < (size * turns) / TURNS_MOST) break;
    step = bend * 16 < BEND * sum || sum <= tiny ? step * 2 : step;
    if (length > tiny) step = Math.min(step, (left / speed) * 1.05);
  }
  return { u: from.u, v: from.v };
}
