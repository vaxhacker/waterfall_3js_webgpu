// The two falls of the Basalt gorge. These functions replace those of the same
// name in the shaders of all falls, see gorge-water.ts. The path is that of
// src/sim/gorge-flow.ts: change both together.
var<private> course: u32; // 0 for the upper fall, 1 for the lower one

// ---- Levels
fn lowerPool() -> f32 {
  return g.orrery.w + g.flood.x;
}

fn upperPool() -> f32 {
  return max(UPPER_LEVEL, lowerPool());
}

fn poolStage() -> f32 {
  return select(lowerPool(), upperPool(), course == 0u);
}

// The mirror lies on the lower pool for both falls.
fn scenePoint(p: vec3f) -> vec3f {
  return vec3f(p.x, p.y * (1. - 2. * g.detail.z) + 2. * g.detail.z * lowerPool(), p.z);
}

fn mirrorEye() -> vec3f {
  return vec3f(g.eye.x, 2. * lowerPool() - g.eye.y, g.eye.z);
}

fn whirlSurface(p: vec2f) -> vec3f {
  return vec3f(poolStage(), 0., 0.);
}

// ---- The path
fn courseLean(z: f32) -> f32 {
  return LEAN * (z + 3.26);
}

fn courseWidth(flow: f32) -> f32 {
  let width = mix(.13 + .87 * flow, 1., g.ice.x) / PLANNED_FEED * (.2 + .8 * g.cascade.y / PLANNED_LIP);
  let extra = max(0., width - 1.);
  return min(width, 1.) + extra / (1. + 8. * extra);
}

// The width that the patterns in the water are drawn for: that of its foot.
fn courseFoot() -> f32 {
  return select(.72, .52, course == 1u);
}

fn stream(i: u32) -> vec4f {
  let wide = courseFoot() / max(.05, g.cascade.y);
  if (course == 1u) {
    return vec4f(-.64 + courseLean(LOWER_LIP), wide, LOWER_DROP, LOWER_LIP);
  }
  return vec4f(-.72, wide, 6.48, -3.26);
}

struct CoursePoint {
  left: f32,
  middle: f32,
  right: f32,
  z: f32,
}

fn coursePoint(t: f32, flow: f32) -> CoursePoint {
  let h = t * t;
  let wide = courseWidth(flow) / SOFT_EDGE;
  if (course == 1u) {
    let u = sat(h) * f32(LOWER_STEPS);
    let i = min(u32(LOWER_STEPS) - 1u, u32(u));
    let edge = mix(LOWER_FALL[i], LOWER_FALL[i + 1u], u - f32(i)) * wide;
    let z = LOWER_LIP + THROW * t;
    return CoursePoint(edge.x, -.64 + courseLean(z), edge.y, z);
  }
  let y = 6.48 - (6.48 - UPPER_LEVEL) * h;
  let u = sat((6.48 - y) / (6.48 - UPPER_FOOT)) * f32(UPPER_STEPS);
  let i = min(u32(UPPER_STEPS) - 1u, u32(u));
  let stone = mix(UPPER_FALL[i], UPPER_FALL[i + 1u], u - f32(i));
  let z = max(-3.26 + .26 * t * sqrt((6.48 - UPPER_LEVEL) / 2.33), stone.z);
  let half = .5 * stone.y * wide;
  return CoursePoint(half, stone.x + courseLean(z), half, z);
}

// Keep what the sheet does around its mean path, at the scale of the water
// here, and lay that path down again.
fn siteFlight(p: vec3f, x: f32, t: f32, flow: f32) -> vec3f {
  let s = stream(0u);
  if (t < 0.) {
    return courseFeeder(x, -t / .34, flow);
  }
  let h = t * t;
  let wide = s.y * g.cascade.y * mix(.13 + .87 * flow, 1., g.ice.x) * (.94 + h * g.cascadePhase.w);
  let plain =
    vec3f(
      s.x + wide * x + (.19 + .38 * g.jetFlight.x) * h,
      s.z * (1. - h),
      s.w + t * (1.48 + .75 * flow) * g.cascade.z * mix(1., .52, sqrt(g.ice.x)),
    );
  let loose = clamp(p - plain, vec3f(-.8), vec3f(.8));
  let way = coursePoint(t, flow);
  let width = way.left + way.right;
  let released = smoothstep(0., .25, t);
  return
    vec3f(
      way.middle
        + 2. * x * select(way.right, way.left, x < 0.)
        + .38 * g.jetFlight.x * h * select(.25, 1., course == 1u)
        + released * .3 * width * loose.x,
      s.z * (1. - h) + .12 * released * loose.y,
      way.z + released * (.05 + .12 * width) * loose.z,
    );
}

// The water that arrives at each lip: a short bed behind the rim, and the last
// stretch of the pool in the V.
fn courseFeeder(x: f32, far: f32, flow: f32) -> vec3f {
  let back = 2.49 * sat(far);
  let way = coursePoint(0., flow);
  let side = 2. * x * select(way.right, way.left, x < 0.);
  if (course == 0u) {
    return vec3f(way.middle + side * (1. + .5 * back), 6.48 + .06 * back, way.z - back);
  }
  let z = way.z - back;
  return
    vec3f(
      -.64 + courseLean(z) + side * (1. + 1.3 * back),
      mix(LOWER_DROP, upperPool() - .02, smoothstep(0., .5, back)),
      z,
    );
}

// Front and back of the water, a few centimetres apart.
fn depthOffset(t: f32, x: f32, feed: f32, back: bool, throwDistance: f32) -> vec3f {
  let chord = sqrt(max(0., 1. - 4. * x * x));
  return vec3f(0., 0., select(.035, -.02, back) * chord * smoothstep(0., .2, t));
}

// It spreads a little where it meets its pool.
fn impactFan(x: f32, across: f32, cycle: Fallen, t: f32, layer: f32, flow: f32, tongue: vec2f) -> vec3f {
  let head = smoothstep(.93, 1., t) * g.jetSpray.z * openWater();
  let lateral = smoothstep(.15, .5, abs(x)) * sign(x);
  return head * vec3f(lateral * (.012 + .02 * tongue.x), .03 * tongue.y, .03 + .04 * tongue.x);
}

fn courseJet(instance: u32, x: f32, t: f32) -> SheetPoint {
  let h = sat(t) * sat(t);
  if (course == 0u) {
    var jet = sheetPoint(instance, x, t, 0., 0.);
    // It whitens where it meets the slabs.
    jet.lag = vec4f(0., .42 * smoothstep(.44, .62, h), 0., 0.);
    return jet;
  }
  let history = lowerLane(max(0., t)) - max(0., t);
  var jet = sheetPoint(instance, x, t, history, 0.);
  // Two fifths down it bursts on a ledge at its left side.
  jet.lag =
    vec4f(
      history,
      .7 * smoothstep(.26, .42, h) * (1. - smoothstep(.5, .8, h)) * (1. - smoothstep(-.3, .2, x)),
      0.,
      0.,
    );
  return jet;
}

@vertex
fn fallsVS(@builtin(vertex_index) id: u32, @builtin(instance_index) sheet: u32) -> Ribbon {
  course = sheet / 3u;
  return courseSheet(id, sheet % 3u);
}

// Most splashes belong to the lower pool, which is the one in sight. Drops torn
// off the water are shared by both.
fn dropCourse(i: u32) -> u32 {
  if (i >= 65544u) {
    return 0u;
  }
  let family = (i % 32768u) / 4u;
  return select(0u, 1u, hash(f32(family) * 2.37 + .7) < select(.85, .45, family % 16u >= 11u));
}

// ---- What the falling water looks like
// Threads of water about this many metres apart. Where the water widens, new
// ones open between them. They fall with the water that carries them.
fn courseThreads(x: f32, width: f32, pitch: f32, flight: Fallen, rate: f32, seed: f32) -> f32 {
  let level = max(0., log2(width / pitch));
  let k = floor(level);
  let f = level - k;
  let y = clockCells(flight, rate, seed);
  let a = realGrain(vec2f((x + .5) * exp2(k) + seed + 31. * k, y)).x - .5;
  let b = realGrain(vec2f((x + .5) * exp2(k + 1.) + seed + 31. * (k + 1.), y)).x - .5;
  return mix(a, b, f) * inverseSqrt(1. - 2. * f * (1. - f));
}

// Lumps of falling water, each with a crisp front below and a soft tail above.
fn courseLumps(x: f32, width: f32, pitch: f32, flight: Fallen, rate: f32, seed: f32) -> f32 {
  let level = max(0., log2(width / pitch));
  let k = floor(level);
  let y = clockCells(flight, rate, seed);
  let a = realRank(vec2f((x + .5) * exp2(k) + 7. * k, y), seed + 64. * k, .5, .5).x;
  let b = realRank(vec2f((x + .5) * exp2(k + 1.) + 7. * (k + 1.), y), seed + 64. * (k + 1.), .5, .5).x;
  return mix(a, b, level - k);
}

// Light on white water that faces this way. `open` is 1 on a crest and less in
// the creases between the threads.
fn courseLight(n: vec3f, open: f32, sunlit: f32) -> vec3f {
  let glare = paleLight(lightColor());
  let direct = .318 * sunlit * mix(glare, lightColor(), .4) * sat((dot(n, g.sun.xyz) + .3) / 1.3);
  let glow =
    .3
      * glare
      * (1. - .6 * sunlit)
      * sat(.1 + .75 * dot(n, normalize(vec3f(clamp(1.7 * g.sun.x, -1., 1.), .62, .55))));
  return
    .6
      * open
      * open
      * mix(vec3f(.72, .86, 1.), vec3f(1.), sat(open))
      * (direct + glow + paleLight(skyTint()) * (.46 + .36 * n.y));
}

// The color of the water and how much of the rock behind it hides. `pixel` is
// the width of a pixel in metres.
fn courseWater(v: Ribbon, sunlit: f32, pixel: f32) -> vec4f {
  let t = max(0., v.coords.z);
  let h = t * t;
  let lower = course == 1u;
  let drop = select(6.48 - UPPER_LEVEL, LOWER_DROP, lower);
  let way = coursePoint(t, 1.);
  let width = way.left + way.right;
  let veil = v.layer > .5;
  let seed = 13. * v.layer + select(0., 57., lower);
  let flight = fallFlight(releaseLane(v.coords.y));
  // What passes in a third of a frame, or lies within a pixel, blurs along the fall.
  let blur = max(pixel * select(1., lowerPace(), lower) / (2. * drop * max(.05, t)), realShutter());
  let sway = realGrain(vec2f(2.3 * v.coords.x + seed, clockCells(flight, 5., seed))) - .5;
  // Faster ripples ride on the moving columns. Advect in release time so
  // the grains remain attached under slow motion, pauses and reverse flow.
  let scatter = realGrain(vec2f(v.coords.x * width * 47. + seed, clockCells(flight, 87., seed + 3.))) - .5;
  let separate = smoothstep(.015, .38, h);
  let x = v.coords.x + (.068 * sway.x + .041 * sway.y + .052 * scatter.x) * separate;
  // From broad columns that hardly change to fine threads and falling lumps.
  let near =
    vec4f(
      realKeep(pixel / .034),
      realKeep(pixel / .014),
      realKeep(max(pixel / .04, 64. * blur)),
      realKeep(max(pixel / .02, 81. * blur)),
    );
  let column = courseThreads(x, width, .09, flight, 2., seed + 3.);
  let strand = courseThreads(x, width, .034, flight, 9., seed + 17.) * near.x;
  let fine = courseThreads(x + .01 * sway.z, width, .014, flight, 31., seed + 29.) * near.y;
  let lump =
    (courseLumps(x + .02 * strand, width, .04, flight, 64., seed + 41.) * near.z + .7
      * courseLumps(x + .02 * sway.z, width, .02, flight, 81., seed + 19.)
      * near.w) * (1. + 1.6 * fine);
  let apart = smoothstep(.01, .22, h);
  var threads = 0.;
  var body = 0.;
  var glow = 0.;
  // The sides end in single threads that come and go.
  let side = 2. * abs(v.coords.x);
  let fray = realGrain(vec2f(select(3., 9., v.coords.x < 0.) + seed, clockCells(flight, 11., 5.))) - .5;
  var edge =
    select(.94, .98, lower) + select(.34, .46, lower) * apart * (fray.x + .5 * fray.y) + .16 * strand;
  if (lower) {
    // Two stones part it at the lip. Two fifths down a ledge throws it out in
    // fans, and from there the middle stays white between thin sides.
    let stones =
      exp(-pow(abs(v.coords.x - .03 - .02 * sway.x) / .03, 2.)) * (1. - smoothstep(.06, .17, h)) + .7
        * exp(-pow(abs(v.coords.x + .27) / .025, 2.))
        * (1. - smoothstep(.03, .1, h));
    let fan = 2. * abs(fract(3.3 * v.coords.x + .2) - .5);
    let ledge = .42 + .1 * fan * fan + .1 * (noise(vec2f(9. * v.coords.x + 3., 5.)) - .5) + .05 * sway.y;
    let struck = smoothstep(ledge - .03, ledge + .02, h);
    let burst = struck * (1. - smoothstep(ledge, ledge + .3, h));
    let middle =
      exp(-pow(abs(v.coords.x - .02 - .06 * sway.x) / .27, 2.)) * smoothstep(ledge - .03, ledge + .09, h);
    // Bright strands close together, with thin dark gaps between them.
    let gap = smoothstep(.2, .4, -.8 * strand - .45 * column) * (1. - .75 * max(burst, middle));
    let whole =
      mix(
        smoothstep(.35, .62, realGrain(vec2f(6. * v.coords.x + 31., clockCells(flight, 1., 7.))).x),
        1.,
        smoothstep(.02, .25, h),
      );
    // It ends in a boil, strongest in the middle and thin at the sides.
    let boil = smoothstep(.86, 1., h - .09 * side * side + .1 * lump);
    threads = 1.5 * column + 1.6 * strand + 1.9 * fine + (2.2 * apart + 1.2 * burst) * lump;
    body =
      mix(1.3, 1.7, smoothstep(.02, .2, h))
        - 4.6 * gap * whole
        - 4.5 * stones
        + .9 * max(burst, middle)
        - 1.1 * smoothstep(.5, .75, h) * (1. - middle) * (1. - boil)
        + 1.2 * boil;
    glow =
      max(max(.24 * burst, .18 * middle), max(.15 * (1. - smoothstep(.2, .5, h)), .2 * boil)) - .12
        * gap
        * whole;
  } else {
    // A core falls on through a skirt of single threads that slides over the slabs.
    let core = min(1., .26 / width);
    let away = abs(2. * v.coords.x + .12 * (sway.x + fray.z) * apart - .06);
    let skirt = smoothstep(.5 * core, 1.3 * core, away) * smoothstep(.4, .62, h);
    threads =
      (mix(.55, 1., apart) * (4.6 * column + 4.2 * strand + 2.6 * fine) + 2.2
        * apart
        * lump) * (1. + .35 * skirt);
    body = mix(1.5, 1.1, apart) - .7 * smoothstep(.45, .95, h) - 2.4 * skirt;
    edge += .06 * skirt;
    glow = .08 * (1. - skirt);
  }
  if (veil) {
    body -= 2.3;
    threads *= 1.4;
  }
  // Diffuse light in a veil of detached drops softens the dark grooves
  // between jets, particularly below the first contact with the slabs.
  let churn = separate * select(.68, 1., lower);
  threads += churn * (1.3 * scatter.y + scatter.z);
  let haze = separate * (1. - smoothstep(.56, .98, side)) * (.43 + .22 * scatter.z);
  let density =
    exp2(body + threads - 9. * smoothstep(edge - .3, edge + .16, side))
      * (1. - smoothstep(.92, 1., side))
      * smoothstep(.02, .2, select(1., t, veil));
  let cover = 1. - exp(-density - haze * select(1., .27, veil));
  // The face of the water: rounded columns that catch the light on one side.
  let lit = select(-1., 1., g.sun.x > 0.) * .018 / width;
  let tilt =
    clamp(
      4.6 * (courseThreads(x + lit, width, .09, flight, 2., seed + 3.) - column) + 3.4 * (courseThreads(
        x + lit,
        width,
        .034,
        flight,
        9.,
        seed + 17.,
      ) * near.x - strand),
      -1.,
      1.,
    );
  let n =
    normalize(
      vec3f(
        .9 * v.coords.x - select(-.7, .7, g.sun.x > 0.) * tilt,
        .25 + .5 * (1. - smoothstep(0., .2, h)),
        1.,
      ),
    );
  let open =
    clamp(.765 + .72 * glow + .065 * threads + .16 * lump - .073 * tilt + .14 * scatter.z * churn, .5, 1.15);
  let fleck = realGrain(vec2f(x * width * 154. + seed, clockCells(flight, 350., seed + 9.))).x - .5;
  let fineSpray = churn * realKeep(max(pixel / .009, blur * 125.));
  return vec4f(courseLight(n, open, sunlit) * (1. + .42 * fleck * fineSpray), cover);
}

// Wisps rise where the upper fall lands. The lower one is short and lands clean.
fn mistLanding(lane: u32, x: f32, flow: f32) -> vec3f {
  course = 0u;
  let foot = coursePoint(1., flow);
  return vec3f(foot.middle + 2. * x * select(foot.right, foot.left, x < 0.), poolStage() + .06, foot.z);
}

// ---- The pool between the two falls
const POOL_ACROSS = 36u;
const POOL_ALONG = 76u;

struct UpperPool {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) along: vec2f,
}

// Distance from the impact, excluding the skirt tucked behind the sheet.
// Match gorgePath. A parcel spends more of its flight in the wide bowl.
fn poolLane(d: f32) -> f32 {
  return 1. + POOL_FLIGHTS * d * (1. + POOL_GATHER * (1. - d));
}

// A hollow where the falling sheet dives under the surface, followed by a
// breaking shoulder. The shoulder spreads as the incoming sheet widens.
fn gorgeRoller(delta: vec2f, half: f32) -> vec3f {
  let d = length(vec2f(max(0., abs(delta.x) - .63 * half), delta.y));
  let pulse = plungeTongue(delta.x, fallFlight(1.));
  let turn = .17 + .13 * pulse.x + .044 * pulse.y;
  let u = (d - turn) / .14;
  let rise = exp(-u * u);
  let phase = clockAngle(fallFlight(1.), 12., 22. * d + 1.8 * pulse.y);
  let wake = sin(phase) * (1. - smoothstep(.3, 1.22, d));
  return vec3f(.057 * rise - .036 * exp(-76. * d * d) + .011 * wake, rise, wake);
}

@vertex
fn upperPoolVS(@builtin(vertex_index) id: u32) -> UpperPool {
  course = 0u;
  let cell = vec2f(f32(id / 6u % POOL_ACROSS), f32(id / 6u / POOL_ACROSS));
  let uv = (cell + corner(id)) / vec2f(f32(POOL_ACROSS), f32(POOL_ALONG));
  let feed = sqrt(gorgeDischarge(1.) / 10.5);
  let foot = coursePoint(1., feed);
  let z = mix(foot.z - .3, LOWER_LIP, uv.y);
  let down = sat((z - foot.z) / (LOWER_LIP - foot.z));
  let x =
    mix(foot.middle, -.64 + courseLean(LOWER_LIP), down) + 2.
      * (uv.x - .5)
      * mix(1.9, .3, smoothstep(.2, .97, down));
  let delta = vec2f(x - foot.middle, z - foot.z);
  let roll = gorgeRoller(delta, foot.left);
  let fall = .4 * down + .6 * smoothstep(.9, 1., down);
  // A dry notch leaves the depression filled up to the stone sill.
  // Use the local delayed rate so it draws down behind the departing tail.
  let local = runoffFlow(poolLane(down));
  let full = max(g.ice.x, smoothstep(0., 1.1, local));
  let sill = max(lowerPool(), LOWER_DROP - .045 * (1. - smoothstep(0., .01, local)));
  let y =
    mix(sill, mix(upperPool(), max(LOWER_DROP, lowerPool()), fall), full) + roll.x
      * plungePower(feed)
      * openWater()
      * sat(g.jetSpray.z);
  let p = vec3f(x, y, z);
  return UpperPool(clip(p), p, uv);
}

// Metres of water under this point, from the picture of the stone. Deep where
// there is none.
fn upperDepth(v: UpperPool) -> f32 {
  if (textureDimensions(solidDepth).x < 2u) {
    return 1.;
  }
  let ahead = vec3f(g.vp[0].w, g.vp[1].w, g.vp[2].w);
  let slope = dot(vec3f(g.vp[0].z, g.vp[1].z, g.vp[2].z), ahead);
  let reach = g.vp[3].z - slope * g.vp[3].w;
  let away = reach / (textureLoad(solidDepth, vec2i(v.pos.xy), 0) - slope) - reach / (v.pos.z - slope);
  let ray = normalize(v.world - g.eye.xyz);
  return max(0., away) * max(.05, -ray.y) / max(.05, dot(ray, ahead));
}

// Carry the streaks in release time instead of sliding a flat texture over
// the banks. The current fans out at the impact and converges at the notch.
fn gorgeCurrent(x: f32, down: f32, lane: f32, pixel: f32) -> vec4f {
  let spread = (.42 + .24 * smoothstep(0., .19, down)) * (1. - .66 * smoothstep(.21, 1., down));
  let across = x / spread;
  let wake = fallFlight(lane + .052 * min(2., across * across) * (1. - down));
  let curl = realGrain(vec2f(2.9 * across, clockCells(wake, 12., 74.))) - .5;
  let trace = across + (.24 * curl.x + .12 * curl.z) * (1. - down);
  let seam = realGrain(vec2f(10.7 * trace, clockCells(wake, 39., 17. + 1.3 * curl.y))) - .5;
  let fine = realGrain(vec2f(24. * trace + 1.3 * seam.y, clockCells(wake, 72., 53. + 1.6 * seam.z))) - .5;
  let bed = 1. - smoothstep(.54, 1.4, abs(across + .21 * curl.y));
  let foam =
    .32 * curl.z
      + .77 * seam.y * realKeep(10.7 * pixel / spread)
      + .72 * fine.x * realKeep(24. * pixel / spread);
  return vec4f(curl.xy + .71 * seam.zw, foam, bed);
}

@fragment
fn upperPoolFS(v: UpperPool) -> ZonePixel {
  course = 0u;
  let p = v.world;
  let foot = coursePoint(1., sqrt(gorgeDischarge(1.) / 10.5));
  let delta = p.xz - vec2f(foot.middle, foot.z);
  let down = sat(delta.y / (LOWER_LIP - foot.z));
  let lane = poolLane(down);
  let rate = gorgeDischarge(lane);
  let wet = openWater() * sat(rate / 6.);
  let pixel = max(length(dpdx(p)), length(dpdy(p))) * g.sampling.x;
  let depth = upperDepth(v);
  let x = p.x - mix(foot.middle, -.64 + courseLean(LOWER_LIP), down);
  let channel = x + .101 * sin(8.4 * down - 1.8) * sin(PI * down);
  let current = gorgeCurrent(channel, down, lane, pixel);
  let roll = gorgeRoller(delta, foot.left);
  let fan = length(vec2f(max(0., abs(delta.x) - .47 * foot.left), delta.y - .1));
  let impact = 1. - smoothstep(.07, .84, fan + .15 * current.y);
  let pull = smoothstep(.58, .98, down);
  let rapids = pull * current.w;
  // Two overlapping patches carry the short ripples. Fade each out before
  // it wraps so the return current along the banks can turn independently.
  let out = delta / max(.06, length(delta));
  let eddy = vec2f(.18 * current.x, .36 * current.w - .12);
  let drift = wet * (mix(eddy, out * .37, impact) + vec2f(-.26 * x, .62) * rapids);
  let phase = fract(clockRounds(fallFlight(0.), .48));
  let a = p.xz + drift * (phase - .5);
  let b = p.xz + drift * (fract(phase + .5) - .5);
  let share = abs(2. * phase - 1.);
  let wave = mix(realGrain(13. * a + 3.), realGrain(13. * b + 71.), share) - .5;
  let chop = (mix(realGrain(39. * a + 19.), realGrain(39. * b + 47.), share) - .5) * realKeep(39. * pixel);
  let rough = wet * (.54 + .95 * impact + .48 * rapids);
  let detail = realGrain(84. * p.xz + 2.1 * wave.xy + 2.6 * chop.yz) - .5;
  let slope = wave.xy + .9 * chop.xy + vec2f(.24, .13) * current.xy + .61 * detail.xy * realKeep(pixel * 84.);
  let ripples = (.043 + .41 * rough) * slope + .115 * wet * roll.z * out;
  let normal = normalize(vec3f(ripples.x * g.waves.z, 1., ripples.y * g.waves.z + .14 * pull));
  let view = normalize(g.eye.xyz - p);
  let l = shadow(p);
  let sky = skyTint();
  // The shallow margins show the warm basalt bed. In deeper water a
  // cloud of entrained air under the current scatters blue-green light.
  let cloud = wet * sat(.56 * impact + .23 * current.w * (.6 + current.z + .53 * chop.y));
  let bed = mix(vec3f(.053, .046, .027), vec3f(.003, .022, .018), smoothstep(.005, .12, depth));
  var color = (bed + vec3f(.045, .115, .108) * cloud) * (.64 * sky * g.ambient.x + .35 * l * lightColor());
  let ray = reflect(-view, normal);
  let reach = max(0., delta.y) / max(.05, -ray.z);
  let mirror = 1. - smoothstep(.11, .49, abs(delta.x + ray.x * reach));
  // Only a narrow opening between the two shoulders reflects the sky.
  let gap = 1. - smoothstep(.19, .45, abs(ray.x + .24 * x) + .21 * wave.y);
  let glen = vec3f(.019, .041, .022) + vec3f(.19, .26, .32) * gap * smoothstep(.25, .86, ray.y);
  let reflection = mix(glen, vec3f(.68, .74, .76), mirror * smoothstep(.05, .38, -ray.z) * wet);
  let fresnel = schlick(.024, sat(dot(normal, view)));
  // Let the real bed show through at the edges, with a short refraction
  // offset. Never sample an unbound view or the mirrored camera's target.
  if (textureDimensions(solidDepth).x > 1u && g.detail.z == 0.) {
    let uv = project(p + min(depth, .19) * refract(-view, normal, 1. / g.fluid.w));
    let texel = textureSampleLevel(backdrop, linear, clamp(uv, vec2f(.001), vec2f(.999)), 0.).rgb;
    color =
      mix(color, min(texel, vec3f(.19)) * vec3f(.51, .74, .64), .73 * (1. - smoothstep(.015, .21, depth)));
  }
  color += reflection * sky * g.waves.w * (.028 + .97 * fresnel);
  // Ripples break the reflection of the bright strip of sky into short
  // highlights along the current. Filter sun flecks at a distance.
  let sheen = smoothstep(.84, .985, ray.y - .33 * abs(ray.x)) * gap;
  color += sky * g.waves.w * sheen * (.026 + .091 * wet) * realKeep(34. * pixel);
  let glint = pow(sat(dot(ray, g.sun.xyz)), 128.);
  color += l * lightColor() * glint * g.waves.w * (.13 + .29 * rough);

  // Dense white inside the breaker, loose strings of bubbles in the tail,
  // then broken standing waves where the current squeezes past the banks.
  let froth = plungeFroth(p, pixel);
  let air = froth.x - .5 + .56 * (froth.y - .5) + .38 * froth.z;
  let bubbles = .84 * current.z + .3 * wave.z + .3 * chop.z + .58 * air;
  let filaments = (1. - smoothstep(.016, .131, abs(bubbles - .24))) * smoothstep(.09, .52, froth.z + .31);
  let shallows = 1. - smoothstep(.012, .082, depth + .034 * chop.z);
  let toe = smoothstep(.24, .96, .71 * impact + .26 * roll.y + .71 * bubbles);
  let strands = .24 * filaments + smoothstep(.31, .72, bubbles + .18 * impact + .12 * pull);
  let tail = current.w * strands * (.51 + .49 * smoothstep(-.29, .37, wave.w + current.y));
  let streak = smoothstep(.08, .53, current.z + .3 * air) * rapids;
  let bank = shallows * smoothstep(.05, .44, air + .46 * chop.x);
  let foam = wet * sat(2. * g.fx.y) * sat(.82 * toe + .57 * tail + .36 * streak + .34 * bank);
  color = mix(color, plungeLight(froth, normal, l) * (.77 + .29 * air), foam);

  // The arch shades the last few metres. Hand off to the exact width,
  // release clock and strands sampled by the sheet at its first row.
  var narrow = 0.;
  let lip = smoothstep(.84, 1., down + .045 * wave.z * (1. - smoothstep(.9, 1., down)));
  if (lip > 0.) {
    course = 1u;
    let start = coursePoint(0., sqrt(rate / 10.5));
    let across = .5 * x / select(start.right, start.left, x < 0.);
    let own =
      courseWater(
        Ribbon(v.pos, p, vec3f(across, releaseSeconds(lane), 0.), 0., -1., vec2f(0.), vec4f(0.), .5, p.y),
        l,
        pixel,
      );
    narrow = smoothstep(.95, 1., down) * smoothstep(.42, .52, abs(across));
    color = mix(color, own.rgb, own.a * lip * smoothstep(.01, .55, rate));
  }
  // Frost grows from the rock into the slack margins first. Keep the
  // boundary in world space so floes never follow the travelling bubbles.
  let cover = g.crystal.w * g.ice.x;
  if (cover > 0.) {
    let st = p.xz / g.crystal.x;
    let crystal = realGrain(st * 31.) - .5;
    let floes = fbm(st * 4.6 + .24 * crystal.xy);
    let shore = smoothstep(.04, .48, abs(channel) + .27 * (floes - .5) + .09 * crystal.x);
    let clear = (1. - shore) * (1. - smoothstep(.82, 1., cover));
    let front = cover + .44 * (floes - .5) + .1 * crystal.y - .36 * clear;
    let frozen = smoothstep(.32, .56, front);
    let edge = poolFissure(st * 2.4, floes);
    let scatter = exp(-vec3f(1.7, .72, .34) * g.crystal.z * cover * floes);
    let rime =
      mix(scatter * vec3f(.28, .46, .54), vec3f(.64, .72, .74), sat(.26 * g.ice.z + g.frost.y * floes));
    let light = (.74 + .21 * crystal.y) * (sky + .21 * l * lightColor());
    let frost = vec3f(.42, .63, .76) * edge * g.crystal.y * (.3 + .5 * l);
    color = mix(color, mix(rime * light, reflection, .24 * fresnel) + frost, frozen);
  }
  // Fade the film against the actual bank depth.
  let ragged = .5 * wave.w + .35 * chop.w + .6 * (noise(vec2f(4. * p.x, 4. * p.z + 19.)) - .5);
  let rim =
    smoothstep(0., .05 + .05 * sat(ragged), depth)
      * (1. - smoothstep(.41, .5, abs(v.along.x - .5) + .07 * ragged))
      * smoothstep(0., .05, v.along.y + .05 * ragged)
      * (1. - narrow);
  return zonePixel(vec4f(waterPaint(color), rim), Z_POOL);
}

// Mist at the foot of the upper fall.
fn mistRelease(lane: u32, x: f32, t: f32, flow: f32) -> vec3f {
  let s = stream(0u);
  let h = t * t;
  let wide = s.y * g.cascade.y * mix(.13 + .87 * flow, 1., g.ice.x) * (.94 + h * g.cascadePhase.w);
  let plain =
    vec3f(
      s.x + wide * x + (.19 + .38 * g.jetFlight.x) * h,
      s.z * (1. - h),
      s.w + t * (1.48 + .75 * flow) * g.cascade.z,
    );
  return siteFlight(plain, x, t, flow) + vec3f(0., poolStage() * h, 0.);
}

fn sheetJet(instance: u32, x: f32, t: f32) -> SheetPoint {
  return courseJet(instance, x, t);
}

fn ribbonArrival(sheet: SheetPoint) -> f32 {
  return sheet.clock;
}
