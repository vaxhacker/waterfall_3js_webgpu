// Heavy surges that come down stacked over each other, as in tall falls. The
// river sends more water over the lip now and then. Each surge keeps its place
// in release phase, so it falls with the water that carries it. It has a crisp
// lower front of hanging points and a torn tail, and it covers the surges
// released before it. Adding the marks instead would wash every front out.
// What a surge looks like depends on its kind. The numbers of each come from
// src/sim/surge-kinds.ts, with the sliders already applied.

struct Surge {
  cover: f32, // share of the light here that comes from a surge
  light: f32, // its brightness, about 1 just above a front
  shade: f32, // light left on the water behind
  body: f32, // share of the water behind that stays
  at: vec2f, // metres along the lip and up from the tip of the topmost surge
}

// Places in the list of kinds. Tongues, the first, need no name.
const ROCKETS = 1.;
const BILLOWS = 2.;
const ROLLS = 3.;
const TEARS = 4.;
const SMOKE = 5.;
const BEADS = 6.;

// The numbers of a kind, see surge-kinds.ts and the end of Globals.
struct SurgeLook {
  kind: vec4f,
  small: vec4f,
  large: vec4f,
  front: vec4f,
  tail: vec4f,
  life: vec4f,
  need: vec4f,
}

// Tongues with every slider where it starts. Most scenes with surges need no
// other kind, so their shader has these built in and leaves the rest out.
const TONGUES =
  SurgeLook(
    vec4f(0., 1., 0., 0.),
    vec4f(.06, 2.6, 23., .65),
    vec4f(.14, .95, 15., .85),
    vec4f(0., .5, .2, 0.),
    vec4f(1.15, .4, 0., 1.),
    vec4f(.31, 9., .22, .62),
    vec4f(.1, 0., 4., 1.),
  );

fn surgeLook() -> SurgeLook {
  if (!surgeKinds) {
    return TONGUES;
  }
  return
    SurgeLook(g.surgeKind, g.surgeSmall, g.surgeLarge, g.surgeFront, g.surgeTail, g.surgeLife, g.surgeNeed);
}

// How many surges a scene has, 0 to 1. Falls of a few metres have none.
fn surgeAmount() -> f32 {
  if (!realFalls || !surges || g.realClump.w <= 0.) {
    return 0.;
  }
  return g.realClump.w * realTallness(g.realLand.y) * openWater() * (1. - whiteIce());
}

// Fades all of it in over the first quarter of the slider and below the lip.
fn surgeShare(k: SurgeLook, amount: f32, age: f32) -> f32 {
  return smoothstep(0., .25, amount) * smoothstep(k.life.z, k.life.w, age);
}

// Water left between the surges. The lip keeps all of it.
fn surgeBetween(k: SurgeLook, amount: f32, age: f32) -> f32 {
  if (!surgeKinds) {
    return 1.;
  }
  return 1. - (1. - k.kind.y) * smoothstep(0., .25, amount) * smoothstep(.04, .3, age);
}

// Lumps push the sides of a jet about, by up to a quarter of a metre. Between
// jets that stand close they may use only part of the gap, or it fills up.
fn surgeCut() -> f32 {
  if (!surgeKinds || g.fallRibbons.y <= 0.) {
    return 1.;
  }
  let gap = .78 * g.fallRibbons.y * g.fallShape.x * g.jetSection.x / g.fallRibbons.x; // in metres
  return min(1., .6 * gap);
}

// How far a surge has turned to dust, 0 to 1, in clouds of its own.
fn surgeDust(k: SurgeLook, track: f32, release: f32, age: f32) -> f32 {
  if (!surgeKinds || k.kind.z <= 0.) {
    return 0.;
  }
  let cloud = realGrain(vec2f(2.3 * track + 7., 9. * release + 31.)).x;
  return sat(k.kind.z * (1.5 * smoothstep(.2, .85, age) + .7 * (cloud - .5) * smoothstep(.1, .4, age)));
}

// Falling water speeds up. Water on a face of rock soon slides at one speed.
// Returns the release phase to add, and how it packs what is drawn by phase.
fn surgeSlide(k: SurgeLook, age: f32) -> vec2f {
  if (!surgeKinds) {
    return vec2f(0., 1.);
  }
  let slide = .83 * k.front.w;
  return vec2f(slide * (age * age - age), 1. + slide * (2. * age - 1.));
}

// Straight lines between the values make points and notches, not domes.
fn surgeTear(p: vec2f) -> vec4f {
  return textureSampleLevel(grain, linear, (p + .5) / 512., 0.);
}

// Knots of foam: the same fronts again, many and small. Each is white over its
// lower part, fades upward and leaves the water below it dark. About -.5 to .6.
fn surgeKnots(x: f32, release: f32, wear: f32, size: vec2f, pixel: f32, seed: f32) -> f32 {
  let tear = surgeTear(vec2f(x * size.x * 3.1 + seed, release * 21. + seed)).xy - .5;
  let across = x * size.x + .5 * tear.y + seed;
  var knots = 0.;
  for (var k = 0; k < 2; k++) {
    let at = across + .5 * f32(k);
    let lane = floor(at);
    let side = 2. * abs(at - lane - .5);
    let own = textureLoad(grain, vec2i(vec2f(lane + 97. * f32(k), seed)) & vec2i(511), 0);
    let q = release * size.y + 7. * own.x + .55 * side + .9 * tear.x + wear;
    let mass = textureLoad(grain, vec2i(vec2f(lane + 31. * f32(k), floor(q) + seed)) & vec2i(511), 0).y;
    let up = 1. - fract(q);
    let front = (1. - smoothstep(.1, .9, up)) * smoothstep(0., .2 + 2. * pixel * size.y, up);
    knots += (1. - side) * (.25 + 1.5 * mass) * (front - .45);
  }
  return knots;
}

// The highest of the round lumps around a point: its place within it, and how
// high it stands there. Loose ones are larger and stray further, which can cut
// one off at the side of the cells looked at.
fn surgeLump(p: vec2f, loose: f32) -> vec3f {
  let first = floor(p - .5);
  var top = vec3f(0., 0., -1.);
  for (var j = 0; j < 4; j++) {
    let cell = first + vec2f(f32(j & 1), f32(j >> 1u));
    let own = textureLoad(grain, vec2i(cell) & vec2i(511), 0);
    let size = mix(.55, .6, loose) + mix(.3, .6, loose) * own.z * own.z;
    let q = (p - cell - .5 - mix(.5, .7, loose) * (own.xy - .5)) / size;
    let high = size * (1. - dot(q, q));
    if (high > top.z) {
      top = vec3f(q, high);
    }
  }
  return top;
}

// Light on heaps of foam in three sizes, each piled on the one before, at a
// place in metres. It comes from above and from the side of the sun, so the
// belly of each lump is dark. About -.8 to .8.
fn surgeHeaps(p: vec2f) -> f32 {
  // The lumps stand in rows, so their grid is turned, or the rows would run level
  // like brickwork.
  let turn = mat2x2f(.8, -.6, .6, .8);
  let sun = turn * vec2f(.35 * sign(g.sun.x), .8);
  var at = turn * (vec2f(4.6, 3.) * p) + .9 * (realGrain(2.3 * p + 9.).xy - .5);
  var light = 0.;
  var part = .75;
  for (var j = 0; j < 3; j++) {
    let lump = surgeLump(at, 0.);
    light += part * (dot(lump.xy, sun) + .35 * sqrt(sat(lump.z)) - .2);
    at = 2. * at + .5 * lump.xy + 17.;
    part *= .55;
  }
  return light;
}

// Drifting dust, 0 to 1: a broad, thin veil made of fine threads that curl.
fn surgeCloud(track: f32, release: f32) -> f32 {
  let x = track * g.surgeTail.w;
  let slow = realGrain(vec2f(1.3 * x + 5., 5. * release + 3.)).xy - .5;
  let curl = realGrain(vec2f(4.1 * x + 11., 14. * release + 2.)).xy - .5;
  // A stronger bend would fold over itself and draw rings.
  let p = vec2f(x + .45 * slow.x + .1 * curl.x, release + .04 * slow.y + .012 * curl.y);
  // Broad billows with rags between them, or their outlines would be too smooth.
  let veil = mix(realGrain(p * vec2f(1.9, 8.)).x, realGrain(p * vec2f(5.3, 19.) + 23.).w, .3);
  let thread = 1. - abs(2. * realGrain(p * vec2f(11., 14.) + 7.).y - 1.);
  let fine = 1. - abs(2. * realGrain(p * vec2f(27., 33.) + 3.).z - 1.);
  return veil * (.58 + .32 * thread + .32 * fine);
}

// What all surges at one point share.
struct SurgePoint {
  x: f32, // metres along the lip
  torn: f32, // the same, pushed about for ragged sides
  along: f32, // release phase but for the clock, larger is lower down
  age: f32, // flights since the lip
  fall: f32, // the same in release phase, which differs for water on rock
  edge: f32, // softness of a front in release phase
  heavy: f32, // how much water the river sends here
  relief: f32, // light and dark sides of the lumps of foam
  knots: f32, // small fronts and grit inside a surge
  crumb: f32, // fine wear of an edge
  streak: vec3f, // strands of a tail
  metres: f32, // height of one flight of release phase here
  dust: f32, // how far it has come apart
}

// One surge as a point sees it.
struct SurgeBody {
  side: f32, // 0 below its middle, 1 at its sides
  tip: f32, // release phase of its lowest point, in units
  local: f32, // release phase of the point here, from the same start
  unit: f32, // of release phase
  deep: f32, // how far the sides hang back, in units
  points: f32, // per metre
  strong: f32, // how solid it is, 0 to 1
  row: f32, // of the noise its points come from
  own: vec3f, // chance
  heft: f32, // extra light in the body behind the front
}

// Round lobes with a sharp crease between them, for an edge without points.
fn surgeLobe(p: vec2f) -> f32 {
  return 1. - abs(2. * realGrain(p).x - 1.);
}

// How far a front hangs back toward its sides: a V, or a round belly.
fn surgeBow(deep: f32, round: f32, side: f32) -> f32 {
  let v = deep * side * (.4 + .6 * side);
  if (round <= 0.) {
    return v;
  }
  return mix(v, deep * (1. - sqrt(max(0., 1. - side * side))), round);
}

// Light on the kinds other than Tongues. Up is in spacings from the front.
fn surgeLight(kind: f32, p: SurgePoint, up: f32, near: f32) -> f32 {
  if (kind == BILLOWS) {
    return .62 + .24 * smoothstep(0., .5, up);
  }
  // A white roller leads a thin, combed back.
  if (kind == ROLLS) {
    return .5 + .5 * exp(-5. * up) + .55 * near * p.knots + .3 * (p.streak.x - .5);
  }
  if (kind == SMOKE) {
    return .8 + .15 * exp(-3. * up) + .1 * (p.streak.z - .5);
  }
  return .55 + .45 * exp(-1.3 * up) + (.12 + .35 * near) * p.knots + .25 * p.relief + .35 * (p.streak.z - .5);
}

// Lay one surge over the water and over the older surges.
fn surgeOver(k: SurgeLook, under: Surge, p: SurgePoint, b: SurgeBody, size: f32) -> Surge {
  var s = under;
  let side = b.side;
  // Points merge and split on the way down.
  let row = b.row + 2.2 * p.age;
  let points = surgeTear(vec2f(p.x * b.points + 97. * b.own.x, row));
  let teeth = surgeTear(vec2f(p.x * b.points * 2.7 + 61. * b.own.y, row + 7.)).x;
  var lobe = points.x;
  if (k.front.x > 0.) {
    lobe = mix(lobe, surgeLobe(vec2f(p.x * b.points + 97. * b.own.x, row)), k.front.x);
  }
  // Young water has not stretched yet, which would leave its fronts flat.
  var depth = sqrt(.75 / max(.2, p.age));
  // Round heaps have shape enough. Deeper ones would end where the search does.
  if (surgeKinds && k.kind.x == BILLOWS) {
    depth = min(1., depth);
  }
  let hang =
    surgeBow(b.deep, k.front.x, side) * (.5 + b.own.z)
      + k.front.y * lobe * (1. - .3 * side)
      + k.front.z * teeth;
  let d = (b.tip - hang * depth) * b.unit - b.local + p.crumb; // up from the front
  let up = max(d, 0.) / size / b.unit;
  let inside = smoothstep(-p.edge, p.edge + .09 * b.unit * side * side, d);
  // A front throws the water right below it into shadow.
  let dark =
    1. - .6 * b.strong * (1. - side * side) * (1. - inside) * exp(min(d, 0.) / size / (.24 * b.unit));
  let tail =
    1. - smoothstep(
      .1,
      k.tail.x - k.tail.y * side,
      up * (.4 + 1.2 * p.streak.x) + 1.1 * (p.streak.y - .5) * sat(2. * up),
    );
  var cover = b.strong * inside * tail * smoothstep(1., .45, side);
  // Long trails end before the search for older surges does.
  if (surgeKinds && k.kind.x == BILLOWS) {
    cover *= 1. - smoothstep(.65, 1., up / (.5 * k.need.z - .85));
  } else if (surgeKinds && k.need.z >= 8.) {
    cover *= 1. - smoothstep(.7, 1., up / (.5 * k.need.z - .3));
  }
  if (surgeKinds) {
    cover *= 1. - p.dust;
  }
  // The knots stay near the front of a large surge too.
  let near = exp(-4. * up * max(1., size));
  var light =
    .44
      + .52 * exp(-2.4 * up)
      + (.1 + .2 * near) * p.relief
      + (.08 + .52 * near) * p.knots
      + .2 * near * (points.y - .5)
      + (1. - near) * (.6 * (p.streak.z - .5) + b.heft);
  if (surgeKinds && k.kind.x > 0.) {
    light = surgeLight(k.kind.x, p, up, near);
  }
  s.shade *= dark;
  s.light = mix(s.light * dark, light, cover);
  s.cover += cover * (1. - s.cover);
  // The foam of the next one starts at a ragged line.
  if (surgeKinds && k.kind.x == BILLOWS && cover > .5 + .8 * (p.streak.x - .5) + .7 * p.relief) {
    s.at = vec2f(p.x + 7. * b.own.x, (b.tip * b.unit - b.local) * p.metres + 9. * b.own.y);
  }
  return s;
}

// Lay the river's own surges of one size over the water, oldest first. Size is
// their spacing in release phase, lanes per metre, points per metre and depth
// in spacings. Beat is the clock in spacings. Share is how many of them come.
fn surgeLayer(
  k: SurgeLook,
  under: Surge,
  p: SurgePoint,
  size: vec4f,
  beat: vec2f,
  seed: f32,
  least: f32,
  share: f32,
) -> Surge {
  var s = under;
  let grow = g.surgeForm.x;
  let across = p.torn * (size.y / grow) + seed;
  let at = p.along / size.x - beat.y;
  let local = fract(at) * size.x;
  let first = floor(at) - beat.x;
  // One more can reach down here from above, with a soft front or the shadow
  // under it. Left out, it would end in a level line across the falls.
  let last = select(-1, -2, local < .5 * size.x);
  // Large ones hang and trail across more of their neighbours.
  for (var i = i32(ceil(k.need.z * max(1., grow))); i >= last; i--) {
    // Two sets of lanes overlap by half and take turns, so that each front
    // covers its neighbours. A lane holds one surge every other turn.
    let turn = 2. * first + f32(i);
    let odd = fract(.5 * turn);
    let lane = floor(across + odd);
    let cell = vec2f(2. * lane + 4. * odd + seed + 37. * floor(turn / 512.), turn);
    let own = textureLoad(grain, vec2i(cell) & vec2i(511), 0);
    let more = fract(own * vec4f(17.3, 31.7, 53.1, 11.9));
    // Each gathers at a height of its own, heavy ones first.
    let mass = .5 * own.z + p.heavy;
    let start = k.life.x + .45 * more.y - .25 * mass;
    let rare = .85 * fract(dot(own, vec4f(7.1, 3.7, 9.3, 5.9)));
    var strong =
      smoothstep(least, least + .24, mass)
        * smoothstep(start, start + .3, p.age)
        * smoothstep(rare, rare + .15, share);
    if (surgeKinds) {
      strong *= 1. - smoothstep(k.life.y - .35, k.life.y, p.age);
    }
    // Some hang over the side of their lane, which would cut them straight.
    let within = across + odd - lane;
    strong *= smoothstep(0., .12, min(within, 1. - within));
    if (strong <= 0.) {
      continue;
    }
    // The tip hangs off centre, so one side is steeper than the other.
    let wide = .3 + .2 * own.x;
    let lean = .9 * more.w - .45;
    let offset = across + odd - lane - .5 - (.5 - wide) * (2. * own.y - 1.) - lean * wide;
    let side = abs(offset) / (wide * select(1. + lean, 1. - lean, offset > 0.));
    if (side >= 1.) {
      continue;
    }
    s =
      surgeOver(
        k,
        s,
        p,
        SurgeBody(
          side,
          .5 * (f32(i) + own.w) + .6,
          local,
          size.x,
          size.w * grow,
          size.z,
          strong,
          512. * fract(turn / 128.) + seed,
          more.xyz,
          0.,
        ),
        grow,
      );
  }
  return s;
}

// Lay the surges sent by hand on top. Each is one broad mass that is whole
// from the lip on.
fn surgeSent(k: SurgeLook, under: Surge, p: SurgePoint) -> Surge {
  var s = under;
  for (var i = 0; i < 8; i++) {
    let sent = g.surgeSent[i];
    if (sent.z <= 0.) {
      break;
    }
    let own = surgeTear(vec2f(sent.w, 91.));
    let lean = .5 * own.x - .25;
    let offset = (p.torn - BRINK.x - 1.7 * g.cascade.y * sent.x) / (1.15 * sent.z) - lean;
    let side = abs(offset) / select(1. + lean, 1. - lean, offset > 0.);
    if (side >= 1.) {
      continue;
    }
    const unit = .2;
    s =
      surgeOver(
        k,
        s,
        p,
        SurgeBody(
          side,
          sent.y / unit + .4,
          p.fall,
          unit,
          .68 * sent.z * k.need.w,
          13.,
          smoothstep(0., .08, p.age),
          sent.w,
          own.yzw,
          .16,
        ),
        1.35 * sent.z,
      );
  }
  return s;
}

// How much of a push sent by hand is at a point of a whole sheet, 0 to 1.
fn surgePushed(x: f32, fall: f32) -> f32 {
  var most = 0.;
  for (var i = 0; i < 8; i++) {
    let sent = g.surgeSent[i];
    if (sent.z <= 0.) {
      break;
    }
    let side = (x - BRINK.x - 1.7 * g.cascade.y * sent.x) / (.62 * sent.z);
    let up = (sent.y - fall) / (.24 * sent.z) - .35 * side * side;
    most =
      max(most, smoothstep(0., .12, up) * (1. - smoothstep(.55, 1.2, up)) * exp(-side * side * side * side));
  }
  return most;
}

// Small, hard glints on clear water, taller than wide, 0 to 1.
fn surgeGlints(x: f32, release: f32, lanes: f32, rows: f32) -> f32 {
  let spark = surgeTear(vec2f(x * lanes + 7., release * rows + 2.));
  let cut = surgeTear(vec2f(1.7 * x * lanes + round(.4 * rows) * release, round(.6 * rows) * release + 5.)).z;
  return spark.y * smoothstep(.6, .78, .6 * spark.x + .4 * cut);
}

// A clear sheet that opens into a net: tall ovals side by side, first small,
// then so wide that only strings are left between them. It opens in pushes, so
// whole water and torn water lie in turns. Returns how much water is left here,
// how close the edge of a hole is and how much it glints, all 0 to 1.
fn surgeNet(k: SurgeLook, track: f32, release: f32, age: f32, pixel: f32) -> vec3f {
  let lanes = k.small.y / g.surgeForm.x;
  // Whole numbers here and below, or the net would jump when the clock starts again.
  let rows = round(1. / (k.small.x * k.tail.x));
  let bend = realGrain(vec2f(1.9 * track + 2., 4. * release + 6.)).xy - .5;
  let p = vec2f((track + .14 * bend.x * age) * lanes, rows * release);
  let curl = realGrain(vec2f(.6 * p.x + 1., round(.5 * rows) * release + 4.)).xy - .5;
  let oval = surgeLump(p + vec2f(.8, .6) * curl, 1.).z;
  // Some strings never let go. They join what hangs to the foot.
  let string = realGrain(vec2f(1.3 * p.x + 4., round(.125 * rows) * release + 11.)).z;
  let push = realGrain(vec2f(k.large.y / g.surgeForm.x * track + 31., release / k.large.x + 17.)).z;
  let open =
    1.15
      - .8 * smoothstep(k.life.x, .7, age + .7 * (push - .5) * smoothstep(.05, .3, age))
      + .35 * smoothstep(.6, .74, string);
  let soft = .05 + pixel * lanes;
  let left = 1. - smoothstep(open - soft, open + soft, oval);
  // Water draws back into a bright rim round each hole.
  let rim = sqrt(left) * exp(-max(0., open - oval) / .16) * smoothstep(k.life.x, k.life.x + .2, age);
  return vec3f(left, rim, left * surgeGlints(p.x / lanes, release, 3. * lanes, 3. * rows));
}

// Many thin strings, each broken into knots of its own. Returns how much
// water there is and how bright it is.
fn surgeStrings(
  k: SurgeLook,
  track: f32,
  along: f32,
  release: f32,
  age: f32,
  pixel: f32,
  push: f32,
) -> vec2f {
  let lanes = k.small.y / g.surgeForm.x;
  let sway = realGrain(vec2f(1.7 * track + 3., 3. * release + 1.)).x - .5;
  let x = track * lanes + .9 * sway * age;
  let shake = surgeTear(vec2f(9. * track, 70. * release)).x - .5;
  // Strings hang in bundles with bare rock between them.
  let bundle = realGrain(vec2f(k.large.y * track + 13., release + 2.)).x;
  let few = .62 - .35 * g.surgeForm.y - .75 * (bundle - .5);
  var most = vec2f(0., .5);
  for (var n = 0; n < 3; n++) {
    let at = x + .333 * f32(n);
    let lane = floor(at);
    let own = textureLoad(grain, vec2i(vec2f(lane + 61. * f32(n), 17.)) & vec2i(511), 0);
    let wide = .05 + .2 * own.x * own.x * own.x + .15 * push;
    let side = (at - lane - .5 - .4 * (own.y - .5) + .12 * shake) / wide;
    if (abs(side) > 1.6) {
      continue;
    }
    let core = 1. - smoothstep(.5, 1. + pixel * lanes / wide, abs(side));
    // Knots come at uneven steps, and their sides hang back.
    let uneven = realGrain(vec2f(lane + 43. * f32(n), 9. * release + 5.)).y;
    let q = along / k.small.x - g.surgeBeat.y + 7. * own.z + 1.1 * uneven - .5 * k.need.w * side * side;
    let up = 1. - fract(q);
    let turn = floor(q) - g.surgeBeat.x;
    let mass = textureLoad(grain, vec2i(vec2f(lane + 31. * f32(n), turn)) & vec2i(511), 0).x;
    let knot = smoothstep(0., .1, up) * exp(-up * 3. / k.tail.x) * (.15 + 1.1 * mass);
    let strong = smoothstep(few, few + .25, own.w + .3 * push);
    let young = 1. - smoothstep(.0, .35, age);
    let here = core * strong * (.2 + .25 * young + knot);
    if (here > most.x) {
      most = vec2f(here, .6 + .45 * knot);
    }
  }
  return min(most, vec2f(1.));
}

// The kinds that are one sheet of water rather than many pushes.
fn surgeSheet(k: SurgeLook, track: f32, flight: f32, age: f32, pixel: f32, amount: f32) -> Surge {
  let slide = surgeSlide(k, age).x;
  let along = flight + slide;
  let release = along - g.surgeForm.z;
  let share = surgeShare(k, amount, age);
  let dust = surgeDust(k, track, release, age);
  let push = surgePushed(track, age + slide);
  let streak = realGrain(vec2f(24. * track + 3., 5. * release + 7.));
  let body = surgeBetween(k, amount, age) * (1. - .9 * share * dust);
  var s = Surge(0., .7, 1., body, vec2f(0.));
  if (k.kind.x == TEARS) {
    let net = surgeNet(k, track, release, age, pixel);
    // Glass above, white strings below.
    let white = smoothstep(.35, 1.05, age + .5 * (streak.x - .5));
    let film = .22 + .3 * streak.z + .36 * white;
    s.cover = max(max(net.x * max(film, net.z), .7 * net.y), push);
    s.light = .52 + .16 * white + .26 * net.y + .5 * net.z + .35 * (streak.y - .5);
    // The dark glass ends before the rim does, or it draws a line round each hole.
    let glass = net.x * net.x * net.x;
    s.shade = mix(1., .6, glass);
    s.body *= mix(.03, 1., glass);
  } else {
    let string = surgeStrings(k, track, along, release, age, pixel, push);
    s.cover = string.x;
    s.light = string.y + .2 * (streak.x - .5);
  }
  s.cover *= share * (1. - dust);
  s.shade = mix(1., s.shade, share);
  return surgeDrift(s, track, release, share * dust);
}

// How much water the river sends here. Tongues keep to its heavy columns and
// come in bursts. Even the heaviest water leaves room between them. The other
// kinds spread over the whole lip.
fn surgeHeavy(kind: f32, track: f32, run: f32) -> f32 {
  if (surgeKinds && kind > 0.) {
    return .1;
  }
  let column = realColumn(track, run, realDrift(track, run)).x;
  let burst = realGrain(vec2f(1.1 * track + 51., clockCells(fallFlight(run), 3.1, 13.))).x;
  return min(.4, .45 * sat(.5 + 2.2 * column) + .6 * burst - .19);
}

// What has come apart hangs in the air as thin, drifting cloud.
fn surgeDrift(s: Surge, x: f32, release: f32, dust: f32) -> Surge {
  let cloud = surgeCloud(x, release);
  let veil = .75 * dust * smoothstep(.22, .66, cloud);
  return
    Surge(
      s.cover + veil * (1. - s.cover),
      mix(max(0., s.light), .72 + .3 * cloud, veil / max(.001, s.cover + veil * (1. - s.cover))),
      s.shade,
      s.body,
      s.at,
    );
}

// The kinds made of many pushes, each in a lane of its own.
fn surgePushes(k: SurgeLook, track: f32, flight: f32, age: f32, pixel: f32, amount: f32) -> Surge {
  let share = surgeShare(k, amount, age);
  if (share <= 0. && g.surgeSent[0].z <= 0.) {
    return Surge(0., 1., 1., surgeBetween(k, amount, age), vec2f(0.));
  }
  let slide = surgeSlide(k, age);
  var along = flight;
  let dust = surgeDust(k, track, flight + slide.x - g.surgeForm.z, age);
  // Puffs of dust hang at different heights, or a gap would run level across.
  if (surgeKinds && k.kind.x == SMOKE) {
    along += .1 * sin(1.2 * track + 1.) + .045 * sin(2.9 * track + 4.);
  }
  var step = pixel / (9. * max(.1, age)); // a pixel in release phase
  var soft = max(step, .0015);
  if (surgeKinds) {
    along += slide.x;
    step *= slide.y;
    soft = max(step, .0015) + .06 * dust + k.tail.z;
  }
  // Fine marks count from a clock that stays short. They repeat with it only
  // if they come in whole numbers per flight.
  let release = along - g.surgeForm.z;
  let wander = realGrain(vec2f(3.1 * track + 5., 14. * release + 3.)) - .5;
  let barb = surgeTear(vec2f(9. * track + 5., 85. * release + 3.)) - .5;
  let x = track + .12 * wander.x * age;
  // Lumps of foam in two sizes, and the same a little nearer the light.
  let lump = vec2f(29. * x + 3., 58. * release + 9.);
  let small = vec2f(78. * x + 12., 157. * release + 28.);
  let light = vec2f(.35 * sign(g.sun.x), -.5);
  let foam = mix(realGrain(lump), realGrain(small), vec4f(.45, .45, .5, .5));
  let relief = foam.x - mix(realGrain(lump + light).x, realGrain(small + 1.6 * light).x, .45);
  let streak =
    .6 * realGrain(vec2f(24. * x + 3., 5. * release + 7.)) + .4 * realGrain(
      vec2f(57. * x + 3., 14. * release + 37.),
    );
  let crumb = surgeTear(vec2f(74. * x + 5., 190. * release + 3.)).xy - .5;
  let grit =
    (surgeTear(vec2f(171. * x + 9., 440. * release + 5.)).xy - .5) * (1. - smoothstep(
      .3,
      1.1,
      max(171. * pixel, 440. * step),
    ));
  let knots =
    surgeKnots(x, release, .5 * crumb.x, vec2f(8., 34.), step, 3.)
      + .7 * surgeKnots(x, release, .7 * crumb.y, vec2f(19., 71.), step, 71.)
      + .45 * (crumb.x + crumb.y)
      + .6 * (grit.x + grit.y);
  // What wears a front along the fall changes slower than the front itself.
  // More of it would cut the tips off into blobs.
  let p =
    SurgePoint(
      x,
      x + (.05 * barb.x + .04 * (foam.w - .5)) * age,
      along + .03 * wander.y + .004 * barb.y + .005 * (foam.z - .5),
      age,
      age + slide.x,
      soft,
      surgeHeavy(k.kind.x, track, along),
      relief,
      knots,
      .0035 * crumb.x + .0015 * grit.x,
      streak.xyz,
      12.8 * age / slide.y,
      dust,
    );
  var s = Surge(0., .6, 1., 1., vec2f(track, 10. * release));
  // Between billows there is foam too, or an empty lane would show as a box.
  if (surgeKinds && k.kind.x == BILLOWS) {
    s.cover = .65 * k.kind.y;
    s.light = .5;
  }
  // The water that makes a surge. A higher slider needs less of it. Too many
  // small ones would look like scales.
  let least = mix(.66, .45, amount);
  for (var n = 0.; n < 3.; n += 1.) {
    let more = g.surgeForm.y - n;
    if (more <= 0. || share <= 0.) {
      break;
    }
    s = surgeLayer(k, s, p, k.small, g.surgeBeat.xy, 41. + 113. * n, least + k.need.x, more);
    s = surgeLayer(k, s, p, k.large, g.surgeBeat.zw, 7. + 113. * n, least + k.need.y, more);
  }
  // Between surges the falls run thinner than before.
  s =
    surgeSent(
      k,
      Surge(
        share * s.cover,
        s.light,
        mix(1., .85 * s.shade, share),
        surgeBetween(k, amount, age) * (1. - .9 * share * dust),
        s.at,
      ),
      p,
    );
  if (!surgeKinds) {
    return s;
  }
  if (k.kind.x == BILLOWS) {
    // Dark ridges of heaped water run down the fall. Pale, smooth water streams
    // between them. The heaps make the sides of the ridges ragged.
    let heaps = surgeHeaps(s.at);
    let lane = realGrain(vec2f(3.4 * x + 19., 2. * release + 23.));
    let ridge = smoothstep(.4, .62, .7 * lane.x + .3 * lane.y + .12 * heaps) * smoothstep(.1, .35, age);
    s.light =
      s.light * mix(1.12 + .35 * heaps, .6 + .8 * heaps, ridge)
        + (.12 + .18 * ridge) * p.knots
        + .25 * (1. - ridge) * (p.streak.z - .5);
  }
  return surgeDrift(s, x, release, share * dust);
}

// How much stays of the thin skins in front of the water, 0 to 1. They go where
// the water behind them goes, or they would hang in the air as a clear sheet.
fn surgeSkins(track: f32, flight: f32, age: f32, amount: f32) -> f32 {
  let k = surgeLook();
  let dust = surgeDust(k, track, flight + surgeSlide(k, age).x - g.surgeForm.z, age);
  return surgeBetween(k, amount, age) * (1. - .95 * dust * surgeShare(k, amount, age));
}

// Metres along the lip, release phase but for the clock, age in flights, pixel
// in metres and the amount of surges.
fn surgeWater(track: f32, flight: f32, age: f32, pixel: f32, amount: f32) -> Surge {
  let look = surgeLook();
  let kind = look.kind.x;
  if (surgeKinds && (kind == TEARS || kind == BEADS)) {
    return surgeSheet(look, track, flight, age, pixel, amount);
  }
  return surgePushes(look, track, flight, age, pixel, amount);
}
