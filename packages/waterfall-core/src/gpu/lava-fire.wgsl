// Gas burning over the lava. Each vent is a point of the moving crust. It
// burns while a hot seam passes under it and a pocket of gas lasts, so the
// flames ride the lava, come and go, and leave the cooled plates bare.
// Instance ranges match lava-fire.ts.
const FIRE_POOL = 4096u;
const FIRE_RIVER = 8192u;
const FIRE_FALLS = 12288u;
const FIRE_EMBER = 16384u;
const FIRE_SPATTER = 20480u;
const VENTS = 3072u;
const CLEAR_FLAME = vec3f(0., .34, .62); // gas that burns without soot
const HANG = .3; // speed of a flame on the falls, as a share of the melt's

struct Vent {
  p: vec3f, // on the lava, before the world is bent
  fuel: f32, // 0 out, 1 the strongest vent
  fresh: f32, // near the landing
  seed: f32,
  seam: vec2f, // direction of the seam on the ground, zero on the falls
}

struct LavaFlame {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) uv: vec2f, // across, then height above the vent. Flame lengths
  @location(2) @interpolate(flat) body: vec4f, // height, half width, fuel, blue
  @location(3) @interpolate(flat) kind: vec4f, // 0 flame, 1 glow on the crust, 2 spark, then seed, zone, grain or kelvin
  @location(4) rest: vec3f, // before the world bends, like the skiff's mooring
}

// The pool continues under the floorboards. Depth can hide the crust there,
// but not a flame that has risen past the seats. Trace the gunwales of
// skiff.ts in boat metres, allowing for the sideways reach of a rolling hull.
fn exposedLava(xz: vec2f) -> f32 {
  let site = g.isleSkiff;
  if (site.z <= 0.) {
    return 1.;
  }
  let d = (xz - site.xy) / site.z;
  if (dot(d, d) > 5.) {
    return 1.;
  }
  let axis = vec2f(sin(site.w), cos(site.w));
  let z = dot(d, axis);
  let x = abs(dot(d, vec2f(axis.y, -axis.x)));
  let t = clamp((z + 1.84) / 3.52, 0., 1.);
  let bow = max(0., 1. - t / .56);
  let stern = max(0., (t - .56) / .44);
  let beam = .655 - .637 * bow * bow - .225 * stern * stern;
  let gap = max(x - beam, max(-1.84 - z, z - 1.68));
  return smoothstep(.18, .28, gap);
}

// Wind can carry a flame or ember in from a neighbouring vent. Let it
// pass overhead, clear of the high bow and the pitch of the boat.
fn shelteredBySkiff(p: vec3f) -> bool {
  return g.isleSkiff.z > 0. && p.y < poolStage() + 1.15 * g.isleSkiff.z && exposedLava(p.xz) == 0.;
}

// Pockets of gas a few plates wide, then the breath of one vent. Both are
// slow: a flame takes about a second to catch and longer to die.
fn gasLeft(material: vec2f, seed: f32, time: f32, bias: f32) -> f32 {
  let need = mix(.7, .24, sqrt(g.lavaFire.x)) - bias;
  let pocket =
    .66 * noise(material * .74 + vec2f(3.1, time * .07)) + .34 * noise(
      material * 2.1 + vec2f(19., time * .21),
    );
  let breath = noise(vec2f(time * (.4 + .4 * seed) + seed * 211., seed * 97.));
  return smoothstep(need - .03, need + .3, pocket) * (.35 + .65 * smoothstep(.2, .55, breath));
}

// Seams burn on crusted lava. A skinless melt leaks at scattered points.
fn seamFire(c: LavaCrust, seed: f32) -> f32 {
  let hot = smoothstep(.34, .6, c.heat) * (.5 + .5 * smoothstep(.3, 1.7, g.river.z));
  return hot * mix(select(0., 1., seed < .24), 1., smoothstep(.1, .7, c.skin));
}

// Step from a vent to the middle of its seam and look along it. The
// spacing of the two extra samples is a small part of a plate.
fn alongSeam(p: vec2f, run: f32, c: LavaCrust) -> vec4f {
  let e = .04;
  let slope =
    vec2f(lavaCrust(p + vec2f(e, 0.), run, .008).dist, lavaCrust(p + vec2f(0., e), run, .008).dist) - c.dist;
  let steep = max(1e-5, length(slope));
  let step = slope * (-min(.32, c.dist * e / steep) / steep) * smoothstep(.1, .7, c.skin);
  return vec4f(step, vec2f(-slope.y, slope.x) / steep);
}

fn poolVent(i: u32, time: f32) -> Vent {
  // A jittered lattice carried by the drift of the crust, wrapped where
  // both ends are out of sight.
  let cells = vec2f(48., 64.);
  let area = vec2f(14.4, 16.8);
  let start = vec2f(-7.9, -4.1);
  let r = vec3f(hash(f32(i) + .37), hash(f32(i) + 611.), hash(f32(i) + 1307.));
  let at = (vec2f(f32(i % 48u), f32(i / 48u)) + r.xy) / cells;
  let drift = lavaDrift(time - g.eye.w);
  let u = fract(at + drift / area);
  var xz = start + u * area;
  var vent = Vent(vec3f(xz.x, 0., xz.y), 0., 0., r.z, vec2f(0.));
  let rim = smoothstep(0., .05, min(min(u.x, 1. - u.x), min(u.y, 1. - u.y)));
  let stream = sqrt(arrivalFlow(1.) * flowPulse(-g.fallPace.z) / 10.5);
  let q = landing(xz, g.jetFlight.x, landingSpeed(), g.ice.x, g.impactSpan, g.impactAxis);
  vent.fresh = exp(-.48 * dot(q, q)) * sat(stream * 2.);
  let gas = gasLeft(xz - drift, r.z, time, .24 * vent.fresh) * rim;
  if (gas < .02 || !floatingWet(xz)) {
    return vent;
  }
  let rock = (xz - drift) * 1.45;
  let run = 1. - .78 * vent.fresh;
  let crust = lavaCrust(rock * g.caldera.z, run, .008);
  if (crust.dist > .3 && crust.skin > .7) {
    return vent;
  }
  let seam = alongSeam(rock * g.caldera.z, run, crust);
  xz += seam.xy / (1.45 * g.caldera.z);
  vent.fuel = gas * seamFire(lavaCrust(rock * g.caldera.z + seam.xy, run, .008), r.z);
  vent.seam = seam.zw;
  // The pool wrinkles its crust. Step onto the seam where it is drawn.
  xz -= poolWrinkles(xz * 4.) * (.31 / 1.45);
  // Test the final seam, including for the embers born here.
  vent.fuel *= exposedLava(xz);
  vent.p = vec3f(xz.x, floatingSurface(xz).x, xz.y);
  return vent;
}

fn riverVent(i: u32, time: f32) -> Vent {
  let r = vec3f(hash(f32(i) + 71.), hash(f32(i) + 907.), hash(f32(i) + 1511.));
  let span = g.channel.x;
  // Travel along the bed at the speed of the current, upstream to lip.
  let d = span * fract(r.x - g.upstream.w / span);
  let x = .88 * (r.y - .5);
  let lateral = x * 2. * channelSection(d).y;
  let travel = riverTravel(d, 0.);
  let drag = smoothstep(.13, .49, abs(x)) * g.streamBed.z;
  let track = vec2f(lateral, travel + drag * .63 * sin(.94 * lateral - .68 * travel));
  let ends = smoothstep(0., .5, d) * (1. - smoothstep(.9 * span, span, d));
  var vent = Vent(vec3f(0.), 0., 0., r.z, vec2f(0.));
  let gas = gasLeft(track, r.z, time, .05) * ends;
  if (gas < .02 || span <= 0.) {
    return vent;
  }
  vent.fuel =
    gas * seamFire(lavaCrust(track * 1.48 * g.caldera.z, .24 + .37 * (1. - exp(-d * .16)), .008), r.z);
  vent.p = channelSurface(x, d);
  return vent;
}

fn fallsVent(i: u32, time: f32) -> Vent {
  let r = vec3f(hash(f32(i) + 43.), hash(f32(i) + 509.), hash(f32(i) + 1999.));
  // Two vents in three burn on the main sheet, the rest on the side jets.
  let slot = select(1u + i % 4u, 0u, i % 3u < 2u || g.plunging.z > 0.);
  let x = .9 * (r.x - .5);
  // A flame hangs back while the melt slides away under it.
  let t = fract(r.y + clockWithin(clockPaced(fallFlight(0.), -HANG), 1.));
  var vent = Vent(vec3f(0.), 0., 0., r.z, vec2f(0.));
  let body = sheetPoint(slot, x, t, 0., 0.);
  let ends = smoothstep(.03, .16, t) * (1. - smoothstep(.93, 1., t));
  // The same warped material coordinates as the shaded sheet.
  let track = mix(body.p.x, body.source.y, g.fallShape.x);
  let uv = FallCells(track * 5., clockPaced(foldClock(body.clock), 1.74));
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
  let bend = (swirl - .5) * (.84 + .67 * t) + curl * (front - .5) * (.36 + 1.38 * t);
  let q = fallMoved(uv, vec2f(bend * visc, curl * .13 * (front - .5)));
  let gas =
    gasLeft(vec2f(track, 2. * r.y), r.z, time, .1 + .1 * t) * ends * sat(3. * releasePulse(body.clock));
  if (gas < .02) {
    return vent;
  }
  let strands = thread(fallAtOctaves(fallScaled(q, vec2f(4.86 * g.striae.x, 2.54))), 0.);
  let clump = flowNoise(fallAtOctaves(fallMoved(fallScaled(q, vec2f(1.07, 1.04)), vec2f(front * .73))));
  let streak = smoothstep(.25, .61, flowNoise(vec2f(track * 3.1 + t * .23 + .46 * front, 8.5)));
  let sheet =
    sat((clump * .48 + strands * .52 - .29) * 4.9)
      * (.33 + streak * .67)
      * ribbonCoverage(x, t, vec3f(front, swirl, strands));
  let side = select(1., g.entrain.w * (1. - g.fallShape.x * g.fallPath.w), slot > 0u);
  // Seams pass quickly here. They feed the flame and do not switch it.
  let feed =
    mix(
      .6,
      1.,
      seamFire(
        fallingCrust(layerScaled(fallScaled(q, vec2f(.9, 2.48)), g.caldera.z, MELT_CRUST), t, .008),
        r.z,
      ),
    );
  vent.fuel =
    gas
      * feed
      * smoothstep(.34, .6, g.river.z)
      * mix(.12, 1., smoothstep(.06, .45, sheet))
      * smoothstep(.1, .5, side);
  vent.p = body.p;
  // Below the lip, fire that clings to the strands takes over up close.
  vent.fuel *= 1. - fallsNear(body.p) * smoothstep(.06, .16, t);
  return vent;
}

fn fireWind(speed: f32) -> vec2f {
  let gust = .75 + .5 * noise(vec2f(g.eye.w * .31, 41.));
  return vec2f(g.physics.y * gust, .06 * g.physics.y) / max(.4, speed);
}

fn noFlame() -> LavaFlame {
  return LavaFlame(vec4f(2., 2., 2., 1.), vec3f(0.), vec2f(0.), vec4f(0.), vec4f(0.), vec3f(0.));
}

@vertex
fn lavaFlameVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> LavaFlame {
  if (i >= FIRE_EMBER) {
    return lavaSpark(id, i);
  }
  let time = g.eye.w;
  let onFalls = i >= FIRE_FALLS;
  var vent: Vent;
  if (onFalls) {
    vent = fallsVent(i - FIRE_FALLS, time);
  } else if (i >= FIRE_RIVER) {
    vent = riverVent(i - FIRE_RIVER, time);
  } else {
    vent = poolVent(i % FIRE_POOL, time);
  }
  if (vent.fuel < .03) {
    return noFlame();
  }
  let s = vent.seed;
  // Many low licks, few tall tongues.
  let tall = (.32 + .68 * pow(fract(s * 37.7), 1.6)) * select(1., 1.25, onFalls);
  let reach = tall * (1. + .35 * vent.fresh);
  let sway = .82 + .36 * noise(vec2f(time * 1.7 + s * 83., s * 31.));
  // About 8% of the flames burn blue at the foot.
  let blue = smoothstep(-.025, .025, .08 - fract(s * 91.3));
  let h = g.lavaFire.y * reach * sway * sqrt(vent.fuel);
  // The falls drag their gas down, and the flames stream back up long and thin.
  let half = h * mix(.34, .6, fract(s * 13.1)) * select(1., .62, onFalls) + .03;
  if (i < FIRE_POOL) {
    // Light from the flame on the crust around its foot.
    let r = corner(id) * 2. - 1.;
    let rest = vent.p + vec3f(r.x, 0., r.y) * (1.5 * h + .1) + vec3f(0., .012, 0.);
    let p = warp(rest);
    return LavaFlame(clip(p), p, r, vec4f(h, half, vent.fuel, blue), vec4f(1., s, f32(Z_POOL), 0.), rest);
  }
  // Connected fire replaces the flames of the pool near the camera.
  if (i < FIRE_RIVER) {
    vent.fuel *= 1. - poolNear(vent.p);
    if (vent.fuel < .03) {
      return noFlame();
    }
  }
  let rise = 1.5 * sqrt(g.physics.x * max(.05, h));
  let wind = fireWind(rise);
  // Air dragged down with the falls pushes their flames off the sheet.
  let lean =
    vec3f(wind.x, 0., wind.y) * .62 * h + select(vec3f(0.), vec3f(.18 * h * (s - .5), 0., .42 * h), onFalls);
  let axis = vec3f(0., h, 0.) + lean;
  let base = vent.p + select(vec3f(0.), vec3f(0., 0., .05), onFalls);
  let eye = scenePoint(g.eye.xyz);
  // Stand the sheet along its seam. Turn it toward the eye when the seam
  // points at the eye, where a flat sheet would vanish.
  let facing = normalize(cross(axis, eye - base) + vec3f(1e-5, 0., 0.));
  let seam = vec3f(vent.seam.x, 0., vent.seam.y);
  let turn = dot(seam, facing);
  let side = normalize(mix(facing, seam * select(-1., 1., turn >= 0.), smoothstep(.25, .8, abs(turn))));
  let uv = vec2f(corner(id).x * 2. - 1., corner(id).y * 1.55 - .05);
  let rest = base + axis * uv.y + side * uv.x * (1.25 * half);
  let p = warp(rest);
  var pos = clip(p);
  // Ragged plates and strands may cross the foot of a flame. Compare its
  // depth a hand's width nearer, without moving the picture.
  let near = clip(p + normalize(eye - p) * min(.16, .3 * distance(eye, p)));
  if (near.w > .05) {
    pos.z = near.z / near.w * pos.w;
  }
  return
    LavaFlame(
      pos,
      p,
      vec2f(uv.x * (1.25 * half) / h, uv.y),
      vec4f(h, half, vent.fuel, blue),
      vec4f(0., s, f32(select(Z_POOL, Z_SHEET, onFalls)), max(.1, .5 * g.lavaFire.y * tall)),
      rest,
    );
}

// Light loses its share to the haze without adding the haze a second time.
fn throughHaze(p: vec3f, c: vec3f) -> vec3f {
  return max(vec3f(0.), atmospheric(p, c) - atmospheric(p, vec3f(0.)));
}

@fragment
fn lavaFlameFS(v: LavaFlame) -> ZonePixel {
  let zone = u32(v.kind.z);
  if (zone != Z_SHEET && shelteredBySkiff(v.rest)) {
    discard;
  }
  if (v.kind.x > 1.5) {
    let r = dot(v.uv, v.uv);
    if (r >= 1.) {
      discard;
    }
    let light = glowColor(v.kind.w) * v.body.z * (1. - r) * (1. + 5. * exp(-7. * r));
    return
      gradeSample(
        vec4f(gradeTarget(throughHaze(v.world, light), g.fireGrade), sat(1.7 * (1. - r) * v.body.w)),
        zone,
        v.world.y,
        0.,
        0.,
        v.pos.xy,
      );
  }
  if (v.kind.x > .5) {
    let r = dot(v.uv, v.uv);
    if (r >= 1.) {
      discard;
    }
    let fall = pow(1. - r, 2.) / (1. + 9. * r);
    let light = vec3f(1., .27, .035) * fall * v.body.z * .12;
    // A two percent cover keeps this an added light under any blend.
    return
      gradeSample(
        vec4f(gradeTarget(throughHaze(v.world, light), g.fireGrade) * 50., .02),
        zone,
        v.world.y,
        0.,
        0.,
        v.pos.xy,
      );
  }
  let h = v.body.x;
  let seed = v.kind.y;
  let y = max(0., v.uv.y);
  // The outline and the streaks inside it come from one field that rises
  // through the flame. Small flames have finer grain and flicker faster.
  let size = v.kind.w;
  let climb = g.eye.w * 1.05 * sqrt(g.physics.x * .1 / size);
  let q = v.world / size;
  let slow = combustionNoise(vec3f(q.x * .8 + seed * 61., q.y * .5 - climb, q.z * .8)) - .5;
  let sway = q.xz + slow * (.25 + 1.3 * y);
  let lick = combustionNoise(vec3f(sway.x * 2.1, q.y * .72 - climb * 1.7, sway.y * 2.1)) - .5;
  let fray = combustionNoise(vec3f(sway.x * 4.9 + lick, q.y * 1.7 - climb * 2.8, sway.y * 4.9)) - .5;
  let fine = combustionNoise(vec3f(sway.x * 13. + lick * 2., q.y * 2.1 - climb * 3.9, sway.y * 13.)) - .5;
  // Distance into the burning sheet. The noise, not the vent, draws its
  // outline: tongues where the gas is rich and gaps down to the seam.
  let across = (v.uv.x + (slow * (.3 + .8 * y) + (seed - .5) * .24 * y) * y) * h / v.body.y;
  let depth =
    .62 - (.62 + 2.4 * y) * across * across + lick * (2.3 - .9 * y) + fray * (.6 + 1.3 * y) - .98 * y;
  let rim = 1. - smoothstep(.8, 1.22, abs(v.uv.x) * h / v.body.y);
  // The foot narrows into its seam, more so on the falls, and always
  // fades before the lower edge of the quad.
  let taper = select(.16, .42, zone == u32(Z_SHEET));
  let foot =
    smoothstep(-.03, .12, v.uv.y - taper * across * across + .1 * fray) * smoothstep(-.05, .05, v.uv.y);
  let body = smoothstep(0., .4, depth) * foot * (1. - smoothstep(1.1, 1.48, y)) * rim;
  if (body < .004) {
    discard;
  }
  let core = smoothstep(.2, 1.15, depth);
  let streak = max(.2, 1. + 1.9 * fine + .8 * fray);
  // Soot glows hottest a little above the seam and cools on the way up.
  let heat = 1500. + 400. * core - 230. * y + 120. * fray;
  let soot =
    glowColor(heat)
      * pow(heat / 1700., 5.)
      * (.8 + 2.5 * core)
      * streak
      * smoothstep(-.06, .2, y + .1 * core);
  // Now and then the foot of a flame burns clear blue.
  let clean = v.body.w * (1. - smoothstep(.04, .34, y));
  let light = soot * (1. - .9 * clean) + CLEAR_FLAME * clean;
  let cover = (1. - exp(-body * (.45 + 1.7 * core))) * sat(.8 + .5 * fine);
  return
    gradeSample(
      vec4f(gradeTarget(throughHaze(v.world, light), g.fireGrade), cover * sat(v.body.z * 1.6)),
      zone,
      v.world.y,
      0.,
      0.,
      v.pos.xy,
    );
}

// Embers leave a burning vent, rise with its gas and cool. Spatter leaves
// the landing as thick drops and falls back.
fn lavaSpark(id: u32, i: u32) -> LavaFlame {
  let spatter = i >= FIRE_SPATTER;
  let k = f32(i - select(FIRE_EMBER, FIRE_SPATTER, spatter)) + select(0., 5000., spatter);
  let r = vec3f(hash(k + .7), hash(k + 231.), hash(k + 977.));
  let life = select(1.1 + 1.7 * r.x, .55 + .6 * r.x, spatter);
  let turn = weightTime() / life + r.y;
  let age = fract(turn) * life;
  let born = g.eye.w - age / weightPace();
  let throwSeed = hash(k * 1.37 + floor(turn) * 17.3);
  let angle = 2. * PI * fract(throwSeed * 7.9 + r.z);
  let ring = vec2f(cos(angle), sin(angle));
  var start = vec3f(0.);
  var speed = vec3f(0.);
  var power = 1.;
  if (spatter) {
    let stream = sqrt(arrivalFlow(1.) * flowPulse(-g.fallPace.z) / 10.5);
    let projection = landingSpeed();
    let along = (2. * throwSeed - 1.) * landingRadius(projection, g.ice.x, g.impactSpan);
    let reach = mix(g.impactAxis.w * (1.48 + .75 * projection), 3.02, g.impactSpan.w);
    start =
      vec3f(
        -.53 + .38 * g.jetFlight.x + g.impactAxis.x * along,
        poolStage() + .03,
        -3.14 + reach + g.impactAxis.y * along,
      );
    // Bursts: a gas bubble breaks and throws several drops at once.
    power =
      smoothstep(.45, .72, noise(vec2f(born * .9, 3.7 + floor(3. * throwSeed) * 9.))) * sat(stream * 2.);
    speed = vec3f(ring.x * .75, 1.5 + 2.3 * r.z, .35 + .6 * abs(ring.y)) * (.6 + .55 * sqrt(g.lavaFire.y));
  } else {
    let vent = poolVent(u32(floor(throwSeed * f32(VENTS))), born);
    start = vent.p + vec3f(0., .25 * g.lavaFire.y * vent.fuel, 0.);
    power = smoothstep(.12, .5, vent.fuel);
    speed = vec3f(ring.x * .22, .8 + 1.5 * r.z, ring.y * .22) * sqrt(.4 + g.lavaFire.y);
  }
  if (power < .02) {
    return noFlame();
  }
  var p = start;
  var motion = speed;
  if (spatter) {
    p += speed * age - vec3f(0., .5 * 9.81 * age * age, 0.);
    motion.y -= 9.81 * age;
    if (p.y < start.y - .03) {
      return noFlame();
    }
  } else {
    // Hot gas carries an ember up, slower as the plume thins.
    let travel = (1. - exp(-.75 * age)) / .75;
    let blown = g.physics.y / weightPace();
    let wind = blown * (age - travel);
    let curl = vec2f(sin(5.1 * age + r.x * 40.), cos(4.3 * age + r.y * 40.)) * .07 * age;
    p += speed * travel + vec3f(wind + curl.x, 0., curl.y);
    motion = speed * exp(-.75 * age) + vec3f(blown * (1. - exp(-.75 * age)), 0., 0.);
  }
  let u = age / life;
  let a = clip(warp(p));
  let b = clip(warp(p - motion * (.016 * weightPace())));
  if (a.w < .07 || b.w < .07) {
    return noFlame();
  }
  // Stretch along the projected path of one short exposure. Keep a spark
  // near a pixel wide at any distance and spend the difference in light.
  let aspect = vec2f(g.screen.x / g.screen.y, 1.);
  let streak = (a.xy / a.w - b.xy / b.w) * aspect;
  let extent = length(streak);
  let dir = select(vec2f(0., 1.), streak / max(1e-6, extent), extent > 1e-5);
  let scale = length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)) / a.w;
  let true_ = select(.004 + .006 * r.x, .011 + .017 * r.x * r.x, spatter) * scale;
  let wide = max(true_, 1.1 / g.screen.y);
  let uv = corner(id) * 2. - 1.;
  let offset = (vec2f(dir.y, -dir.x) * uv.x * wide + dir * uv.y * (wide + .5 * extent)) / aspect;
  let fade =
    min(1., true_ * true_ / (wide * wide) * 2.2) * smoothstep(0., .03, u) * (1. - smoothstep(.6, 1., u));
  let heat = mix(select(1900., 1650., spatter), select(1000., 1230., spatter), u);
  let light = select(5., 3.2, spatter) * pow(heat / 1700., 4.);
  return
    LavaFlame(
      vec4f(a.xy + offset * a.w, a.zw),
      p,
      uv,
      vec4f(0., 0., light, fade * power),
      vec4f(2., r.x, f32(Z_SPRAY), heat),
      p,
    );
}
