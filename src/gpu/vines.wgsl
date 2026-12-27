// The vines on the banks and their flowers (vine-forms.ts, branch-mesh.ts).
// Each piece bends one shared shape: wood along a curve, a leaf on its stalk,
// a flower on its stem. Only scenes with vines compile this.
struct VineLook {
  crown: vec4f,
} // how many leaves stand above the roots

@group(1) @binding(0) var<uniform> vn: VineLook;

struct VineIn {
  @location(0) form: vec4f,
  @location(1) more: vec2f, // how far out on the part, and which part
  @location(2) a: vec4f, // foot, then its size
  @location(3) b: vec4f, // other end or stalk
  @location(4) axes: vec4f,
  @location(5) look: vec4f,
  @location(6) bend: vec4f,
  @location(7) code: u32,
}

struct Vine {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) t: vec3f,
  @location(3) uv: vec4f,
  @location(4) @interpolate(flat) id: vec4f, // part, youth or age, dice, wetness
  @location(5) more: vec4f, // depth in the leaves, speed, wear, whether it is a strand
}

const VN_BLADE = 0.;
const VN_STALK = 1.;
const VN_PETAL = 2.;
const VN_THROAT = 3.;
const VN_BRACT = 4.;
const VN_WOOD = 5.;

// How far the plant has grown past this place, in joints. A side shoot also
// waits for water. The sensor in branches.ts reads the same two limits.
fn vinePhase(code: u32, foot: vec3f, wood: bool) -> f32 {
  if ((code >> 31u) != 0u) {
    return strandPhase(code, foot, wood);
  }
  let site = (code >> 14u) & 127u;
  let pair = g.shoots[site >> 1u];
  let limits = select(pair.xy, pair.zw, (site & 1u) != 0u);
  let age = limits.x - f32(code & 255u) * .125;
  let gate = f32((code >> 8u) & 63u);
  return select(age, min(age, limits.y - gate), gate > 0.);
}

// The strands that climb or hang without a clock of their own (creepers.ts)
// grow with the other plants and thin out with their settings.
fn strandPhase(code: u32, foot: vec3f, wood: bool) -> f32 {
  let priority = f32((((code >> 10u) & 2047u) << 8u) | ((code >> 23u) & 255u)) / 524287.;
  let reach =
    select(g.hypha.w, g.climb.x, (code & 512u) != 0u) * select(g.support.y, g.support.x, (code & 256u) != 0u);
  if (priority > reach) {
    return -1.;
  }
  let late = min(g.climb.y, plantProgress(foot, priority * 782.)) - f32(code & 255u) / 255.;
  return select(17.8 * late, 1. + 15.4 * late, wood);
}

// Leaves and flowers beside falling water stay small. None stand in it or behind it.
fn vineRoom(p: vec3f) -> f32 {
  return fallsAway(p, 3.);
}

fn vineDry(room: f32) -> f32 {
  return smoothstep(.01, .16, room);
}

fn vineAxis(e: vec2f) -> vec3f {
  return shootNormal(e * .5 + .5);
}

fn vinePixel(p: vec3f, sun: bool) -> f32 {
  if (sun) {
    return 0.;
  }
  return 2. * g.sampling.x * clip(p).w / (g.screen.y * length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)));
}

fn vineBlow(foot: vec3f, p: vec3f, dice: f32, speed: ptr<function, f32>) -> vec3f {
  let arm = p - foot;
  let far = length(arm);
  var at = p;
  if (g.climb.w > 0.) {
    let wave = windSample(foot, sat(far * 4.5), dice * 6.28) * g.climb.w * .34;
    let tip = min(1., .46 * far / max(.0001, length(wave.xyz)));
    *speed = wave.w * tip;
    at += wave.xyz * tip;
  }
  at.y -= .58 * far * far * (sqrt(g.physics.x / 9.81) - 1.);
  return at;
}

// A leaf before it hangs from its stalk: folded along the midrib, its edges
// waved and rolled under, and bent down toward the tip.
fn vineSheet(q: vec2f, wide: f32, fold: f32, droop: f32, dice: f32, wave: f32) -> vec3f {
  let w = abs(q.x);
  let side = select(0., 2.1, q.x > 0.);
  let ripple =
    wave
      * smoothstep(.1, .42, w)
      * (sin(9. * q.y + 17. * dice + side) + .5 * sin(21. * q.y + 31. * dice - side));
  let z = w * sin(fold) * wide - 1.7 * wave * w * w + .2 * ripple;
  let turn = droop * q.y;
  let d = max(.05, droop);
  return vec3f(q.x * cos(fold) * wide, sin(turn) / d + z * sin(turn), (cos(turn) - 1.) / d + z * cos(turn));
}

fn vineLeaf(i: VineIn, sun: bool) -> Vine {
  var v = vineNone();
  let phase = vinePhase(i.code, i.a.xyz, false);
  let dice = i.look.z;
  if ((i.code & 0x200000u) != 0u && dice > vn.crown.x) {
    return v;
  }
  let room = vineRoom(i.a.xyz + i.b.xyz);
  let open = smoothstep(0., .89, phase) * vineDry(room);
  if (open <= .02) {
    return v;
  }
  let T = vineAxis(i.axes.xy);
  let S = normalize(cross(T, vineAxis(i.axes.zw)));
  let N = cross(S, T);
  let long = i.a.w * g.climb.z * open;
  let arm = i.b.xyz * g.climb.z * sqrt(open);
  let O = i.a.xyz + arm;
  let young = i.look.x;
  v.id = vec4f(i.more.y, young, dice, 1. - smoothstep(.15, 1.2, room));
  var p: vec3f;
  if (i.more.y == VN_STALK) {
    // The stalk leaves the stem outward and turns into the midrib. It has a narrow wing.
    let t = i.form.y;
    let knee = O - (T * .55 - N * .25) * length(arm) * .6;
    let along = normalize(mix(knee - i.a.xyz, O - knee, t) + T * .0001);
    p = mix(mix(i.a.xyz, knee, t), mix(knee, O, t), t);
    let out = select(normalize(cross(along, scenePoint(g.eye.xyz) - p)), S, sun);
    p += out * i.form.x * max(long * (.012 + .02 * t * t), .6 * vinePixel(p, sun));
    v.n = normalize(cross(out, along));
    v.t = along;
    v.uv = vec4f(.5 * i.form.x, t, 0., 0.);
  } else {
    let shape = smoothstep(.2, .8, i.look.y);
    let q = mix(i.form.xy, i.form.zw, shape);
    let fold = mix(1.35, .1 + .5 * i.bend.x + .3 * young, smoothstep(.15, 1., open));
    let droop = .12 + 1.15 * i.bend.y * i.bend.y + .2 * (1. - young);
    let wave = .13 + .26 * i.bend.z;
    let wide = i.b.w;
    let c = vineSheet(q, wide, fold, droop, dice, wave);
    let dx =
      vineSheet(q + vec2f(.03, 0.), wide, fold, droop, dice, wave) - vineSheet(
        q - vec2f(.03, 0.),
        wide,
        fold,
        droop,
        dice,
        wave,
      );
    let dy = vineSheet(q + vec2f(0., .03), wide, fold, droop, dice, wave) - c;
    let up = normalize(cross(dx, dy));
    p = O + (S * c.x + T * c.y + N * c.z) * long;
    v.n = normalize(S * up.x + T * up.y + N * up.z);
    v.t = normalize(S * dy.x + T * dy.y + N * dy.z);
    v.uv = vec4f(q, i.more.x, long);
  }
  var speed = 0.;
  p = vineBlow(i.a.xyz, p, dice, &speed);
  // Drops that fly off the water beat on the leaves beside it.
  let beat = v.id.w * v.id.w * g.fx.x * .07 * long * i.more.x;
  p += N * beat * sin(g.eye.w * (9. + 5. * dice) + 40. * dice + 3. * i.form.y);
  v.p = p;
  v.more = vec4f(sat(.35 + 2.2 * dot(arm, N) / max(.001, long)), speed, i.bend.w, 0.);
  return v;
}

// One lobe of the flower. In the bud all five lie wound over each other.
fn vineLobe(u: f32, s: f32, index: f32, open: f32, dice: f32) -> vec3f {
  let b0 = mix(-.12, .95, open);
  let b1 = mix(-.75, mix(1.55, 1.95, dice), open);
  // The curve turns over halfway. It must not become quite straight.
  let c = select(b1 - b0, .02, abs(b1 - b0) < .02);
  let end = s * (1. - .17 * u * u * u * u - .05 * cos(PI * u) * s);
  let r = max(.02, .2 + .84 * (cos(b0) - cos(b0 + c * end)) / c);
  let z = .84 * (sin(b0 + c * end) - sin(b0)) / c;
  // Broad and blunt, with an open notch between the lobes from the middle outward.
  let half = mix(.3, .61, smoothstep(0., .5, s)) * (1. - .4 * smoothstep(.55, 1., s)) * mix(.62, 1., open);
  // Each lobe lies under one neighbor and over the other.
  let lift = (.07 * u + .05 * sin(5. * u + 9. * dice + index * 2.) * s) * s * mix(.4, 1., open);
  let a = (index + .5 * (1. - open) * s * 1.4) * 2. * PI / 5. + half * u / max(r, .3);
  return vec3f(r * cos(a), r * sin(a), z + lift);
}

fn vineBloom(i: VineIn, sun: bool) -> Vine {
  var v = vineNone();
  let dice = i.look.z;
  let phase = vinePhase(i.code, i.a.xyz, false);
  let room = vineRoom(i.a.xyz + i.b.xyz);
  let grown = smoothstep(.23, .89, phase) * vineDry(room);
  if (grown <= .02 || hash(dice * 413. + i.a.x * 57.) >= g.ivy.y) {
    return v;
  }
  let A = vineAxis(i.axes.xy);
  let X = normalize(cross(vec3f(0., 1., .001), A));
  let Y = cross(A, X);
  let R = i.a.w * sqrt(g.climb.z) * mix(.4, 1., grown);
  let arm = i.b.xyz * sqrt(g.climb.z) * grown;
  let O = i.a.xyz + arm;
  // It opens after its stem is out.
  let open = i.b.w * smoothstep(.35, 1., grown);
  let part = i.more.y;
  v.id = vec4f(part, i.bend.w, dice, 1. - smoothstep(.15, 1.2, room));
  var p: vec3f;
  if (part == VN_PETAL) {
    let u = i.form.x;
    let s = i.form.y;
    let c = vineLobe(u, s, i.form.z, open, dice);
    let dx = vineLobe(u + .05, s, i.form.z, open, dice) - vineLobe(u - .05, s, i.form.z, open, dice);
    let dy = vineLobe(u, s + .05, i.form.z, open, dice) - vineLobe(u, max(0., s - .05), i.form.z, open, dice);
    let n = normalize(cross(dx, dy) + vec3f(0., 0., .00001));
    let turn = 6.28 * i.bend.x;
    let r = vec2f(cos(turn), sin(turn));
    let XX = X * r.x + Y * r.y;
    let YY = Y * r.x - X * r.y;
    p = O + (XX * c.x + YY * c.y + A * c.z) * R;
    v.n = normalize(XX * n.x + YY * n.y + A * n.z);
    v.t = normalize(XX * dy.x + YY * dy.y + A * dy.z);
    v.uv = vec4f(u, s, i.form.z, R);
  } else if (part == VN_THROAT) {
    let s = i.form.y;
    let out = X * i.form.x + Y * i.form.z;
    p = O + (out * mix(.1, .19, s * s) * mix(.7, 1., open) - A * 1.15 * (1. - s)) * R;
    v.n = normalize(out - A * .12);
    v.t = A;
    v.uv = vec4f(i.form.w, s, 0., R);
  } else if (part == VN_BRACT) {
    // Two keeled bracts hold the tube.
    let u = i.form.x;
    let s = i.form.y;
    let side = X * select(-1., 1., i.form.z > .5);
    let w = pow(max(0., sin(PI * mix(.12, 1., s))), .7);
    let r = .13 + .2 * w;
    let a = 1.25 * u * w;
    p = O + (side * (r * cos(a) + .05 * (1. - abs(u))) + Y * r * sin(a) - A * (1.3 - 1.05 * s)) * R;
    v.n = normalize(side * cos(a) + Y * sin(a) + A * (s - .55));
    v.t = A;
    v.uv = vec4f(u, s, 0., R);
  } else {
    let t = i.form.y;
    let foot = O - A * 1.25 * R;
    let knee = mix(i.a.xyz, foot, .6) + vec3f(0., .25 * length(arm), 0.);
    let along = normalize(mix(knee - i.a.xyz, foot - knee, t) + A * .0001);
    p = mix(mix(i.a.xyz, knee, t), mix(knee, foot, t), t);
    let out = select(normalize(cross(along, scenePoint(g.eye.xyz) - p)), X, sun);
    p += out * i.form.x * max(R * .045, .6 * vinePixel(p, sun));
    v.n = normalize(cross(out, along));
    v.t = along;
    v.uv = vec4f(.5 * i.form.x, t, 0., 0.);
  }
  var speed = 0.;
  v.p = vineBlow(i.a.xyz, p, dice, &speed);
  v.more = vec4f(1., speed, open, 0.);
  return v;
}

fn vineWood(i: VineIn, sun: bool) -> Vine {
  var v = vineNone();
  let phase = vinePhase(i.code, i.a.xyz, true);
  if (phase <= 0.) {
    return v;
  }
  let grown = smoothstep(0., 1., phase);
  let s = i.form.y * grown;
  let chord = i.b.xyz - i.a.xyz;
  let d = length(chord);
  let leave = vineAxis(i.axes.xy) * d;
  let arrive = vineAxis(i.axes.zw) * d;
  let s2 = s * s;
  let s3 = s2 * s;
  var p =
    i.a.xyz * (2. * s3 - 3. * s2 + 1.)
      + leave * (s3 - 2. * s2 + s)
      + i.b.xyz * (3. * s2 - 2. * s3)
      + arrive * (s3 - s2);
  p += rimRoot(p);
  let along =
    normalize(
      i.a.xyz * (6. * s2 - 6. * s)
        + leave * (3. * s2 - 4. * s + 1.)
        + i.b.xyz * (6. * s - 6. * s2)
        + arrive * (3. * s2 - 2. * s)
        + chord * .001,
    );
  let up = mix(vineAxis(i.bend.xy * 2. - 1.), vineAxis(i.bend.zw * 2. - 1.), s);
  let N = normalize(up - along * dot(up, along));
  let S = cross(along, N);
  let strand = round(3. * i.look.y);
  let old = i.look.x;
  let site = f32((i.code >> 14u) & 127u);
  // Meters are near enough to joints for the turns to meet at each joint.
  let place = f32(i.code & 255u) * .125 + s;
  // The stem is thin where the growing tip has only just passed.
  var r = mix(i.a.w, i.b.w, s) * (1. - .85 * exp(-1.1 * max(0., phase - s)));
  // A root that reaches the water ends there.
  let room = vineRoom(p);
  r *= mix(.25, 1., smoothstep(-.12, .2, room));
  if (strand > 0.) {
    let a = 2.1 * place + site * 2.4 + strand * 2.6;
    let away = (r * 1.5 + .0025) * vec2f(cos(a), sin(a));
    p += S * away.x * (1.3 + old) + N * (.35 * abs(away.y) - .3 * r);
  }
  let pixel = vinePixel(p, sun);
  let ring = vec2f(i.form.x, i.form.z);
  // Old wood is ribbed and lies flat on the stone.
  let turn = i.form.w * 6.2831853 + site;
  let rib = 1. + old * (.13 * cos(3. * turn + .8 * place) + .08 * sin(5. * turn - place));
  r = max(r * rib, .55 * pixel);
  let flat = mix(vec2f(1.), vec2f(1.2, .8), old);
  p += (S * ring.y * flat.x + N * ring.x * flat.y) * r;
  v.n = normalize(S * ring.y / flat.x + N * ring.x / flat.y);
  v.t = along;
  v.p = p;
  v.uv = vec4f(i.form.w, place, site, r);
  v.id = vec4f(VN_WOOD, old, fract(i.look.z + .37 * strand), 1. - smoothstep(.15, 1.2, room));
  v.more = vec4f(.5 + .5 * ring.x, 0., i.look.w, 0.);
  return v;
}

fn vineNone() -> Vine {
  return
    Vine(
      vec4f(0.),
      vec3f(0., -80., 0.),
      vec3f(0., 1., 0.),
      vec3f(1., 0., 0.),
      vec4f(0.),
      vec4f(0.),
      vec4f(0.),
    );
}

fn vinePoint(i: VineIn, sun: bool) -> Vine {
  var v: Vine;
  // A flower's list holds petals and stalks, a leaf's list blades and stalks.
  if (i.more.y == VN_WOOD) {
    v = vineWood(i, sun);
  } else if ((i.code & 0x400000u) != 0u) {
    v = vineBloom(i, sun);
  } else {
    v = vineLeaf(i, sun);
  }
  // What grows on the rim stands on its stones, see rimRoot in channel.wgsl.
  if (i.more.y != VN_WOOD) {
    v.p += rimRoot(i.a.xyz);
  }
  v.p = warp(v.p);
  v.more.w = f32(i.code >> 31u);
  return v;
}

@vertex
fn vineVS(i: VineIn) -> Vine {
  var v = vinePoint(i, false);
  v.pos = clip(v.p);
  return v;
}

@vertex
fn vineSun(i: VineIn) -> @builtin(position) vec4f {
  return g.light * vec4f(vinePoint(i, true).p, 1.);
}

// ---------------------------------------------------------------- shading

struct VineSkin {
  paint: vec3f,
  n: vec3f,
  open: f32,
  rough: f32,
  shine: f32,
  through: vec3f,
  glow: vec3f,
}

// Depth of the veins at a place on the leaf. Three pairs fan out from the
// stalk and bow toward the tip, smaller ones leave them at even steps.
fn vineVeins(q: vec2f, px: f32) -> vec2f {
  let w = abs(q.x);
  let r = length(q);
  let bow = atan2(w, q.y) - .62 * r;
  var main = w * (1. + 1.5 * q.y);
  main = min(main, min(r * abs(bow - .42), min(r * abs(bow - 1.12), r * abs(bow - 1.95))) * 1.5 + .004);
  let fan = min(abs(bow), min(abs(bow - .42), min(abs(bow - 1.12), abs(bow - 1.95))));
  let step = abs(fract(8.5 * (r - .55 * fan) + .25) - .5) / 8.5;
  let first = 1. - smoothstep(.006, .019 - .007 * r + px, main);
  let second =
    (1. - smoothstep(.002, .009 + px, step)) * smoothstep(.03, .12, fan) * (1. - smoothstep(.02, .05, px));
  // The blade swells between its veins.
  let swell = smoothstep(0., .05, main) * (.4 + .6 * smoothstep(0., .045, step));
  return vec2f(max(first, .55 * second), swell);
}

fn vineBlade(v: Vine, view: vec3f, px: f32) -> VineSkin {
  let q = v.uv.xy;
  let young = v.id.y;
  let dice = v.id.z;
  let above = dot(v.n, view) > 0.;
  let face = normalize(v.n);
  let T = normalize(v.t - face * dot(v.t, face));
  let S = cross(T, face);
  let vein = vineVeins(q, px);
  let e = .012;
  let clear = 1. - smoothstep(.015, .06, px);
  let slope = vec2f(vineVeins(q + vec2f(e, 0.), px).y, vineVeins(q + vec2f(0., e), px).y) - vein.y;
  var n = normalize(face - (S * slope.x + T * slope.y) * mix(.3, .17, v.id.w) * clear);
  n = select(-n, n, above);
  let r = length(q);
  let blot = noise(q * vec2f(5., 4.) + dice * vec2f(37., 19.));
  let speck = noise(q * 31. + dice * vec2f(71., 33.));
  // Chlorophyll is never as pure as a dyed green.
  let dyed = leafPigment(g.ivy.x + (dice - .5) * .4 - .22 * young);
  let pigment = mix(dyed, dot(dyed, vec3f(.3, .6, .1)) * vec3f(1.1, 1., .5), .3);
  let old = vec3f(.012, .017, .011) + .1 * pigment;
  let fresh = vec3f(.052, .05, .014) + .18 * pigment;
  var paint = mix(old, fresh, sat(young * 1.15 + .22 * (dice - .35) + .2 * (blot - .5) + .12 * r));
  paint *= .82 + .3 * r + .22 * clear * (speck - .5);
  // The large lower leaflet of Shrub 03. Keep the existing curled
  // silhouette and vein ridges, picking up pigment from inside the blade.
  if ((g.style.x == 3. || g.style.x == 4.) && px < .09) {
    let leaf = material(vec2f(.62 - .031 * q.y + .149 * q.x, .87 - .26 * q.y), 9, log2(max(1., 540. * px)));
    let pigmentDetail = clamp(leaf.rgb / vec3f(.56, .54, .15), vec3f(.53), vec3f(1.65));
    paint *= mix(vec3f(1.), pigmentDetail, leaf.a * (1. - smoothstep(.025, .09, px)));
  }
  let pale = paint * 1.8 + vec3f(.032, .042, .014);
  paint = mix(paint, pale, .8 * vein.x * (1. - .35 * r));
  // A few old leaves turn yellow and brown from the edge.
  let worn = v.more.z * (1. - young);
  let sere = smoothstep(.94, 1., worn) * smoothstep(.45, .85, v.uv.z * .55 + .6 * blot - .2 * vein.x);
  paint = mix(paint, vec3f(.23, .17, .035) * (.8 + .4 * speck), .75 * sere);
  let burn = smoothstep(.86, 1., v.uv.z) * smoothstep(.55, .75, blot) * smoothstep(.6, .9, worn);
  paint = mix(paint, vec3f(.12, .065, .022), .8 * burn);
  // The underside is paler and dull, with raised veins.
  paint = select(paint * vec3f(1.2, 1.12, 1.4) + vec3f(.014, .017, .012), paint, above);
  var through = (paint * vec3f(2.1, 1.55, .5) + vec3f(.012, .024, 0.)) * (1. - .55 * vein.x);
  // The leaves around it shade its foot and the wall side.
  let open = mix(.36, 1., sat(.25 + .75 * smoothstep(-.1, .75, q.y)) * mix(.75, 1., v.more.x));
  return
    VineSkin(
      paint,
      n,
      open,
      mix(select(.68, .5, above), .36, v.id.w),
      select(.25, .5, above) + .25 * v.id.w,
      through,
      vec3f(0.),
    );
}

fn vinePetal(v: Vine, view: vec3f, px: f32) -> VineSkin {
  let u = v.uv.x;
  let s = v.uv.y;
  let dice = v.id.z;
  let face = normalize(v.n);
  let above = dot(face, view) > 0.;
  let T = normalize(v.t - face * dot(v.t, face));
  let S = cross(T, face);
  let clear = 1. - smoothstep(.03, .12, px);
  // Fine creases run out along the lobe.
  let crease = sin(u * (21. - 8. * s) + 7. * dice) * .6 + sin(u * 43. + 3. * s) * .4;
  var n = normalize(face + S * crease * .13 * clear * (1. - .4 * s) - S * .35 * u * (1. - s));
  n = select(-n, n, above);
  let pigment = leafPigment(g.ivy.z + (dice - .5) * .55 + .14 * s);
  // Darker lines run along the lobe, and each lobe shades its neighbor.
  var paint =
    (.05 + pigment * .84 + .1 * s * s)
      * (1. + .15 * crease * clear * (1. - .5 * s))
      * (1. - .3 * smoothstep(.55, 1., abs(u)) * (1. - s));
  paint *= mix(1., .72, v.id.y);
  // The dark eye ends in a ragged ring with a warm rim.
  let eye = .1 + .03 * sin(9. * u + 4. * dice) * clear;
  let warm = leafPigment(g.ivy.z - .35) * .62;
  paint = mix(warm, paint, smoothstep(eye, eye + .3, s));
  paint = mix(vec3f(.03, .004, .012), paint, smoothstep(eye - .05, eye + .02 + px, s));
  let glow = g.ivy.w * paint * smoothstep(.13, .46, s) * (.62 - .12 * crease * clear);
  let through = paint * paint * 1.7;
  return VineSkin(paint, n, mix(.55, 1., smoothstep(0., .35, s)), .55, .35, through, glow);
}

fn vinePlain(v: Vine, view: vec3f, px: f32) -> VineSkin {
  let part = v.id.x;
  let dice = v.id.z;
  var n = normalize(v.n);
  // Whoever looks into the flower sees the tube from inside.
  let above = dot(n, view) > 0. && (part != VN_THROAT || dot(v.t, view) < .4);
  n = select(-n, n, above);
  let green = vec3f(.03, .034, .014) + .12 * leafPigment(g.ivy.x - .25);
  if (part == VN_THROAT) {
    // Dark inside, pale outside.
    let pale = .12 + .5 * leafPigment(g.ivy.z + .1);
    let paint = select(vec3f(.022, .003, .01) * (1. + v.uv.y), pale * (.5 + .5 * v.uv.y), above);
    return VineSkin(paint, n, select(.4, .8, above), .6, .2, paint * select(0., 1., above), vec3f(0.));
  }
  if (part == VN_BRACT) {
    let u = v.uv.x;
    let s = v.uv.y;
    let keel = 1. - smoothstep(.04, .12 + px, abs(u));
    let net = abs(fract(4.5 * s - .8 * abs(u)) - .5);
    var paint =
      mix(
        green * 1.5 + vec3f(.03, .035, .012),
        vec3f(.16, .17, .05),
        .5 * keel + .25 * (1. - smoothstep(.05, .14 + px, net)),
      );
    paint = mix(paint, vec3f(.09, .03, .035), .35 * smoothstep(.5, 1., s) * dice);
    n = normalize(n + v.t * .15 * (net - .25));
    return VineSkin(paint, n, .6 + .4 * s, .55, .4, paint * vec3f(1.8, 1.5, .5), vec3f(0.));
  }
  let ribs = 1. - .35 * smoothstep(.3, .5, abs(v.uv.x));
  let paint = mix(green * 1.35, vec3f(.13, .055, .04), .35 * dice * (1. - v.uv.y));
  return VineSkin(paint * ribs, n, mix(.5, 1., v.uv.y), .5, .5, paint, vec3f(0.));
}

fn vineBark(v: Vine, view: vec3f, px: f32) -> VineSkin {
  let old = v.id.y;
  let dice = v.id.z;
  let r = v.uv.w;
  var n = normalize(v.n);
  let turn = 6.2831853 * v.uv.x;
  let place = v.uv.y;
  let S = cross(v.t, n);
  // Long fissures follow the stem and split around its knots.
  let round = vec2f(cos(turn), sin(turn));
  let drift = noise(vec2f(place * 1.7 + 31. * dice, 2. * round.x + 7.));
  let grain = noise(vec2f(4.2 * round.x + 3. * drift + 9. * dice, place * 1.3 + 3.7 * round.y));
  let fiber = noise(vec2f(15. * round.x + 5. * drift, place * 4. + 13. * round.y + dice * 17.));
  let clear = 1. - smoothstep(.1, .45, px / max(.0005, r));
  let crack = smoothstep(.4, .52, grain) * (1. - smoothstep(.52, .64, grain));
  let knot = exp(-22. * pow(abs(fract(place + .5) - .5), 2.) * 4.);
  let wood = mix(vec3f(.062, .044, .03), vec3f(.18, .14, .1), sat(.25 + .8 * fiber + .35 * (dice - .5)));
  let sprig =
    mix(
      vec3f(.04, .052, .016) + .1 * leafPigment(g.ivy.x - .3),
      vec3f(.14, .06, .042),
      .5 * smoothstep(.45, .7, drift),
    );
  var paint = mix(sprig * (.85 + .3 * fiber), wood, smoothstep(.1, .6, old));
  paint *= 1. - (.62 * crack + .25 * (1. - fiber)) * old * clear;
  // Moss and lichen settle on the upper side of old wood.
  let lid = smoothstep(.35, .9, n.y + .8 * (drift - .5)) * old;
  paint = mix(paint, vec3f(.045, .062, .014) * (.6 + fiber), .65 * lid * smoothstep(.45, .62, grain));
  n =
    normalize(
      n
        + clear * old * (S * (fiber - .5) * .9 - S * .6 * sin(turn * 3.) * .4 + v.t * (drift - .5) * .5)
        + v.t * .2 * knot * (1. - old),
    );
  paint *= 1. - .45 * v.id.w;
  // It is darkest where it lies on the stone.
  let open = mix(.22, 1., smoothstep(.12, .7, v.more.x));
  return
    VineSkin(
      paint,
      n,
      open,
      mix(.8, .32, max(v.id.w, .45 * (1. - old))),
      mix(.7, 1.6, v.id.w),
      vec3f(0.),
      vec3f(0.),
    );
}

fn vineLit(v: Vine, view: vec3f, skin: VineSkin, px: f32) -> ZonePixel {
  var k = skin;
  let part = v.id.x;
  let wood = part == VN_WOOD;
  let sheet = !wood && part != VN_STALK;
  let p = v.p;
  if (g.scene.x == 1.) {
    k.paint = mix(k.paint, bedColor(), .75);
  }
  if (g.style.x == FANTASY) {
    k.paint = patina(k.paint, p, k.n, true);
  }
  if (g.style.x == CONSOLE) {
    k.paint = guildPaint(k.paint, p, true);
  }
  let snow = unmelted(p) * smoothstep(.45, .8, k.n.y + .4 * (v.id.z - .5) + g.ice.z * .4 - .3) * g.ice.z;
  k.paint = mix(k.paint, vec3f(.79, .89, 1.), snow);
  k.through *= 1. - .8 * snow;
  let n = k.n;
  let sun = g.sun.xyz;
  let l = shadow(p + select(n * .006, sun * .02, sheet));
  let beam = lightColor() * l * mix(k.open, 1., .6);
  let rim = pow(1. - sat(dot(n, view)), 4.);
  var lit =
    k.paint * (skyTint() * (.21 + .17 * n.y) * k.open * g.ambient.x
      + beam * (.36 + .1 * g.bounce.w) * sat(dot(n, sun))
      + lightColor() * .05 * k.open * (.6 - .4 * n.y))
      + beam * k.shine * ggx(n, view, k.rough, .038)
      + skyTint() * .05 * k.shine * k.open * rim * g.ambient.x;
  if (sheet) {
    lit += k.through * (beam * leafGlint(n, view) * 1.15 + skyTint() * .035 * k.open * g.ambient.x);
  }
  if (g.style.w == 12.) {
    lit += sluiceLight(p, n, view, k.paint, k.rough, false);
    if (p.y > 5.8 && p.y < 12.45 && p.z < -2.6) {
      lit += stationSpill(stationBay(p), n, k.paint);
    }
  }
  if (g.style.w == 2.) {
    lit *= .34;
  }
  lit +=
    k.glow
      + rig(p, n, view, k.paint, k.rough)
      + strike(p, n, view, k.paint)
      + fireLight(p, n, view, k.paint, k.rough);
  if (modelView()) {
    lit = modelSurface(p, n, view, k.paint, lit, vec3f(1.));
  }
  var tag = 31.;
  if (wood) {
    tag = select(30., 33., v.more.z > .5);
  }
  if (part >= VN_PETAL && part < VN_WOOD) {
    tag = 32.;
  }
  return
    gradeSample(
      vec4f(atmospheric(p, gradeTarget(lit, g.plantGrade)), tag - 7. * round(v.more.w)),
      Z_PLANTS,
      p.y,
      v.id.w,
      v.more.y,
      v.pos.xy,
    );
}

@fragment
fn vineFS(v: Vine) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let part = v.id.x;
  let step = fwidth(v.p) * g.sampling.x;
  let meter = max(step.x, max(step.y, step.z));
  var k: VineSkin;
  if (part == VN_BLADE) {
    k = vineBlade(v, view, meter / max(.001, v.uv.w));
  } else if (part == VN_PETAL) {
    k = vinePetal(v, view, meter / max(.001, v.uv.w));
  } else if (part == VN_WOOD) {
    k = vineBark(v, view, meter);
  } else {
    k = vinePlain(v, view, meter / max(.001, v.uv.w));
  }
  return vineLit(v, view, k, meter);
}

// Leaves, stems and flowers take light from the stone right behind them.
struct VineLee {
  @builtin(position) pos: vec4f,
  @location(0) at: vec3f,
}

@vertex
fn vineLeeVS(
  @builtin(vertex_index) id: u32,
  @location(0) a: vec3f,
  @location(1) b: vec3f,
  @location(2) c: vec3f,
  @location(3) d: vec3f,
  @location(4) code: u32,
) -> VineLee {
  let k = array<u32, 6>(0u, 1u, 2u, 0u, 2u, 3u)[id];
  let p = array<vec3f, 4>(a, b, c, d)[k];
  let at = array<vec2f, 4>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., 1.))[k];
  let full = smoothstep(0., 1.2, vinePhase(code, a, false)) * vineDry(vineRoom(p));
  return VineLee(clip(warp(p)), vec3f(at, full));
}

@fragment
fn vineLeeFS(v: VineLee) -> ZonePixel {
  let r = length(v.at.xy);
  let dark = .5 * v.at.z * pow(max(0., 1. - r), 1.3);
  return zonePixel(vec4f(0., 0., 0., dark), Z_STONE);
}
