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

// ---- The clock. The lower fall is the same water a little later, and it falls
// faster: a fraction of the flight of the upper one takes it down.
fn lowerPace() -> f32 {
  let tall = log(max(1., g.realLand.y / 6.4));
  let asked = select(0., sat(-2. * log(g.fallPace.w) / max(.01, tall)), tall > .02);
  return pow(LOWER_DROP / 6.4, .5 * (1. - asked)) * pow(.127, .5 * asked);
}

fn courseJet(instance: u32, x: f32, t: f32) -> SheetPoint {
  let h = sat(t) * sat(t);
  if (course == 0u) {
    var jet = sheetPoint(instance, x, t, 0., 0.);
    // It whitens where it meets the slabs.
    jet.lag = vec4f(0., .42 * smoothstep(.44, .62, h), 0., 0.);
    return jet;
  }
  let history = 1. + POOL_FLIGHTS + (lowerPace() - 1.) * max(0., t);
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
const POOL_ACROSS = 20u;
const POOL_ALONG = 44u;

struct UpperPool {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) along: vec2f,
}

@vertex
fn upperPoolVS(@builtin(vertex_index) id: u32) -> UpperPool {
  course = 0u;
  let cell = vec2f(f32(id / 6u % POOL_ACROSS), f32(id / 6u / POOL_ACROSS));
  let uv = (cell + corner(id)) / vec2f(f32(POOL_ACROSS), f32(POOL_ALONG));
  let z = mix(coursePoint(1., 1.).z - .3, LOWER_LIP + .01, uv.y);
  let x = mix(-.77, -.64, uv.y) + courseLean(z) + 2. * (uv.x - .5) * mix(1.9, .3, smoothstep(0., .92, uv.y));
  let y = mix(upperPool() - .05 * uv.y, LOWER_DROP, smoothstep(.94, 1., uv.y));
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

@fragment
fn upperPoolFS(v: UpperPool) -> ZonePixel {
  let p = v.world;
  let foot = coursePoint(1., 1.);
  let down = v.along.y;
  let away = length(vec2f(max(0., abs(p.x - foot.middle) - .3), p.z - foot.z - .05));
  // Two pictures of the ripples run out from the landing and on toward the
  // lip, one after the other, so that neither is ever drawn out.
  let speed = mix(.35, 1.6, smoothstep(.45, 1., down));
  let clock = fract(vec2f(clockRounds(fallFlight(0.), .7), clockRounds(clockLater(fallFlight(0.), .35), .7)));
  let out = normalize(vec2f(.6 * (p.x - foot.middle), p.z - foot.z + .3));
  let q = p.xz * vec2f(1., mix(1., .6, smoothstep(.6, 1., down)));
  let a = realGrain(9. * (q + speed * out * (clock.x - .5)) + 3.) - .5;
  let b = realGrain(9. * (q + speed * out * (clock.y - .5)) + 71.) - .5;
  let c = realGrain(27. * (q + speed * out * (clock.x - .5)) + 19.) - .5;
  let d = realGrain(27. * (q + speed * out * (clock.y - .5)) + 47.) - .5;
  let share = abs(2. * clock.x - 1.);
  let wave = mix(a, b, share);
  let chop = mix(c, d, share);
  let depth = upperDepth(v);
  let pixel = length(fwidth(p)) * g.sampling.x;
  let rough = 1. - smoothstep(.1, 1.4, away) + .5 * smoothstep(.7, 1., down);
  let n =
    normalize(
      vec3f((.05 + .3 * rough) * (wave.x + .6 * chop.x), 1., (.05 + .3 * rough) * (wave.y + .6 * chop.y)),
    );
  let view = normalize(g.eye.xyz - p);
  let l = shadow(p);
  // Dark water over a dark bed, with the light of the glen on it.
  var color =
    mix(vec3f(.024, .023, .017), vec3f(.007, .010, .009), smoothstep(0., .3, depth)) * (.55
      * skyTint()
      * g.ambient.x + .4 * l * lightColor());
  // From below it mirrors the dark walls and the fall, hardly ever the sky.
  let ray = reflect(-view, n);
  let reach = max(0., p.z - foot.z) / max(.05, -ray.z);
  let mirrored = 1. - smoothstep(.2, .5, abs(p.x + ray.x * reach - foot.middle));
  color +=
    mix(vec3f(.045, .05, .043), vec3f(.24, .26, .27), mirrored * sat(.5 + 1.6 * wave.x))
      * skyTint()
      * schlick(.02, max(.02, dot(n, view)));
  let bubbles = wave.x + .8 * wave.z + .8 * chop.x + .5 * chop.y;
  // White where the fall lands, and in thin lines where the run speeds up.
  let landing =
    1. - smoothstep(.05, 1., length(vec2f(.85 * (p.x - foot.middle), p.z - foot.z - .1)) + .3 * wave.y);
  let uneven = noise(vec2f(5.5 * p.x + 1.5 * wave.x, 7.)) - .5;
  let lip = max(smoothstep(.85, .98, down + .05 * wave.z + .24 * uneven), smoothstep(.97, 1., down));
  let run = .5 * (1. - lip) * smoothstep(.72, .95, down) * smoothstep(-.05, .45, wave.z + .4 * chop.z);
  let foam =
    openWater()
      * sat(.35 + g.fluid.x / 12.)
      * max(
        .9 * smoothstep(-.35, .75, bubbles + 1.9 * landing - .95),
        run + .26 * smoothstep(.47, .85, down) * sat(.65 + bubbles),
      );
  color = mix(color, courseLight(n, .84 + .2 * bubbles, l), sat(foam));
  // At the lip it already has the threads of the fall below.
  var narrow = 0.;
  if (lip > 0.) {
    course = 1u;
    let start = coursePoint(0., 1.);
    let x = p.x + .64 - courseLean(p.z);
    let across = .5 * x / select(start.right, start.left, x < 0.) + .12 * wave.x * (1. - down);
    let release = releaseSeconds(1. + POOL_FLIGHTS - 1.5 * (1. - down));
    let own =
      courseWater(
        Ribbon(v.pos, p, vec3f(across, release, 0.), 0., -1., vec2f(0.), vec4f(0.), .5, p.y),
        l,
        pixel,
      );
    narrow = smoothstep(.95, 1., down) * smoothstep(.42, .52, abs(across));
    color = mix(color, own.rgb, own.a * lip);
  }
  // The edge is wet stone under a film, not the rim of a plate.
  let ragged = .5 * wave.w + .35 * chop.w + .6 * (noise(vec2f(4. * p.x, 4. * p.z + 19.)) - .5);
  let rim =
    smoothstep(0., .05 + .05 * sat(ragged), depth)
      * (1. - smoothstep(.41, .5, abs(v.along.x - .5) + .07 * ragged))
      * smoothstep(0., .05, down + .05 * ragged)
      * (1. - narrow);
  return zonePixel(vec4f(color, rim), Z_POOL);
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
