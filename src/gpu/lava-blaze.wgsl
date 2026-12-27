// The flames near the camera. On the pool a small map of the crust says
// where gas burns, and rays gather one connected fire from it. On the falls
// thin layers of fire follow the sheet and run up its strands. Farther out
// the flames of lava-fire.wgsl take over.
@group(1) @binding(0) var fireMap: texture_2d<f32>; // seam, flame height, surface height, blue
@group(1) @binding(1) var fireBoxes: texture_2d<f32>; // lowest and highest lava, tallest flame
@group(1) @binding(2) var fireDepth: texture_depth_2d; // of the solid scene

const FIRE_WINDOW = 10.; // meters across the map
const FIRE_CELLS = 20u; // boxes along each side of it
const FIRE_STREAMS = 5u;
const FIRE_LENS = .5; // no flame is drawn closer to the camera

// Follow the view, so the map spends its detail in front of the camera.
fn fireCorner() -> vec2f {
  let far = g.inv * vec4f(0., 0., .98, 1.);
  let ahead = far.xyz / far.w - g.eye.xyz;
  return g.eye.xz + ahead.xz / max(.001, length(ahead)) * .42 * FIRE_WINDOW - .5 * FIRE_WINDOW;
}

// Reflections and distant views keep the simple flames.
fn blazing() -> bool {
  return g.detail.z <= 0.;
}

// Undo the bend of a dream world, closely enough for a flame.
fn straighten(p: vec3f) -> vec3f {
  if (g.pattern.x <= 0. && g.scene.z < 2.) {
    return p;
  }
  let a = 2. * p - warp(p);
  return a + p - warp(a);
}

fn poolNear(p: vec3f) -> f32 {
  return select(0., 1. - smoothstep(4.2, 6.6, distance(p, g.eye.xyz)), blazing());
}

fn fallsNear(p: vec3f) -> f32 {
  return select(0., 1. - smoothstep(8., 11., distance(p, g.eye.xyz)), blazing());
}

struct FireMapPixel {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn lavaMapVS(@builtin(vertex_index) id: u32) -> FireMapPixel {
  let uv = vec2f(f32((id << 1u) & 2u), f32(id & 2u));
  return FireMapPixel(vec4f(uv.x * 2. - 1., 1. - uv.y * 2., 0., 1.), uv);
}

@fragment
fn lavaMapFS(v: FireMapPixel) -> @location(0) vec4f {
  let xz = fireCorner() + v.uv * FIRE_WINDOW;
  let surface = floatingSurface(xz).x;
  let exposed = exposedLava(xz);
  if (exposed == 0. || !floatingWet(xz)) {
    return vec4f(0., 0., surface, 0.);
  }
  // The same coordinates as the drawn crust, wrinkles included.
  let time = g.eye.w;
  let drift = lavaDrift(0.);
  let rock = (xz - drift) * 1.45 + poolWrinkles(xz * 4.) * .31;
  let stream = sqrt(arrivalFlow(1.) * flowPulse(-g.fallPace.z) / 10.5);
  let q = landing(xz, g.jetFlight.x, landingSpeed(), g.ice.x, g.impactSpan, g.impactAxis);
  let fresh = exp(-.48 * dot(q, q)) * sat(stream * 2.);
  let scale = g.caldera.z;
  let c = lavaCrust(rock * scale, 1. - .78 * fresh, .02);
  // Distance to the middle of the seam in meters. A melt without plates
  // leaks through scattered patches.
  let away = .5 * c.dist / (1.45 * scale);
  let leak = smoothstep(.56, .8, noise(rock * 2.3 + vec2f(7., time * .11)));
  let seam = mix(leak, 1. - smoothstep(0., .17, away), smoothstep(.1, .7, c.skin));
  // Few pockets of gas, each a run of seam a stride or two long.
  let material = xz - drift;
  let need = mix(.74, .435, sqrt(g.lavaFire.x)) - .2 * fresh;
  let pocket =
    .68 * noise(material * 1.05 + vec2f(3.1, time * .06)) + .32 * noise(
      material * 2.6 + vec2f(19., time * .13),
    );
  let gas = smoothstep(need, need + .13, pocket) * smoothstep(.55, 1.2, g.river.z);
  // Tongues stand along the run and slowly trade heights.
  let tongue = noise(material * 2.7 + vec2f(time * .19, 41. - time * .27));
  // A few patches burn blue at the foot.
  let blue = smoothstep(0., .08, noise(material * 1.35 + 73.) - .7184);
  let height = sqrt(gas * exposed) * (.5 + tongue * tongue) * (1. + .3 * fresh);
  return vec4f(seam * smoothstep(.2, .5, height), height, surface, blue);
}

fn fireAt(xz: vec2f, corner: vec2f) -> vec4f {
  return
    textureSampleLevel(fireMap, linear, clamp((xz - corner) / FIRE_WINDOW, vec2f(.001), vec2f(.999)), 0.);
}

// One pixel for each box: the lowest and highest lava under it and the
// tallest flame that can reach into it.
@fragment
fn lavaBoxFS(v: FireMapPixel) -> @location(0) vec4f {
  let origin = fireCorner();
  let size = FIRE_WINDOW / f32(FIRE_CELLS);
  let at = origin + floor(v.pos.xy) * size;
  var fit = vec4f(100., -100., 0., 0.);
  for (var k = 0u; k < 49u; k++) {
    let q = at + (vec2f(f32(k % 7u), f32(k / 7u)) / 6. * 1.8 - .4) * size;
    let rest = straighten(vec3f(q.x, poolStage(), q.y));
    let f = fireAt(rest.xz, origin);
    if (f.x > .02) {
      fit.z = max(fit.z, f.y);
    }
    let level = warp(vec3f(rest.x, f.z, rest.z)).y;
    fit.x = min(fit.x, level);
    fit.y = max(fit.y, level);
  }
  return fit;
}

struct BlazeBox {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) @interpolate(flat) low: vec3f,
  @location(2) @interpolate(flat) high: vec3f,
}

// Boxes over the pool, drawn far to near. Walk each axis inward from both
// ends to the camera, which orders any grid around any eye.
@vertex
fn lavaBlazeVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> BlazeBox {
  let none = BlazeBox(vec4f(2., 2., 2., 1.), vec3f(0.), vec3f(0.), vec3f(0.));
  let origin = fireCorner();
  let size = FIRE_WINDOW / f32(FIRE_CELLS);
  let middle = vec2u(clamp((g.eye.xz - origin) / size, vec2f(0.), vec2f(f32(FIRE_CELLS) - 1.)));
  let step = vec2u(i % FIRE_CELLS, i / FIRE_CELLS);
  let cell = select(FIRE_CELLS - 1u - (step - middle), step, step < middle);
  let at = origin + vec2f(cell) * size;
  let center = vec3f(at.x + .5 * size, poolStage(), at.y + .5 * size);
  if (poolNear(center + (g.eye.xyz - center) * min(1., size / distance(center, g.eye.xyz))) <= 0.) {
    return none;
  }
  let fit = textureLoad(fireBoxes, cell, 0);
  if (fit.z < .05) {
    return none;
  }
  let low = vec3f(at.x, fit.x - .06, at.y);
  let high = vec3f(at.x + size, fit.y + 1.45 * fit.z * g.lavaFire.y + .08, at.y + size);
  // Keep the faces that look away, so a camera inside a box still sees it.
  let face = id / 6u;
  let axis = face % 3u;
  let side = f32(face / 3u);
  let plane = mix(low[axis], high[axis], side);
  if ((plane - g.eye[axis]) * (side * 2. - 1.) <= 0.) {
    return none;
  }
  let c = corner(id % 6u);
  var q = vec3f(side, c.x, c.y);
  if (axis == 1u) {
    q = vec3f(c.x, side, c.y);
  }
  if (axis == 2u) {
    q = vec3f(c.x, c.y, side);
  }
  let p = mix(low, high, q);
  return BlazeBox(g.vp * vec4f(p, 1.), p, low, high);
}

// Color of burning gas from the foot (0) to the tip (1). Soot glows a
// little above the lava. The foot is thin and clear, now and then blue.
fn fireLightAt(y: f32, core: f32, grain: f32, blue: f32) -> vec3f {
  let heat = 1390. + 640. * core - 150. * y + 260. * grain;
  let soot =
    glowColor(heat)
      * pow(heat / 1700., 5.)
      * (.6 + 3.7 * core * core)
      * max(.4, 1. + grain)
      * smoothstep(-.02, .2, y + .12 * core);
  return
    soot * (1. - .9 * blue * (1. - smoothstep(.1, .42, y))) + CLEAR_FLAME
      * blue
      * (1. - smoothstep(.04, .34, y));
}

struct FireAir {
  corner: vec2f, // of the map
  size: f32,
  climb: f32,
  wind: vec2f,
}

struct Gas {
  density: f32,
  y: f32,
  core: f32,
  grain: f32,
  blue: f32,
}

fn gasAt(at: vec3f, air: FireAir) -> Gas {
  let clear = Gas(0., 0., 0., 0., 0.);
  let p = straighten(at);
  if (shelteredBySkiff(p)) {
    return clear;
  }
  // Look up the vent below the gas. Wind and slow curls carry it aside
  // more the higher it has risen, so every flame hangs on its seam.
  let rise = max(0., p.y - fireAt(p.xz, air.corner).z);
  let r = p / air.size;
  let roll =
    vec2f(
      noise(vec2f(r.x * .7 + r.z * .4, r.y * .62 - air.climb)),
      noise(vec2f(r.z * .7 - r.x * .4 + 17., r.y * .62 - air.climb)),
    ) - .5;
  let foot = p.xz - air.wind * rise - roll * min(1., rise * 2.4) * (.16 + .42 * rise);
  let f = fireAt(foot, air.corner);
  let h = p.y - f.z;
  if (f.x < .01 || f.y < .04 || h < -.015) {
    return clear;
  }
  let y = max(0., h) / (f.y * g.lavaFire.y);
  if (y > 1.45) {
    return clear;
  }
  let q = vec3f(p.x - air.wind.x * rise, p.y, p.z - air.wind.y * rise) / air.size;
  let lick =
    combustionNoise(vec3f(q.x * 2.2, q.y * .8 - air.climb * 1.5, q.z * 2.2) + vec3f(roll * 1.4, 0.).xzy) - .5;
  // Full at the lava, so nothing hangs in the air, then torn. Low fire
  // keeps to the middle of its seam.
  let squat = .16 * (1. - smoothstep(.12, .55, f.y * g.lavaFire.y));
  let shape = f.x - .5 - squat + .3 * y * exp(-2.6 * y) - .62 * y * y + lick * (.24 + 1.75 * y);
  if (shape < -.28) {
    return clear;
  }
  let warpUp =
    vec3f(
      q.x * 4.4 + lick * 2.6 + roll.x * 2.,
      q.y * 1.05 - air.climb * 2.1,
      q.z * 4.4 - lick * 2.6 + roll.y * 2.,
    );
  let fray = combustionNoise(warpUp) - .5;
  let fine = combustionNoise(warpUp * vec3f(2.6, 1.3, 2.6) + fray * 2.) - .5;
  let front = shape + fray * (.45 + 1.35 * y) + fine * (.16 + 1.05 * y);
  let body = smoothstep(0., .2, front) * smoothstep(-.015, .03, h) * (1. - smoothstep(1.1, 1.45, y));
  if (body < .004) {
    return clear;
  }
  // Gas burns where it meets air, in thin folded sheets. Light the folds
  // and the skin and leave the space between them clear.
  let fold = smoothstep(.04, 1., 1. - abs(fray + .5 * fine) * 3.8);
  let skin = smoothstep(0., .1, front) * (1. - smoothstep(.12, .4, front));
  let core = sat(.2 + .78 * fold + .22 * skin) * smoothstep(-.04, .38, front);
  // Fresh gas is clear but for its folds. It catches at a ragged height, and
  // a thin hot line down the middle of the seam ties it to the lava.
  let caught = smoothstep(.1, .85, y + fray * .8 + fine * .5);
  let root = .3 * smoothstep(.72, 1., f.x) * fold * (1. - smoothstep(.0, .3, y));
  let thin = mix(.012 + .1 * fold * fold * fold, 1., sat(caught * caught + root));
  let density = body * (1.4 + 15. * core) * thin * (1. - .6 * smoothstep(.3, 1.2, y));
  return Gas(density, y, core, fine, f.w);
}

// Meters along a ray to the solid scene, so no fire shows from behind it.
fn solidAlong(ray: vec3f, world: vec3f, pixel: vec2f) -> f32 {
  let at = g.vp * vec4f(world, 1.);
  let size = vec2i(textureDimensions(fireDepth));
  let depth = textureLoad(fireDepth, clamp(vec2i(pixel), vec2i(0), size - 1), 0);
  let hit = g.inv * vec4f(at.xy / at.w, depth, 1.);
  return dot(hit.xyz / hit.w - g.eye.xyz, ray);
}

@fragment
fn lavaBlazeFS(v: BlazeBox) -> FlameSample {
  let eye = g.eye.xyz;
  let ray = normalize(v.world - eye);
  let inv = 1. / select(ray, vec3f(1e-6), abs(ray) < vec3f(1e-6));
  let a = (v.low - eye) * inv;
  let b = (v.high - eye) * inv;
  let near = min(a, b);
  let far = max(a, b);
  let entry = max(FIRE_LENS, max(near.x, max(near.y, near.z)));
  let exit = min(min(far.x, min(far.y, far.z)), solidAlong(ray, v.world, v.pos.xy));
  if (exit <= entry) {
    discard;
  }
  let stride =
    max((exit - entry) / 52., mix(.036, .016, g.post.w * .5) * (1. + .6 * smoothstep(2., 6., entry)));
  let jitter = fract(52.9829189 * fract(dot(floor(v.pos.xy), vec2f(.06711056, .00583715))));
  let size = .4 * sqrt(g.lavaFire.y);
  let air =
    FireAir(
      fireCorner(),
      size,
      g.eye.w * .78 * sqrt(g.physics.x * .1 / size),
      fireWind(1.5 * sqrt(g.physics.x * g.lavaFire.y)) * .8,
    );
  var light = vec3f(0.);
  var trans = 1.;
  var first = exit;
  // Stride twice as far through clear air, and step back on meeting gas.
  var distance = entry + stride * (.15 + .7 * jitter);
  var striding = false;
  var returned = false;
  for (var j = 0; j < 80 && distance < exit; j++) {
    let at = eye + ray * distance;
    let gas = gasAt(at, air);
    if (gas.density <= 0.) {
      distance += select(2., 1., returned) * stride;
      striding = !returned;
      returned = false;
      continue;
    }
    if (striding) {
      distance -= stride;
      striding = false;
      returned = true;
      continue;
    }
    returned = false;
    first = min(first, distance);
    let density = gas.density * poolNear(at) * smoothstep(FIRE_LENS, 1.5, distance);
    let absorb = 1. - exp(-density * stride);
    light += trans * absorb * fireLightAt(gas.y, gas.core, gas.grain, gas.blue);
    trans *= 1. - absorb;
    distance += stride;
    if (trans < .015) {
      break;
    }
  }
  if (trans > .996) {
    discard;
  }
  let p = eye + first * ray;
  let at = g.vp * vec4f(p, 1.);
  let color = gradeTarget(throughHaze(p, light / (1. - trans)), g.fireGrade);
  let result = gradeSample(vec4f(color, 1. - trans), Z_POOL, p.y, 0., 0., v.pos.xy);
  return FlameSample(result.color, sat(at.z / max(.0001, at.w)), result.dry, result.wet, result.matte);
}

struct Strand {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) sheet: vec3f, // across, time down the fall, material clock
  @location(2) track: f32,
  @location(3) @interpolate(flat) layer: vec3f, // height above the sheet, stream, presence
}

const STRAND_ACROSS = 14u;
const STRAND_DOWN = 60u;
const STRAND_LAYERS = 4u;

@vertex
fn lavaStrandVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Strand {
  let none = Strand(vec4f(2., 2., 2., 1.), vec3f(0.), vec3f(0.), 0., vec3f(0.));
  let slot = i % FIRE_STREAMS;
  let presence = select(1., g.entrain.w * (1. - g.fallShape.x * g.fallPath.w), slot > 0u);
  if (!blazing() || presence < .05 || (slot > 0u && g.plunging.z > 0.)) {
    return none;
  }
  let quad = id / 6u;
  let c = corner(id % 6u);
  let uv =
    (vec2f(f32(quad % STRAND_ACROSS), f32(quad / STRAND_ACROSS)) + c) / vec2f(
      f32(STRAND_ACROSS),
      f32(STRAND_DOWN),
    );
  let x = (uv.x - .5) * 1.16;
  let t = mix(.015, 1.03, uv.y);
  let s = sheetPoint(slot, x, t, 0., 0.);
  let k = f32(i / FIRE_STREAMS) / f32(STRAND_LAYERS - 1u);
  let lift = .012 + k * (.05 + .13 * g.lavaFire.y);
  let p = warp(s.p + normalize(vec3f(x * 1.3, .2, 1.)) * lift);
  if (fallsNear(p) <= 0. && fallsNear(s.p + vec3f(0., 0., 1.)) <= 0.) {
    return none;
  }
  return
    Strand(
      g.vp * vec4f(p, 1.),
      p,
      vec3f(x, t, s.clock),
      mix(s.p.x, s.source.y, g.fallShape.x),
      vec3f(k, f32(slot), presence),
    );
}

// Hot strands of the falling sheet, by the formulas that draw them.
fn strandHeat(x: f32, t: f32, clock: Fallen, track: f32) -> f32 {
  let uv = FallCells(track * 5., clockPaced(clock, 1.74));
  let front =
    flowNoise(
      fallAtOctaves(
        fallMoved(
          layerScaled(fallScaled(uv, vec2f(.53, 4.62)), 1. / g.entrain.z, MELT_CLUMPS),
          vec2f(.42 * t, t),
        ),
      ),
    );
  let swirl =
    flowNoise(fallAtOctaves(fallMoved(fallScaled(uv, vec2f(.92, 1.94)), vec2f(t, t * 3. + .73 * front))));
  let visc = 1. / (1. + g.fluid.y * .64);
  let curl = g.striae.w * visc;
  let q =
    fallMoved(
      uv,
      vec2f(
        ((swirl - .5) * (.84 + .67 * t) + curl * (front - .5) * (.36 + 1.38 * t)) * visc,
        curl * .13 * (front - .5),
      ),
    );
  let strands = thread(fallAtOctaves(fallScaled(q, vec2f(4.86 * g.striae.x, 2.54))), 0.);
  let clump = flowNoise(fallAtOctaves(fallMoved(fallScaled(q, vec2f(1.07, 1.04)), vec2f(front * .73))));
  let streak = smoothstep(.25, .61, flowNoise(vec2f(track * 3.1 + t * .23 + .46 * front, 8.5)));
  let cover =
    sat((clump * .48 + strands * .52 - .29) * 4.9)
      * (.33 + streak * .67)
      * ribbonCoverage(x, t, vec3f(front, swirl, strands));
  let c = fallingCrust(layerScaled(fallScaled(q, vec2f(.9, 2.48)), g.caldera.z, MELT_CRUST), t, .03);
  return smoothstep(.12, .5, cover) * mix(.45, 1., smoothstep(.3, .62, c.heat));
}

@fragment
fn lavaStrandFS(v: Strand) -> ZonePixel {
  let k = v.layer.x;
  let time = g.eye.w;
  let p = v.world;
  let size = .4 * sqrt(g.lavaFire.y);
  let climb = time * .95 * sqrt(g.physics.x * .1 / size);
  let near = fallsNear(p);
  // Gas gathers in slow patches. They hang back while the melt falls.
  let need = mix(.66, .2, sqrt(g.lavaFire.x));
  let pocket =
    .6 * noise(vec2f(v.track * 1.5 + v.layer.y * 7., p.y * .55 + time * .1)) + .4 * noise(
      vec2f(v.track * 3.4 + 31., p.y * 1.2 + time * .17),
    );
  let gas =
    smoothstep(need, need + .24, pocket)
      * near
      * smoothstep(.55, 1.2, g.river.z)
      * sat(3. * releasePulse(v.sheet.z));
  if (gas < .01) {
    discard;
  }
  let q = vec3f(p.x / size, p.y / size, v.layer.y * 3.1 + k * .5);
  let roll = noise(vec2f(q.x * .9 + v.layer.y * 5., q.y * .7 - climb)) - .5;
  let lick = combustionNoise(vec3f(q.x * 2.6 + roll * 1.7, q.y * .62 - climb * 1.3, q.z)) - .5;
  let fray = combustionNoise(vec3f(q.x * 7. + lick * 2.2, q.y * 1.5 - climb * 2.3, q.z * 1.7)) - .5;
  // Fire in an outer layer left the sheet a little lower down.
  let below = .012 + k * .05 * sqrt(g.lavaFire.y);
  let t = v.sheet.y + below;
  let sway = roll * (.05 + .2 * k) / max(.4, g.cascade.y);
  let x = clamp(v.sheet.x + sway, -.47, .47);
  let past = abs(v.sheet.x + sway) - abs(x);
  let root =
    strandHeat(x, t, clockLater(foldClock(v.sheet.z), below * g.physics.z), v.track + (x - v.sheet.x)) * exp(
      -past * past * 180.,
    );
  let shape = root * (.4 + .6 * gas) - .2 - .34 * k + lick * (.75 + .75 * k);
  let front = shape + fray * (.35 + .4 * k);
  let ends = smoothstep(.02, .12, v.sheet.y) * (1. - smoothstep(.95, 1.03, v.sheet.y));
  let body = smoothstep(0., .24, front) * smoothstep(.02, .22, root) * ends * sat(gas * 3.);
  if (body < .004) {
    discard;
  }
  let core = smoothstep(.05, .6, front);
  let y = .12 + .62 * k - .2 * lick;
  let light = fireLightAt(y, core * (1. - .35 * k), fray, 0.);
  let cover = 1. - exp(-body * mix(.3, 1.15, core) * (1. - .35 * k));
  return
    gradeSample(
      vec4f(gradeTarget(throughHaze(p, light), g.fireGrade), cover),
      Z_SHEET,
      p.y,
      0.,
      0.,
      v.pos.xy,
    );
}
