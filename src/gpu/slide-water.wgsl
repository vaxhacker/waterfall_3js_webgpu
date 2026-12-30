// Water running down the rock of rock-profile.wgsl, drawn from the lanes that
// slide-flow.ts solves. Smooth stone shows through a clear skin. The water is
// white where it trips, falls or lands. A scene without a slide never compiles this.
const SLIDE_LANES = 49u;
const SLIDE_ROWS = 168u;
const LAVA = 5.;
const SLIDE_FINE = 3u; // columns drawn for each lane
const SLIDE_MORE = 13u; // and so many more in each of the two gaps
const SLIDE_COLUMNS = (SLIDE_LANES - 1u) * SLIDE_FINE + 1u + 2u * SLIDE_MORE;
const SLIDE_LANDINGS = 25u + 2u * SLIDE_LANES * SLIDE_ROWS;

fn rockPart(i: u32) -> vec4f {
  return floorField[4u + i];
}

// A: x, height, distance off the stone, share of the time from lip to pool.
// B: speed, thickness, air in the water, 1 in flight. Below zero, a thickness
// says that the water may part between this lane and the next.
fn slideLane(row: u32, lane: u32, part: u32) -> vec4f {
  return floorField[25u + 2u * (row * SLIDE_LANES + lane) + part];
}

struct SlideSpot {
  p: vec3f,
  t: f32,
  b: vec4f,
}

// How far it has parted there, 0 to 1. The same numbers are in slide-flow.ts.
fn slideGap(row: u32, lane: u32) -> f32 {
  if (slideLane(row, lane, 1u).y >= 0.) {
    return 0.;
  }
  return smoothstep(.06, .26, slideLane(row, lane + 1u, 0u).x - slideLane(row, lane, 0u).x);
}

fn slideSpot(row: u32, u: f32) -> SlideSpot {
  let i = min(u32(u), SLIDE_LANES - 2u);
  let f = u - f32(i);
  let left = slideLane(row, i, 0u);
  let right = slideLane(row, i + 1u, 0u);
  let a = mix(left, right, f);
  var b = mix(slideLane(row, i, 1u), slideLane(row, i + 1u, 1u), f);
  b.y = mix(abs(slideLane(row, i, 1u).y), abs(slideLane(row, i + 1u, 1u).y), f);
  let stone = rockOut(a.x, a.y);
  var z = stone + a.z;
  // Over a hollow the stone jumps back within a hair's breadth, and water in
  // the air may not follow it. There it hangs between its two lanes.
  let aloft = smoothstep(0., .04, max(left.z, right.z));
  if (aloft > 0.) {
    let hangs = mix(rockOut(left.x, left.y) + left.z, rockOut(right.x, right.y) + right.z, f);
    z = max(stone, mix(z, hangs, aloft));
  }
  return SlideSpot(vec3f(a.x, a.y, z), a.w, b);
}

// What comes down now, as a share of the flow the lanes were solved for.
fn slideFeed(t: f32, ago: f32) -> f32 {
  return max(0., arrivalFlow(t) * flowPulse(-ago - t * g.fallPace.z)) / max(.01, floorField[2].x);
}

// Extra water of the surges sent by hand, 0 without one. Each has a steep
// front and a long tail, see surgeSent in surge.wgsl.
fn slideSent(u: f32, t: f32, ago: f32) -> f32 {
  var more = 0.;
  for (var i = 0; i < 8; i++) {
    let sent = g.surgeSent[i];
    if (sent.z <= 0.) {
      break;
    }
    let side = (u / 24. - 1. - .87 * sent.x) / (.62 * sent.z);
    let behind = sent.y - ago / g.fallPace.z - t - .03 * noise(vec2f(u * .9, sent.w));
    more +=
      1.7 * sent.z * max(0., 1. - side * side) * smoothstep(0., .012, behind) * exp(-6. * max(0., behind));
  }
  return more;
}

// How far lanes stand from each other at one of them. A gap counts for nothing.
fn slideApart(row: u32, lane: u32) -> f32 {
  let x = slideLane(row, lane, 0u).x;
  var sum = vec2f(0.);
  if (lane > 0u && slideLane(row, lane - 1u, 1u).y >= 0.) {
    sum += vec2f(x - slideLane(row, lane - 1u, 0u).x, 1.);
  }
  if (lane + 1u < SLIDE_LANES && slideLane(row, lane, 1u).y >= 0.) {
    sum += vec2f(slideLane(row, lane + 1u, 0u).x - x, 1.);
  }
  return sum.x / max(1., sum.y);
}

// The lane at a column of the mesh. Without a gap the last ones lie on the edge.
fn slideColumn(column: u32) -> f32 {
  let before = vec2u(floorField[2].zw);
  var c = column;
  for (var k = 0u; k < 2u; k++) {
    let from_ = before[k] * SLIDE_FINE;
    if (c <= from_) {
      break;
    }
    if (c < from_ + SLIDE_FINE + SLIDE_MORE) {
      return f32(before[k]) + f32(c - from_) / f32(SLIDE_FINE + SLIDE_MORE);
    }
    c -= SLIDE_MORE;
  }
  return min(f32(c) / f32(SLIDE_FINE), f32(SLIDE_LANES - 1u));
}

struct SlideWater {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) lane: vec4f, // lane, seconds since the lip, share of the way, spread
  @location(3) state: vec4f,
  @location(4) whole: f32, // 0 in a gap between two lanes
}

@vertex
fn slideVS(@builtin(vertex_index) id: u32) -> SlideWater {
  let row = id / SLIDE_COLUMNS;
  let u = slideColumn(id % SLIDE_COLUMNS);
  let s = slideSpot(row, u);
  let n = rockFacing(s.p.x, s.p.y, .03);
  let i = min(u32(u), SLIDE_LANES - 2u);
  let onLane = u == floor(u);
  // Octaves by which the lanes stand further apart here than at a plain lip.
  let inside = slideLane(row, i, 1u).y < 0. && !onLane;
  let spread =
    select(
      mix(slideApart(row, i), slideApart(row, i + 1u), u - f32(i)),
      slideLane(row, i + 1u, 0u).x - slideLane(row, i, 0u).x,
      inside,
    );
  let apart = clamp(log2(max(.01, spread) / .075), -3., 3.);
  var gap = slideGap(row, i);
  if (onLane && i > 0u) {
    gap = max(gap, slideGap(row, i - 1u));
  }
  // At an undercut lip the stone normal turns down before the water does.
  // Ease the departing sheet outward so its triangles clear the edge.
  let away = mix(n, vec3f(0., 0., 1.), max(0., -n.y) * s.b.w);
  // The stone that parts the water has steep sides, so the sheet keeps further off.
  let p = s.p + away * (.012 + .5 * min(.06, s.b.y) + .022 * gap);
  return SlideWater(clip(warp(p)), p, n, vec4f(u, s.t * g.fallPace.z, s.t, apart), s.b, 1. - gap);
}

// Strands keep their width in metres: where the lanes part a strand splits,
// and where they meet two join.
fn slideSplit(a: f32, along: f32, apart: f32) -> f32 {
  let o = floor(apart);
  let f = apart - o;
  let wide = noise(vec2f(a * exp2(o) + 17.3 * o, along + 5.1 * o));
  let fine = noise(vec2f(a * exp2(o + 1.) + 17.3 * (o + 1.), along + 5.1 * (o + 1.)));
  // Two noises average to a paler one, which this makes up for.
  return .5 + (mix(wide, fine, f) - .5) / sqrt(f * f + (1. - f) * (1. - f));
}

// How much water a strand holds against its neighbours, as a power of two.
// Channels stay where the stone made them. What runs in them moves.
fn slideStrands(a: f32, since: f32, w: f32, pixel: f32, apart: f32) -> f32 {
  let sway = a + .04 * (noise(vec2f(a * 2.9, w * .8)) - .5);
  let channel =
    .5 * noise(vec2f(sway * 5.3 + 5., since * 1.1)) + .5 * slideSplit(sway * 11., since * 1.9 + 7., apart);
  let rope = slideSplit(sway * 15., w * 3.3, apart);
  let strand = mix(slideSplit(sway * 41., w * 7.7, apart), .5, smoothstep(.010, .035, pixel));
  return 5.2 * (channel - .5) + 2.6 * (rope - .5) + 2.8 * (strand - .5);
}

// The water fades out between two heights over the pool.
fn slideLook(v: SlideWater, ends: vec2f) -> ZonePixel {
  let p = v.world;
  let pixel = max(length(dpdx(p)), length(dpdy(p))) * g.sampling.x;
  let flight = v.state.w;
  let u = v.lane.x;
  let surge = slideSent(u, v.lane.z, 0.);
  let much = slideFeed(v.lane.z, 0.) * (1. + surge);
  if (much < .004) {
    discard;
  }
  let a = u * .075; // metres across at the lip, so a strand keeps its name
  // Moves with the water: everything on one line left the lip together.
  let w = v.lane.y - slideSeconds();
  let ice = g.ice.x;
  let face = normalize(v.normal);
  // On a ledge the water that has just landed churns instead of running in strands.
  let boil = sat(1.5 * v.state.z - .15) * smoothstep(.35, .85, face.y) * (1. - flight);
  let own = slideStrands(a, v.lane.y, w, pixel, v.lane.w);
  var strands = own;
  if (boil > 0.) {
    let fleck = mix(noise(vec2f(p.x * 34., w * 19. + 5.)), .5, smoothstep(.012, .04, pixel));
    strands = mix(strands, 4.2 * (noise(vec2f(p.x * 13. + 3., w * 7.)) - .5) + 3.4 * (fleck - .5), .8 * boil);
  }
  // Ice keeps the shape of the last water that ran here.
  if (ice > 0.) {
    strands = mix(strands, slideStrands(a, v.lane.y, v.lane.y, pixel, v.lane.w), smoothstep(0., .3, ice));
  }
  let x = p.x + .02 * (noise(vec2f(p.x * 9., w * 3.)) - .5);
  let thread = mix(noise(vec2f(x * 83. + 7., w * 17.)), .5, smoothstep(.004, .016, pixel));
  let drops = mix(noise(vec2f(x * 177., w * 31.)), .5, smoothstep(.0019, .007, pixel));
  let fine = 1.9 * (thread - .5) + 1.7 * (drops - .5);
  // Standing patches: the stone below trips the same water again and again.
  let trip = noise(vec2f(p.x * 2.7 + 9., p.y * 3.9 - p.z * 2.));
  let grain = noise(vec2f(p.x * 13., p.y * 17. + p.z * 9. - 1.3 * w));
  // Only trickles find their way into a gap.
  // A surge brings its own water, also over stone that was bare.
  let deep = mix(.055, v.state.y / .085, v.whole) * pow(much, .75) + .16 * surge;
  let amount = deep * exp2(strands + fine * (.35 + .65 * flight));
  // Little water keeps to threads. Much covers the stone.
  let cover = smoothstep(.08, .42, amount);
  let air = sat(v.state.z * (.35 + 1.2 * trip) + .25 * flight + .5 * boil + .6 * min(1., surge));
  let white = .94 * (1. - exp(-2.4 * amount * air));

  let view = normalize(g.eye.xyz - p);
  // Strands are round: one side of each takes the sun.
  let bump = slideStrands(a + .010 + .5 * pixel, v.lane.y, w, pixel, v.lane.w) - own;
  let round_ = clamp(bump * .48, -1., 1.) * (1. - boil);
  let n =
    normalize(
      face + vec3f(
        -round_ * .7 + .5 * (thread - .5),
        .55 * (grain - .5) + .25 * (drops - .5),
        .2 * (thread - .5),
      ),
    );
  let light = shadow(p + face * .03);
  // The clear skin: what it mirrors, a little tint, and glints of the sun.
  let ray = reflect(-view, n);
  let fresnel = schlick(.025, sat(dot(n, view)));
  let mirror = environment(ray, .10) * sat(ray.y + .6);
  let glint = lightColor() * ggx(n, view, .12, .025) * light * .6;
  let veil = .03 + .13 * sat(deep * .7);
  let tone = g.tint.rgb * skyTint() * (.09 + .14 * light);
  let skin = mirror * fresnel + glint + tone * veil;
  let clear = cover * (1. - white);
  let body = 1. - exp(-.8 * amount);
  // Thick streams stand out from the thin ones between them.
  let shade =
    .27
      + .28 * body
      + .36 * sat(.5 + .19 * strands + .12 * fine)
      + .34 * (thread - .5)
      - .22 * round_ * sign(g.sun.x) * (.4 + .6 * light)
      + .10 * sat(face.y);
  var milk = breaking(light) * shade;
  if (stained()) {
    // The water that churns on a ledge holds more bubbles than the one that runs.
    let film = min(3., amount);
    milk *= stainThin(film * mix(1.2, 4., sat(.75 * boil + .35 * flight + .5 * trip)), .045 * film);
  }
  var alpha = sat(white + clear * sat(fresnel + veil));
  var body_ = milk * white + skin * clear;
  if (stained()) {
    // The clear skin lets the stone through in its own color. A pass can only
    // cover, so lay down what is left of the light from wet stone. Light
    // crosses the skin twice, and most of it at a slant.
    let layer = stainLayer(.2 * amount * g.stain.w, .2 * amount * g.stain.rgb);
    let least = min(layer.through.r, min(layer.through.g, layer.through.b));
    let open = (1. - alpha) * cover;
    let stone = .22 * (skyTint() * .55 + lightColor() * light * .3 * sat(dot(face, g.sun.xyz)));
    body_ += open * ((layer.through - least) * stone + layer.back * stainLight(light) * shade);
    alpha += open * (1. - least);
  }
  let other = 1. - ingredientShare(0.);
  if (other > 0.) {
    // Any other liquid hides the stone and has the color of the falls.
    let tint = pouredTint();
    let lava = ingredientShare(LAVA);
    // Its skin is smooth: a mirror would draw a ring around every grain that
    // makes water glitter. Only the strands and a slow swell bend it.
    let swell = noise(vec2f(a * 9., .8 * w)) - .5;
    let m = normalize(face + vec3f(-.55 * round_, .16 * swell, .08 * swell));
    let shine = mix(vec3f(schlick(.05, sat(dot(m, view)))), tint, ingredientShare(2.));
    var thick =
      tint
        * (skyTint() * .55 + lightColor() * light * .3 * sat(dot(m, g.sun.xyz)))
        * (.4 + 1.05 * shade) + environment(reflect(-view, m), .24) * shine;
    if (lava > 0.) {
      thick =
        mix(thick, magma(fallAtOctaves(FallCells(a * 2.6, clockPaced(fallSeconds(-v.lane.y), -.55)))), lava);
    }
    body_ = mix(body_, thick * cover, other);
    alpha = mix(alpha, cover, other);
  }
  if (ice > 0.) {
    // A glaze that grows out from the strands and covers the wet stone.
    // Thin ice is clear and dark, thick ropes of it are white.
    let rope = deep * exp2(.42 * strands + .25 * fine);
    let grown = smoothstep(.02, .34, rope - .30 * (1. - ice)) * smoothstep(.02, .55, ice);
    let thick = sat(.30 + .16 * strands + .35 * rope + .25 * (grain - .5) + .2 * (trip - .5));
    let glaze =
      skyTint()
        * mix(vec3f(.16, .30, .36), vec3f(.80, .90, .95), thick * thick * (3. - 2. * thick))
        * (.60 - .34 * round_ * sign(g.sun.x) + .22 * sat(n.y))
        + lightColor() * light * thick * (.06 + .16 * sat(dot(n, g.sun.xyz)))
        + mirror * fresnel * 1.5
        + glint;
    let hides = .45 + .50 * thick;
    body_ = mix(body_, glaze * hides, grown);
    alpha = mix(alpha, hides, grown);
  }
  if (alpha < .006) {
    discard;
  }
  let color = body_ / alpha;
  let above = smoothstep(ends.x, ends.y, p.y - poolStage() + .05 * (grain - .5));
  let speed = abs(g.cascadePhase.z) * v.state.x * weightPace() * (1. - ice);
  return gradeSample(vec4f(atmospheric(p, color), alpha * above), Z_SHEET, p.y, 1., speed, v.pos.xy);
}

@fragment
fn slideFS(v: SlideWater) -> ZonePixel {
  return slideLook(v, vec2f(-.10, .0));
}

// The pool paints over water that hangs in front of it, because a clear sheet
// leaves no depth. This lays that water on again, only where the pool did so:
// over submerged solids and wherever the tag carries foam or reflection
// coverage. See waterTag in pool.wgsl. Dry stone has the tag 1. Foam at the foot stays in front.
@group(1) @binding(0) var poolPicture: texture_2d<f32>;
@group(1) @binding(1) var solidDepth: texture_depth_2d;

@fragment
fn slideOverFS(v: SlideWater) -> ZonePixel {
  let pixel = slideLook(v, vec2f(.0, .24));
  let at = vec2i(v.pos.xy);
  let tag = textureLoad(poolPicture, at, 0).a;
  let screen = v.pos.xy / vec2f(textureDimensions(solidDepth));
  let solid = g.inv * vec4f(screen * vec2f(2., -2.) + vec2f(-1., 1.), textureLoad(solidDepth, at, 0), 1.);
  let behind = solid.xyz / solid.w;
  let covered = tag >= 1. && tag <= 1.3 && (tag > 1.0005 || behind.y < floatingSurface(behind.xz).x + .004);
  // From below, the surface is nearer than anything over it.
  if (!covered || g.eye.y < poolStage()) {
    discard;
  }
  return pixel;
}

// A sheet that opens into strings, and the strings into drops, beside the kinds
// of rock-water.wgsl.
const TORN = 4.;

// Spray where a lane lands on a ledge, and at the foot in the pool. Every drop
// is a function of time, so a scene stays the same.
@vertex
fn slideSprayVS(@builtin(vertex_index) corner: u32, @builtin(instance_index) id: u32) -> Splash {
  let none = Splash(vec4f(0., 0., -1., 1.), vec3f(0.), vec2f(0.), 0., 0., 0., 0., 1.);
  let k = f32(id % 8192u) * 1.37 + f32(id / 8192u) * .61;
  let kind = select(select(TORN, MIST, id % 9u == 0u), BEAD, id % 9u > 4u);
  let period = select(select(.50, .42, kind == BEAD), 1.1, kind == MIST) * (.7 + .6 * hash(k + 3.1));
  let start = hash(k + 8.7);
  let t = fract(clockRounds(weightSeconds(0.), period) + start);
  // Which of its flights this is. The hashes below only tell so many apart.
  let flown = floor(weightTime() / period + start - t + .5);
  let round = flown - 4096. * floor(flown / 4096.);
  let r =
    vec4f(
      hash(k + round * .73),
      hash(k + round * 1.19 + 4.),
      hash(k + round * .37 + 9.),
      hash(k + round * .91 + 17.),
    );
  let count = u32(floorField[2].y);
  let foot = id % 3u == 0u || count == 0u;
  // Not r.w, which says where along the falls a drop starts.
  let big = hash(k + round * .53 + 23.);
  let hit = floorField[SLIDE_LANDINGS + min(count - 1u, u32(r.w * f32(count)))];
  // The foot has a landing of its own: every lane, where it meets the pool.
  let row = select(u32(hit.x), u32(floorField[0].w), foot);
  let u = clamp(select(hit.y, 48. * r.w, foot) + r.x - .5, 0., 47.99);
  let s = slideSpot(row, u);
  let into = select(hit.z, .8 + .45 * s.b.x, foot);
  let ago = t * period / weightPace();
  let much = slideFeed(s.t, ago) * sat(s.b.x * s.b.y / .16) + .6 * slideSent(u, s.t, ago);
  if (into <= 0. || much <= .02 || hash(k + round * 1.7 + 29.) > sat(1.6 * much)) {
    return none;
  }
  let force = min(1.5, sqrt(into / 3.)) * (.75 + .25 * min(2., sqrt(much)));
  let out = rockFacing(s.p.x, max(s.p.y, .05), .05);
  var p = s.p + out * .03;
  if (foot) {
    p.y = poolStage() + .02;
  }
  let lift = vec3f(.12 * out.x, .7, .5 * out.z);
  var velocity =
    force * (lift * (.35 + 2.3 * r.z * r.z) + vec3f(1.1 * (r.y - .5), .25 * r.y, .5 * (r.x - .3)));
  let mist = kind == MIST;
  let age = t * period;
  let drag = select(select(1.7, .9, kind == BEAD), 2.6, mist);
  let gone = (1. - exp(-drag * age)) / drag;
  let gravity = select(9.81, 1.2, mist); // on the clock of weightTime
  p += velocity * gone + vec3f(g.physics.y * .12 * age / weightPace(), -.5 * gravity * age * age, 0.);
  let now = velocity * exp(-drag * age) - vec3f(0., gravity * age, 0.);
  if (!mist && p.y < poolStage() - .04) {
    return none;
  }
  let quad =
    vec2f(
      f32(corner == 1u || corner == 2u || corner == 4u),
      f32(corner == 2u || corner == 4u || corner == 5u),
    ) * 2. - 1.;
  let center = clip(warp(p));
  if (center.w < .05) {
    return none;
  }
  let aspect = g.screen.x / g.screen.y;
  let scale = length((g.vp * vec4f(0., 1., 0., 0.)).xy * vec2f(aspect, 1.)) / center.w;
  // Drawn out along the flight by a sixtieth of a second and a little more.
  let ahead = clip(warp(p + now * (.018 * weightPace())));
  var along = (ahead.xy / ahead.w - center.xy / center.w) * vec2f(aspect, 1.);
  let trail = length(along);
  along = select(vec2f(0., 1.), along / max(1e-6, trail), trail > 1e-6 && !mist);
  var half_ = vec2f(0.);
  var alpha = sqrt(sat(much)) * g.fx.z;
  if (mist) {
    half_ = vec2f((.10 + .42 * sqrt(t)) * (.4 + .7 * big) * min(1.4, force));
    alpha *= .055 * smoothstep(0., .1, t) * (1. - t) * (1. - t);
  } else if (kind == TORN) {
    let wide = (.022 + .055 * big) * (.6 + .9 * t) * force;
    half_ = vec2f(wide, wide * (1.1 + 1.2 * r.x));
    alpha *= .8 * smoothstep(0., .07, t) * (1. - smoothstep(.3, .95, t));
  } else {
    half_ = vec2f(.0022 + .0055 * big * big * big);
    alpha *= .95 * smoothstep(0., .03, t) * (1. - smoothstep(.75, 1., t));
  }
  half_ *= scale;
  // Never thinner than a pixel, only fainter.
  let thin = 1.1 / g.screen.y;
  alpha *= min(1., half_.x / thin);
  half_ = max(half_, vec2f(thin)) + vec2f(0., .5 * trail);
  let offset = along * quad.y * half_.y + vec2f(-along.y, along.x) * quad.x * half_.x;
  // Drops thrown through the sheet show in front of it instead of ending at its edge.
  let nearer = clip(warp(p + normalize(g.eye.xyz - p) * .12));
  let pos =
    vec4f(
      center.xy + offset / vec2f(aspect, 1.) * center.w,
      nearer.z / max(.05, nearer.w) * center.w,
      center.w,
    );
  return Splash(pos, p, quad, kind, alpha, r.y * 19. + k, t, half_.y / half_.x);
}

fn tornLook(v: Splash) -> vec4f {
  let d = dot(v.at, v.at);
  if (d >= 1.) {
    discard;
  }
  let sheet = noise(vec2f(v.at.x * 2.6 + v.seed, v.at.y * 1.5 + v.seed * .7));
  let string_ = noise(vec2f(v.at.x * 7.3 + v.seed * 1.3, v.at.y * 2.1 + 3.));
  let drops =
    .6 * noise(v.at * vec2f(37., 21.) + v.seed * 2.1) + .4 * noise(v.at * vec2f(71., 43.) + v.seed * 3.3);
  let body =
    mix(.5 * sheet + .5 * string_, .25 * sheet + .2 * string_ + .55 * drops, smoothstep(.1, .7, v.age));
  let left = mix(.30, .60, v.age) + .30 * d;
  let alpha = v.alpha * smoothstep(left, left + .3, body);
  if (alpha < .004) {
    discard;
  }
  return vec4f(atmospheric(v.world, breaking(shadow(v.world)) * (.84 + .4 * string_)), alpha);
}

fn slideSplash(v: Splash) -> ZonePixel {
  if (v.kind == TORN) {
    return gradeSample(tornLook(v), Z_SPRAY, v.world.y, 1., 1., v.pos.xy);
  }
  return gradeSample(splashLook(v), Z_SPRAY, v.world.y, 1., 1., v.pos.xy);
}

@fragment
fn slideSplashFS(v: Splash) -> ZonePixel {
  return slideSplash(v);
}

// The same with the mist that hangs in front of it, from mist.wgsl.
@fragment
fn mistSlideSplashFS(v: Splash) -> ZonePixel {
  return mistOver(slideSplash(v), v.pos, v.world.y);
}
