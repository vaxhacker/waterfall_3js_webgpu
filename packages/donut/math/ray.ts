/* One ray of the small circle over a morphing surface. A ray leaves the position at a true angle and is
   followed until its length on the surface is the radius, or until it meets an edge of the surface.

   Its course is straight in the first shape's own terms: a line in the disc's plane, a great circle on
   the sphere, and a straight line in the coordinates elsewhere. A centre or a pole that has opened leaves
   a hole, and a ray that meets it goes round its rim and on. Any other edge ends the ray.

   The course and the pieces it is measured in depend on the ray alone, never on the radius. So a larger
   radius always ends at the same place or further along, whatever the pieces are. */

import { wrapPosition, type ShapeInfo } from '@waterfallsim/donut/math/shapes';

interface UV { u: number; v: number }
type XYZ = readonly number[];

const D = Math.PI / 180;
const TAU = 2 * Math.PI;
const DISC = 1.2;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const apart = (p: XYZ, q: XYZ) => {
  const x = p[0]! - q[0]!, y = p[1]! - q[1]!, z = p[2]! - q[2]!;
  return Math.sqrt(x * x + y * y + z * z);
};

/** The way of one ray. r grows along it. It leaves the surface at `end`. */
interface Course {
  go(r: number): UV;
  end: number;
  /** After this much r the ray comes back to the same places, if it ever does. */
  period: number;
}
/** The course that sets out with x east and y north (on the disc family the two axes of its plane). */
type Courses = (x: number, y: number) => Course;

/** The radius of the ring that the row at v opens into, or 0 where every angle still meets there. */
function openRing(shape: ShapeInfo, v: number): number {
  const steps = 96;
  let round = 0, last = shape.point(shape.u.min, v);
  for (let i = 1; i <= steps; i++) {
    const next = shape.point(shape.u.min + ((shape.u.max - shape.u.min) * i) / steps, v);
    round += apart(last, next);
    last = next;
  }
  return round < 1e-9 ? 0 : round / TAU;
}

/** Part of a course that runs round the rim of a hole, between two angles. */
interface Rim { a: number; b: number; from: number; to: number }
const onRim = (rim: Rim, r: number) => rim.from + ((rim.to - rim.from) * (r - rim.a)) / (rim.b - rim.a);

/** Straight lines in the disc's plane, with a hole where the centre has opened. */
function discCourses(shape: ShapeInfo, start: UV): Courses {
  const { u } = shape;
  const hole = Math.min(DISC, openRing(shape, 0)), q = hole + DISC * start.v;
  const ca = Math.cos(start.u * D), sa = Math.sin(start.u * D);
  return (x, y) => {
    // Turned so that the position is at (q, 0).
    const dx = x * ca + y * sa, fast = Math.hypot(x, y) || 1;
    const dy = Math.abs(y * ca - x * sa) < 1e-12 * fast ? 0 : y * ca - x * sa;
    const edge = hole + DISC, along = (-q * dx) / (fast * fast), miss = (q * Math.abs(dy)) / fast;
    const end = along + Math.sqrt(Math.max(0, edge * edge - miss * miss)) / fast;
    const v = (far: number) => clamp((far - hole) / DISC, 0, 1);
    if (q < 1e-12) {
      // From the centre itself every angle is at hand.
      const way = Math.atan2(y, x) / D, at = u.wraps ? way : ((((way - u.min) % 360) + 360) % 360) + u.min;
      return { go: (r) => ({ u: at, v: v(r * fast) }), end, period: Infinity };
    }
    // Straight at the centre either way round will do. Take the one that keeps in range.
    const side = dy ? Math.sign(dy) : !u.wraps && start.u + 180 > u.max ? -1 : 1;
    const angle = (r: number) => side * Math.abs(Math.atan2(r * dy, q + r * dx));
    let rim: Rim | undefined;
    if (hole > 0 && dx < 0 && miss < hole) {
      const half = Math.sqrt(hole * hole - miss * miss) / fast, a = Math.max(0, along - half), b = along + half;
      const from = Math.min(Math.PI, Math.abs(Math.atan2(a * dy, q + a * dx)));
      const to = dy ? Math.abs(Math.atan2(b * dy, q + b * dx)) : Math.PI;
      if (b > a) rim = { a, b, from: side * from, to: side * to };
    }
    let last = Math.max(0, end);
    if (!u.wraps) {
      // The angle only ever grows, so the cut is met at most once.
      const cut = side > 0 ? (u.max - start.u) * D : (start.u - u.min) * D;
      const far = rim ? Math.abs(rim.to) : 0, near = rim ? Math.abs(rim.from) : 0;
      if (rim && cut >= near && cut <= far) last = Math.min(last, rim.a + ((cut - near) / (far - near || 1)) * (rim.b - rim.a));
      else if (dy && cut < Math.PI) {
        const down = Math.abs(dy) * Math.cos(cut) - dx * Math.sin(cut);
        if (down > 0) last = Math.min(last, (q * Math.sin(cut)) / down);
      }
    }
    return { end: last, period: Infinity, go(r) {
      if (rim && r > rim.a && r < rim.b) return { u: start.u + onRim(rim, r) / D, v: 0 };
      return { u: start.u + angle(r) / D, v: v(Math.hypot(q + r * dx, r * dy)) };
    } };
  };
}

/** Great circles, with a cap left out where a pole has opened. */
function sphereCourses(shape: ShapeInfo, start: UV): Courses {
  const { u } = shape;
  // Never more than a third of the way, so some sphere remains.
  const top = Math.min(Math.PI / 3, openRing(shape, 0)), foot = Math.min(Math.PI / 3, openRing(shape, 180));
  const span = Math.PI - top - foot, T = top + (start.v / 180) * span;
  const st = Math.sin(T), ct = Math.cos(T);
  const v = (down: number) => clamp(((down - top) / span) * 180, 0, 180);
  return (x, y) => {
    const fast = Math.hypot(x, y) || 1;
    if (st < 1e-9) {
      // Any two directions at right angles do at a pole. Take the ones the sphere itself takes.
      const way = Math.atan2(ct > 0 ? y : -y, x) / D;
      return { end: Infinity, period: TAU / fast, go(r) {
        const halves = Math.floor((r * fast) / Math.PI), rest = r * fast - halves * Math.PI;
        const down = halves % 2 ? Math.PI - rest : rest, turn = way + 180 * halves;
        return { u: u.wraps ? turn : ((((turn - u.min) % 360) + 360) % 360) + u.min, v: v(ct > 0 ? down : Math.PI - down) };
      } };
    }
    const cy = y / fast, sx = Math.abs(x) < 1e-12 * fast ? 0 : Math.abs(x) / fast;
    const side = sx ? Math.sign(x) : !u.wraps && start.u + 180 > u.max ? -1 : 1;
    // The angle round the axis for one turn of the great circle. It only ever grows.
    const angle = (w: number) => {
      const a = Math.atan2(Math.sin(w) * sx, Math.cos(w) * st - Math.sin(w) * cy * ct);
      return a < 0 ? a + TAU : a;
    };
    const rims: Rim[] = [];
    const high = Math.hypot(ct, cy * st), summit = Math.atan2(cy * st, ct);
    const cap = (middle: number, size: number) => {
      if (!size || high <= Math.cos(size)) return;
      const half = Math.acos(clamp(Math.cos(size) / high, -1, 1));
      for (const m of [middle - TAU, middle, middle + TAU]) {
        const a = Math.max(0, m - half), b = Math.min(TAU, m + half);
        if (b - a < 1e-12) continue;
        const to = angle(b);
        rims.push({ a, b, from: angle(a), to: b >= TAU || to < angle(a) ? TAU : to });
      }
    };
    cap(summit, top);
    cap(summit + Math.PI, foot);
    let last = Infinity;
    if (!u.wraps) {
      const cut = side > 0 ? (u.max - start.u) * D : (start.u - u.min) * D;
      const rim = rims.find((m) => cut >= m.from && cut <= m.to);
      if (rim) last = (rim.a + ((cut - rim.from) / (rim.to - rim.from || 1)) * (rim.b - rim.a)) / fast;
      else if (sx) {
        const w = Math.atan2(st * Math.sin(cut), sx * Math.cos(cut) + cy * ct * Math.sin(cut));
        last = (w < 0 ? w + TAU : w) / fast;
      }
    }
    return { end: last, period: u.wraps ? TAU / fast : Infinity, go(r) {
      const turns = Math.floor((r * fast) / TAU), w = r * fast - turns * TAU;
      const rim = rims.find((m) => w > m.a && w < m.b);
      const a = rim ? onRim(rim, w) : angle(w);
      return { u: start.u + (side * (a + turns * TAU)) / D, v: v(Math.acos(clamp(Math.cos(w) * ct + Math.sin(w) * cy * st, -1, 1))) };
    } };
  };
}

/** Straight lines in the coordinates, in shares of each one's range, so that degrees and plain numbers
 *  can be compared. */
function lineCourses(shape: ShapeInfo, start: UV): Courses {
  const { u, v } = shape;
  const wide = u.max - u.min, tall = v.max - v.min;
  // How far the line runs before this coordinate ends.
  const room = (c: ShapeInfo['u'], at: number, speed: number) =>
    c.wraps || !speed ? Infinity : Math.max(0, ((speed > 0 ? c.max : c.min) - at) / speed);
  return (east, north) => {
    const x = Math.abs(east) < 1e-12 * Math.abs(north) ? 0 : east, y = Math.abs(north) < 1e-12 * Math.abs(east) ? 0 : north;
    // The strip comes back on its other side after one turn.
    const period = !y && u.wraps ? (shape.family === 'strip' ? 2 : 1) / Math.abs(x) : !x && v.wraps ? 1 / Math.abs(y) : Infinity;
    return {
      end: Math.min(room(u, start.u, x * wide), room(v, start.v, y * tall)), period,
      go: (r) => ({ u: u.wraps ? start.u + r * x * wide : clamp(start.u + r * x * wide, u.min, u.max),
        v: v.wraps ? start.v + r * y * tall : clamp(start.v + r * y * tall, v.min, v.max) }),
    };
  };
}

/** How far the directions at the position are felt out. */
const STEP = 2e-5;

interface Frame { shape: ShapeInfo; u: number; v: number; courses: Courses; at(p: UV): XYZ; swing(v: number): number; e: number; n: number; shear: number }
/** The last position's own directions, shared by every angle of one circle. */
let lastFrame: Frame | undefined;

function frameOf(shape: ShapeInfo, start: UV): Frame {
  if (lastFrame && lastFrame.shape === shape && lastFrame.u === start.u && lastFrame.v === start.v) return lastFrame;
  const at = (p: UV) => { const q = wrapPosition(shape, p); return shape.point(q.u, q.v); };
  const courses = shape.family === 'disc' ? discCourses(shape, start) : shape.family === 'sphere' ? sphereCourses(shape, start) : lineCourses(shape, start);
  const here = at(start);
  // The tangents along east and north. At an edge, or on the rim of a hole, only one side can move.
  const round = shape.family === 'disc' || shape.family === 'sphere';
  const tangent = (x: number, y: number) => {
    const sides = [1, -1].map((sign) => {
      const way = courses(sign * x, sign * y), p = way.go(STEP);
      const free = way.end > STEP && !(round && (p.v <= shape.v.min || p.v >= shape.v.max));
      return { sign, free, p: free ? at(p) : here };
    });
    const span = Math.max(1, sides.filter((side) => side.free).length) * STEP;
    return [0, 1, 2].map((k) => (sides[0]!.p[k]! - sides[1]!.p[k]!) / span);
  };
  // Next to a centre or a pole that is still one point, a whole turn is next to no way at all.
  const top = round && !openRing(shape, shape.v.min), foot = shape.family === 'sphere' && !openRing(shape, shape.v.max);
  const swing = (v: number) => {
    const share = (v - shape.v.min) / (shape.v.max - shape.v.min);
    return Math.min(1, top ? 8 * share : 1, foot ? 8 * (1 - share) : 1);
  };
  const E = tangent(1, 0), N = tangent(0, 1);
  const inner = (p: number[], q: number[]) => p[0]! * q[0]! + p[1]! * q[1]! + p[2]! * q[2]!;
  // Where one direction has collapsed to a point there is no angle to be true to, so the ray sets out as
  // if both were alike. Its length is measured on the way, not worked out from this.
  const east = Math.sqrt(inner(E, E)), north = Math.sqrt(inner(N, N)), big = Math.max(east, north, 1e-3);
  const size = (x: number) => (x < 1e-5 * big ? big : Math.max(x, 1e-3 * big));
  const e = size(east), shear = inner(E, N) / e;
  const n = size(Math.sqrt(Math.max(0, north * north - shear * shear)));
  lastFrame = { shape, u: start.u, v: start.v, courses, at, swing, e, n, shear };
  return lastFrame;
}

/** The first piece tried, and the longest. */
const PIECE = 0.25;
/** Pieces for each wave of the surface that the ray crosses. */
const PIECES_PER_WAVE = 3;
/** A piece is short enough when its middle changes its length by less than this share, when its two halves
 *  are nearly equal, and when the ray enters and leaves it along the piece (the cosine is at least ALONG).
 *  A ray that turns back on itself inside a piece fails one of the three: just past an end, the places
 *  themselves still lie on one line. */
const BEND = 0.001;
const UNEVEN = 0.3;
const ALONG = 0.8;
/** The most of a morph's front that a piece may hide. */
const HIDDEN = 2e-4;
/** How far off a direction is read. */
const NEXT = 1e-5;
/** Halving never straightens a crease, such as the line where a staggered morph sets off. A piece this
 *  short may bend as it likes. */
const SHORT = 1e-4;
/** The last piece is halved until it is this straight and even, at most so many times. */
const EXACT = 1e-4;
const HALVES = 10;
/** The end is aimed this share short of the radius, so that rounding cannot put it past. */
const CLOSE = 3e-4;
/** THE work budget of one ray, in looks at the surface. A ray that runs out ends where it has got to: short
 *  of the radius, never past it, and marked `short`. */
export const RAY_LOOKS = 600;
/** THE work budget of one circle. A circle whose rays need more than this together has fewer of them, down
 *  to CIRCLE_RAYS_LEAST. Each ray is as exact as before. */
export const CIRCLE_LOOKS = 90000;
export const CIRCLE_RAYS_LEAST = 180;

export interface RayEnd extends UV {
  /** The work budget ran out before the radius was reached. */
  short?: true;
}
/** Do the steps from p to q and from r to s go the same way? */
function sameWay(p: XYZ, q: XYZ, r: XYZ, s: XYZ): boolean {
  const ax = q[0]! - p[0]!, ay = q[1]! - p[1]!, az = q[2]! - p[2]!, bx = s[0]! - r[0]!, by = s[1]! - r[1]!, bz = s[2]! - r[2]!;
  return ax * bx + ay * by + az * bz >= ALONG * Math.sqrt((ax * ax + ay * ay + az * az) * (bx * bx + by * by + bz * bz));
}
let looks = 0;
/** How often rays have looked at the surface since the page opened. For measuring their work. */
export const raysLooked = (): number => looks;

/** A place a rounding error away from an edge is on it. */
function land(shape: ShapeInfo, p: UV): UV {
  const on = (c: ShapeInfo['u'], x: number) => {
    const near = 1e-9 * (c.max - c.min);
    return c.wraps ? x : x - c.min < near ? c.min : c.max - x < near ? c.max : x;
  };
  return { u: on(shape.u, p.u), v: on(shape.v, p.v) };
}

/** Where the ray at angle (c, s) ends: `size` along the surface, or at an edge of the surface. */
export function rayEnd(shape: ShapeInfo, start: UV, size: number, c: number, s: number): RayEnd {
  if (!(size > 0)) return { u: start.u, v: start.v };
  const { courses, at, swing, e, n, shear } = frameOf(shape, start);
  const y = s / n, { go, end, period } = courses((c - y * shear) / e, y);
  const wide = (shape.u.max - shape.u.min) / (shape.detail?.u ?? 3), tall = (shape.v.max - shape.v.min) / (shape.detail?.v ?? 3);
  let aim = size * (1 - CLOSE), a = 0, length = 0, step = PIECE, used = 2, whole = 0;
  let from = go(0), p = at(from), leave = at(go(NEXT));
  const stop = Math.min(end, period);
  while (used < RAY_LOOKS) {
    if (a >= stop * (1 - 1e-12)) {
      if (stop === end || !(length > 0)) break;
      // Once round and back at the start: every further turn is the same. Skip the whole ones.
      whole = Math.floor(aim / length);
      aim -= whole * length;
      a = length = 0;
      from = go(0);
      p = at(from);
      leave = at(go(NEXT));
      step = PIECE;
      if (!(aim > 0)) break;
      continue;
    }
    step = Math.min(step, stop - a);
    let half = go(a + step / 2), to = go(a + step);
    // No piece may step over a wave of the surface, or over a front that turns round.
    while (step > 1e-9 && (((Math.abs(half.u - from.u) + Math.abs(to.u - half.u)) / wide) * Math.max(swing(from.v), swing(to.v))
      + (Math.abs(half.v - from.v) + Math.abs(to.v - half.v)) / tall > 1 / PIECES_PER_WAVE
      || (shape.hidden?.(from, half, to) ?? 0) > HIDDEN)) {
      step /= 2;
      to = half;
      half = go(a + step / 2);
    }
    let m = at(half), q = at(to), next = at(go(a + step + NEXT));
    let near = apart(p, m), sum = near + apart(m, q), bend = sum - apart(p, q);
    used += 3;
    const rough = () => sum > SHORT && (bend > BEND * sum || Math.abs(sum - 2 * near) > UNEVEN * sum
      || !sameWay(p, leave, p, m) || !sameWay(m, q, q, next));
    while (step > 1e-10 && used < RAY_LOOKS && rough()) {
      step /= 2;
      to = half;
      q = m;
      next = at(go(a + step + NEXT));
      half = go(a + step / 2);
      m = at(half);
      near = apart(p, m);
      sum = near + apart(m, q);
      bend = sum - apart(p, q);
      used += 2;
    }
    // The surface has a gap here, or the work ran out. The ray ends in front of it.
    if (rough()) break;
    const piece = sum + bend / 3;
    if (length + piece >= aim) {
      // Close in on the end by halves. Which halves there are does not depend on the radius either.
      let left = aim - length, all = piece;
      for (let k = 0; k < HALVES && (bend > EXACT * sum || Math.abs(sum - 2 * near) > EXACT * 10 * sum) && sum > 1e-9; k++) {
        step /= 2;
        const inner = at(go(a + step / 2)), late = apart(p, inner) + apart(inner, m), one = late + (late - near) / 3;
        used++;
        if (left < one) {
          q = m;
          m = inner;
        } else {
          a += step;
          left -= one;
          p = m;
          m = at(go(a + step / 2));
          used++;
        }
        near = apart(p, m);
        sum = near + apart(m, q);
        bend = sum - apart(p, q);
        all = sum + bend / 3;
      }
      // Length along the last piece as a curve through its start, middle and end.
      const first = clamp(near + bend / 6, 0.3 * all, 0.7 * all), k = 2 * all - 4 * first, b = 4 * first - all;
      left = Math.min(left, all);
      if (all > 0) a += step * clamp((2 * left) / (b + Math.sqrt(Math.max(0, b * b + 4 * k * left))), 0, 1);
      looks += used;
      return land(shape, go(a + (whole ? whole * period : 0)));
    }
    length += piece;
    a += step;
    from = to;
    p = q;
    leave = next;
    if (bend * 8 < BEND * sum || sum <= SHORT) step = Math.min(PIECE, step * 2);
  }
  looks += used;
  const last = land(shape, go(Math.min(a, end) + (whole ? whole * period : 0)));
  return used >= RAY_LOOKS ? { ...last, short: true } : last;
}

/** How many rays a circle here can have within its budget, at most `most` and always an even number. Judged
 *  by sixteen rays at fixed angles, so it does not depend on where an arc starts. */
export function raysFor(shape: ShapeInfo, start: UV, size: number, most: number): number {
  const before = looks;
  for (let i = 0; i < 16; i++) rayEnd(shape, start, size, Math.cos((TAU * (i + 0.3)) / 16), Math.sin((TAU * (i + 0.3)) / 16));
  const each = (looks - before) / 16;
  return Math.min(most, Math.max(CIRCLE_RAYS_LEAST, 2 * Math.floor(CIRCLE_LOOKS / each / 2)));
}
