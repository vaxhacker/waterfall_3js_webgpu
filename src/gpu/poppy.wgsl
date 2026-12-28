// Poppies on the banks. Each vertex carries only a part, one element of it and
// a place on that element's grid (poppy-mesh.ts). The shape is made here from
// one stem's age and kind, so a flower opens, falls and dries without new data.
struct PoppyLook {
  wax: f32,
  dew: f32,
  glow: f32,
  satin: f32,
  fringe: f32,
  crumple: f32,
  sway: f32,
  nod: f32,
  kinds: array<vec4f, 48>, // six rows for each kind, see poppy-bed.ts
}

@group(1) @binding(0) var<uniform> pop: PoppyLook;

struct PoppyIn {
  @location(0) id: u32,
  @location(3) root: vec4f, // xyz, height
  @location(4) pose: vec4f, // lean xz, yaw, seed
  @location(5) life: vec4f, // stage, kind, scale, level
  @location(6) state: vec4f, // milk age, wax, cuts, petals left
}

struct Poppy {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) normal: vec3f,
  @location(2) local: vec3f,
  @location(3) uv: vec3f,
  @location(4) @interpolate(flat) info: vec4f, // part, seed, kind, stage
  @location(5) @interpolate(flat) more: vec4f, // element, milk age, wax, cuts
}

struct PopStem {
  p: vec3f,
  t: vec3f,
  x: vec3f,
  z: vec3f,
}

struct PopPoint {
  p: vec3f,
  local: vec3f,
  n: vec3f,
}

const POP_PETAL = 0u;
const POP_STAMEN = 1u;
const POP_POD = 2u;
const POP_CROWN = 3u;
const POP_STEM = 4u;
const POP_LEAF = 5u;
const POP_SEPAL = 6u;
const POP_EXTRA = 7u;

fn popKind(kind: f32, row: u32) -> vec4f {
  return pop.kinds[u32(kind) * 6u + row];
}

// A small shift of hue and depth, the same for all petals of one plant.
fn popOwn(c: vec3f, seed: f32) -> vec3f {
  let a = hash(seed * 23.7) - .5;
  let b = hash(seed * 37.9) - .5;
  let d = hash(seed * 51.3) - .5;
  return clamp(c * (1. + .34 * a) * vec3f(1. + .10 * b, 1. + .30 * d, 1. - .16 * b), vec3f(0.), vec3f(.93));
}

// A bud hangs until it opens, and an open flower leans to the light. With
// Nodding a head sinks, then jerks up again.
fn popNod(st: f32, kind: f32, seed: f32) -> f32 {
  let hang = popKind(kind, 4u).w * (1. - smoothstep(.14, .25, st));
  let f = fract(g.eye.w * mix(.07, .12, hash(seed * 29.3)) + hash(seed * 13.1));
  let doze = smoothstep(0., .72, f) * (1. - smoothstep(.80, .94, f));
  let lean = mix(.30, .72, hash(seed * 61.7)) * smoothstep(.25, .40, st) * (1. - smoothstep(.56, .68, st));
  return
    hang
      + lean
      + pop.nod
        * doze
        * smoothstep(.24, .32, st)
        * mix(1.15, .40, smoothstep(.56, .70, st))
        * (1. - popDry(st));
}

// Water settles on the poppies nearest the falls first.
fn popWet(p: vec3f) -> f32 {
  return sat(pop.dew * mix(1.25, .55, smoothstep(2., 10., length(p.xz - vec2f(-.5, -3.2)))));
}

fn popOpen(st: f32, seed: f32) -> f32 {
  return smoothstep(.24, .44, st) * (.70 + .20 * hash(seed * 17.3)) + .13 * smoothstep(.44, .58, st);
}

fn popSwell(st: f32) -> f32 {
  return mix(.40, 1., smoothstep(.50, .72, st));
}

fn popDry(st: f32) -> f32 {
  return smoothstep(.80, .92, st);
}

fn popVents(st: f32) -> f32 {
  return smoothstep(.90, .96, st);
}

fn popRays(seed: f32) -> f32 {
  return 9. + floor(5. * hash(seed * 43.7));
}

fn popPath(i: PoppyIn, gust: vec3f, s: f32) -> vec3f {
  let h = i.root.w;
  let seed = i.pose.w;
  let side =
    vec3f(i.pose.x, 0., i.pose.y) * h * s * s * (1.5 - .5 * s)
      + .013 * h * s * vec3f(sin(5.3 * s + seed * 31.), 0., cos(4.1 * s + seed * 57.))
      + gust * s * s;
  return i.root.xyz + side + vec3f(0., h * s - dot(side, side) / (1.9 * h), 0.);
}

// The last few centimetres hook over while the bud hangs.
fn popStem(i: PoppyIn, gust: vec3f, s: f32, nod: f32) -> PopStem {
  let h = i.root.w;
  let hook = min(.45 * h, .115 * i.life.z);
  let s0 = 1. - hook / h;
  let sb = min(s, s0);
  let p0 = popPath(i, gust, sb);
  let t0 = normalize(popPath(i, gust, sb + .01) - popPath(i, gust, sb - .01));
  var side = vec3f(cos(i.pose.z), 0., sin(i.pose.z));
  side = normalize(side - t0 * dot(side, t0));
  let f = max(0., (s - s0) / (1. - s0));
  let a = nod * f;
  var p = p0 + t0 * hook * f;
  if (nod > .01) {
    p = p0 + hook / nod * (sin(a) * t0 + (1. - cos(a)) * side);
  }
  let t = cos(a) * t0 + sin(a) * side;
  let x = cos(a) * side - sin(a) * t0;
  return PopStem(p, t, x, cross(t, x));
}

fn popArc(l: f32, a: f32, b: f32) -> vec2f {
  let k = b - a;
  if (abs(k) < .002) {
    return l * vec2f(cos(a), sin(a));
  }
  return l / k * vec2f(sin(b) - sin(a), cos(a) - cos(b));
}

// Radius, height and slope of the cup, in petal lengths.
fn popCup(s: f32, o: f32) -> vec3f {
  let a0 = mix(.35, .16, o);
  let a1 = mix(1.75, .80, o);
  let a2 = mix(2.75, .20, o);
  let m = .44;
  if (s < m) {
    let a = mix(a0, a1, s / m);
    return vec3f(popArc(s, a0, a), a);
  }
  let a = mix(a1, a2, (s - m) / (1. - m));
  return vec3f(popArc(m, a0, a1) + popArc(s - m, a1, a), a);
}

// Length of a petal across its width, with the nicks of a torn silk edge.
fn popRim(u: f32, v: f32) -> f32 {
  let broad = noise(vec2f(u * 4.1 + v * 97., v * 31.)) - .5;
  let nick = noise(vec2f(u * 13. + v * 211., v * 77.)) - .5;
  let frill = noise(vec2f(u * 37. + v * 157., v * 53.)) - .5;
  let cleft = exp(-pow((u - .6 * (v - .5)) * 11., 2.));
  return
    (.56 + .44 * pow(max(0., 1. - pow(abs(u), 3.1)), .5)) * (1.
      + .10 * broad
      + .050 * nick
      + .026 * frill
      - .045 * cleft);
}

const POP_STRIPS = 14.;

fn popPlace(k: u32, seed: f32, v: f32) -> f32 {
  if (k > 3u) {
    return f32(k) * 2.39996 + .5 * (v - .5) + seed * 47.;
  }
  return PI * f32(k % 2u) + select(PI * .5, 0., k < 2u) + .24 * (v - .5) + seed * 47.;
}

fn popPetal(i: PoppyIn, head: PopStem, element: u32, us: f32, v0: f32, o: f32) -> PopPoint {
  let k = element / 16u;
  let k_f = f32(k);
  let strip = f32(element % 16u);
  let seed = i.pose.w;
  let kind = i.life.y;
  let st = i.life.x;
  let v = hash(seed * 71. + f32(k) * 3.7);
  let layer = select(0., 1., k < 2u);
  let look = popKind(kind, 2u);
  // Creased and small inside the bud, then drawn smooth as it fills.
  let packed = 1. - smoothstep(.22, .40, st);
  let inner = f32(k / 4u);
  let size =
    popKind(kind, 0u).w
      * i.life.z
      * mix(1., .54, packed)
      * (1. - .045 * inner)
      * (1. - .16 * v * min(1., inner));
  let fringe = look.w * min(1.5, pop.fringe);
  let h1 = hash(strip * 7.1 + f32(k) * 19. + seed * 53.);
  let h2 = hash(strip * 3.3 + f32(k) * 29. + seed * 37.);
  // Strip fifteen is a whole petal, for the far mesh.
  let whole = element % 16u == 15u;
  // Each strip ends in one pointed tooth, some cut deeper than others. Rows
  // of the mesh gather where the teeth are.
  let t = mix(v0, 1. - pow(max(0., 1. - v0), 1.5), sat(fringe));
  let deep = fringe * mix(.10, .40, h1 * h1);
  let free = select(sat((t - 1. + deep) / max(.001, deep)), 0., whole);
  let u =
    select(
      2.
        * (strip + .5 + (us - .5) * (1. - .95 * pow(free, 1.7)) + .30 * (h2 - .5) * free * free)
        / POP_STRIPS - 1.,
      2. * us - 1.,
      whole,
    );
  let half = mix(1.08, 1.20, layer) * (1. + .10 * min(inner, 1.) - .06 * inner);
  let a0 = popPlace(k, seed, v);
  let claw = .34 + .66 * smoothstep(0., .42, t);
  let az = a0 + u * half * claw;
  let s =
    t
      * mix(popRim(u, v), .56 + .44 * pow(max(0., 1. - pow(abs(u), 3.1)), .5), fringe)
      * (.94 + .14 * v)
      * (1. + free * fringe * .26 * (h2 - .6));
  let cup =
    popCup(s, sat(o * (1. - .23 * inner) + .20 * (v - .5) * (1. + .9 * min(inner, 1.)) - .07 * (1. - layer)));
  // Broad waves shared by both layers keep the petals from crossing.
  let turn = vec2f(cos(az), sin(az));
  let wave =
    1.5 * (noise(turn * 1.35 + vec2f(seed * 83., s * .9)) - .5) + .8 * (noise(
      turn * 3.6 + vec2f(seed * 59., s * 1.7 + 9.),
    ) - .5);
  let own =
    .9 * (noise(vec2f(u * 2.6 + v * 71., s * 1.3 + k_f * 17.)) - .5) + .42 * (noise(
      vec2f(u * 7.4 + v * 37., s * 3.1 + k_f * 29.),
    ) - .5);
  let frill = sin(u * 7. + v * 40. + 2.5 * s) * .5 + sin(u * 15. - v * 63.) * .3;
  let ruffle = t * t * (.150 * wave + .150 * own * (1. + .9 * inner) + .135 * min(inner, 1.5) * frill);
  let fold = abs(noise(vec2f(az * 6.5 + v * 83., s * 2.3 + v * 19.)) - .5);
  let crimp = noise(vec2f(az * 19. + v * 61., s * 9.)) - .5;
  let crease =
    (fold - .22) * .060 * t * pop.crumple
      + crimp * (.022 * t * t * pop.crumple + .13 * packed * t * (1. - .4 * t))
      + (fold - .22) * .22 * packed * t;
  let curl = free * sat(fringe) * (.24 * (h2 - .5) + .10 * sin(9. * t + h1 * 19.));
  let d =
    ruffle + crease + curl + select((1. - layer) * (.016 + .050 * t), .03 * inner + .05 * v * t, inner > 0.);
  let r = .085 + cup.x - sin(cup.z) * d;
  let y = .02 + cup.y + cos(cup.z) * d;
  let out = head.x * cos(az) + head.z * sin(az);
  // How far another petal covers this one, for light passing through both.
  let other = abs(fract((az - a0 - PI * .5) / PI + .5) - .5) * PI;
  let cover = max(sat(inner), 1. - smoothstep(.62, 1.06, other / mix(1.20, 1.08, layer)));
  return PopPoint(head.p + size * (out * r + head.t * y), vec3f(u, s, cover), out);
}

fn popStamen(i: PoppyIn, head: PopStem, element: u32, u: f32, v: f32, o: f32) -> PopPoint {
  let seed = i.pose.w;
  let kind = i.life.y;
  let size = popKind(kind, 0u).w * i.life.z * mix(.40, 1., smoothstep(.22, .40, i.life.x));
  let e = f32(element);
  let h = hash(e * 3.17 + seed * 11.);
  let h2 = hash(e * 5.71 + seed * 7.);
  let ring = fract(e * .618034);
  let a = e * 2.39996 + .3 * h;
  let tilt = mix(.05, mix(.22, .86, ring), smoothstep(.1, .8, o)) + .22 * (h - .5);
  let out = head.x * cos(a) + head.z * sin(a);
  let side = head.z * cos(a) - head.x * sin(a);
  let length = mix(.30, .37, h2) * (1. - .10 * ring);
  let axis = head.t * cos(tilt) + out * sin(tilt);
  let lift = normalize(head.t * cos(tilt - .55) + out * sin(tilt - .55) + side * .8 * (h2 - .5));
  let stalk = .64;
  let f = min(1., v / stalk);
  let b = max(0., (v - stalk) / (1. - stalk));
  var c = out * (.050 + .030 * ring) + head.t * .035 + axis * length * f + head.t * (.035 * f - .030 * f * f);
  let blade = normalize(mix(lift, axis, .35));
  c += blade * .105 * (b - .12 * step(.001, b));
  let body = pow(max(0., sin(PI * clamp(b, .02, .98))), .55);
  let radius = select(.0052 * (1. - .35 * f), .0172 * body, b > 0.);
  let wide = normalize(cross(blade, head.t + out * .01));
  let thick = cross(wide, blade);
  let q = 2. * PI * u;
  let n = normalize(wide * cos(q) + thick * sin(q) * 1.4);
  return PopPoint(head.p + size * (c + radius * (wide * cos(q) + thick * .62 * sin(q))), vec3f(f, b, h), n);
}

const POP_LATHE =
  array<vec2f, 18>(
    vec2f(.160, 0.),
    vec2f(.168, .05),
    vec2f(.245, .10),
    vec2f(.272, .18),
    vec2f(.238, .26),
    vec2f(.188, .34),
    vec2f(.205, .43),
    vec2f(.345, .52),
    vec2f(.575, .63),
    vec2f(.805, .81),
    vec2f(.955, 1.06),
    vec2f(1., 1.34),
    vec2f(.955, 1.63),
    vec2f(.815, 1.88),
    vec2f(.610, 2.07),
    vec2f(.450, 2.17),
    vec2f(.385, 2.235),
    vec2f(.360, 2.29),
  );

fn popLathe(v: f32) -> vec2f {
  var table = POP_LATHE;
  let x = clamp(v, 0., 1.) * 17.;
  let k = min(i32(floor(x)), 16);
  let f = x - f32(k);
  let a = table[max(k - 1, 0)];
  let b = table[k];
  let c = table[k + 1];
  let d = table[min(k + 2, 17)];
  return b + .5 * f * (c - a + f * (2. * a - 5. * b + 4. * c - d + f * (3. * (b - c) + d - a)));
}

fn popRadius(i: PoppyIn) -> f32 {
  return popKind(i.life.y, 4u).x * i.life.z * popSwell(i.life.x) * (.88 + .24 * hash(i.pose.w * 9.1));
}

fn popRing(a: f32, scale: f32, shift: f32) -> f32 {
  return noise(scale * vec2f(cos(a), sin(a)) + vec2f(shift, .37 * shift) + 31.);
}

// Pod in units of its own radius. The receptacle and neck are part of it.
fn popPodShape(i: PoppyIn, a: f32, v: f32) -> vec3f {
  let seed = i.pose.w;
  let dry = popDry(i.life.x);
  let tall = popKind(i.life.y, 4u).y * (.90 + .24 * hash(seed * 3.9));
  let prof = popLathe(v);
  let body = smoothstep(.38, .52, v) * (1. - smoothstep(.80, .92, v));
  let rays = popRays(seed);
  let rib = pow(.5 + .5 * cos(rays * a), 1.6);
  var r = prof.x;
  let lump = popRing(a, .9, seed * 70. + v * 2.2) - .5;
  let wrinkle = popRing(a, 7., seed * 50. + v * 4.) - .5;
  r *= 1. + body * (.030 * lump - mix(.012, -.030, dry) * rib + dry * (.045 * wrinkle - .035));
  let y = min(prof.y, .43) + max(0., prof.y - .43) * tall;
  return vec3f(cos(a) * r, y, sin(a) * r);
}

// Outline of the crown. Ripe rays part into rounded lobes.
fn popLobe(c: f32, ray: f32, seed: f32, st: f32) -> f32 {
  let rays = popRays(seed);
  let own = .06 * (hash(ray - rays * floor(ray / rays) + seed * 19.) - .5);
  let deep = mix(.16, .36, smoothstep(.52, .78, st));
  return 1. + own - deep * pow(1. - c, mix(1.5, 2.1, smoothstep(.52, .78, st)));
}

fn popCrown(i: PoppyIn, u: f32, v: f32) -> vec3f {
  let seed = i.pose.w;
  let st = i.life.x;
  let dry = popDry(st);
  let tall = popKind(i.life.y, 4u).y * (.90 + .24 * hash(seed * 3.9));
  let rays = popRays(seed);
  let a = 2. * PI * u;
  let c = abs(cos(.5 * rays * a));
  let top = v <= .66;
  let r = select(mix(1., .36, (v - .72) / .28), v / .66, top);
  let q = clamp(r, 0., 1.);
  let wide = popKind(i.life.y, 4u).z * mix(1.18, 1., popSwell(st)) * mix(1., 1.06, dry);
  let lobe = popLobe(c, floor(rays * u + .5), seed, st);
  let off = abs(fract(rays * u + .5) - .5) * 2. * PI / rays * q * wide;
  // Drapes over the young ovary, lies flat on a ripe pod, turns up as it dries.
  let bend = mix(mix(-.30, .06, smoothstep(.50, .70, st)), .17, dry);
  let ridge = exp(-pow(off / .045, 2.)) * smoothstep(.02, .12, q) * (1. - .5 * smoothstep(.92, 1., q));
  let fold = pow(1. - c, .9) * q * mix(.45, 1., popSwell(st));
  let tip = pow(c, 3.) * smoothstep(.78, 1., q) * smoothstep(.50, .72, st);
  var y = .43 + 1.90 * tall + bend * q * q + .05 * (1. - q);
  let droop = mix(.055, .105, hash(floor(rays * u) + seed * 83.)) * mix(1., 1.25, dry);
  let crust = .030 * (noise(vec2f(cos(a), sin(a)) * q * 13. + seed * 47.) - .5) * ridge;
  if (top) {
    y += .046 * ridge + crust - droop * fold + .040 * tip;
  } else {
    y += -.018 - droop * fold * (1. - .4 * (1. - q)) + .040 * tip;
  }
  return vec3f(cos(a) * wide * lobe * q, y, sin(a) * wide * lobe * q);
}

// A cut keeps to a meridian of the pod. Its milk gathers in beads that
// swell, let go and run, each with a round foot and a thinner trail. While
// it is fresh one heavy bead runs down from some of the cuts. Older sap has
// run further, up to POP_RUN cut lengths.
const POP_CUT_TOP = .772;
const POP_CUT_LOW = .560;
const POP_CUT_STEP = .205;
const POP_RUN = 1.5;

fn popCut(seed: f32, cut: f32, count: f32) -> vec4f {
  // azimuth, top, bottom, seed
  let h = hash(cut * 5.3 + seed * 61.);
  return
    vec4f(
      (cut - .5 * (count - 1.)) * POP_CUT_STEP + .045 * (h - .5),
      POP_CUT_TOP + .020 * (h - .5),
      POP_CUT_LOW - .030 * h,
      h,
    );
}

fn popFlow(age: f32, seed: f32, cut: f32, t: f32) -> vec2f {
  // half width, size of the nearest bead
  let milk = smoothstep(0., .20, age);
  let run = .6 * smoothstep(.10, .42, age);
  let dry = smoothstep(.45, 1., age);
  let old = smoothstep(.55, .85, age);
  let wob = noise(vec2f(t * 33. + cut * 71., seed * 91.));
  let rag = noise(vec2f(t * 13. + cut * 37., seed * 57.));
  var w = mix(.0052 + .0060 * wob, .0075 + .024 * wob * rag + .016 * smoothstep(.55, .85, rag), dry);
  // Fresh sap does not cover the whole cut.
  w *= (1. - smoothstep(.975, 1., t)) * mix(smoothstep(.22, .46, rag), 1., old);
  let heavy = hash(cut * 19.1 + seed * 43.);
  let runs = select(-1., 3. + floor(heavy * 11.9) % 4., heavy > .38);
  var lead = 0.;
  for (var b = 0; b < 7; b++) {
    let h = hash(f32(b) * 13.7 + cut * 41. + seed * 97.);
    let h2 = hash(f32(b) * 7.9 + cut * 23. + seed * 31.);
    let at = (f32(b) + .05 + .90 * h) / 7.;
    let h3 = hash(f32(b) * 17.3 + cut * 11. + seed * 71.);
    let drips = f32(b) == runs;
    let size = pow(h2, 2.4) * (.55 + .45 * h);
    let r =
      mix(select(mix(.008, .060, size), mix(.034, .056, h), drips), mix(.010, .066, size), old)
        * milk
        * mix(1., .60, dry);
    let creep = run * max(0., h2 - .30) * .34;
    let far = max(creep, step(.62, h2) * step(.55, h3) * (.35 + .75 * h3));
    let fall = mix(select(creep, smoothstep(.02, .30, age) * mix(.16, .72, h2), drips), far, old);
    let foot = min(at + fall, POP_RUN - .08);
    let d = (t - foot) * .86; // along the pod, in pod radii
    let bulb = sqrt(max(0., r * r - d * d * select(1., mix(.24, .42, old), d < 0.)));
    let down = (t - at) / max(.001, foot - at);
    let trail =
      select(0., r * mix(.34 * (.45 + .55 * down), .42 * (.55 + .45 * down), old), t > at - .02 && t < foot);
    let one = max(bulb, trail);
    if (one > w) {
      w = one;
      lead = r;
    }
  }
  return vec2f(w * smoothstep(0., .025, t), lead);
}

fn popMilk(i: PoppyIn, cut: f32, x: f32, t: f32) -> PopPoint {
  let line = popCut(i.pose.w, cut, i.state.z);
  let v = mix(line.y, line.z, t);
  let flow = popFlow(i.state.x, i.pose.w, cut, t);
  let dry = smoothstep(.45, 1., i.state.x);
  let a = line.x + .05 * (line.w - .5) * (t - .5);
  let base = popPodShape(i, a, v);
  let ring = max(.2, length(base.xz));
  let across = x * flow.x;
  let on = popPodShape(i, a + across / ring, v);
  let e = .01;
  let tu = popPodShape(i, a + e, v) - popPodShape(i, a - e, v);
  let tv = popPodShape(i, a, v + e) - popPodShape(i, a, v - e);
  var n = normalize(cross(tv, tu));
  if (dot(n, vec3f(base.x, 0., base.z)) < 0.) {
    n = -n;
  }
  let crust =
    dry * (.75 * (noise(vec2f(x * 2.4 + cut * 17., t * 46.)) - .45) + .6 * (noise(
      vec2f(x * 5. + cut * 7., t * 120.),
    ) - .5));
  let dome = sqrt(max(0., 1. - x * x));
  let sag = .22 * flow.x * (1. - dry) * dome * step(.012, flow.y);
  let high = flow.x * (dome * mix(1.02, .62, dry) + crust * dome) - .0015;
  return PopPoint(on + n * high - vec3f(0., sag, 0.), vec3f(x, t, flow.x), n);
}

// Free water on wax: nearly round, resting on a small foot.
fn popDrop(i: PoppyIn, element: u32, u: f32, v: f32) -> PopPoint {
  let seed = i.pose.w;
  let e = f32(element);
  let h = hash(e * 3.3 + seed * 17.);
  let h2 = hash(e * 7.7 + seed * 29.);
  let h3 = hash(e * 1.9 + seed * 41.);
  let big = pow(h2, 2.2);
  let r = mix(.020, .078, big);
  let slides = step(.62, h2);
  let clock = fract(h3 + g.eye.w * .05 * (.4 + h));
  let at = mix(mix(.46, .84, h3), mix(.84, .36, clock * clock), slides);
  let a = e * 2.39996 + h;
  let base = popPodShape(i, a, at);
  let e2 = .012;
  let tu = popPodShape(i, a + e2, at) - popPodShape(i, a - e2, at);
  let tv = popPodShape(i, a, at + e2) - popPodShape(i, a, at - e2);
  var n = normalize(cross(tv, tu));
  if (dot(n, vec3f(base.x, 0., base.z)) < 0.) {
    n = -n;
  }
  let down = normalize(vec3f(0., -1., 0.) + n * n.y + vec3f(1.e-4));
  let side = cross(n, down);
  let q = 2. * PI * u;
  let lat = mix(-.95, PI * .5, v);
  let d = side * cos(q) * cos(lat) + down * sin(q) * cos(lat) + n * sin(lat);
  let droop = 1. + .16 * max(0., dot(d, down)) * (1. - abs(sin(lat)));
  let c = base + n * r * .74;
  return PopPoint(c + d * r * droop, vec3f(dot(d, down), dot(d, n), r), d);
}

fn popValve(i: PoppyIn, element: u32, u: f32, v: f32) -> vec3f {
  let rays = popRays(i.pose.w);
  let e = f32(element);
  let a0 = (e + .5) * 2. * PI / rays;
  let a = a0 + (u - .5) * 2. * PI / rays * .74 * (1. - .72 * v);
  let base = popPodShape(i, a, .855);
  let out = vec3f(cos(a0), 0., sin(a0));
  let open = popVents(i.life.x);
  let bend = popArc(.20 * v, mix(1.9, .55, open), mix(1.9, -.75, open));
  return base + out * bend.x + vec3f(0., bend.y, 0.);
}

fn popLeaf(i: PoppyIn, gust: vec3f, element: u32, x: f32, t: f32) -> PopPoint {
  let seed = i.pose.w;
  let e = f32(element);
  let h = hash(e * 3.1 + seed * 13.);
  let h2 = hash(e * 5.9 + seed * 7.);
  let dry = popDry(i.life.x);
  let s = .02 + .46 * pow(e / 7., 1.25) + .03 * h;
  let stem = popStem(i, gust, s, 0.);
  let a = i.pose.z + e * 2.39996 + .5 * h;
  let out = vec3f(cos(a), 0., sin(a));
  let side = vec3f(-sin(a), 0., cos(a));
  let reach =
    mix(.27, .115, smoothstep(0., .62, s)) * (.55 + .75 * h2) * mix(1., i.life.z, .45) * mix(1., .72, dry);
  let up = mix(1.02, .42, h) + .25 * s;
  let arc = popArc(reach * t, up, up - mix(.95, 1.75, h2) * t - 1.3 * dry * t);
  let ang = up - mix(.95, 1.75, h2) * t - 1.3 * dry * t;
  let nor = vec3f(0., cos(ang), 0.) - out * sin(ang);
  let wide =
    reach
      * (.255 + .05 * h)
      * mix(1., .55, dry)
      * (.50
        + .62 * smoothstep(0., .10, t) * (1. - smoothstep(.10, .24, t)) * .6
        + .62 * sin(PI * pow(t, .72)) * (1. - .18 * t));
  let tip = pow(max(0., 1. - pow(t, 3.2)), .75);
  let w = wide * tip;
  let ax = abs(x);
  let wave =
    w * (.30 * ax * ax * sin(17. * t + h * 19. + sign(x) * 1.9) + .14
      * ax
      * ax
      * sin(31. * t - h * 7. + x * 2.));
  let fold = w * ax * mix(.34, .10, t) * (1. - .4 * ax);
  let hug = -.55 * w * x * x * (1. - smoothstep(0., .16, t));
  let flap = .006 * sin(g.eye.w * 2.3 + e + seed * 20.) * t * t * g.breeze.x;
  let p =
    stem.p
      + out * (arc.x + .006)
      + vec3f(0., arc.y, 0.)
      + side * x * w
      + nor * (wave + fold + flap)
      + out * hug;
  return PopPoint(p, vec3f(x, t, w / max(.001, wide)), nor);
}

fn popSepal(i: PoppyIn, head: PopStem, element: u32, u: f32, v: f32) -> PopPoint {
  let st = i.life.x;
  let sign = select(-1., 1., element == 0u);
  let length = .036 * i.life.z * popKind(i.life.y, 0u).w / .058 * mix(.55, 1., smoothstep(.02, .2, st));
  let split = smoothstep(.20, .29, st);
  let a = (u - .5) * PI;
  let r = .335 * pow(max(0., sin(PI * pow(v, .80))), .62) * (1. - .10 * v) + .012;
  let ridge =
    1.
      + .045 * pow(abs(cos(a)), 24.)
      + .035 * split * (noise(vec2f(v * 7. + i.pose.w * 40., f32(element) * 9. + sin(a) * 1.5)) - .5);
  let out = head.z * sign;
  let along = head.x;
  let q = out * (cos(a) * r * ridge) + along * (sin(a) * r) + head.t * (v * 1.0);
  // One half lets go before the other.
  let turn = split * select(.30, .78, element == 0u);
  let y = dot(q, head.t);
  let z = dot(q, out);
  let swung =
    q
      - head.t * y
      - out * z
      + head.t * (y * cos(turn) - z * sin(turn))
      + out * (z * cos(turn) + y * sin(turn));
  return
    PopPoint(head.p + length * swung, vec3f(sin(a), v, cos(a)), normalize(out * cos(a) + along * sin(a)));
}

fn popHair(i: PoppyIn, gust: vec3f, head: PopStem, element: u32, u: f32, v: f32, nod: f32) -> PopPoint {
  let seed = i.pose.w;
  let e = f32(element);
  let h = hash(e * 3.9 + seed * 23.);
  let h2 = hash(e * 7.3 + seed * 3.);
  let hairy = popKind(i.life.y, 3u).w;
  let s = mix(.30, .985, pow(h, .75));
  let stem = popStem(i, gust, s, nod);
  let a = e * 2.39996;
  var out = stem.x * cos(a) + stem.z * sin(a);
  var foot = stem.p + out * popStemRadius(i, s) * .9;
  var lean = stem.t * (.5 * h2 - .18);
  if (i.life.x < .30 && hairy > .5 && element % 4u != 0u) {
    let on = popSepal(i, head, element % 2u, .04 + .92 * fract(e * .618034), .05 + .90 * fract(e * .7548777));
    foot = on.p;
    out = on.n;
    lean = head.t * (.55 * h2);
  }
  let l = .0050 * i.life.z * (.50 + .8 * h2) * step(h2, hairy);
  let view = normalize(g.eye.xyz - foot);
  let d = normalize(out + lean);
  let wide = normalize(cross(d, view));
  return PopPoint(foot + d * l * v + wide * (u - .5) * .00040 * (1. - .8 * v), vec3f(u, v, h), out);
}

// Half a pixel at this point, in metres. A stem never gets thinner, or it
// would break into dots in the distance.
fn popPixel(p: vec3f) -> f32 {
  let q = scenePoint(p);
  let deep = g.vp[0][3] * q.x + g.vp[1][3] * q.y + g.vp[2][3] * q.z + g.vp[3][3];
  return abs(deep) / (length(vec3f(g.vp[0][1], g.vp[1][1], g.vp[2][1])) * g.screen.y);
}

fn popStemRadius(i: PoppyIn, s: f32) -> f32 {
  return i.life.z * popKind(i.life.y, 4u).x * mix(.27, .158, s) * mix(.72, 1., popSwell(i.life.x));
}

struct PopVertex {
  p: vec3f,
  n: vec3f,
  local: vec3f,
  uv: vec3f,
  more: vec4f,
  part: u32,
  show: bool,
}

fn popVertex(i: PoppyIn, thin: f32) -> PopVertex {
  let id = i.id;
  let part = id >> 29u;
  let element = (id >> 21u) & 255u;
  let u = f32((id >> 10u) & 2047u) / 2047.;
  let v = f32(id & 1023u) / 1023.;
  let st = i.life.x;
  let kind = i.life.y;
  let seed = i.pose.w;
  let nod = popNod(st, kind, seed);
  let gust = windSample(i.root.xyz, .95 * i.root.w * pop.sway, seed * 6.28).xyz;
  let head = popStem(i, gust, 1., nod);
  let open = popOpen(st, seed);
  let e = .004;
  var a: PopPoint;
  var b: PopPoint;
  var c: PopPoint;
  var show = true;
  var n = vec3f(0., 1., 0.);
  var uv = vec3f(u, v, 0.);
  var more = vec4f(f32(element), i.state.x, i.state.y * popKind(kind, 5u).w, i.state.z);
  let sun = vec3f(dot(g.sun.xyz, head.x), dot(g.sun.xyz, head.t), dot(g.sun.xyz, head.z));
  switch part {
    case 0u: {
      a = popPetal(i, head, element, u, v, open);
      let su = select(1., -1., u > .5);
      let sv = select(1., -1., v > .5);
      b = popPetal(i, head, element, u + .05 * su, v, open);
      c = popPetal(i, head, element, u, v + e * sv, open);
      n = normalize(cross((c.p - a.p) * sv, (b.p - a.p) * su) + vec3f(1.e-9));
      show = st > .19 && f32(element / 16u) < i.state.w;
      let size = popKind(kind, 0u).w * i.life.z * mix(1., .54, 1. - smoothstep(.22, .40, st));
      let q = (a.p - head.p) / size;
      uv = vec3f(dot(q, head.x), dot(q, head.t), dot(q, head.z));
      more = vec4f(f32(element), sun);
    }
    case 1u: {
      a = popStamen(i, head, element, u, v, open);
      n = a.n;
      show = st > .30 && st < .70 + .04 * hash(f32(element) + seed) && i.state.w < 9.;
    }
    case 2u: {
      let r = popRadius(i);
      let ang = 2. * PI * u;
      let q = popPodShape(i, ang, v);
      let tu = popPodShape(i, ang + .012, v) - popPodShape(i, ang - .012, v);
      let tv = popPodShape(i, ang, min(1., v + e)) - popPodShape(i, ang, max(0., v - e));
      let m = normalize(cross(tv, tu));
      let k = select(-1., 1., dot(m, vec3f(q.x, 0., q.z)) >= 0.);
      n = normalize(head.x * m.x + head.t * m.y + head.z * m.z) * k;
      a = PopPoint(head.p + r * (head.x * q.x + head.t * q.y + head.z * q.z), q, n);
      uv.z = sun.y;
      more.x = atan2(sun.z, sun.x);
      show = st > .27;
    }
    case 3u: {
      let r = popRadius(i);
      let q = popCrown(i, u, v);
      let q1 = popCrown(i, u + .0025, v);
      let q0 = popCrown(i, u - .0025, v);
      let vv = clamp(v, .02, .98);
      let r1 = popCrown(i, u, vv + .012);
      let r0 = popCrown(i, u, vv - .012);
      var m = normalize(cross(q1 - q0, r1 - r0) + vec3f(0., 1.e-9, 0.));
      if (v < .04) {
        m = vec3f(0., 1., 0.);
      }
      if (v <= .66 && m.y < 0.) {
        m = -m;
      }
      if (v > .66 && m.y > 0.) {
        m = -m;
      }
      n = normalize(head.x * m.x + head.t * m.y + head.z * m.z);
      a = PopPoint(head.p + r * (head.x * q.x + head.t * q.y + head.z * q.z), q, n);
      show = st > .27;
    }
    case 4u: {
      // Most rows go to the last few centimetres, where the stem hooks over.
      let bend = 1. - min(.45, .115 * i.life.z / i.root.w);
      let along = select(bend + (1. - bend) * (v - .4) / .6, bend * v / .4, v < .4);
      let s = popStem(i, gust, along, nod);
      let ang = 2. * PI * u;
      let out = s.x * cos(ang) + s.z * sin(ang);
      let r = popStemRadius(i, along);
      let least = thin * popPixel(s.p);
      a = PopPoint(s.p + out * max(r, least), vec3f(ang, along, 0.), out);
      // One pixel shows one side of the stem, so all of it takes the light of the side in view.
      n = normalize(mix(out, normalize(scenePoint(g.eye.xyz) - s.p), .85 * sat(1.6 * least / r - .4)));
    }
    case 5u: {
      // The low leaves stay, most of the others are missing.
      show = hash(f32(element) * 8.3 + seed * 31.) < mix(1., .30, f32(element) / 6.);
      a = popLeaf(i, gust, element, 2. * u - 1., v);
      let su = select(1., -1., u > .5);
      let sv = select(1., -1., v > .5);
      b = popLeaf(i, gust, element, 2. * u - 1. + .06 * su, v);
      c = popLeaf(i, gust, element, 2. * u - 1., v + .01 * sv);
      n = normalize(cross((c.p - a.p) * sv, (b.p - a.p) * su) + a.n * 1.e-6);
      if (dot(n, a.n) < 0.) {
        n = -n;
      }
    }
    case 6u: {
      a = popSepal(i, head, element, u, v);
      let sv = select(1., -1., v > .5);
      b = popSepal(i, head, element, u + .01, v);
      c = popSepal(i, head, element, u, v + .01 * sv);
      n = normalize(cross((c.p - a.p) * sv, b.p - a.p) + a.n * 1.e-10);
      if (dot(n, a.n) < 0.) {
        n = -n;
      }
      show = st < .30;
    }
    default: {
      let r = popRadius(i);
      if (element < 12u) {
        let x = 2. * u - 1.;
        let t = POP_RUN * v;
        a = popMilk(i, f32(element), x, t);
        let su = select(1., -1., u > .5);
        let sv = select(1., -1., v > .5);
        b = popMilk(i, f32(element), x + .08 * su, t);
        c = popMilk(i, f32(element), x, t + .006 * sv);
        var m = cross((c.p - a.p) * sv, (b.p - a.p) * su);
        if (dot(m, a.n) < 0.) {
          m = -m;
        }
        m = normalize(m + a.n * 1.e-6);
        n = normalize(head.x * m.x + head.t * m.y + head.z * m.z);
        let q = a.p;
        a.p = head.p + r * (head.x * q.x + head.t * q.y + head.z * q.z);
        show = st > .60 && f32(element) < i.state.z && i.state.x > 0.;
      } else if (element < 32u) {
        a = popDrop(i, element - 16u, u, v);
        n = normalize(head.x * a.n.x + head.t * a.n.y + head.z * a.n.z);
        let q = a.p;
        a.p = head.p + r * (head.x * q.x + head.t * q.y + head.z * q.z);
        show =
          st > .55 && hash(f32(element - 16u) * 3.3 + seed * 17.) < .8
            * popWet(i.root.xyz)
            * (1. - popDry(st));
      } else if (element < 48u) {
        let q = popValve(i, element - 32u, u, v);
        let q1 = popValve(i, element - 32u, u + .05, v);
        let q2 = popValve(i, element - 32u, u, v + .05);
        let m = normalize(cross(q2 - q, q1 - q) + vec3f(1.e-9, 0., 0.));
        n = normalize(head.x * m.x + head.t * m.y + head.z * m.z);
        a = PopPoint(head.p + r * (head.x * q.x + head.t * q.y + head.z * q.z), q, n);
        show = popVents(st) > 0. && f32(element - 32u) < popRays(seed);
      } else {
        a = popHair(i, gust, head, element - 64u, u, v, nod);
        n = a.n;
      }
    }
  }
  return PopVertex(a.p, n, a.local, uv, more, part, show);
}

@vertex
fn poppyVS(i: PoppyIn) -> Poppy {
  let v = popVertex(i, 1.5);
  let p = warp(v.p);
  var pos = clip(p);
  if (!v.show) {
    pos = vec4f(2., 2., 2., 1.);
  }
  return
    Poppy(
      pos,
      p,
      v.n,
      v.local,
      v.uv,
      vec4f(f32(v.part) + 8. * i.life.w, i.pose.w, i.life.y, i.life.x),
      v.more,
    );
}

@vertex
fn poppySun(i: PoppyIn) -> @builtin(position) vec4f {
  let v = popVertex(i, 0.);
  if (!v.show) {
    return vec4f(2., 2., 2., 1.);
  }
  return g.light * vec4f(warp(v.p), 1.);
}

// ---------------------------------------------------------------- shading

// Screen derivatives, taken once before the parts branch.
var<private> popPx: vec3f;
var<private> popPy: vec3f;
var<private> popLx: vec3f;
var<private> popLy: vec3f;
// Direct light left after this flower's own petals and crown; and the mesh level.
var<private> popVeil: vec3f;
var<private> popNear: f32;
// The most sun, and sky, that a leaf, stem or petal can throw back. Without
// it their edges sparkle.
var<private> popGlint: f32;
var<private> popSheen: f32;

struct PopSkin {
  paint: vec3f,
  trans: vec3f,
  n: vec3f,
  rough: f32,
  ao: f32,
  wrap: f32,
  gloss: f32,
}

fn popLit(p: vec3f, v: vec3f, k: PopSkin) -> vec3f {
  let n = k.n;
  let mu = sat(dot(n, v));
  let nl = dot(n, g.sun.xyz);
  let day = lightColor() * shadow(p + n * .004) * popVeil;
  let front = sat((nl + k.wrap) / (1. + k.wrap));
  let ambient = .33 + .67 * g.ambient.x;
  let hemi = skyTint() * (.29 + .15 * n.y) * ambient + vec3f(.150, .158, .124) * (.76 + .24 * n.y) * .8;
  let behind = skyTint() * (.24 - .10 * n.y) * ambient;
  let through = pow(sat(dot(-v, g.sun.xyz)), 2.5);
  var c = k.paint * (hemi + day * .31 * front);
  c += k.trans * (behind + day * (.30 * sat(-nl) + .13 * through));
  c += rig(p, n, v, k.paint, k.rough) + fireLight(p, n, v, k.paint, k.rough);
  let sky = environment(reflect(-v, n), k.rough);
  let shine =
    (min(sky * schlick(.028, mu), vec3f(popSheen)) * (.9 - .55 * k.rough) + day * min(
      ggx(n, v, k.rough, .030) * .57,
      popGlint,
    )) * k.gloss;
  return c * k.ao + shine * sqrt(k.ao);
}

// Three planar reads of the shared noise, weighted by the facing.
fn popGrain(q: vec3f, w: vec3f, f: f32) -> f32 {
  return dot(w, vec3f(noise(q.zy * f + 17.), noise(q.xz * f + 5.), noise(q.xy * f + 41.)));
}

fn popFade(px: f32, size: f32) -> f32 {
  return 1. - smoothstep(.35 * size, 1.1 * size, px);
}

fn popGreen(seed: f32) -> vec3f {
  return mix(vec3f(.118, .222, .062), vec3f(.190, .280, .080), hash(seed * 5.7));
}

const POP_WAX = vec3f(.455, .560, .585);

// Bloom is a thin scattering dust. More of it lies along a grazing view.
fn popBloom(green: vec3f, tau: f32, mu: f32) -> vec4f {
  let cover = 1. - exp(-tau * (.62 + .52 / (mu + .24)));
  return vec4f(mix(green, mix(POP_WAX, vec3f(.56, .66, .71), pow(1. - mu, 2.)), cover), cover);
}

// Small resting drops, drawn as caps on a jittered lattice.
fn popDew(q: vec2f, scale: f32, amount: f32, px: f32) -> vec4f {
  let f = q * scale;
  let cell = floor(f);
  let pick = textureSampleLevel(grain, linear, (cell + .5) / 512., 0.);
  let r = .13 + .27 * pick.z * pick.z;
  let d = (fract(f) - .30 - .40 * pick.xy) / r;
  let l = length(d);
  let edge = clamp(px * scale / r, .02, 2.);
  let keep = step(pick.w, amount) * (1. - smoothstep(.5, 1.4, edge));
  return vec4f(d, (1. - smoothstep(1. - edge, 1. + edge, l)) * keep, l);
}

// Follow a ray from inside the cup to the sun. Where it meets the opposite
// wall the light arrives tinted, with the hard edge of that petal.
fn popWall(q0: vec3f, sun: vec3f, o: f32, seed: f32, own: f32) -> vec2f {
  if (o < .35) {
    return vec2f(0.);
  }
  let a0 = mix(.35, .16, o);
  let a1 = mix(1.75, .80, o);
  let a2 = mix(2.75, .20, o);
  let m = .44;
  let r1 = m / (a1 - a0);
  let r2 = (1. - m) / (a2 - a1);
  let end1 = vec2f(r1 * (sin(a1) - sin(a0)), r1 * (cos(a0) - cos(a1)));
  var last = 0.;
  var sheets = 0.;
  var core = 0.;
  for (var j = 1; j <= 13; j++) {
    let q = q0 + sun * (.045 + .105 * f32(j));
    let rho = length(q.xz) - .085;
    var ang = 0.;
    var y = 0.;
    var s = 0.;
    if (rho < end1.x) {
      ang = asin(clamp(rho / r1 + sin(a0), -1., 1.));
      y = r1 * (cos(a0) - cos(ang));
      s = r1 * (ang - a0);
    } else {
      ang = asin(clamp(sin(a1) + (rho - end1.x) / r2, -1., 1.));
      y = end1.y + r2 * (cos(a1) - cos(ang));
      s = m + r2 * (ang - a1);
    }
    let f = q.y - .02 - y;
    if (j > 1 && f * last < 0. && s < 1.12) {
      let az = atan2(q.z, q.x);
      for (var k = 0u; k < 4u; k++) {
        if (f32(k) == own) {
          continue;
        }
        let layer = select(0., 1., k < 2u);
        let v = hash(seed * 71. + f32(k) * 3.7);
        let c = popPlace(k, seed, v);
        let d = atan2(sin(az - c), cos(az - c));
        let u = d / (mix(1.08, 1.20, layer) * (.34 + .66 * smoothstep(0., .42, s)));
        if (abs(u) < 1.) {
          sheets +=
            smoothstep(0., .10, 1. - abs(u)) * smoothstep(0., .08, popRim(u, v) * (.94 + .14 * v) - s);
        }
      }
    }
    last = f;
    // The pistil and its ring of threads.
    let d = (q - vec3f(0., .26, 0.)) * vec3f(1., .95, 1.);
    core = max(core, 1. - smoothstep(.11, .17, length(d)));
    let ring = (q - vec3f(0., .25, 0.)) * vec3f(1., 1.5, 1.);
    core =
      max(
        core,
        (1. - smoothstep(.20, .33, length(ring))) * (.25 + .6 * step(
          .55,
          noise(vec2f(atan2(q.z, q.x) * 31., seed * 70.)),
        )),
      );
  }
  return vec2f(min(sheets, 2.), core);
}

fn popPetalSkin(v: Poppy, view: vec3f, geo: vec3f) -> PopSkin {
  let kind = v.info.z;
  let seed = v.info.y;
  let look = vec4f(popOwn(popKind(kind, 0u).rgb, seed), 1.);
  let inner = vec4f(popOwn(popKind(kind, 1u).rgb, seed), popKind(kind, 1u).w);
  let blot = popKind(kind, 2u);
  let u = v.local.x;
  let s = v.local.y;
  let k = floor(v.more.x / 16.);
  let id = hash(seed * 71. + k * 3.7);
  let half = select(1.08, 1.20, k < 2.);
  let lane = u * half * (.34 + .66 * smoothstep(0., .42, s)) + id * 37.;
  let across =
    max(1.e-5, length(vec2f(popLx.x, popLy.x)) * half * (.34 + .66 * smoothstep(0., .42, s)) * g.sampling.x);
  // Pleats run from the claw to the rim and fan out with it.
  let coarse = noise(vec2f(lane * 17., s * 1.7 + id * 9.));
  let mid = noise(vec2f(lane * 46., s * 2.6 + id * 21.));
  let fine = noise(vec2f(lane * 128., s * 4.2 + id * 5.));
  let c1 = popFade(across, .050);
  let c2 = popFade(across, .0190);
  let c3 = popFade(across, .0070);
  let e1 = noise(vec2f(lane * 17. + .5, s * 1.7 + id * 9.)) - coarse;
  let e2 = noise(vec2f(lane * 46. + .5, s * 2.6 + id * 21.)) - mid;
  let e3 = noise(vec2f(lane * 128. + .5, s * 4.2 + id * 5.)) - fine;
  let slope = (1.05 * e1 * c1 + 1.15 * e2 * c2 + .80 * e3 * c3) * (.55 + .75 * pop.crumple);
  let crease = noise(vec2f(lane * 7. + s * 5., s * 13. - lane * 3.));
  let crease2 = noise(vec2f(lane * 7. + s * 5. + .5, s * 13. - lane * 3.));
  let side = normalize(popPx * popLy.y - popPy * popLx.y + vec3f(1.e-9));
  let up = cross(geo, side);
  var n = normalize(geo + side * slope * 1.7 + up * (crease2 - crease) * 1.1 * pop.crumple);
  n = select(-n, n, dot(n, view) >= 0.);
  let vein = smoothstep(.60, .86, mix(.55, mid, c2)) * .55 + smoothstep(.62, .9, mix(.5, coarse, c1)) * .45;
  let thin = .5 + .5 * mix(.5, fine, c3);
  // The dark patch frays outward along the pleats.
  let stain = length(vec2f(u * 1.30, (s - .20) / .235 * mix(1., .62, blot.w)));
  let fray = .52 * (mix(.5, mid, c2) - .5) + .40 * (coarse - .5);
  let mark = inner.w * (1. - smoothstep(.70, 1.06, stain + fray));
  let halo = exp(-pow((stain - 1.12) * 2.8, 2.));
  let rim = smoothstep(.55, 1., s);
  var paint = mix(inner.rgb, look.rgb, smoothstep(.14, .72, s + .12 * (coarse - .5)));
  paint *= .90 + .22 * (coarse - .5) + .10 * (mid - .5) * c2 - .07 * vein * (1. - rim * .4);
  paint = mix(paint, mix(paint, vec3f(.93, .90, .92), .55), inner.w * halo * .6);
  paint = mix(paint, blot.rgb * (.75 + .5 * thin), mark);
  // Light through one sheet is filtered once, through two sheets twice.
  let sheet = max(vec3f(.0), paint);
  let once = pow(sheet, vec3f(1.22)) * 1.18;
  let twice = pow(sheet, vec3f(2.15)) * .72;
  let trans =
    mix(once, twice, v.local.z) * (1. - .88 * mark) * (1. - .22 * vein) * (.82 + .30 * thin) * pop.glow;
  if (popNear > 1.5 && k < 4.) {
    let wall = popWall(v.uv, normalize(v.more.yzw), popOpen(v.info.w, seed), seed, k);
    let film = pow(max(vec3f(.01), mix(inner.rgb, look.rgb, .75)), vec3f(1.35)) * .80;
    popVeil = pow(film, vec3f(wall.x)) * (1. - .86 * wall.y);
  }
  var ao = mix(.42, 1., smoothstep(.02, .52, s)) * mix(1., .90, v.local.z);
  // A crowded flower is dark between its layers and light only at the rims.
  if (k > 3.) {
    ao *= mix(.30, 1., smoothstep(.34, .98, s)) * (.74 + .40 * id);
  }
  let satin = pop.satin * (.35 + 1.2 * exp(-pow((s - .22) * 3.6, 2.)));
  return PopSkin(paint, trans, n, mix(.47, .40, mark), ao, .30, .32 + satin);
}

// Satin: light catches along the pleats, never as a round spot.
fn popSatin(v: Poppy, view: vec3f, n: vec3f) -> vec3f {
  let s = v.local.y;
  let along = normalize(popPx * popLy.x - popPy * popLx.x + vec3f(1.e-9));
  let h = normalize(view + g.sun.xyz);
  let t = dot(along, h);
  let lobe = pow(sqrt(max(0., 1. - t * t)), 38.) * sat(dot(n, g.sun.xyz) * 1.6);
  let base = exp(-pow((s - .24) * 3.0, 2.));
  return lightColor() * popVeil * shadow(v.p + n * .004) * lobe * (.010 + .050 * base) * pop.satin;
}

// The crown throws a scalloped shade on the shoulders below it.
fn popEave(q: vec3f, az: f32, sy: f32, seed: f32, st: f32, kind: f32) -> f32 {
  let tall = popKind(kind, 4u).y * (.90 + .24 * hash(seed * 3.9));
  let lift = .43 + 1.90 * tall - q.y;
  if (sy <= .02 || lift <= 0.) {
    return 0.;
  }
  let run = sqrt(max(0., 1. - sy * sy)) / sy * lift;
  let hit = q.xz + run * vec2f(cos(az), sin(az));
  let rays = popRays(seed);
  let a = atan2(hit.y, hit.x);
  let wide = popKind(kind, 4u).z * mix(1.18, 1., popSwell(st));
  let edge = wide * popLobe(abs(cos(.5 * rays * a)), floor(rays * a / (2. * PI) + .5), seed, st);
  let soft = .02 + .05 * lift;
  return 1. - smoothstep(edge - soft, edge + soft, length(hit));
}

fn popPodSkin(v: Poppy, view: vec3f, geo: vec3f) -> PopSkin {
  let seed = v.info.y;
  let st = v.info.w;
  let dry = popDry(st);
  let q = v.local;
  let h = v.uv.y;
  let px = max(1.e-5, max(length(popLx), length(popLy)) * g.sampling.x);
  let a = atan2(q.z, q.x);
  let rays = popRays(seed);
  let body = smoothstep(.34, .46, h);
  let vents = popVents(st);
  if (vents > 0. && h > .862 && h < .965) {
    let gap = abs(sin(.5 * rays * a));
    if (gap > mix(1.05, .42, vents) + .25 * pow(abs(h - .914) / .050, 4.)) {
      discard;
    }
  }
  var w = pow(abs(normalize(vec3f(q.x, (q.y - 1.4) * .8, q.z))), vec3f(4.));
  w /= w.x + w.y + w.z;
  let id = seed * 61.;
  let qq = q + vec3f(id, id * .37, id * .71);
  let big = popGrain(qq, w, 2.3);
  let patchy = popGrain(qq, w, 7.);
  let mid = popGrain(qq, w, 23.);
  let fine = mix(.5, popGrain(qq, w, 86.), popFade(px, .014));
  let dust = mix(.5, popGrain(qq, w, 260.), popFade(px, .0046));
  let streak = noise(vec2f(a * 21. + id, q.y * 2.1));
  let rib = pow(.5 + .5 * cos(rays * a), 12.);
  let mu = sat(dot(geo, view));
  popVeil *= 1. - .90 * popEave(q, v.more.x, v.uv.z, seed, st, v.info.z);
  var green = popGreen(seed) * (.80 + .34 * big + .18 * (patchy - .5));
  green = mix(green, vec3f(.34, .41, .15), .40 * rib * body);
  let cream = mix(vec3f(.43, .45, .17), vec3f(.29, .37, .13), patchy);
  green = mix(cream, green, smoothstep(.29, .40, h));
  let scar =
    smoothstep(.030, .055, h) * (1. - smoothstep(.085, .115, h)) * smoothstep(.30, .62, mid + .3 * fine);
  green = mix(green, vec3f(.115, .070, .028), .75 * scar);
  // Leaves and neighbours rub patches of the wax away.
  let rub = smoothstep(.55, .745, .58 * patchy + .42 * mid + .10 * streak) * .51;
  let scratch =
    smoothstep(.80, .90, noise(vec2f(q.y * 31. + a * 3. + id, a * 5. + q.y * 2.))) * popFade(px, .03);
  let shoulder = .80 + .36 * smoothstep(1.1, 2.1, q.y);
  let flake = smoothstep(.36, .64, .42 * mid + .22 * patchy + .36 * fine);
  var tau =
    v.more.z * pop.wax * (.42 + .82 * flake + .62 * big) * shoulder * (1. - .90 * rub) * (1. - .16 * scratch);
  tau *= 1. - .25 * rub * fine;
  tau *= mix(.26, 1., body) * (.80 + .40 * fine);
  let bloom = popBloom(green, 1.18 * tau, mu);
  var paint = bloom.rgb * (.93 + .14 * fine + .16 * (dust - .5) * bloom.a);
  // Corky specks that every ripe pod collects.
  let cell = vec2f(a * 4.2 + seed * 9., q.y * 4.);
  let pick = textureSampleLevel(grain, linear, (floor(cell) + .5) / 512., 0.);
  let sd = length((fract(cell) - .25 - .5 * pick.xy) * vec2f(1., 1.2));
  let speck = (1. - smoothstep(.02, .055 + .05 * pick.z, sd)) * step(.60, pick.w) * body * popFade(px, .05);
  paint = mix(paint, vec3f(.135, .085, .030), .80 * speck);
  var rough = mix(.33, .60, bloom.a);
  var gloss = mix(.95, .62, bloom.a) * mix(.45, 1., body);
  var ao = mix(1., .62, smoothstep(.93, 1., h));
  // Under the crown the pod is always in shade.
  ao *= mix(1., .72, smoothstep(1.86, 2.28, q.y));
  // Slits, and the stain that spreads from milk as it dries.
  let cuts = v.more.w;
  let age = v.more.y;
  if (cuts > 0. && st > .60 && h > .42 && h < .80) {
    let near = clamp(round(a / POP_CUT_STEP + .5 * (cuts - 1.)), 0., cuts - 1.);
    let line = popCut(seed, near, cuts);
    let t = (line.y - h) / (line.y - line.z);
    let ring = length(q.xz);
    let mid1 = line.x + .05 * (line.w - .5) * (t - .5);
    let d = abs(a - mid1) * ring;
    let within = smoothstep(-.03, .03, t) * (1. - smoothstep(.98, 1.04, t));
    let slit = (1. - smoothstep(.003, .009 + px, d)) * within;
    paint = mix(paint, vec3f(.070, .105, .030), .85 * slit);
    let old = smoothstep(.45, 1., age);
    let wet =
      (1. - smoothstep(.02, .075 + .05 * mid, d + .05 * (streak - .5))) * within * smoothstep(.0, .15, age);
    paint = mix(paint, mix(green * .82, vec3f(.155, .105, .030), old), wet * mix(.40, .72, old));
    rough = mix(rough, .27, .6 * wet);
    ao *= 1. - .25 * slit;
    // The beads stand proud, so they darken and shade the wax beside them.
    if (popNear > .5 && age > 0.) {
      let sunSide = sin(v.more.x - a) * sqrt(max(0., 1. - v.uv.z * v.uv.z));
      let up = v.uv.z;
      let bead = popFlow(age, seed, near, clamp(t - .35 * up * .06, 0., POP_RUN)).x;
      let shift = (a - mid1) * ring + sunSide * bead * 1.15;
      let fall = 1. - smoothstep(bead * .75, bead * 1.25 + .004, abs(shift));
      ao *= 1. - .42 * (1. - smoothstep(bead * .9, bead * 2.3 + .004, d)) * step(.001, bead);
      popVeil *= 1. - .80 * fall * step(.001, bead);
    }
  }
  if (dry > 0.) {
    let straw =
      mix(vec3f(.46, .335, .205), vec3f(.335, .262, .215), smoothstep(.32, .70, big + .35 * (streak - .5)));
    var husk = straw * (.62 + .52 * patchy + .34 * fine) * (1. - .26 * rib);
    let lilac = vec3f(.44, .405, .425);
    husk = mix(husk, lilac, sat(.62 * tau) * (.30 + .55 * mid));
    husk *= 1. - .55 * smoothstep(.60, .74, .55 * mid + .45 * streak) * .7;
    husk = mix(husk, vec3f(.105, .068, .040), .75 * speck);
    husk = mix(husk, vec3f(.52, .37, .215), 1. - smoothstep(.34, .44, h));
    paint = mix(paint, husk, dry);
    rough = mix(rough, .74, dry);
    gloss = mix(gloss, .38, dry);
  }
  let bump = (fine - .5) * .10 + (dust - .5) * .07 + dry * (mid - .5) * .34;
  let side = normalize(cross(vec3f(0., 1., 0.), geo) + vec3f(1.e-5));
  var n = normalize(geo + side * bump + cross(geo, side) * (patchy - .5) * (.05 + .22 * dry));
  // Fine dew that never grows into a drop.
  let dew = popWet(v.p) * (1. - dry);
  if (dew > 0.) {
    let r = length(q.xz);
    let chart = vec2f(a * r, q.y);
    let fine1 = popDew(chart + seed * 3., 20., dew * .80, px);
    let fine2 = popDew(chart + seed * 7., 47., dew * .95, px);
    let bead = select(fine2, fine1, fine1.z > fine2.z);
    let m = bead.z * body;
    let cap =
      normalize(geo * sqrt(max(.05, 1. - dot(bead.xy, bead.xy))) - side * bead.x + cross(geo, side) * bead.y);
    let glow = vec2f(sin(v.more.x - a) * sqrt(max(0., 1. - v.uv.z * v.uv.z)), v.uv.z);
    n = normalize(mix(n, cap, m * .9));
    paint = mix(paint, paint * .78, m * smoothstep(-.2, .8, dot(bead.xy, glow)));
    paint += m * vec3f(.42, .47, .44) * smoothstep(.10, .95, -dot(bead.xy, glow));
    rough = mix(rough, .09, m);
    gloss = mix(gloss, 1.5, m);
  }
  let flesh = mix(paint * vec3f(.12, .15, .045), vec3f(0.), dry);
  return PopSkin(paint, flesh, n, rough, ao, mix(.22, .10, dry), gloss);
}

fn popCrownSkin(v: Poppy, view: vec3f, geo: vec3f) -> PopSkin {
  let seed = v.info.y;
  let st = v.info.w;
  let dry = popDry(st);
  let rays = popRays(seed);
  let a = 2. * PI * v.uv.x;
  let c = abs(cos(.5 * rays * a));
  let top = v.uv.y <= .67;
  let r = select(1., v.uv.y / .66, top);
  let px = max(1.e-5, max(length(popLx), length(popLy)) * g.sampling.x);
  let grit = mix(.5, noise(v.local.xz * 70. + seed * 90.), popFade(px, .020));
  let soft = noise(v.local.xz * 9. + seed * 50.);
  let ripe = smoothstep(.56, .76, st);
  // Raised velvety ridges on a pale scalloped disc.
  let off = abs(fract(rays * v.uv.x + .5) - .5) * 2. * PI / rays * r * .82 + .018 * (grit - .5);
  let ridge =
    (1. - smoothstep(.034, .052 + px, off)) * smoothstep(.0, .05, r) * (1. - smoothstep(.95, .99, r));
  let gutter = 1. - smoothstep(.0, .42, c);
  let disc = mix(vec3f(.40, .47, .12), mix(vec3f(.215, .300, .105), vec3f(.300, .300, .130), soft), ripe);
  let velvet = mix(vec3f(.72, .70, .24), mix(vec3f(.245, .115, .045), vec3f(.10, .052, .040), grit), ripe);
  let edge = smoothstep(.80, .985, r);
  var paint = mix(disc, vec3f(.56, .55, .34), .35 * edge) * (.80 + .30 * soft);
  // Margins cork over first, then the tips.
  let cork =
    smoothstep(.955, .99, r + .03 * (grit - .5)) + .8
      * smoothstep(.72, 1., r)
      * (1. - smoothstep(.10, .24, c));
  paint = mix(paint, mix(vec3f(.40, .215, .075), vec3f(.20, .085, .032), grit), ripe * .85 * sat(cork));
  if (top) {
    paint =
      mix(
        paint,
        velvet * (.50 + .9 * grit),
        ridge * smoothstep(.10, .34, grit + .25 * soft + .2 * (1. - dry)),
      );
  } else {
    paint = mix(vec3f(.235, .320, .155), vec3f(.330, .365, .190), soft);
    paint = popBloom(paint, .55 * v.more.z * pop.wax * (1. - .6 * edge), sat(abs(dot(geo, view)))).rgb;
    paint = mix(paint, vec3f(.27, .125, .045), ripe * .8 * smoothstep(.955, .99, r));
  }
  let husk = mix(vec3f(.52, .335, .14), vec3f(.36, .20, .085), soft) * (.66 + .62 * grit);
  paint = mix(paint, mix(husk, husk * .62, ridge), dry);
  let n = normalize(geo + .34 * vec3f(grit - .5, 0., soft - .5) * (.25 + ridge));
  let crease = 1. - .46 * gutter * smoothstep(.1, .5, r);
  return
    PopSkin(
      paint,
      paint * vec3f(.24, .27, .13) * (1. - dry),
      n,
      mix(.50, .72, max(ridge, dry)),
      select(.62, crease * mix(.75, 1., r), top),
      .25,
      mix(.8, .3, max(ridge, dry)),
    );
}

fn popLeafSkin(v: Poppy, view: vec3f, geo: vec3f) -> PopSkin {
  let seed = v.info.y + v.more.x * .137;
  let dry = popDry(v.info.w);
  let x = v.local.x;
  let t = v.local.y;
  let ax = abs(x);
  // Coarse teeth lean toward the tip, with smaller ones between them.
  let wob = noise(vec2f(t * 5. + seed * 70., sign(x) * 3.));
  let f1 = fract(t * 8.5 + .8 * wob + .21 * sign(x));
  let f2 = fract(t * 23. + 1.7 * wob);
  let tooth = .27 * (1. - pow(f1, .72)) + .10 * (1. - f2) * (1. - t * .4);
  if (ax > 1.02 - tooth * smoothstep(.02, .12, t)) {
    discard;
  }
  let g1 = max(1.e-5, length(vec2f(popLx.y, popLy.y)) * g.sampling.x);
  let g2 = max(1.e-5, length(vec2f(popLx.x, popLy.x)) * g.sampling.x);
  let nerve = 1. - smoothstep(.016 + .030 * (1. - t), .045 + .050 * (1. - t) + g2, ax);
  let lane = t * 7.5 - ax * 1.25 + .35 * (wob - .5);
  let gap = abs(fract(lane) - .5);
  let limb = (1. - smoothstep(.030, .085 + g1 * 7., .5 - gap)) * (1. - .5 * ax) * popFade(g1, .06);
  let net = mix(.5, noise(vec2f(x * 21. + seed * 40., t * 62.)), popFade(max(g1, .34 * g2), .016));
  let blot = noise(vec2f(x * 3. + seed * 90., t * 7.));
  // Plants differ in green, and the lowest leaves yellow first.
  let own = hash(v.info.y * 19.7);
  var green =
    mix(vec3f(.060, .148, .052), vec3f(.118, .215, .082), blot)
      * (.78 + .40 * net)
      * mix(vec3f(.70, .80, .78), vec3f(1.28, 1.12, .72), own);
  green =
    mix(
      green,
      vec3f(.30, .27, .06),
      .65 * smoothstep(.62, .95, hash(seed * 5.3)) * (1. - smoothstep(0., 2.5, v.more.x)),
    );
  green = mix(green, vec3f(.36, .43, .25), .80 * nerve + .42 * limb);
  let mu = sat(abs(dot(geo, view)));
  let tau = v.more.z * pop.wax * (.18 + .62 * blot) * (.72 + .5 * net) * mix(1.05, .35, own);
  var paint = popBloom(green, .40 * tau, mu).rgb * vec3f(.60, .72, .63);
  let brown = vec3f(.27, .185, .085) * (.55 + .8 * net);
  let old =
    sat(
      dry * 1.4 + smoothstep(.62, .95, st_edge(ax, t) * .55 + blot * .55)
        * smoothstep(.55, .8, v.info.w)
        * .8,
    );
  paint = mix(paint, brown, old);
  var n =
    normalize(
      geo + normalize(cross(geo, vec3f(0., 1., .1))) * (.55 * (net - .5) + .9
        * limb
        * sign(fract(lane) - .5)
        * .25),
    );
  n = select(-n, n, dot(n, view) >= 0.);
  return
    PopSkin(
      paint,
      paint * vec3f(.95, 1.05, .38) * (1. - .6 * nerve) * (1. - .5 * old),
      n,
      .54,
      mix(.50, 1., smoothstep(.0, .45, t)),
      .15,
      .55 * (1. - old),
    );
}

fn st_edge(ax: f32, t: f32) -> f32 {
  return max(ax, smoothstep(.7, 1., t));
}

fn popStemSkin(v: Poppy, view: vec3f, geo: vec3f) -> PopSkin {
  let seed = v.info.y;
  let dry = popDry(v.info.w);
  let s = v.local.y;
  let a = v.local.x;
  let grit =
    mix(.5, noise(vec2f(a * 3. + seed * 40., s * 160.)), popFade(max(length(popPx), length(popPy)), .004));
  let long = .5 + .45 * (noise(vec2f(a * 7. + seed * 90., s * 9.)) - .5);
  let green = mix(vec3f(.115, .215, .072), vec3f(.185, .285, .105), long) * (.85 + .3 * grit);
  let mu = sat(dot(geo, view));
  let tau = v.more.z * pop.wax * (.45 + .8 * long) * (.7 + .6 * grit);
  var paint = popBloom(green, .50 * tau, mu).rgb;
  let straw = mix(vec3f(.47, .335, .175), vec3f(.31, .205, .105), long) * (.75 + .5 * grit);
  paint = mix(paint, straw, dry);
  let ao = mix(.42, 1., smoothstep(.02, .48, s));
  return
    PopSkin(
      paint,
      paint * vec3f(.35, .4, .12) * (1. - dry),
      geo,
      mix(.46, .70, dry),
      ao,
      .28,
      mix(.7, .35, dry),
    );
}

fn popMilkSkin(v: Poppy, view: vec3f, geo: vec3f) -> PopSkin {
  let age = v.more.y;
  let x = v.local.x;
  let t = v.local.y;
  let w = v.local.z;
  let grit = noise(vec2f(x * 5. + v.more.x * 31., t * 150.));
  let slow = noise(vec2f(v.more.x * 13., t * 21.));
  // Thin smears set first. The round feet stay pale for longest.
  let aged =
    sat(
      (age - .42) * 2.1
        + .45 * (.030 - w) / .030 * smoothstep(.40, .60, age)
        + .24 * (slow - .5) * smoothstep(.4, .6, age),
    );
  let cream = vec3f(.790, .725, .610);
  let tan = vec3f(.560, .330, .155);
  let dark = vec3f(.070, .026, .014);
  var paint = mix(cream, tan, smoothstep(.0, .42, aged));
  paint = mix(paint, dark * (.6 + 1.1 * grit), smoothstep(.34, .92, aged));
  let foot = smoothstep(.62, 1., abs(x));
  let n = normalize(geo + vec3f(grit - .5, slow - .5, .5 - grit) * .45 * smoothstep(.3, .9, aged));
  return
    PopSkin(
      paint,
      cream * vec3f(.42, .36, .27) * (1. - smoothstep(0., .5, aged)),
      n,
      mix(.17, .42 - .20 * grit, aged),
      1. - .36 * foot,
      mix(.60, .10, aged),
      mix(1.25, 1.5, aged),
    );
}

// A clear drop shows the scene upside down, a bright foot and a hard glint.
fn popWater(v: Poppy, view: vec3f, geo: vec3f) -> vec3f {
  let mu = sat(dot(geo, view));
  let bent = refract(-view, geo, .751);
  let skin = mix(popGreen(v.info.y), POP_WAX, .40);
  let day = lightColor() * shadow(v.p + geo * .004);
  // Light gathers on the far side; the near side stays dark.
  let away = sat(.5 - .62 * dot(geo, g.sun.xyz));
  let focus = pow(away, 3.) * 1.5;
  let under = skin * (skyTint() * .30 + day * (.05 + .26 * focus));
  // Air under a drop on wax turns its foot to silver.
  let silver = smoothstep(.55, .12, mu) * smoothstep(.15, -.5, v.local.y);
  let through = environment(normalize(bent + vec3f(0., -.25, 0.)), .10) * .42;
  let inside = mix(under, through, .08 + .42 * silver);
  let edge = mix(.30, 1., smoothstep(.02, .42, mu));
  let sky = environment(reflect(-view, geo), .03);
  let glint = day * ggx(geo, view, .12, .030) * .9;
  return inside * edge + sky * schlick(.022, mu) * .95 + min(glint, vec3f(16.));
}

@fragment
fn poppyFS(v: Poppy) -> ZonePixel {
  popPx = dpdx(v.p);
  popPy = dpdy(v.p);
  popLx = dpdx(v.local);
  popLy = dpdy(v.local);
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let part = u32(v.info.x + .5) & 7u;
  popNear = f32(u32(v.info.x + .5) >> 3u);
  popVeil = vec3f(1.);
  popGlint = select(select(20., .15, part == POP_STEM || part == POP_LEAF), .05, part == POP_PETAL);
  popSheen = select(20., .15, popGlint < 1. && popNear < 2.5);
  let raw = normalize(v.normal);
  let geo = select(-raw, raw, dot(raw, view) >= 0.);
  var skin: PopSkin;
  var extra = vec3f(0.);
  switch part {
    case 0u: {
      skin = popPetalSkin(v, view, geo);
      extra = popSatin(v, view, skin.n);
    }
    case 1u: {
      let kind = v.info.z;
      let tint = popKind(kind, 3u).rgb;
      let thread = popKind(kind, 5u).rgb;
      let b = v.local.y;
      let powder = noise(vec2f(v.uv.x * 9. + v.more.x * 7., v.uv.y * 60.));
      let paint =
        select(
          thread * (.72 + .35 * v.local.x),
          tint * (.70 + .55 * powder) * (.84 + .3 * v.local.z),
          b > 0.,
        );
      skin = PopSkin(paint, paint * .55, geo, .62, mix(.40, 1., smoothstep(.0, .75, v.uv.y)), .35, .4);
    }
    case 2u: {
      skin = popPodSkin(v, view, geo);
    }
    case 3u: {
      skin = popCrownSkin(v, view, geo);
    }
    case 4u: {
      skin = popStemSkin(v, view, geo);
    }
    case 5u: {
      skin = popLeafSkin(v, view, geo);
    }
    case 6u: {
      let grit = noise(vec2f(v.local.x * 13. + v.info.y * 50., v.local.y * 21.));
      let long = noise(vec2f(v.local.x * 9. + v.info.y * 70., v.local.y * 2.4));
      let green = mix(vec3f(.120, .205, .058), vec3f(.200, .300, .092), .5 * grit + .5 * long);
      let bloom =
        popBloom(green, .42 * v.more.z * pop.wax * (.4 + .6 * grit + .5 * long), sat(dot(geo, view)));
      // A thin pale margin, and a smooth pale lining with no wax on it.
      let margin = smoothstep(.975, .998, abs(v.local.x));
      let lining = vec3f(.300, .385, .165) * (.75 + .35 * long);
      let within = dot(raw, view) < 0.;
      let paint = mix(select(bloom.rgb, lining, within), vec3f(.36, .42, .18), .5 * margin);
      skin =
        PopSkin(
          paint,
          paint * vec3f(.6, .7, .2),
          geo,
          .46,
          mix(.70, 1., v.local.y) * select(1., .72, within),
          .3,
          select(.7, .35, within),
        );
    }
    default: {
      if (v.more.x < 12.) {
        skin = popMilkSkin(v, view, geo);
      } else if (v.more.x < 32.) {
        let water = popWater(v, view, geo);
        return
          gradeSample(
            vec4f(atmospheric(v.p, gradeTarget(water, g.plantGrade)), 115.),
            Z_PLANTS,
            v.p.y,
            1.,
            0.,
            v.pos.xy,
          );
      } else if (v.more.x < 48.) {
        let paint = vec3f(.50, .35, .185) * (.6 + .6 * noise(v.local.xz * 40.));
        skin = PopSkin(paint, paint * .3, geo, .72, .9, .2, .35);
      } else {
        skin = PopSkin(vec3f(.36, .41, .26), vec3f(.34, .36, .22), geo, .5, 1., .5, .35);
      }
    }
  }
  let lit = popLit(v.p, view, skin) + extra;
  return
    gradeSample(
      vec4f(atmospheric(v.p, gradeTarget(lit, g.plantGrade)), 115.),
      Z_PLANTS,
      v.p.y,
      1.,
      0.,
      v.pos.xy,
    );
}
