// Mist that belongs to the falls: a veil shed by the lower sheet, a bank
// at the landing, a rising column and a cloud spilling over a dry lip. Its shape
// is a function of the point, the settings and the signed flow clock. No
// frame reads an earlier one, so pause, reverse, scrub and Photo all repeat.
const MIST_ROWS = 9u;
// The lip stands this far above the pool in every scene. LIP in sim/nappe.ts.
const MIST_DROP = 6.4;
// The camera's planes, as in post.wgsl.
const MIST_NEAR = .07;
const MIST_CLIP = .9995625;
// Rising air slows as it climbs: height is 1-exp(-1.5 age/life) of the way
// to the top, scaled so that it arrives when its age is one life.
const MIST_SLOW = 1.5;
const MIST_CLIMB = .7769;
// Seconds, as a share of that life, over which the plume keeps its feed.
const MIST_PAST = 1.2;

// The sheet's outline at one height, and the share of the fall time the water
// took to get there. The local veil weight occupies padding in the 48-byte row.
struct MistRow {
  left: vec3f,
  travel: f32,
  middle: vec3f,
  veil: f32,
  right: vec3f,
}

// Everything about the plume that does not depend on the point in the air.
struct MistPlume {
  axis: vec2f, // along the landing
  middle: vec2f, // its centre
  ground: f32, // height of the pool or floor there
  wide: f32, // half its length
  bow: f32, // how far its middle stands out
  tall: f32, // see mistTall
  skirt: f32, // height of the bank
  top: f32, // height of the column
  life: f32, // seconds to climb it
  wind: f32, // speed of the air that carries it off
  reach: f32, // how far the bank spreads past the ends
  onset: f32, // share of the drop at which the veil starts
  dense: f32, // water in each metre of the bank
  thin: f32, // and of the column
  flow: f32, // root of the sheet's feed now, 1 for ordinary falls
}

struct Mistfall {
  lip: vec3f,
  wide: f32,
  ground: f32,
  drift: f32, // lateral offset at the landing, in metres
  bend: vec2f,
}

// The box low to high holds all of the mist. Feeds are the plume's own past,
// newest first, and lanes the feet of the narrow side streams.
struct MistField {
  low: vec3f,
  high: vec3f,
  plume: MistPlume,
  feeds: array<vec4f, 4>,
  lanes: array<vec4f, 4>,
  rows: array<MistRow, 9>,
  spill: Mistfall,
}

// The part of the picture the mist can reach, then its nearest depth, the
// far/near ratio, visibility and the linear depth span (zero for logarithmic slices).
struct MistView {
  rect: vec4f,
  span: vec4f,
}

@group(1) @binding(0) var<storage, read_write> mistField: MistField;
@group(1) @binding(1) var<storage, read_write> mistFrame: MistView;
@group(1) @binding(2) var mistOut: texture_storage_3d<rgba16float, write>;
@group(1) @binding(3) var mistNoise: texture_3d<f32>;
@group(1) @binding(4) var mistRepeat: sampler;
@group(1) @binding(5) var mistCalm: texture_3d<f32>;
@group(1) @binding(6) var mistClamp: sampler;

@group(1) @binding(0) var<storage, read> mistSight: MistView;
@group(1) @binding(1) var mistVolume: texture_3d<f32>;
@group(1) @binding(2) var mistDepth: texture_depth_2d;
@group(1) @binding(5) var<storage, read> mistPlaced: MistField;

// 0 for a 6.4 m fall, 1 from about 60 m.
fn mistTall() -> f32 {
  return sat(log2(max(1., g.realLand.y / MIST_DROP)) / 3.3);
}

// The arriving water now, then every two seconds back. See cascade.ts.
fn mistMemory(i: u32) -> f32 {
  if (i == 0u) {
    return arrivalFlow(1.);
  }
  let word = u32(select(g.realMist.w, g.realMist.z, i < 4u));
  let level = f32((word >> (8u * ((i - 1u) % 3u))) & 255u) / 255.;
  return 24. * level * level;
}

// The water that made mist of this age. Later changes of the tap leave mist
// already in the air alone.
fn mistFeed(age: f32) -> f32 {
  let u = clamp(.5 * age, 0., 5.9999);
  let i = u32(u);
  return mix(mistMemory(i), mistMemory(i + 1u), fract(u)) * flowPulse(-age - g.fallPace.z);
}

// The same path the spray leaves from, at any height of the fall.
fn mistRelease(lane: u32, x: f32, t: f32, flow: f32) -> vec3f {
  let s = stream(lane);
  let h = t * t;
  // Water that runs down rock lands at its foot, with no throw. See slideLanding.
  if (g.impactAxis.w == 0.) {
    return
      vec3f(
        -.53 + 2. * x * g.impactSpan.x * mix(.13 + .87 * flow, 1., g.ice.x),
        s.z * (1. - h),
        mix(s.w, -3.14 + 3.02 * g.impactSpan.w, t),
      );
  }
  let span = s.y * g.cascade.y * mix(.13 + .87 * flow, 1., g.ice.x) * (.94 + g.cascadePhase.w * h);
  var p =
    vec3f(
      s.x + span * x + (.19 + .38 * g.jetFlight.x) * h,
      s.z * (1. - h),
      s.w + t * (1.48 + .75 * flow) * g.impactAxis.w,
    );
  if (g.fallShape.x > 0.) {
    p = siteFlight(sculptFall(p, s, x, t, span), x, t, flow);
  }
  return p;
}

fn mistGround(p: vec2f) -> f32 {
  if (g.checkTone.y > 0.) {
    return floorLevel(p);
  }
  return poolStage();
}

fn mistStrength() -> f32 {
  return pow(g.optics.w, .75) * g.rebound.w * openWater() * (1. - g.ice.x);
}

// The energy of the landing relative to an ordinary 6.4 m fall.
fn mistHeft(flow: f32) -> f32 {
  return pow(max(.001, flow * flow * g.physics.x / (9.81 * max(.4, g.cascade.y))), .333);
}

// How far the column climbs, in metres.
fn mistRise() -> f32 {
  return
    min(7.2, 1.45 * sqrt(max(1., g.realLand.y / MIST_DROP)))
      * pow(max(.02, g.realLand.w), .333)
      * sqrt(g.mistFlow.x / 1.5);
}

// Share of the drop where a sheet of this height begins to break up. The
// length that stays whole grows with the root of the height.
fn mistOnset() -> f32 {
  return sat(1.976 * inverseSqrt(max(MIST_DROP, g.realLand.y)));
}

// The strongest feed still in the air. The plume keeps the size that water
// gave it until its mist has gone, so a stopped fall clears from below.
fn mistMost(life: f32) -> f32 {
  var most = 0.;
  for (var k = 0u; k < 16u; k++) {
    most = max(most, mistFeed(life * MIST_PAST * f32(k) / 15.));
  }
  return sqrt(max(0., most) / 10.5);
}

fn mistPlan() -> MistPlume {
  let l = mistRelease(0u, -.5, 1., 1.);
  let c = mistRelease(0u, 0., 1., 1.);
  let r = mistRelease(0u, .5, 1., 1.);
  let chord = r.xz - l.xz;
  var m: MistPlume;
  m.axis = chord / max(.1, length(chord));
  m.middle = .5 * (l.xz + r.xz);
  m.ground = mistGround(m.middle);
  m.wide = max(.05, .5 * length(chord));
  m.bow = dot(c.xz - m.middle, vec2f(-m.axis.y, m.axis.x));
  m.tall = mistTall();
  m.life = mix(4.8, 9.6, m.tall);
  let heft = mistHeft(max(.25, mistMost(m.life)));
  // Even steps up to 1, then slower ones.
  let amount = min(g.realLand.w, pow(g.realLand.w, .8));
  // Heavy falls hide their lower half, light ones only the landing. A
  // small fall keeps a low bank however much mist is asked for.
  let swell = mix(amount, amount * amount, m.tall);
  // Plume height and Mist lift can both be zero.
  m.skirt = max(.05, mix(.41, .92, m.tall) * heft * g.plunging.x * (.35 + .65 * swell));
  m.top = max(.1, mistRise() * sqrt(heft));
  m.wind = g.physics.y * mix(.8, .42, m.tall);
  m.reach = mix(.6, 1.45, m.tall) * g.plunging.y;
  m.dense = mix(6. * sqrt(amount), 2.4 * amount, m.tall) * mistStrength();
  // Light mist leaves the upper falls clear. Heavy mist hangs before them.
  m.thin = mix(.13, .25, m.tall) * pow(g.realLand.w, 1.35) * mistStrength();
  m.onset = .8 * mistOnset();
  m.flow = sqrt(max(0., mistFeed(0.)) / 10.5);
  return m;
}

// Distance the wind has carried mist of this age. New mist still moves with
// the water. The flat banks in motes.wgsl gather speed the same way.
fn mistCarried(wind: f32, age: f32) -> f32 {
  return wind * (age - log(1. + 1.2 * age) / 1.2);
}

// A box around everything the settings allow. It does not follow the eddies
// or an ordinary change of flow, or the grid would slide through the mist.
fn mistBounds(m: MistPlume) {
  let flow = max(sqrt(max(10.5, g.fluid.x) / 10.5), mistMost(m.life));
  var low = vec3f(99.);
  var high = vec3f(-99.);
  let lanes = select(1u, 5u, g.entrain.w > 0. && g.plunging.z == 0.);
  for (var lane = 0u; lane < lanes; lane++) {
    for (var j = 0u; j < 5u; j++) {
      let p = mistRelease(lane, .25 * f32(j) - .5, 1., flow);
      low = min(low, p);
      high = max(high, p);
    }
  }
  let ground = mistGround(.5 * (low.xz + high.xz));
  let heft = mistHeft(flow);
  // The veil alone needs no room for a column.
  let on = step(.0001, g.realLand.w);
  let rise = mistRise() * heft * 1.34 * on;
  let reach = (.75 + 1.1 * m.tall) * g.plunging.y * heft + .3 * rise;
  let drift = mistCarried(m.wind, 1.14 * m.life) * on;
  mistField.low = vec3f(low.x - reach + min(0., drift), ground - .1, low.z - 1.5 - .1 * rise);
  mistField.high =
    vec3f(
      high.x + reach + max(0., drift),
      ground + max(1.22 * rise + .36, MIST_DROP * (1.1 - .8 * mistOnset()) + .3),
      high.z + reach,
    );
}

// Fit a bank of cold air to the brink at full width even if the river is dry.
// Two end samples retain the sweep of a horseshoe or a sloping sill.
fn placeMistfall() {
  let offset = .5 * g.mistfallRoute.x;
  let a = mistRelease(0u, -.5, 0., 1.);
  let b = mistRelease(0u, .5, 0., 1.);
  let lip = mistRelease(0u, offset, 0., 1.) + vec3f(0., .24, 0.);
  let wide = max(.28, .5 * abs(b.x - a.x)) * g.mistfall.z;
  // Sample either side of the chosen source. Keep the full width setting
  // available even when the source sits right at an end of the lip.
  let left = mistRelease(0u, max(-.5, offset - .5), 0., 1.).z;
  let right = mistRelease(0u, min(.5, offset + .5), 0., 1.).z;
  let bend = vec2f(.5 * (right - left), .5 * (left + right) - lip.z);
  let landing = vec2f(g.mistfallRoute.y, g.mistfallRoute.z);
  let directed = g.mistfallRoute.w >= .5;
  let ground = mistGround(lip.xz + vec2f(select(0., landing.x, directed), landing.y));
  let flight = max(.1, lip.y - ground) / g.mistfall.y;
  let carried = clamp(mistCarried(.35 * g.physics.y, flight), -4., 4.);
  let drift = select(carried, landing.x, directed);
  mistField.spill = Mistfall(lip, wide, ground, drift, bend);

  // The shared volume must cover the path through both turns, including a
  // pool run that heads back across the direction of the falling curtain.
  let extent = wide + 1.7 + .36 * g.mistfall.w;
  let arc = abs(bend.x) + abs(bend.y);
  let end = drift + g.mistfallPool.x * (.95 + g.mistfall.w);
  let low = vec3f(lip.x - extent + min(0., min(end, drift)), ground - .35, lip.z - arc - 2.8);
  let high = lip + vec3f(extent + max(0., max(end, drift)), 1.8, arc + landing.y + 1.85 + g.mistfall.w);
  if (g.realLand.z + g.realLand.w > 0.) {
    mistField.low = min(mistField.low, low);
    mistField.high = max(mistField.high, high);
  } else {
    mistField.low = low;
    mistField.high = high;
  }
}

// Unroll the path into metres across, along and normal to the curtain.
// The upper quarter turn rolls out of the cloud, the lower one spreads
// over the pool. A wisp follows the same coordinate through both bends.
fn mistfallPath(p: vec3f, m: Mistfall) -> vec3f {
  let drop = m.lip.y - p.y;
  let height = max(.3, m.lip.y - m.ground - .28);
  let t = sat(drop / height);
  let foot = min(.82, .4 * height);
  let reach = g.mistfallRoute.z;
  let r = min(reach, .45 * height);
  // A shallow fall leaves less space for the upper bend. Complete the
  // requested throw over the remaining descent before the lower bend.
  let z = p.z - m.lip.z - (reach - r) * smoothstep(r, height - foot, drop);
  // Invert the direction of travel over the pool. Heading is measured from
  // straight out. Along the central path, one metre always costs one metre
  // of runout, even when travelling almost parallel to the cliff.
  let heading = g.mistfallPool.xy;
  let run = max(0., z - r - foot) * smoothstep(.5 * height, height, drop) / max(.25, heading.y);
  let x = p.x - m.lip.x - m.drift * t * t - run * heading.x;
  let u = clamp(x / m.wide, -1., 1.);
  let outward = z + run * (1. - heading.y) - dot(m.bend, vec2f(u, u * u)) * (1. - .4 * t);
  var along = drop + .571 * r;
  var normal = outward - r;
  if (drop < r) {
    let q = vec2f(max(0., outward), r - drop);
    along = min(0., outward) + r * atan2(q.x, q.y);
    normal = length(q) - r;
  } else if (drop > height - foot) {
    let q = vec2f(max(0., foot - normal), drop - height + foot);
    along = height - foot + .571 * r + max(0., normal - foot) + foot * atan2(q.y, q.x);
    normal = foot - length(q);
  }
  return vec3f(x, along, normal);
}

fn mistfallBody(q: vec3f, m: Mistfall) -> f32 {
  // Compensate for the changing length of the upper quarter turn.
  let limit = .45 * max(.3, m.lip.y - m.ground - .28);
  let end = m.lip.y - m.ground + .5 + .571 * (min(g.mistfallRoute.z, limit) - min(1.35, limit));
  let run = max(0., q.y - end);
  let fade = smoothstep(-2.5, -.3, q.y) * (1. - smoothstep(.25 * g.mistfall.w, .95 + g.mistfall.w, run));
  let landing = smoothstep(end - 1.7, end + .7, q.y);
  let rim = 1. - smoothstep(.3, 2.2, q.y);
  let width = m.wide + .5 * landing + .36 * run;
  let edge = max(0., abs(q.x) - .83 * width) / (.24 + .18 * width + .28 * landing);
  let depth = q.z / (.48 + .27 * rim + .38 * landing);
  return g.mistfall.x * fade * exp(-edge * edge - depth * depth) / (1. + .38 * run);
}

fn hasBankMist() -> bool {
  return g.bankMist.x + g.bankMist.y > 0.;
}

// The river mesh uses channelSection and siteCrest too. When there is no
// upstream channel, follow the lower pool shoulders instead, with the same
// widening law as bankScale in planting.ts. Return left, right and waterline.
fn bankMistSection(d: f32) -> vec3f {
  if (g.channel.x > 0.) {
    let section = channelSection(d);
    let half = section.y + siteCrest(.5, d).x;
    return vec3f(section.x - half, section.x + half, section.z + g.channel.w * smoothstep(0., 1.55, d));
  }
  let scale = 1. + (g.bankPool.x - 1.) * sat((d - g.bankPool.y) / 6.);
  return vec3f(vec2f(-3.23, 2.2) * scale, poolStage());
}

fn placeBankMist() {
  let river = g.channel.x > 0.;
  let length = select(9., g.channel.x, river);
  var low = vec3f(1e4);
  var high = vec3f(-1e4);
  for (var i = 0; i <= 24; i++) {
    let d = f32(i) / 24. * length;
    let s = bankMistSection(d);
    let z = select(d, BRINK.z - d, river);
    low = min(low, vec3f(s.x, s.z, z));
    high = max(high, vec3f(s.y, s.z, z));
  }
  low -= vec3f(1.4, .55, .6);
  high += vec3f(1.4, 1.65 * g.bankMist.w + .42, 2.4);
  if (g.realLand.z + g.realLand.w + g.mistfall.x > 0.) {
    low = min(low, mistField.low);
    high = max(high, mistField.high);
  }
  mistField.low = low;
  mistField.high = high;
}

fn bankMistBody(p: vec3f) -> f32 {
  let river = g.channel.x > 0.;
  var d = select(p.z, BRINK.z - p.z, river);
  let end = select(9., g.channel.x, river);
  if (d < -2.4 || d > end + .5) {
    return 0.;
  }
  // Near a curved lip each shore can start at a different world Z.
  if (river && d < 5.) {
    let rim = channelZ(p.x, 0.) - BRINK.z;
    d += rim * (1. - smoothstep(0., min(5., end), d));
  }
  let fade = smoothstep(-.18, .55, d) * (1. - smoothstep(end - .95, end + .26, d));
  let s = bankMistSection(clamp(d, 0., end));
  let height = (p.y - s.z) / g.bankMist.w;
  if (height < -.4 || height > 1.6) {
    return 0.;
  }
  let edge = vec2f(p.x - s.x, s.y - p.x);
  let spread = min(g.bankMist.z, .54 * (s.y - s.x));
  let near = smoothstep(vec2f(-.83), vec2f(.03), edge);
  let far = 1. - smoothstep(vec2f(.05 * spread), vec2f(1.42 * spread), edge);
  return
    dot(g.bankMist.xy, near * far) * fade * smoothstep(-.4, .02, height) * (1. - smoothstep(.1, 1.6, height));
}

fn bankMistVelocity() -> vec3f {
  return vec3f(g.physics.y * .17, .045, .24 + .13 * clamp(g.inlet.z, -1., 3.));
}

fn bankMistAir(p: vec3f) -> f32 {
  let body = bankMistBody(p);
  if (body <= .0001) {
    return 0.;
  }
  let velocity = bankMistVelocity();
  let roll = mistEddy(p, velocity, vec3f(.42, .86, .36));
  let curl = mistEddy(p + .25 * (roll.yzw - .5), velocity, vec3f(1., 1.8, .85));
  let air = smoothstep(.24, .77, .72 * roll.x + .28 * curl.y);
  return body * (.09 + 2.1 * air * air);
}

fn mistfallAir(p: vec3f) -> f32 {
  let m = mistField.spill;
  let q = mistfallPath(p, m);
  if (abs(q.z) > 2.4 || abs(q.x) > m.wide + 2. + .4 * g.mistfall.w) {
    return 0.;
  }
  let speed = vec3f(0., g.mistfall.y, 0.);
  let billow = mistEddy(q, speed, vec3f(.22, .16, .25)) - .5;
  let fold = q + vec3f(.38, .48, .77) * billow.wyz * g.mistfallPool.z;
  let body = mistfallBody(fold, m);
  if (body < .001) {
    return 0.;
  }
  let curl = mistEddy(fold, speed, vec3f(.56, .41, .6)) - .5;
  let cloud = smoothstep(-.28, .32, (billow.x + .47 * curl.y + .21 * curl.x) * g.mistfallPool.z);
  return body * (.08 + 2.8 * cloud * cloud);
}

// Find the travel at which the sheet passes a height, and its outline there.
fn mistOutline(y: f32, flow: f32) -> MistRow {
  var a = 0.;
  var b = 1.;
  for (var k = 0; k < 9; k++) {
    let t = .5 * (a + b);
    if (mistRelease(0u, 0., t, flow).y > y) {
      a = t;
    } else {
      b = t;
    }
  }
  let t = .5 * (a + b);
  // Only the free sheet follows the local discharge. Slides and intercepted
  // jets keep their impact source. Rising air uses mistFeed.
  var supply = flow;
  if (g.impactAxis.w != 0. && max(g.rockLand[0].z, max(g.rockLand[1].z, g.rockLand[2].z)) == 0.) {
    supply = sqrt(max(0., arrivalFlow(t) * flowPulse(-t * g.fallPace.z)) / 10.5);
  }
  return
    MistRow(
      mistRelease(0u, -.5, t, flow),
      t,
      mistRelease(0u, 0., t, flow),
      smoothstep(.03, .4, supply),
      mistRelease(0u, .5, t, flow),
    );
}

@compute @workgroup_size(1)
fn mistPlace() {
  mistOwnPlace();
}

fn mistOwnPlace() {
  let m = mistPlan();
  mistField.plume = m;
  mistBounds(m);
  if (g.mistfall.x > 0.) {
    placeMistfall();
  }
  if (hasBankMist()) {
    placeBankMist();
  }
  for (var k = 0u; k < 16u; k++) {
    mistField.feeds[k / 4u][k % 4u] = sqrt(max(0., mistFeed(m.life * MIST_PAST * f32(k) / 15.)) / 10.5);
  }
  let sides = g.entrain.w * step(g.plunging.z, 0.);
  for (var k = 0u; k < 4u; k++) {
    mistField.lanes[k] = vec4f(mistRelease(k + 1u, 0., 1., 1.), sides * (.5 + .5 * stream(k + 1u).y));
  }
  for (var i = 0u; i < MIST_ROWS; i++) {
    mistField.rows[i] = mistOutline(MIST_DROP * (1. - f32(i) / f32(MIST_ROWS - 1u)), m.flow);
  }
}

fn mistRay(uv: vec2f) -> vec3f {
  let ndc = uv * vec2f(2., -2.) + vec2f(-1., 1.);
  let near = g.inv * vec4f(ndc, 0., 1.);
  let far = g.inv * vec4f(ndc, .98, 1.);
  let a = near.xyz / near.w;
  let b = far.xyz / far.w;
  // Divide by the change in forward depth. One unit along this ray advances the
  // same depth at the image edge and centre, but covers more metres at the edge.
  let w = MIST_NEAR / (1. - .98 * MIST_CLIP);
  return (b - a) / (w - MIST_NEAR);
}

// From depth to view distance.
fn mistDistance(z: f32) -> f32 {
  return MIST_NEAR / (1. - z * MIST_CLIP);
}

// A bank can reach the camera while the thin curtain stays at the far
// cliff. Logarithmic steps can then miss the whole curtain on Low.
// Distribute the same slices evenly when Farbank is active.
fn mistSpan(near: f32, far: f32, visible: bool) -> vec4f {
  let depth = select(0., max(.01, far - near), g.mistfall.x > 0. || hasBankMist());
  return vec4f(near, max(1.05, far / near), select(0., 1., visible), depth);
}

fn mistSlice(s: f32, span: vec4f) -> f32 {
  if (span.w > 0.) {
    return span.x + span.w * s;
  }
  return span.x * pow(span.y, s);
}

// The depth tests for the scene, spray and leading wisps all need the
// inverse of the spacing used when the volume was drawn.
fn mistFraction(w: f32, span: vec4f) -> f32 {
  if (span.w > 0.) {
    return sat((w - span.x) / span.w);
  }
  return sat(log(max(1., w / span.x)) / log(span.y));
}

@compute @workgroup_size(1)
fn mistFit() {
  let low = mistField.low;
  let high = mistField.high;
  var a = vec2f(9.);
  var b = vec2f(-9.);
  var near = 999.;
  var far = 0.;
  for (var i = 0u; i < 8u; i++) {
    let corner = mix(low, high, vec3f(vec3u(i, i >> 1u, i >> 2u) & vec3u(1u)));
    let q = g.vp * vec4f(scenePoint(corner), 1.);
    near = min(near, q.w);
    far = max(far, q.w);
    if (q.w > .25) {
      let uv = q.xy / q.w * vec2f(.5, -.5) + .5;
      a = min(a, uv);
      b = max(b, uv);
    } else {
      a = vec2f(0.);
      b = vec2f(1.);
    }
  }
  a = clamp(a - .01, vec2f(0.), vec2f(1.));
  b = clamp(b + .01, vec2f(0.), vec2f(1.));
  near = max(.25, near);
  mistFrame.rect = vec4f(a, max(vec2f(0.), b - a));
  mistFrame.span = mistSpan(near, far, far > .3 && all(b - a > vec2f(.002)));
}

fn mistScatter(view: vec3f) -> vec2f {
  // x: light that turned once, y: light that turned many times.
  let u = dot(-view, g.sun.xyz);
  let lobes = sprayScatter(u);
  let plain = .055 + .39 * lobes.x + .28 * lobes.y;
  return mix(vec2f(plain), dropPhase(u) * vec2f(1.6, 1.4), g.realMist.y);
}

// Shade a point from the water above it and toward the sun.
fn mistRadiance(p: vec3f, sun: f32, above: f32, visible: f32, thick: f32, scatter: vec2f) -> vec3f {
  return mistOwnRadiance(p, sun, above, visible, thick, scatter);
}

fn mistOwnRadiance(p: vec3f, sun: f32, above: f32, visible: f32, thick: f32, scatter: vec2f) -> vec3f {
  // Drops absorb next to nothing. Light passed from one to the next still
  // gets deep into the plume, so only its first turn is lost quickly.
  let open = 1. / (1. + .3 * above);
  // Thin haze passes most of the sky's light by. A thick bank sends back
  // nearly all of it, so it is as pale as the white water beside it.
  let body = 1. - exp(-.6 * (sun + above));
  let single = exp(-sun) * scatter.x;
  let many = .85 / (1. + .3 * sun) * scatter.y;
  var beam = lightColor() * g.whitewater.x * g.jetSpray.w * visible;
  if (g.cinemaSurface.y > 0.) {
    beam *= 1. + .8 * sat(columnWeight(p));
  }
  let pool = poolTint(poolPigment(finishTint())) * (.17 * exp(-.7 * max(0., p.y - poolStage())));
  // Mist gathers light from the whole scene, so it is paler than the sky.
  let sky = skyTint();
  var pale = mix(sky, vec3f(dot(sky, vec3f(.3, .6, .1))), .35);
  if (stained()) {
    pale = stainSpray(pale, p.y - poolStage());
  }
  // Skylight still reaches the top of a sun-shadowed plume. Lower down,
  // attenuate it along the upward path and let bounced pool light through.
  let shelter = cascadeDetail() * (1. - open) * (.6 + .4 * (1. - visible));
  // Recesses under the plume see less sky and more of the pool.
  // Keep the sun-facing fringe distinct from the diffuse core.
  let depth = g.cinemaSurface.w * body * (1. - open);
  let fill = pale * (.34 + .3 * open + .46 * body) * (1. - .53 * shelter);
  return
    fill * (1. - .38 * depth)
      + pool * (1. + .86 * depth)
      + beam * mix(single, many, thick) * (1. - .21 * depth);
}

// A point against the sheet, from the outline at two heights around it: x
// along the lip, 1 at the sheet's edge, y in front of it and z past its edge,
// in metres. w is half its width.
fn mistBeside(p: vec2f, a: MistRow, b: MistRow, f: f32) -> vec4f {
  let left = mix(a.left, b.left, f).xz;
  let right = mix(a.right, b.right, f).xz;
  let chord = right - left;
  let wide = max(.05, .5 * length(chord));
  let axis = chord / (2. * wide);
  let front = vec2f(-axis.y, axis.x);
  let mid = .5 * (left + right);
  let bow = dot(mix(a.middle, b.middle, f).xz - mid, front);
  let across = dot(p - mid, axis);
  let s = across / wide;
  return vec4f(s, dot(p - mid, front) - bow * (1. - min(1., s * s)), max(0., abs(across) - wide + .08), wide);
}

// Fine spray that hangs around the lower sheet. It falls more slowly than
// the water and leaves it at the sides, thickening all the way to the foot.
fn mistVeil(p: vec3f) -> f32 {
  if (g.realLand.z <= 0. || p.y >= MIST_DROP || p.y <= poolStage() - .2) {
    return 0.;
  }
  let h = sat(1. - p.y / MIST_DROP);
  let v = h * f32(MIST_ROWS - 1u);
  let ramp = smoothstep(mistField.plume.onset, 1., h);
  if (ramp <= 0.) {
    return 0.;
  }
  let i = min(MIST_ROWS - 2u, u32(v));
  let f = v - f32(i);
  let a = mistField.rows[i];
  let b = mistField.rows[i + 1u];
  let side = mistBeside(p.xz - vec2f(h * h * g.physics.y * .22, 0.), a, b, f);
  let across = side.x * side.w;
  let depth = side.y;
  let edge = side.z;
  let tall = mistField.plume.tall;
  let loose = (.09 + .46 * ramp) * mix(.75, 1.5, tall);
  let reach = (.12 + .42 * ramp) * mix(.8, 1.35, tall);
  let near = exp(-edge * edge / (loose * loose)) * exp(-(depth - .1) * (depth - .1) / (reach * reach));
  if (near < .004) {
    return 0.;
  }
  // Time for the slower air to bring the mist down to here. The pattern is
  // fixed to that clock, so every wisp keeps its shape as it sinks.
  let sink = waterSeconds(mix(a.travel, b.travel, f) * g.physics.z / .36);
  let size = mix(1., .8, tall);
  let drift = driftScaled(drifting(vec2f(.31 * across, 0.), sink, vec2f(.07, .17)), vec2f(size));
  // This noise comes round after 1, not after 512.
  let cell = vec3f(clockWithin(drift.x, 1.), clockWithin(drift.y, 1.), .27 * depth * size);
  let n = textureSampleLevel(mistNoise, mistRepeat, cell, 0.);
  let wisp = smoothstep(.25, .8, .68 * n.r + .32 * n.g + .1 * ramp);
  let lump = mix(1., .45 + 1.1 * n.b, g.realMist.x);
  return 3. * g.realLand.z * mistStrength() * mix(a.veil, b.veil, f) * sqrt(ramp) * ramp * near * wisp * lump;
}

fn mistFlow(age: f32) -> f32 {
  let u = clamp(age / (MIST_PAST * mistField.plume.life), 0., 1.) * 15.;
  let i = min(14u, u32(u));
  return mix(mistField.feeds[i / 4u][i % 4u], mistField.feeds[(i + 1u) / 4u][(i + 1u) % 4u], u - f32(i));
}

// The visible plume and both lighting integrals must clear from below
// together. Air high in the column can predate a change at the lip.
fn mistSupply(age: f32) -> f32 {
  return smoothstep(.05, .6, mistFlow(age));
}

// Noise that travels with the air. Two copies start afresh in turn, so the
// pattern never stretches and never comes round again.
fn mistEddy(p: vec3f, v: vec3f, scale: vec3f) -> vec4f {
  let period = 2.6;
  var sum = vec4f(0.);
  var power = 0.;
  for (var i = 0u; i < 2u; i++) {
    let c = clockWithin(clockLater(clockPaced(fallSeconds(0.), 1. / period), .5 * f32(i)), 512.);
    let round = floor(c);
    let f = c - round;
    let k = round - 512. * floor(round / 512.);
    let w = 1. - abs(2. * f - 1.);
    let start =
      vec3f(
        hash(k * 3.7 + f32(i) * 51.3 + .5),
        hash(k * 5.9 + f32(i) * 17.9 + 9.5),
        hash(k * 2.3 + f32(i) * 77.1 + 4.5),
      );
    let q = (p - v * ((f - .5) * period)) * scale + start;
    sum += w * (textureSampleLevel(mistNoise, mistRepeat, q, 0.) - .5);
    power += w * w;
  }
  return .5 + sum / sqrt(power);
}

// How full of mist the air is at a point, 0 to 1, before the eddies tear it.
struct MistFill {
  bank: f32, // dense, along the landing
  column: f32, // rising and opening
  side: f32, // low drift along the rock
  run: f32, // thin sheet thrown out over the pool
  age: f32, // seconds the air has taken to bring it here
}

fn mistEnvelope(p: vec3f, burst: f32) -> MistFill {
  let m = mistField.plume;
  let y = max(0., p.y - m.ground);
  let rel = min(1.25, y / m.top);
  let age = -log(1. - MIST_CLIMB * rel) / MIST_SLOW * m.life;
  let q = p.xz - m.middle - vec2f(mistCarried(m.wind, age), 0.);
  let front = vec2f(-m.axis.y, m.axis.x);
  let a = dot(q, m.axis);
  let s = a / m.wide;
  let f = dot(q, front) - m.bow * (1. - min(1., s * s));
  let out = max(0., abs(a) - .94 * m.wide);
  var e: MistFill;
  e.age = age;
  // The bank stands a little in front of the water and is lower at the sides.
  let far = out / m.reach;
  let lead = f - .18 - .3 * m.tall;
  let depth = select(.42 + .5 * m.tall, .5 + .8 * m.tall, lead > 0.);
  e.bank =
    exp(-far * far)
      * exp(-lead * lead / (depth * depth))
      * (1. - smoothstep(.2, 1.7, y / (m.skirt * burst * (.32 + .68 * exp(-1.3 * far)))));
  // Each narrow side stream raises a small bank of its own.
  if (mistField.lanes[0].w > 0.) {
    for (var i = 0u; i < 4u; i++) {
      let l = mistField.lanes[i];
      let d = p - l.xyz;
      let r = .34 + .3 * m.tall + .3 * max(0., d.y);
      e.bank =
        max(
          e.bank,
          l.w * exp(-dot(d.xz, d.xz) / (r * r)) * (1. - smoothstep(.2, 1.7, y / (.75 * m.skirt * burst))),
        );
    }
  }
  // The column opens as it climbs and gives up its water on the way.
  let girth = .4 * m.wide + .4 * m.reach + .26 * y;
  let c = max(0., abs(a) - .55 * m.wide) / girth;
  let deep = .5 + .5 * m.tall + .2 * y;
  let lean = f - .2 - .1 * y;
  e.column =
    exp(-1.4 * c * c - lean * lean / (deep * deep))
      * pow(1. + 1.9 * rel, -1.6)
      * (1. - smoothstep(.45, 1.2, rel));
  e.side = exp(-far * far - y / (.34 * m.top) - (f - .1) * (f - .1) / (.8 * deep * deep));
  // Air driven down by the water has to leave along the surface, over the
  // open pool rather than across the banks.
  let ahead = length(vec2f(2.2 * out, max(0., f - .2)));
  let film = (.1 + .3 * m.tall) * (1. + .3 * ahead);
  e.run = exp(-ahead / (1.25 * m.reach) - y / film) * smoothstep(-.7, .1, f);
  return e;
}

// How the air moves: outward along the pool, then up, then with the wind.
fn mistDrift(p: vec3f, m: MistPlume) -> vec3f {
  let y = max(0., p.y - m.ground);
  let q = p.xz - m.middle;
  let front = vec2f(-m.axis.y, m.axis.x);
  let s = clamp(dot(q, m.axis) / m.wide, -2., 2.);
  let rel = min(1., y / m.top);
  let lift = MIST_SLOW / MIST_CLIMB * m.top / m.life * (1. - MIST_CLIMB * rel);
  let near = exp(-y / (1.2 * m.skirt));
  let push = (.35 + .6 * m.tall) * (m.axis * s + front * .6) * (.2 + .8 * near);
  let air = vec3f(push.x + m.wind * (1. - near), lift * (1. - .6 * near), push.y);
  let speed = g.mistfallPool.w;
  if (speed <= 0. || m.flow <= 0. || m.dense <= 0. || p.y < m.ground || dot(m.axis, m.axis) < .9999) {
    return air;
  }

  // Lab roll around the landing. In a vertical slice through the falls
  // the stream function is y * cloud. Its curl pushes forward near the
  // pool, rises in front and turns back above. The added vertical speed
  // vanishes at the waterline. The plume keeps its original lifetime.
  let lengthScale = .75 + .65 * m.tall + .2 * m.reach;
  let heightScale = clamp(.85 * m.skirt, .25, .9 * lengthScale);
  let along = dot(q, m.axis) / (m.wide + .55 * m.reach);
  let forward = (dot(q, front) - m.bow * (1. - min(1., s * s))) / lengthScale;
  let up = y / heightScale;
  let cloud = speed * min(1.2, m.flow) * exp(-along * along - forward * forward - up * up);
  let outflow = front * (1. - 2. * up * up);
  return air + cloud * vec3f(outflow.x, 2. * forward * y / lengthScale, outflow.y);
}

fn mistAir(p: vec3f, burst: f32) -> f32 {
  return mistOwnAir(p, burst);
}

fn mistOwnAir(p: vec3f, burst: f32) -> f32 {
  var spill = 0.;
  if (g.mistfall.x > 0.) {
    spill = mistfallAir(p);
  }
  if (hasBankMist()) {
    spill += bankMistAir(p);
  }
  if (g.realLand.w <= 0.) {
    return spill;
  }
  let m = mistField.plume;
  let rel = min(1., max(0., p.y - m.ground) / m.top);
  let eddy = mistEddy(p, mistDrift(p, m), vec3f(mix(.62, .27, m.tall)));
  let sway = mix(.4, 1.2, m.tall);
  let bend =
    vec3f((eddy.z - .5) * (.5 + rel), (eddy.x - .5) * (.9 + .5 * rel), (eddy.w - .5) * (.5 + rel)) * sway;
  // Each burst lifts the bank above it and then feeds the column.
  let e = mistEnvelope(p - bend, burst);
  let grain = sat(.68 * eddy.x + .32 * eddy.y);
  // Small plumes are too small to break into separate clouds.
  let hold = mix(.5, .2, m.tall) + mix(.6, 1.25, m.tall) * smoothstep(.15, .85, grain);
  // Curl the rising edge into pockets of clear air. Use the same drifting
  // volume as the parent eddy so the gaps travel with the plume.
  let fold = smoothstep(.21, .74, grain + .32 * (eddy.w - .5));
  let pockets = 1. + cascadeDetail() * g.realMist.x * (fold - .5) * 1.28;
  // Air that left the pool after the water stopped carries nothing.
  let fed = mistSupply(e.age);
  return
    spill + fed
      * pockets
      * (m.dense * (e.bank * burst * mix(.35 + 1.1 * grain, .55 + .75 * grain, m.tall) + .4
        * e.run
        * (.3 + 1.2 * grain)) + m.thin * hold * (1.5 * e.column * burst + 1.2 * e.side * burst));
}

// Water between a point and the light. The weights are those of mistAir with
// the eddies and bursts averaged out.
fn mistShadow(p: vec3f, d: vec3f, steps: i32, first: f32) -> f32 {
  return mistOwnShadow(p, d, steps, first);
}

fn mistOwnShadow(p: vec3f, d: vec3f, steps: i32, first: f32) -> f32 {
  let m = mistField.plume;
  var sum = 0.;
  var t = 0.;
  var h = first;
  for (var i = 0; i < steps; i++) {
    let point = p + d * (t + .5 * h);
    if (g.mistfall.x > 0.) {
      let spill = mistField.spill;
      sum += h * mistfallBody(mistfallPath(point, spill), spill);
    }
    if (hasBankMist()) {
      sum += h * .72 * bankMistBody(point);
    }
    if (g.realLand.w > 0.) {
      let e = mistEnvelope(point, 1.);
      sum +=
        h
          * mistSupply(e.age)
          * (m.dense * (.75 * e.bank + .25 * e.run) + m.thin * (1.2 * e.column + .8 * e.side));
    }
    t += h;
    h *= 1.7;
  }
  return sum;
}

// One small block in the scene holds what changes slowly from place to place:
// the water toward the sun and the sky, the sun that gets past the rock, and
// the bursts. All views share it.
@group(1) @binding(2) var<storage, read_write> sprayMap: SprayDepth;
@group(1) @binding(1) var mistCalmOut: texture_storage_3d<rgba16float, write>;

@compute @workgroup_size(4, 4, 4)
fn mistSettle(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(mistCalmOut);
  let m = mistField.plume;
  let cell = (mistField.high - mistField.low) / vec3f(dims);
  let p = mistField.low + cell * (vec3f(id) + .5);
  // The intervals cover 0.16 × (1.7ⁿ − 1)/0.7 metres. The six sun samples reach
  // 5.29 m and the five sky samples reach 3.02 m. Each midpoint carries the full
  // width of its interval.
  let toward = mistShadow(p, g.sun.xyz, 6, .16);
  let above = mistShadow(p, vec3f(0., 1., 0.), 5, .16);
  // Four fixed taps soften the edge of a rock's shadow to the size of a cell.
  let a = cell * vec3f(.31, .42, -.23);
  let b = cell * vec3f(-.38, .21, .35);
  let seen = .25 * (sprayLight(p + a) + sprayLight(p - a) + sprayLight(p + b) + sprayLight(p - b));
  // Slow surges climb the column at one speed. An even climb keeps them from
  // flattening out where the air slows down.
  let y = max(0., p.y - m.ground);
  let rel = min(1.25, y / m.top);
  let along = dot(p.xz - m.middle, m.axis) / (1. + .5 * min(1., rel));
  let slow =
    smoothstep(
      .28,
      .72,
      noise(vec2f(mix(1.3, .8, m.tall) * along + 5.3, clockCells(fallSeconds(-rel * m.life), .34, 71.))),
    );
  let burst = mix(1., mix(.5, .15, m.tall) + mix(1., 1.7, m.tall) * slow, g.realMist.x);
  if (sprayShadowEnabled()) {
    if (all(id == vec3u(0))) {
      sprayMap.low = mistField.low;
      sprayMap.high = mistField.high;
      sprayMap.width = dims.x;
      sprayMap.height = dims.y;
    }
    var tau = toward * select(burst, 1., g.mistfall.x > 0. || hasBankMist());
    // The narrow falling veil needs closer samples than the spreading plume.
    if (g.transport.x > 0. && g.transport.y > 0.) {
      for (var i = 0; i < 6; i++) {
        tau += .31 * mistVeil(p + g.sun.xyz * (.155 + .31 * f32(i)));
      }
    }
    sprayMap.depth[id.x + dims.x * (id.y + dims.y * id.z)] = tau;
  }
  textureStore(mistCalmOut, id, vec4f(toward, above, seen, burst));
}

@compute @workgroup_size(8, 8, 1)
fn mistMarch(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(mistOut);
  let frame = mistFrame;
  if (frame.span.z == 0.) {
    return;
  }
  let dir = mistRay(frame.rect.xy + frame.rect.zw * (vec2f(id.xy) + .5) / vec2f(dims.xy));
  let seen = length(dir);
  let view = -normalize(dir) * vec3f(1., 1. - 2. * g.detail.z, 1.);
  let scatter = mistScatter(view);
  let bow = spraySpectrum(view, 1.);
  let low = mistField.low;
  let high = mistField.high;
  let count = f32(dims.z);
  var light = vec3f(0.);
  var clear = 1.;
  var a = frame.span.x;
  for (var k = 0u; k < dims.z; k++) {
    let b = mistSlice(f32(k + 1u) / count, frame.span);
    var p = scenePoint(g.eye.xyz + dir * (.5 * (a + b)));
    // The mist bends with the scene. Undo the warp to first order.
    if (g.pattern.x > 0.) {
      p = 2. * p - warp(p);
    }
    if (clear > .003 && all(p > low) && all(p < high)) {
      // Fade out before the box ends, except at its floor.
      let border = min(p - low, high - p);
      let calm = textureSampleLevel(mistCalm, mistClamp, (p - low) / (high - low), 0.);
      let rho =
        (mistAir(p, calm.w) + mistVeil(p)) * smoothstep(
          0.,
          .35,
          min(border.x, min(border.y + .35, border.z)),
        );
      if (rho > .0005) {
        let thick = .3 + .55 * sat(.4 * (calm.x + calm.y));
        // The slice spans |dir| (b−a) metres. Of the remaining light, a fraction
        // 1−T scatters here and T survives. With uniform mist at total optical
        // depth 1.5, one slice and 256 both transmitted 22.31%.
        let through = exp(-rho * seen * (b - a));
        light +=
          clear * (1. - through) * (mistRadiance(p, calm.x, calm.y, calm.z, thick, scatter) + bow * calm.z);
        clear *= through;
      }
    }
    textureStore(mistOut, vec3u(id.xy, k), vec4f(light, clear));
    a = b;
  }
}

struct MistQuad {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) rect: vec4f,
  @location(2) @interpolate(flat) span: vec4f,
}

@vertex
fn mistLayerVS(@builtin(vertex_index) i: u32) -> MistQuad {
  let frame = mistSight;
  let c = corner(i);
  let uv = frame.rect.xy + frame.rect.zw * c * frame.span.z;
  return MistQuad(vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.), uv, frame.rect, frame.span);
}

// Four linear taps make a cubic filter, so the coarse grid never shows.
fn mistSample(uv: vec2f, slice: f32) -> vec4f {
  let dims = vec3f(textureDimensions(mistVolume));
  let z = max(.5, slice * dims.z - .5) / dims.z;
  let c = uv * dims.xy - .5;
  let i = floor(c);
  let f = c - i;
  let f2 = f * f;
  let f3 = f2 * f;
  let w1 = (4. - 6. * f2 + 3. * f3) / 6.;
  let w3 = f3 / 6.;
  let w0 = (1. - 3. * f + 3. * f2 - f3) / 6.;
  // A linear lookup at w₁/(w₀+w₁), scaled by w₀+w₁, recovers w₀ A + w₁ B. Pair the
  // four cubic B-spline weights on each axis this way to cover 16 texels. A lone
  // bright texel gives (4/6)² = 4/9 at its own centre in an interior slice.
  let g1 = 1. - w0 - w1;
  let g0 = w0 + w1;
  // The shared sampler repeats, so stay inside the grid.
  let rim = .5 / dims.xy;
  let h0 = clamp((i - .5 + w1 / g0) / dims.xy, rim, 1. - rim);
  let h1 = clamp((i + 1.5 + w3 / g1) / dims.xy, rim, 1. - rim);
  let v =
    g0.y * (g0.x * textureSampleLevel(mistVolume, linear, vec3f(h0, z), 0.) + g1.x * textureSampleLevel(
      mistVolume,
      linear,
      vec3f(h1.x, h0.y, z),
      0.,
    )) + g1.y * (g0.x * textureSampleLevel(
      mistVolume,
      linear,
      vec3f(h0.x, h1.y, z),
      0.,
    ) + g1.x * textureSampleLevel(mistVolume, linear, vec3f(h1, z), 0.));
  return mix(vec4f(0., 0., 0., 1.), v, sat(slice * dims.z));
}

// The nearest thing behind the mist: rock and water in the depth buffer, or
// the pool, which is drawn without depth. The mirrored view lies below it.
fn mistBehind(pixel: vec2f, dir: vec3f) -> f32 {
  var w = mistDistance(textureLoad(mistDepth, vec2i(pixel), 0));
  let stage = poolStage();
  if (g.checkTone.y <= 0. && g.detail.z == 0.) {
    let fall = dir.y;
    if (fall < 0. && g.eye.y > stage) {
      w = min(w, (stage - g.eye.y) / fall);
    }
  }
  return w;
}

// The light of the mist between the eye and a view distance, and how much of
// what lies there still comes through.
fn mistBefore(uv: vec2f, w: f32, rect: vec4f, span: vec4f) -> vec4f {
  return mistSample((uv - rect.xy) / rect.zw, mistFraction(w, span));
}

// Spray inside the plume is veiled only by the mist in front of it.
@fragment
fn mistSprayFS(v: SprayParticle) -> ZonePixel {
  return mistOver(sprayPixel(v), v.pos, v.world.y);
}

fn mistOver(bare: ZonePixel, pos: vec4f, height: f32) -> ZonePixel {
  var pixel = bare;
  let uv = windowUV(pos.xy);
  let q = (uv - mistSight.rect.xy) / mistSight.rect.zw;
  if (mistSight.span.z > 0. && all(q > vec2f(0.)) && all(q < vec2f(1.))) {
    let veil = mistBefore(uv, 1. / pos.w, mistSight.rect, mistSight.span);
    // Graded as the layer is, so both keep one colour under a grade.
    let haze = gradeLayer(veil.rgb / max(.0001, 1. - veil.a), Z_SPRAY, height, 1., 1., pos.xy);
    pixel.color = vec4f(mix(haze, pixel.color.rgb, veil.a), pixel.color.a);
  }
  return pixel;
}

// Follow the front of a thick bank even when the camera is inside it.
// Look for the slice that accounts for 45 percent of the visible opacity.
fn mistFront(q: MistQuad, w: f32, transmission: f32) -> f32 {
  let at = (q.uv - q.rect.xy) / q.rect.zw;
  let end = mistFraction(w, q.span);
  let half = mix(1., transmission, .45);
  var a = 0.;
  var b = end;
  for (var i = 0; i < 5; i++) {
    let m = .5 * (a + b);
    if (textureSampleLevel(mistVolume, linear, vec3f(clamp(at, vec2f(.004), vec2f(.996)), m), 0.).a > half) {
      a = m;
    } else {
      b = m;
    }
  }
  return mistSlice(.5 * (a + b), q.span);
}

fn mistfallDetail(path: vec3f) -> vec4f {
  let velocity = vec3f(0., g.mistfall.y, 0.);
  let curl = g.mistfallPool.z;
  let fold = mistEddy(path, velocity, vec3f(.57, .41, .65)) - .5;
  let fine = mistEddy(path + .25 * fold.wyz * curl, velocity, vec3f(1.4, 1., 1.5)) + .44 * fold;
  return mix(vec4f(.5), fine, curl);
}

@fragment
fn mistLayerFS(q: MistQuad) -> ZonePixel {
  let dir = mistRay(q.uv);
  let w = mistBehind(q.pos.xy, dir);
  let v = mistBefore(q.uv, w, q.rect, q.span);
  if (v.a > .9994) {
    discard;
  }
  // The grid is too coarse for fine wisps. Trace them where this ray meets
  // the plume and let them thicken and thin the mist, moving with its air.
  let depth = -log(max(.0005, v.a));
  let m = mistPlaced.plume;
  let front = vec2f(-m.axis.y, m.axis.x);
  let eye = scenePoint(g.eye.xyz);
  let ray = dir * vec3f(1., 1. - 2. * g.detail.z, 1.);
  let toward = dot(ray.xz, front);
  let at =
    (dot(m.middle - eye.xz, front) + .18 + .3 * m.tall) / select(
      -max(.05, -toward),
      max(.05, toward),
      toward > 0.,
    );
  let p = eye + ray * clamp(at, q.span.x, max(q.span.x, w));
  var fine: vec4f;
  var falling = 0.;
  if (g.mistfall.x > 0. || hasBankMist()) {
    let face = eye + ray * mistFront(q, w, v.a);
    if (g.mistfall.x > 0.) {
      let path = mistfallPath(face, mistPlaced.spill);
      falling = smoothstep(.002, .22, mistfallBody(path, mistPlaced.spill));
      fine = mistfallDetail(path);
    }
    if (hasBankMist()) {
      let edge = smoothstep(.001, .16, bankMistBody(face));
      fine = mix(fine, mistEddy(face, bankMistVelocity(), vec3f(1.5, 1.8, 1.)), edge);
      falling = max(falling, edge);
    }
  }
  if (falling < 1.) {
    let rising = mistEddy(p, mistDrift(p, m), vec3f(1., .6, 1.) * mix(1.7, .95, m.tall));
    fine = mix(rising, fine, falling);
  }
  let wisp = .3 * fine.x + .7 * fine.y - .5;
  // They are torn off at the landing and blur into haze on the way up.
  let crisp = mix(.3, 1.3, exp(-max(0., p.y - m.ground) / (2.2 * m.skirt))) * mix(1., .65, m.tall);
  let drawn = depth * exp(mix(crisp, 1.65, falling) * wisp);
  let cover = 1. - exp(-drawn);
  return
    gradeSample(
      vec4f(v.rgb / (1. - v.a) * (1. + .2 * wisp), cover),
      Z_SPRAY,
      g.eye.y + dir.y * w,
      1.,
      1.,
      q.pos.xy,
    );
}

// A small tiling block, baked once. Red holds rounded billows, green the
// curled wisps between them and the last two channels slow bends.
@group(0) @binding(0) var mistBlock: texture_storage_3d<rgba8unorm, write>;

fn mistScramble(v: vec3u) -> vec3u {
  var q = v * 1664525u + 1013904223u;
  q.x += q.y * q.z;
  q.y += q.z * q.x;
  q.z += q.x * q.y;
  q ^= q >> vec3u(16u);
  q.x += q.y * q.z;
  q.y += q.z * q.x;
  q.z += q.x * q.y;
  return q;
}

fn mistPoint(c: vec3i, n: i32, salt: u32) -> vec3f {
  let w = vec3u(((c % n) + n) % n);
  return vec3f(mistScramble(w + vec3u(salt, 7u * salt, 13u * salt)) >> vec3u(8u)) / 16777216.;
}

fn mistCells(p: vec3f, n: i32, salt: u32) -> f32 {
  let c = vec3i(floor(p * f32(n)));
  let f = fract(p * f32(n));
  var best = 9.;
  for (var z = -1; z <= 1; z++) {
    for (var y = -1; y <= 1; y++) {
      for (var x = -1; x <= 1; x++) {
        let o = vec3i(x, y, z);
        let d = vec3f(o) + mistPoint(c + o, n, salt) - f;
        best = min(best, dot(d, d));
      }
    }
  }
  return 1. - sat(sqrt(best));
}

fn mistWave(p: vec3f, n: i32, salt: u32) -> f32 {
  let q = p * f32(n);
  let c = vec3i(floor(q));
  let f = fract(q);
  let u = f * f * f * (f * (f * 6. - 15.) + 10.);
  var v = 0.;
  for (var i = 0; i < 8; i++) {
    let o = vec3i(i & 1, (i >> 1) & 1, (i >> 2) & 1);
    let slope = normalize(mistPoint(c + o, n, salt) * 2. - 1. + vec3f(.0001));
    let w = mix(1. - u, u, vec3f(o));
    v += w.x * w.y * w.z * dot(slope, f - vec3f(o));
  }
  return .5 + .72 * v;
}

@compute @workgroup_size(4, 4, 4)
fn mistBake(@builtin(global_invocation_id) id: vec3u) {
  let p = (vec3f(id) + .5) / vec3f(textureDimensions(mistBlock));
  let soft = .62 * mistWave(p, 4, 3u) + .28 * mistWave(p, 8, 5u) + .1 * mistWave(p, 16, 11u);
  let round = .66 * mistCells(p, 4, 17u) + .34 * mistCells(p, 8, 23u);
  // Soft noise pushed about by slower noise draws out into curls.
  let q = p + .3 * (vec3f(mistWave(p, 4, 53u), mistWave(p, 4, 59u), mistWave(p, 4, 61u)) - .5);
  let curl = .55 * mistWave(q, 6, 31u) + .3 * mistWave(q, 12, 37u) + .15 * mistWave(q, 18, 47u);
  // Stretch each layer so that it uses the whole range.
  let billow = .55 * soft + .45 * round;
  textureStore(
    mistBlock,
    id,
    vec4f(
      sat((billow - .31) / .37),
      sat((curl - .31) / .39),
      sat((mistWave(p, 3, 41u) - .2) / .6),
      sat((mistWave(p, 3, 43u) - .2) / .6),
    ),
  );
}
