// Each rain impulse has already disturbed the numerical pool. Shade
// the finer crest and the drops it throws here without adding a second
// displacement to the solver or replacing an object's travelling wake.
// Use the same landing, return eddies and vortex as the foam solver.
// The short wave packet travels with the water while its ejected beads
// keep their launch points and follow ballistic arcs.
fn rainDrift(xz: vec2f, age: f32) -> vec2f {
  let impact = landingSpeed();
  let q = landing(xz, g.jetFlight.x, impact, g.ice.x, g.impactSpan, g.impactAxis);
  let span = vec2f(landingRadius(impact, g.ice.x, g.impactSpan), g.impactAxis.z);
  let flow = max(0., arrivalFlow(1.) / 10.5) * (1. - g.ice.x) * min(1.5, abs(g.cascadePhase.z));
  // Interpolate at the contact's midpoint, up to 280 ms ago.
  let lookback = clamp(age * (.5 / .07), 0., 4.);
  let i = min(u32(lookback), 3u);
  let motion = mix(g.labEddies[i], g.labEddies[i + 1u], lookback - f32(i));
  let speed =
    foamCurrent(
      xz,
      q,
      g.eye.w - .5 * age,
      flow,
      g.impactAxis.xy,
      span,
      g.raft.y,
      g.river.x,
      g.whirl,
      g.funnel.y,
      g.bubbleSkin.x,
      motion,
      g.labWake,
    );
  return age * speed * (1. - g.ice.x) * g.syrup.x;
}

@vertex
fn rainContactVS(@builtin(vertex_index) id: u32, @location(0) hit: vec4f) -> Particle {
  let empty = Particle(vec4f(2., 2., 2., 1.), vec3f(0.), vec2f(0.), vec3f(0.), 0.);
  let water = openWater() * (1. - weatherImmersion());
  if (water <= .001 || !floatingWet(hit.xy)) {
    return empty;
  }
  let age = hit.z;
  let size = clamp(sqrt(abs(hit.w) / .095), .45, 1.85);
  let hail = hit.w < 0.;
  let seconds = age * .56;
  let seed = dot(hit.xy, vec2f(37.1, 58.2));
  let speed = (.41 + .18 * hash(seed)) * sqrt(g.physics.x / 9.81) * g.wakeSize.y;
  if (id < 24u) {
    // Four patches share the displaced centre and the midpoints of
    // every side. This keeps the wave on the water in oblique views.
    let gain = water * sat(g.waves.x * g.wakeSize.x) * min(1.5, size);
    if (gain <= .001) {
      return empty;
    }
    let cell = vec2f(f32(id / 6u % 2u), f32(id / 12u));
    let uv = cell + corner(id) - 1.;
    let radius = (.032 + seconds * speed) * size;
    let start = hit.xy + uv * (1.24 * radius);
    let xz = start + rainDrift(start, seconds);
    let p = warp(vec3f(xz.x, floatingSurface(xz).x + .006, xz.y));
    let fade = gain * (1. - smoothstep(.04, 1., age)) * select(0., 1., floatingWet(xz));
    return Particle(clip(p), p, uv, vec3f(radius, fade, seed), speed * size);
  }
  // A small jet breaks into beads on ballistic arcs. Softer drizzle
  // seldom throws a visible bead and hail throws a taller one.
  if (seconds > .31 || g.fx.z <= 0.) {
    return empty;
  }
  let j = f32(id / 6u - 4u);
  let r = hash(seed + 7.7 * j);
  let speedUp = (.67 + .54 * r) * sqrt(size) * select(1., 1.48, hail) * sqrt(g.physics.x / 9.81);
  let lift = seconds * (speedUp - .5 * g.physics.x * seconds);
  if (lift <= 0.) {
    return empty;
  }
  let angle = seed + j * 2.4;
  let velocity = vec2f(cos(angle), sin(angle)) * (.18 + .38 * r) * size;
  let xz = hit.xy + velocity * seconds;
  let p = warp(vec3f(xz.x, floatingSurface(xz).x + lift, xz.y));
  let extent = (.006 + .006 * r) * size;
  let px =
    2. * max(.001, clip(p).w) / (g.screen.y * max(.01, length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y))));
  let axis = sqrt(extent * extent + px * px);
  let fade = smoothstep(0., .025, lift) * (1. - smoothstep(.19, .31, seconds));
  let alpha = water * sat(g.fx.z) * fade * smoothstep(.49, 1.12, size) * extent * extent / (axis * axis);
  var drop = billboard(id, p, vec2f(axis, 1.3 * axis), -1., alpha, angle);
  drop.speed = length(vec3f(velocity, speedUp - g.physics.x * seconds));
  return drop;
}

@fragment
fn rainContactFS(v: Particle) -> ZonePixel {
  let d = length(v.uv);
  let pixel = max(.0001, fwidth(d) * g.sampling.x);
  if (d >= 1. || v.attrs.y < .001) {
    discard;
  }
  let light = skyTint() * .86 + lightColor() * .12;
  var c = light;
  var alpha = 1. - smoothstep(.03, 1., d);
  let crest = v.attrs.x > 0.;
  if (crest) {
    // Tilt both sides of the advancing crest. The reflected side flips
    // across the ring with the viewer, and a shorter wave trails behind.
    let rough = noise(25. * v.world.xz + v.attrs.z);
    let width = clamp(.0062 / (v.attrs.x * sqrt(g.wakeWave.x)), .021, .115);
    let blur = sqrt(width * width + .32 * pixel * pixel);
    let x = (d - .8 + .033 * (rough - .5)) / blur;
    let y = x + min(.31, 4.6 * width * g.wakeSize.w) / blur;
    let trail = .58 * smoothstep(.036, .13, v.attrs.x);
    let slope = x * exp(-.73 * x * x) + trail * y * exp(-.94 * y * y);
    let view = normalize(g.eye.xyz - v.world);
    let radial = v.uv / max(.001, d);
    let tilt = radial * slope * (.45 + .25 * rough);
    let n = normalize(vec3f(tilt.x, 1., tilt.y));
    let reflection = reflect(-view, n);
    let gleam = pow(sat(dot(reflection, g.sun.xyz)), 64.);
    let reflected = min(environment(reflection, .28), vec3f(1.4));
    let facing = smoothstep(-.14, .14, -dot(tilt, view.xz));
    let rim = light * (.4 + .36 * rough) + g.waves.w * (reflected * .42 + lightColor() * .41 * gleam);
    c = mix(vec3f(.003, .017, .019), rim, facing);
    alpha = abs(slope) * (.57 + .6 * rough) * width / blur * (1. - smoothstep(.86, 1., d));
  }
  return
    gradeSample(
      vec4f(c, sat(alpha * v.attrs.y)),
      select(Z_SPRAY, Z_POOL, crest),
      v.world.y,
      1.,
      v.speed,
      v.pos.xy,
    );
}

// Piecewise-linear midpoint detail keeps both forks attached, even on
// the same frame as a return stroke. No frame-dependent path jitter.
fn arcNoise(t: f32, id: f32) -> f32 {
  var x = t * 5.;
  var energy = .93;
  var result = 0.;
  for (var i = 0; i < 6; i++) {
    let k = id + floor(x) + f32(i) * 95.13;
    result += energy * (mix(hash(k), hash(k + 1.), fract(x)) - .5);
    x *= 2.;
    energy *= .66;
  }
  return result;
}

fn trunk(t: f32, k: f32) -> vec3f {
  var point = vec3f(g.arcs.x + t * (hash(k + 11.) - .5) * 3.8, t * 15., 1.3 - t * 7.);
  if (g.bolt.x == 1.) {
    let u = t * g.arcs.y;
    let arc = 1. - abs(fract(u) * 2. - 1.);
    point = vec3f((t - .5) * 10. + g.arcs.x, 1.2 + 2.16 * arc + .58 * sin(u * 2.3), 2.32 + sin(t * 6.));
  } else if (g.bolt.x == 4.) {
    point = vec3f(22. * t - 11. + g.arcs.x, 7.2 + sin(5. * t + k), -5.);
  }
  let rough = vec2f(arcNoise(t, k), arcNoise(t, k + 28.));
  return point + vec3f(rough.x, rough.y * select(1.4, .44, g.bolt.x == 0.), 0.) * 1.82;
}

fn fork(t: f32, j: f32, k: f32) -> vec3f {
  let start = round((.17 + .74 * hash(k + 7.7 * j)) * 192.) / 192.;
  let p = trunk(start, k);
  let side = select(-1., 1., hash(j * 4.2) > .5);
  let spread = vec3f(side * (.85 + hash(j + k) * 2.7), -2.6 + hash(k + j * 2.) * 2.9, hash(j) - .5);
  let foot = vec3f(p.x + spread.x * g.bolt.w, .03, 1.2 + hash(k + j) * 1.6);
  let dest = select(p + spread * g.bolt.w, foot, g.bolt.x == 3. && j <= 3.);
  let off = vec3f(arcNoise(t, k + j), arcNoise(t, k + j + 11.), 0.);
  return mix(p, dest, t) + off * sin(t * PI) * .78;
}

fn arcPosition(t: f32, j: f32) -> vec3f {
  let k = 17. * g.arcs.w + 1.3;
  if (j == 0.) {
    return trunk(t, k);
  }
  if (j <= g.bolt.y) {
    return fork(t, j, k);
  }
  let parent = 1. + floor((j - g.bolt.y - 1.) * .5);
  let start = round(192. * (.18 + .57 * hash(k + j))) / 192.;
  let p = fork(start, parent, k);
  return
    p + vec3f(
      (hash(j * 43.) - .5) * 2.4 * t + .31 * arcNoise(t, k + j * 16.) * t,
      -t * .96 + .32 * arcNoise(t, k + 15. * j) * t,
      0.,
    ) * g.bolt.w;
}

@vertex
fn boltVS(@builtin(vertex_index) id: u32, @builtin(instance_index) instance: u32) -> Particle {
  let u = corner(id);
  let f = (f32(id / 6u) + u.y) / 192.;
  let j = f32(instance);
  let p = warp(arcPosition(f, j));
  let side = normalize(cross(arcPosition(f + .004, j) - arcPosition(f - .004, j), g.eye.xyz - p));
  let width = select(1., select(.62, .29, j > g.bolt.y) * (1. - .92 * f), instance > 0u);
  let minimum = length(g.eye.xyz - p) / g.screen.y;
  let w = max(minimum, .133 * width * g.bolt.z);
  let v = p + side * (u.x * 2. - 1.) * w;
  return Particle(clip(v), v, u * 2. - 1., vec3f(j, width, f), 0.);
}

@fragment
fn boltFS(p: Particle) -> ZonePixel {
  let d = abs(p.uv.x);
  let aa = clamp(fwidth(p.uv.x) * g.sampling.x, .012, 1.);
  let core = 1. - smoothstep(.042, .063 + aa * .55, d);
  let corona = exp(-d * 4.8);
  let energy = g.flash.x * sqrt(p.attrs.y);
  return
    gradeSample(
      vec4f((vec3f(.88, .94, 1.) * 13. * core + boltTint() * 2.04 * corona) * energy, 1.),
      Z_SKY,
      p.world.y,
      0.,
      0.,
      p.pos.xy,
    );
}

// Each vent inflates a cap on the displaced interface. Its skirt
// penetrates the surface, and the tip never folds over the pole.
// The vent phase is shared with the actual water impulse and ejecta.
fn bubbleCap(data: vec4f, uv: vec2f) -> Particle {
  let small = g.post.w < .5;
  let center = data.xy;
  if (data.z <= 0. || !floatingWet(center)) {
    return Particle(vec4f(2., 2., 2., 1.), vec3f(0.), vec2f(0.), vec3f(0., 1., 0.), 0.);
  }
  let age = data.w;
  let growth = sqrt(age) * smoothstep(.0, .11, age);
  let radius = max(.00001, data.z * growth);
  let strain = bubbleStrain(radius, .13 * g.thermal.y);
  let cap = 1. - .68 * strain;
  let recoil = 1. - .34 * smoothstep(.934, 1., age);
  let a = uv.x * 2. * PI;
  let elevation = uv.y * .5 * PI;
  let direction = vec2f(cos(a), sin(a));
  let phase = dot(center, vec2f(1.09, 3.6));
  let ripple = sin(a * 3. - age * 6. + phase) + .5 * sin(a * 5. + age * 8. - phase);
  let width = radius * inverseSqrt(cap) * (1. + .056 * strain * ripple);
  let dy = radius * cap * recoil;
  let xz = center + width * cos(elevation) * direction;
  let sampleAt = select(xz, center, small);
  let level = floatingSurface(sampleAt);
  let surface = level.x + dot(xz - sampleAt, level.yz);
  let skirt = min(.019, .25 * radius);
  let y = surface + dy * sin(elevation) - skirt * pow(1. - uv.y, 3.);
  let normalH = direction * dy * cos(elevation) - width * sin(elevation) * level.yz;
  let n = normalize(vec3f(normalH.x, width * sin(elevation), normalH.y));
  let p = warp(vec3f(xz.x, y, xz.y));
  return Particle(clip(p), p, vec2f(age, uv.y), n, .22 * g.thermal.y);
}

@vertex
fn bubbleVS(@builtin(vertex_index) id: u32, @builtin(instance_index) instance: u32) -> Particle {
  let segments = select(24u, 12u, g.post.w < .5);
  let rings = select(10u, 6u, g.post.w < .5);
  let uv =
    (vec2f(f32(id / 6u % segments), f32(id / (6u * segments))) + corner(id)) / vec2f(
      f32(segments),
      f32(rings),
    );
  return bubbleCap(g.vents[instance], uv);
}

@fragment
fn bubbleFS(v: Particle) -> ZonePixel {
  let n = normalize(v.attrs);
  let view = normalize(g.eye.xyz - v.world);
  let mu = sat(dot(n, view));
  let rim = 1. - smoothstep(.025, .22, v.uv.y);
  let clay = finishShare(8.);
  let ior = max(1.001, g.fluid.w);
  let q = (ior - 1.) / (ior + 1.);
  let glossy = schlick(q * q, mu);
  let rough = mix(.082, .24, clay) + rim * .16;
  let bg = environment(reflect(-view, n), rough);
  let tint = finishTint() * (.44 + .35 * sat(dot(g.sun.xyz, n)));
  // The upper film drains as it ages. A narrow contact ring shows
  // where the displaced meniscus meets the surrounding liquid.
  let thickness = .11 + .39 * (1. - v.uv.x) + .16 * (1. - v.uv.y);
  let phase = 12.56637 * thickness * sqrt(max(0., ior * ior - 1. + mu * mu));
  let film = .86 + .14 * cos(phase / vec3f(.65, .55, .45));
  var c = mix(tint, bg * film, .17 + .83 * glossy) + lightColor() * ggx(n, view, rough, q * q);
  c = mix(c, tint * (.68 + g.air.x) + .28 * c, .84 * clay);
  c += rim * (.045 + .095 * g.fx.y) * mix(vec3f(1.), tint, .5);
  let opacity = mix(sat(.37 + .36 * glossy + .26 * rim + .12 * (1. - v.uv.x)), .99, clay);
  return gradeSample(vec4f(c, opacity), Z_SPRAY, v.world.y, 1., v.speed, v.pos.xy);
}

@vertex
fn vaporVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Particle {
  let d = g.vents[i / 10u];
  if (d.z <= 0. || !floatingWet(d.xy)) {
    return Particle(vec4f(2., 2., 2., 1.), vec3f(0.), vec2f(0.), vec3f(0.), 0.);
  }
  let base = floatingSurface(d.xy).x;
  let seed = f32(i) * 5.3;
  let t = fract(g.eye.w * (.14 + .13 * g.thermal.y) + hash(seed));
  let p =
    vec3f(
      d.x + t * g.physics.y + sin(t * 4. + seed) * .25,
      base + .07 + t * (1.3 + hash(seed + 1.) * 1.6),
      d.y + cos(5. * t + seed) * .3,
    );
  var steam =
    billboard(
      id,
      warp(p),
      vec2f(.16 + t * .62),
      1.,
      g.air.y * g.thermal.x * .18 * sat(d.z * 11.) * sin(t * PI),
      seed,
    );
  let tangent =
    vec3f(g.physics.y + cos(t * 4. + seed), 1.3 + hash(seed + 1.) * 1.6, -1.5 * sin(t * 5. + seed));
  steam.speed = length(tangent) * (.14 + .13 * g.thermal.y);
  return steam;
}
