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
fn vinePhase(code: u32, foot: vec3f) -> f32 {
  if ((code >> 31u) != 0u) {
    return 17.8 * (strandProgress(code, foot) - f32(code & 255u) / 255.);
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
fn strandProgress(code: u32, foot: vec3f) -> f32 {
  let priority = f32((((code >> 10u) & 2047u) << 8u) | ((code >> 23u) & 255u)) / 524287.;
  let reach =
    select(g.hypha.w, g.climb.x, (code & 512u) != 0u) * select(g.support.y, g.support.x, (code & 256u) != 0u);
  if (priority > reach) {
    return -1.;
  }
  return min(g.climb.y, plantProgress(foot, priority * 782.));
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

struct VineFold {
  p: vec3f,
  across: vec3f,
  along: vec3f,
}

// The two margins curl independently around a twisting, drooping midrib.
// Carry the two slopes with the surface to keep the fold smooth at every detail.
fn vineSheet(q: vec2f, wide: f32, fold: f32, droop: f32, dice: f32, wave: f32) -> VineFold {
  let x = q.x;
  let t = q.y;
  let lean = .17 * (dice - .5);
  let twist = 4. * lean * cos(fold);
  let angle = 13. * t + 19. * dice + sign(x) * 1.1;
  let curl = wave * (.52 * sin(angle) - 1.45);
  let rise = wide * sin(fold);
  let span = wide * cos(fold);
  let z = abs(x) * rise + x * (t * twist + x * curl);
  let zx = sign(x) * rise + t * twist + 2. * x * curl;
  let zt = x * twist + x * x * 6.76 * wave * cos(angle);
  let turn = droop * t;
  let out = vec3f(0., sin(turn), cos(turn));
  let along = vec3f(0., out.z, -out.y);
  let rib = vec3f(lean * t * t, out.y / droop, (out.z - 1.) / droop);
  return
    VineFold(
      rib + vec3f(x * span, 0., 0.) + out * z,
      vec3f(span, 0., 0.) + out * zx,
      vec3f(2. * lean * t, 0., 0.) + along * (1. + droop * z) + out * zt,
    );
}

fn vineLeaf(i: VineIn, sun: bool) -> Vine {
  var v = vineNone();
  let phase = vinePhase(i.code, i.a.xyz);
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
  // The growing front is paler even on joints that will bear old leaves.
  let young = max(i.look.x, .85 * (1. - smoothstep(.25, 1.35, phase)));
  v.id = vec4f(i.more.y, young, dice, 1. - smoothstep(.15, 1.2, room));
  var p: vec3f;
  if (i.more.y == VN_STALK) {
    // The stalk leaves the stem outward and turns into the midrib. It has a narrow wing.
    let t = i.form.y;
    let knee = O - (T * .55 - N * .25) * length(arm) * .6;
    let along = normalize(mix(knee - i.a.xyz, O - knee, t) + T * .0001);
    p = mix(mix(i.a.xyz, knee, t), mix(knee, O, t), t);
    let out = select(normalize(cross(along, scenePoint(g.eye.xyz) - p)), S, sun);
    let radius = long * (.012 + .02 * t * t);
    p += out * i.form.x * max(radius, .6 * vinePixel(p, sun));
    v.n = normalize(cross(out, along));
    v.t = along;
    v.uv = vec4f(.5 * i.form.x, t, 0., radius);
  } else {
    let shape = smoothstep(.2, .8, i.look.y);
    let q = mix(i.form.xy, i.form.zw, shape);
    let unfurl = smoothstep(.12, .96, open);
    let fold = mix(1.4, .08 + .38 * i.bend.x + .31 * young, unfurl);
    let droop = .15 + i.bend.y * i.bend.y + .26 * (1. - young) + .56 * (1. - unfurl);
    let wave = (.11 + .28 * i.bend.z) * unfurl;
    let sheet = vineSheet(q, i.b.w, fold, droop, dice, wave);
    let c = sheet.p;
    let up = normalize(cross(sheet.across, sheet.along));
    let dy = sheet.along;
    p = O + (S * c.x + T * c.y + N * c.z) * long;
    v.n = normalize(S * up.x + T * up.y + N * up.z);
    v.t = normalize(S * dy.x + T * dy.y + N * dy.z);
    v.uv = vec4f(q, i.more.x, long);
  }
  var speed = 0.;
  p = vineBlow(i.a.xyz, p, dice, &speed);
  // Drops that fly off the water beat on the leaves beside it.
  let free = select(0., sat(dot(v.uv.xy, v.uv.xy)), i.more.y == VN_BLADE);
  let beat = v.id.w * v.id.w * g.fx.x * .07 * long * free;
  p += N * beat * sin(g.eye.w * (9. + 5. * dice) + 40. * dice + 3. * i.form.y);
  v.p = p;
  v.more = vec4f(sat(.35 + 2.2 * dot(arm, N) / max(.001, long)), speed, i.bend.w, 0.);
  return v;
}

// Each lobe grows from one straight side of the five-sided eye. The tube
// shares that edge even when its ring has fewer vertices than the petals.
fn vineEye(u: f32) -> f32 {
  return .158 / cos(.2 * PI * u);
}

fn vineLobe(u: f32, s: f32, open: f32, tilt: f32) -> vec3f {
  let u2 = u * u;
  let s2 = s * s;
  let foot = vec2f(.158, .158 * tan(.2 * PI) * u);
  // The tip of a bud stays tucked in while the base swells. Once it
  // unfurls, two rounded shoulders leave a shallow notch in the rim.
  let bud = mix(vineEye(u), .003, s2 * s) + .37 * s * (1. - s);
  let shoulder = u2 * (.22 - .33 * u2) + .026 * u * tilt;
  let length = mix(foot.x, .93 + .035 * tilt + shoulder, s);
  let width = foot.y + u * s * (.496 - .038 * u2 + .28 * (1. - s) * (1. - s) - .16 * s2 * s);
  let cup = .42 - .32 * s + .105 * tilt * s + .08 * u + .095 * u2 + .032 * sin(5. * u + 3. * tilt) * s;
  let z = s * mix(.77 - .08 * u2 * s, cup, open);
  // A folded lobe twists around its neighbors. Their edges overlap at
  // the eye, separating towards the outside as the flower opens.
  let a = .2 * PI * u + s * (.95 + .15 * u);
  let blade = vec2f(length, width + .026 * tilt * s2);
  return vec3f(mix(bud * vec2f(cos(a), sin(a)), blade, open), z);
}

fn vineBloom(i: VineIn, sun: bool) -> Vine {
  var v = vineNone();
  let dice = i.look.z;
  let phase = vinePhase(i.code, i.a.xyz);
  let room = vineRoom(i.a.xyz + i.b.xyz);
  let grown = smoothstep(.23, .89, phase) * vineDry(room);
  if (grown <= .02 || hash(dice * 413. + i.a.x * 57.) >= g.ivy.y) {
    return v;
  }
  let A = vineAxis(i.axes.xy);
  let right = normalize(cross(vec3f(0., 1., .001), A));
  let turn = 2. * PI * i.bend.x;
  let X = right * cos(turn) + cross(A, right) * sin(turn);
  let Y = cross(A, X);
  let R = i.a.w * sqrt(g.climb.z) * grown * (1.2 - .2 * grown);
  let arm = i.b.xyz * sqrt(g.climb.z) * grown;
  let O = i.a.xyz + arm;
  // It opens after its stem is out.
  let open = i.b.w * smoothstep(.35, 1., grown);
  let part = i.more.y;
  v.id = vec4f(part, i.bend.w, dice, 1. - smoothstep(.15, 1.2, room));
  var p: vec3f;
  if (part == VN_PETAL && i.form.w > 0.) {
    // The distant cup reaches all the way back to the tip of its stalk.
    let rim = X * i.form.x + Y * i.form.y;
    p = O + (rim * mix(.22, .91, open) - A * (1. - i.form.z)) * R;
    v.n = A;
    v.t = X;
    v.uv = vec4f(0., i.form.z, 0., R);
  } else if (part == VN_PETAL) {
    let u = i.form.x;
    let s = i.form.y;
    let tilt = sin(2.4 * i.form.z + 9. * dice);
    let unfurl = smoothstep(.06 + .045 * tilt, 1., open);
    let c = vineLobe(u, s, unfurl, tilt);
    let dx = vineLobe(u + .01, s, unfurl, tilt) - c;
    let dy = vineLobe(u, s + .01, unfurl, tilt) - c;
    let n = normalize(cross(dy, dx) + vec3f(0., 0., 1.e-10));
    let angle = (2. * i.form.z + 1.) * PI / 5.;
    let r = vec2f(cos(angle), sin(angle));
    let XX = X * r.x + Y * r.y;
    let YY = Y * r.x - X * r.y;
    p = O + (XX * c.x + YY * c.y + A * c.z) * R;
    v.n = normalize(XX * n.x + YY * n.y + A * n.z);
    v.t = normalize(XX * dy.x + YY * dy.y + A * dy.z);
    v.uv = vec4f(u, s, i.form.z, R);
  } else if (part == VN_THROAT) {
    let s = i.form.y;
    let out = X * i.form.x + Y * i.form.z;
    let lip = vineEye(2. * fract(5. * i.form.w) - 1.);
    // The floor rises above the stalk and the folded bases of the bracts.
    let center = dot(out, out) < .5;
    p = O + (out * mix(.09, lip, s * s) - A * select(1. - s, .46, center)) * R;
    v.n = normalize(out - A * select(.2 * s, 1., center));
    v.t = A;
    v.uv = vec4f(i.form.w, s, 0., R);
  } else if (part == VN_BRACT) {
    // Two keeled bracts hold the tube.
    let u = i.form.x;
    let s = i.form.y;
    let side = X * select(-1., 1., i.form.z > .5);
    let w = 4. * s * (1. - s);
    let r = .1 + .103 * s + .112 * w;
    let a = 1.46 * u * w;
    let keel = .046 * w * (1. - abs(u));
    let z = mix(-1., .47 - .65 * open, s);
    p = O + (side * (r * cos(a) + keel) + Y * r * sin(a) + A * z) * R;
    v.n = normalize(side * cos(a) + Y * sin(a) + A * (.88 * s - .59));
    v.t = A;
    v.uv = vec4f(u, s, 0., R);
  } else {
    let t = i.form.y;
    let foot = O - A * R;
    // Approach from behind the tube even when the flower faces across
    // the stalk. Otherwise its curved tip can pass through the eye.
    let knee = mix(i.a.xyz, foot, .7) + vec3f(0., .18 * length(arm), 0.) - A * .19 * R;
    let along = normalize(mix(knee - i.a.xyz, foot - knee, t) + A * .0001);
    p = mix(mix(i.a.xyz, knee, t), mix(knee, foot, t), t);
    let out = select(normalize(cross(along, scenePoint(g.eye.xyz) - p)), X, sun);
    let radius = R * (.036 + .023 * t * t);
    p += out * i.form.x * max(radius, .6 * vinePixel(p, sun));
    v.n = normalize(cross(out, along));
    v.t = along;
    v.uv = vec4f(.5 * i.form.x, t, 0., radius);
  }
  var speed = 0.;
  v.p = vineBlow(i.a.xyz, p, dice, &speed);
  v.more = vec4f(1., speed, open, 0.);
  return v;
}

fn vineWood(i: VineIn, sun: bool) -> Vine {
  var v = vineNone();
  let creeper = (i.code >> 31u) != 0u;
  let depth = f32(i.code & 255u) * .125;
  // A long basal stem grows as one run from the first joint back to the
  // stone. Its final ring still arrives when the last leaf starts to open.
  // A lone section already has the ordinary one-joint duration.
  let run = select(i.code >> 23u, 0u, creeper);
  let index = f32(run & 15u);
  var grown: f32;
  var since: f32;
  var duration = 1.;
  if (creeper) {
    // Sample both ends. In a moving wave the time at the far end of
    // one section is also the start time of the next and its leaves.
    since = 15.4 * (strandProgress(i.code, i.a.xyz) - i.look.y);
    let past = 15.4 * (strandProgress(i.code, i.b.xyz) - f32(i.code & 255u) / 255.);
    duration = max(.001, since - past);
    grown = sat(since / duration);
  } else {
    since = vinePhase(i.code, i.a.xyz);
    grown = smoothstep(0., 1., since);
    if (run > 0u) {
      let last = f32(run >> 4u);
      duration = (1. + round(.8 * last) * .125) / (last + 1.);
      since += depth - index * duration;
      grown = sat(since / duration);
    }
  }
  if (grown <= 0.) {
    return v;
  }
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
  // Keep the same side facing out when tracing the old stem backwards.
  let forward = select(along, -along, run > 0u);
  let S = cross(forward, N);
  let strand = select(round(3. * i.look.y), 0., creeper);
  let old = min(1., i.look.x + (1. - s) * select(.111, .04, creeper));
  let site = f32((i.code >> 14u) & 127u);
  // A creeper carries a fractional reach in its clock, not a joint count.
  // Anchor its grain to the path so that it survives each change of section.
  let axis = select(depth + s, -index - s, run > 0u);
  let place = select(axis, 6.5 * p.y, creeper);
  let age = max(0., since - s * duration);
  var r = mix(i.a.w, i.b.w, s) * (1. - .85 * exp(-1.1 * age));
  // A root that reaches the water ends there.
  let room = vineRoom(p);
  r *= mix(.25, 1., smoothstep(-.12, .2, room));
  if (strand > 0.) {
    // Twining shoots pass over and under one another. Spreading roots
    // stay closer to the stone. Both rejoin the leader at the growing tip.
    let a = place * (1.55 + .38 * i.look.z) + site * 2.4 + strand * 2.6;
    let away = vec2f(cos(a), sin(a)) * r * smoothstep(0., .82, age);
    p += S * (2.45 + 1.2 * i.look.w) * away.x + N * (1.76 - 1.01 * i.look.w) * away.y;
  }
  let pixel = vinePixel(p, sun);
  let ring = vec2f(i.form.x, i.form.z);
  // Old wood is ribbed and lies flat on the stone.
  let turn = i.form.w * 6.2831853 + site;
  let rib = old * (.098 * cos(3. * turn + .8 * place) + .053 * sin(5. * turn - place));
  // Slightly swollen leaf nodes break up even lengths of smooth stem.
  let node = 1. - smoothstep(0., .245, min(s, 1. - s));
  r = max(r * (1. + rib + node * (.15 - .09 * old)), .55 * pixel);
  let flat = mix(vec2f(1.), vec2f(1.2, .8), old);
  p += (S * ring.y * flat.x + N * ring.x * flat.y) * r;
  v.n = normalize(S * ring.y / flat.x + N * ring.x / flat.y);
  v.t = forward;
  v.p = p;
  v.uv = vec4f(i.form.w, place, old * smoothstep(.06, 1.65, age), r);
  v.id = vec4f(VN_WOOD, i.look.x, fract(i.look.z + .37 * strand), 1. - smoothstep(.15, 1.2, room));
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

// A shallow groove on the face is a ridge on the reverse. Keep the
// pigment narrower than the trough and conserve coverage as it recedes.
fn vineGroove(d: f32, width: f32, px: f32) -> vec2f {
  let span = width + .65 * px;
  let cover = (1. - smoothstep(0., span, abs(d))) * width / span;
  let x = d / (width * 2.8);
  let slope = x / ((1. + x * x) * (1. + x * x));
  return vec2f(cover, slope);
}

// The longest pair curves back towards the midrib. Shorter veins end in
// the two basal lobes. Store signed distance and its two slopes together.
fn vineVeins(q: vec2f, px: f32, dice: f32, blot: f32) -> vec4f {
  if (px >= .12) {
    return vec4f(0.);
  }
  let t = q.y;
  let w = abs(q.x);
  let side = sign(q.x);
  let bow = .68 + .14 * dice + .04 * side;
  let arch = w - bow * t * (1. - t);
  var vein = vec3f(arch, side, bow * (2. * t - 1.));
  let lobe = vec3f(t - w * (.35 + .86 * w), -side * (.35 + 1.72 * w), 1.);
  let heel = vec3f(t + w * (.72 - 1.3 * w), side * (.72 - 2.6 * w), 1.);
  vein = select(vein, lobe, abs(lobe.x) < abs(vein.x));
  vein = select(vein, heel, abs(heel.x) < abs(vein.x));
  let center = w < abs(vein.x);
  vein = select(vein, vec3f(q.x, 1., 0.), center);
  let taper = 1. - .67 * sat(length(q));
  let main = vineGroove(vein.x, select(.009, .014, center) * taper, px);

  // Smaller veins fork up the blade, closing ranks toward the tip. Those
  // in the outer lobes branch from the long pair instead of crossing it.
  let row = t - w * (.66 + w);
  let lane = select(row, 1.45 * w + .44 * t, arch > 0.);
  let dir = select(vec2f(-side * (.66 + 2. * w), 1.), vec2f(1.45 * side, .44), arch > 0.);
  let phase = lane * (5.1 + 2. * lane) + .09 * side + .21 * dice + .31 * (blot - .5);
  let gap = (fract(phase + .5) - .5) / (5.1 + 4. * max(0., lane));
  let fine = vineGroove(gap, .005 * taper, px) * smoothstep(.008, .036, abs(vein.x));
  let resolved = 1. - smoothstep(.011, .043, px);
  let slope = (.51 * main.y * vein.yz + .27 * fine.y * dir) * resolved * taper;
  let cover = main.x * (1. - smoothstep(.04, .12, px));
  return vec4f(cover, fine.x * resolved, slope);
}

fn vineBlade(v: Vine, view: vec3f, px: f32) -> VineSkin {
  let q = v.uv.xy;
  let young = v.id.y;
  let dice = v.id.z;
  let above = dot(v.n, view) > 0.;
  let face = normalize(v.n);
  let T = normalize(v.t - face * dot(v.t, face));
  let S = cross(T, face);
  let r = length(q);
  let broad = noise(q * vec2f(7., 6.) + dice * vec2f(37., 19.));
  let blot = mix(broad, .5, smoothstep(.06, .18, px));
  let vein = vineVeins(q, px, dice, blot);
  let clear = 1. - smoothstep(.005, .018, px);
  let grainUV = (q * 78. + dice * vec2f(71., 33.)) / 512.;
  let fleck = (textureSampleLevel(grain, linear, grainUV, 0.).rgb - .5) * clear;
  let slope = (vein.zw + .12 * fleck.yz) * (1. - .38 * v.id.w);
  var n = normalize(face - S * slope.x - T * slope.y);
  n = select(-n, n, above);
  // A cooler mature canopy surrounds the yellow-green new shoots.
  let dyed = leafPigment(g.ivy.x + .13 + (dice - .5) * .44 - .37 * young);
  let pigment = mix(dyed, vec3f(dot(dyed, vec3f(.3, .6, .1))), .21);
  let old = vec3f(.004, .011, .007) + .086 * pigment;
  let fresh = vec3f(.037, .049, .01) + .18 * pigment;
  let light = sat(young + .29 * (dice - .48) + .18 * (blot - .5) + .13 * r);
  var paint = mix(old, fresh, light);
  paint *= .82 + .24 * r + .28 * (blot - .5) + .18 * fleck.x;
  // The large lower leaflet of Shrub 03. Keep the existing curled
  // silhouette and vein ridges, picking up pigment from inside the blade.
  if ((g.style.x == 3. || g.style.x == 4.) && px < .09) {
    let leaf = material(vec2f(.62 - .031 * q.y + .149 * q.x, .87 - .26 * q.y), 9, log2(max(1., 540. * px)));
    let pigmentDetail = clamp(leaf.rgb / vec3f(.56, .54, .15), vec3f(.53), vec3f(1.65));
    paint *= mix(vec3f(1.), pigmentDetail, leaf.a * (1. - smoothstep(.025, .09, px)));
  }
  // Some upper faces have pale veins, others only show the creases.
  let pale = paint * 1.78 + vec3f(.044, .054, .013);
  let rib = (vein.x + .48 * vein.y) * (1. - .44 * r);
  paint = mix(paint, pale, rib * select(.78, .49 + .35 * dice, above));
  // Light passes through the thin, slightly rolled edge.
  let edge = smoothstep(.91, 1., v.uv.z) * (1. - smoothstep(.008, .04, px));
  paint *= 1. + .15 * edge - .13 * vein.y;
  // A few old leaves turn yellow and brown from the edge.
  let worn = v.more.z * (1. - young);
  let sere = smoothstep(.94, 1., worn) * smoothstep(.45, .85, v.uv.z * .55 + .6 * blot - .2 * vein.x);
  paint = mix(paint, vec3f(.23, .17, .035) * (1. + .4 * fleck.x), .75 * sere);
  let burn = smoothstep(.86, 1., v.uv.z) * smoothstep(.55, .75, blot) * smoothstep(.6, .9, worn);
  paint = mix(paint, vec3f(.12, .065, .022), .8 * burn);
  // The underside is paler and dull, with raised veins.
  paint = select(paint * vec3f(1.2, 1.12, 1.4) + vec3f(.014, .017, .012), paint, above);
  let through =
    (paint * vec3f(2.1, 1.55, .5) + vec3f(.012, .024, 0.)) * (1. - .55 * rib) * (.83 + .34 * young);
  // The leaves around it shade its foot and the wall side.
  let open = mix(.29, 1., (.28 + .72 * smoothstep(.01, .84, r)) * mix(.61, 1., v.more.x));
  return
    VineSkin(
      paint,
      n,
      open,
      mix(select(.72, .54 + .09 * fleck.x, above), .36, v.id.w),
      select(.22, .41, above) + .27 * v.id.w,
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
  // A few broad pleats run from the eye to the scalloped edge. Finer
  // streaks disappear first, especially on the narrow folds of the bud.
  let span = px / (.25 + .75 * s * v.more.z);
  let seed = 37. * dice + 11. * v.uv.z;
  var fold = 0.;
  var silk = 0.;
  if (span < .13) {
    let lane = u * (1. + .18 * s) + seed;
    fold = (noise(vec2f(5. * lane, 2. * s + seed)) - .5) * (1. - smoothstep(.04, .13, span));
    silk = (noise(vec2f(18. * lane, s * 4.)) - .5) * (1. - smoothstep(.012, .04, span));
  }
  var n = normalize(face + S * (.26 * fold + .15 * silk));
  n = select(-n, n, above);
  let pigment = leafPigment(g.ivy.z + (dice - .5) * .37 - .16 * (1. - s));
  let tissue = .79 + .16 * s + .22 * fold + .18 * silk;
  let edge = smoothstep(.64, 1., -u) * (1. - smoothstep(.38, .9, s));
  var paint = (.014 + .032 * s * s + pigment * tissue) * (1. - .27 * edge - .2 * v.id.y);
  // A dark velvet lip, deepest on the inner face. The outside of
  // a closed bud keeps its color all the way down to the bracts.
  let lip = .055 + .044 * fold + .038 * silk;
  let blur = min(.15, .017 + .58 * px);
  let petal = select(1., smoothstep(lip - blur, lip + blur, s), above);
  paint = mix(vec3f(.021, .002, .006), paint, petal);
  let glow = g.ivy.w * paint * smoothstep(.07, .42, s) * (.62 + .12 * fold);
  let through = paint * paint * (1.1 + .64 * s);
  let light = mix(.54, 1., smoothstep(0., .32, s)) * (1. - .15 * edge);
  return VineSkin(paint, n, light, mix(.66, .47, v.id.w), .24 * petal, through, glow);
}

fn vinePlain(v: Vine, view: vec3f, px: f32) -> VineSkin {
  let part = v.id.x;
  let dice = v.id.z;
  var n = normalize(v.n);
  let above = dot(n, view) > 0.;
  n = select(-n, n, above);
  let green = vec3f(.03, .034, .014) + .12 * leafPigment(g.ivy.x - .25);
  if (part == VN_THROAT) {
    // Dark inside, pale outside.
    let outside = above;
    let pale = .086 + .5 * leafPigment(g.ivy.z + .1);
    let deep = vec3f(.018, .002, .006) * (.23 + .77 * v.uv.y);
    let paint = select(deep, pale * (.5 + .5 * v.uv.y), outside);
    return
      VineSkin(
        paint,
        n,
        select(.28, .8, outside),
        .76,
        select(.018, .18, outside),
        paint * f32(outside),
        vec3f(0.),
      );
  }
  if (part == VN_BRACT) {
    let u = v.uv.x;
    let s = v.uv.y;
    let clear = 1. - smoothstep(.04, .18, px);
    let keel = (1. - smoothstep(.04, .12 + px, abs(u))) * clear;
    let net = abs(fract(4.5 * s - .8 * abs(u)) - .5);
    var paint =
      mix(
        green * 1.5 + vec3f(.03, .035, .012),
        vec3f(.16, .17, .05),
        .5 * keel + .25 * clear * (1. - smoothstep(.05, .14 + px, net)),
      );
    paint = mix(paint, vec3f(.09, .03, .035), .35 * smoothstep(.5, 1., s) * dice);
    n = normalize(n + v.t * .15 * clear * (net - .25));
    return VineSkin(paint, n, .6 + .4 * s, .55, .4, paint * vec3f(1.8, 1.5, .5), vec3f(0.));
  }
  let curved = 1. - smoothstep(.4, 1.4, px);
  n = normalize(n + cross(v.t, n) * (1.8 * v.uv.x * curved));
  let ribs = 1. - .35 * smoothstep(.3, .5, abs(v.uv.x));
  let paint = mix(green * 1.35, vec3f(.13, .055, .04), .35 * dice * (1. - v.uv.y));
  return VineSkin(paint * ribs, n, mix(.5, 1., v.uv.y), .5, .5, paint, vec3f(0.));
}

fn vineBark(v: Vine, view: vec3f, px: f32) -> VineSkin {
  let old = v.uv.z;
  let dice = v.id.z;
  var n = normalize(v.n);
  let turn = 6.2831853 * v.uv.x;
  let place = v.uv.y;
  let S = cross(v.t, n);
  // Sample around closed rings so the grain flows across the tube seam.
  // Lose hairline splits first, then the broader streaks on a thin stem.
  let span = px / max(.0005, v.uv.w);
  let clear = 1. - smoothstep(.13, .58, span);
  let fine = 1. - smoothstep(.035, .17, span);
  let ring = vec2f(cos(turn), sin(turn));
  let drift = noise(1.5 * ring + vec2f(place * 1.64, 37. * dice));
  let groove = noise(5. * ring + vec2f(place * 2.46 + 2.2 * drift, 13. * dice));
  let fiber = noise(13. * ring + vec2f(2.7 * drift + 23. * dice, 7.8 * place));
  let streak = (groove - .5) * clear + .62 * (fiber - .5) * fine;
  let split = 1. - smoothstep(.018, .105, abs(groove + .12 * fine * (fiber - .5) - .405));
  // A narrow pale leaf scar sits on a swollen, reddish collar. Brown
  // shoots shade into ash-grey cork with dark fissures on older wood.
  let joint = fract(place + .5 + .06 * (drift - .5)) - .5;
  let collar = (1. - smoothstep(.018, .12, abs(joint))) * (1. - smoothstep(.005, .025, px));
  let scar = (1. - smoothstep(.006, .028, abs(joint + .021))) * clear;
  let shoot = vec3f(.036, .044, .009) + .125 * leafPigment(g.ivy.x - .22);
  let blush = sat(.62 * smoothstep(.4, .85, drift) + .55 * collar + .37 * old);
  let sprig = mix(shoot, vec3f(.118, .026, .013), blush);
  let wood =
    mix(vec3f(.041, .019, .009), vec3f(.164, .123, .087), sat(.19 + .61 * drift + .38 * (dice - .5)));
  var paint = mix(sprig, wood, smoothstep(.16, .82, old));
  paint *= (1. + streak * (.38 + .65 * old)) * (1. - .61 * clear * split * old);
  // Small crosswise flecks of cork interrupt the long fibres up close.
  var pale = scar * (.3 + groove);
  if (px < .004 && clear > 0.) {
    let fleck = noise(6. * ring + vec2f(31. * dice, 29. * place + 2. * groove));
    pale += smoothstep(.68, .87, fleck) * old * clear * (1. - smoothstep(.001, .004, px));
  }
  paint += vec3f(.083, .063, .039) * pale;
  // Damp, upward-facing ridges collect patches of olive lichen.
  let lid = smoothstep(.38, .89, n.y + .9 * (drift - .5) + .22 * v.id.w) * old;
  paint = mix(paint, vec3f(.049, .074, .017) * (1. + streak), .72 * lid * smoothstep(-.09, .14, streak));
  let ridge = streak * (.29 + .65 * old) - clear * old * .17 * sin(turn * 3.);
  n = normalize(n + S * ridge + v.t * (joint * collar * 3.6 + .21 * clear * (drift - .5)));
  paint *= 1. - .38 * v.id.w;
  // It is darkest where it lies on the stone.
  let open = mix(.22, 1., smoothstep(.12, .7, v.more.x));
  return
    VineSkin(
      paint,
      n,
      open,
      mix(.82, .34, max(v.id.w, .58 * (1. - old))),
      mix(.48, 1.22, v.id.w),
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
  let full = smoothstep(0., 1.2, vinePhase(code, a)) * vineDry(vineRoom(p));
  return VineLee(clip(warp(p)), vec3f(at, full));
}

@fragment
fn vineLeeFS(v: VineLee) -> ZonePixel {
  let r = length(v.at.xy);
  let dark = .5 * v.at.z * pow(max(0., 1. - r), 1.3);
  return zonePixel(vec4f(0., 0., 0., dark), Z_STONE);
}
