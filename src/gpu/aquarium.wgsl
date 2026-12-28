// Three fish on each circuit. A tapered spine carries the paired fins and
// the caudal fan. Model length, turn rate and roll vary between shoals.
struct Swimmer {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) shape: vec3f,
  @location(2) @interpolate(flat) detail: vec3f,
}

@vertex
fn shoalVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Swimmer {
  let lane = f32(i / 3u);
  let key = lane * 3.47 + 1.52;
  let seed = hash(key);
  let fish = hash(f32(i) * 4.56 + .21);
  let kind = lane % 3.;
  let size = g.tank.y * (.89 + .33 * fish) * sqrt(g.tank.x);
  let t = g.eye.w * g.enamel.w * g.school.w;
  let theta = seed * .31 + .44 + lane * .63 + f32(i % 3u) * 2.0944 + t * (.41 + .22 * seed) * g.reef.w;
  let turn = select(-1., 1., hash(key + .65) > .5);
  let side = cos(theta) * turn;
  let arc = sin(theta);
  let reach = vec2f(3.14 + .84 * hash(key + 1.), .62 + .22 * hash(key + 2.)) * g.diving.y;
  let depth = g.diving.w + ((lane + .5) / g.tank.z - .5) * 5.63 * g.diving.y;
  let wave = .117 * sin(3. * theta + fish) + .059 * sin(t * 1.7 + fish);
  let y = min(-.088 - size * .34, wave - g.diving.z * (.84 + .67 * seed));
  let center = vec3f(-.54 + reach.x * side, y, depth + reach.y * arc);
  let forward = normalize(vec3f(-reach.x * arc * turn, .21 * cos(3. * theta + fish), reach.y * cos(theta)));
  let lateral = normalize(vec3f(forward.z, 0., -forward.x));
  let up = cross(forward, lateral);
  let phase = t * g.reef.z * (9.8 + 4.61 * fish) + 6.28 * fish;
  let bank = .43 * turn + .21 * sin(theta * 2. + fish);
  let bodyRows = 20u;
  let vertex = deskCorner(id);
  let row = id / 120u;
  let u = (f32(id / 6u % 20u) + vertex.x) / 20.;
  let part = select(0u, 1u + (row - bodyRows) / 3u, row >= bodyRows);
  let v = select((f32(row) + vertex.y) / 20., (f32((row - bodyRows) % 3u) + vertex.y) / 3., part > 0u);
  let angle = 2. * PI * u;
  let tall = select(.225, .303, kind == 1.);
  let shape = pow(max(0., sin(PI * v)), .68) * (.43 + .93 * v);
  let girth = shape + .104 * (1. - v);
  var q = vec3f(.123 * girth * sin(angle), tall * girth * cos(angle), .974 * (v - .5));
  var uv = vec3f(v, q.y / tall, sin(angle));
  if (part > 0u) {
    let along = u * 2. - 1.;
    if (part == 1u) {
      // Forked tail with flexible trailing tips and striped fin rays.
      let radius = .035 + v * (.2 + .044 * fish);
      q = vec3f(0., along * radius, -.436 - v * (.218 + .12 * along * along));
    } else if (part <= 3u) {
      let sign = select(-1., 1., part == 2u);
      let base = .25 * (1. - u) - .34 * u;
      let crest = pow(max(0., sin(PI * u)), .66);
      let wing = select(.049, .118, part == 2u);
      let alongBody = (base + .487) / .974;
      let back = pow(max(0., sin(PI * alongBody)), .68) * (.43 + .93 * alongBody);
      let ridge = back * tall * (.68 + .37 * v) + wing * crest * v;
      q = vec3f(.015 * v * sin(phase * .42 + u * 4.), sign * ridge, base - .093 * v);
    } else {
      let sign = select(-1., 1., part == 4u);
      q =
        vec3f(
          sign * (.085 + v * (.174 + .027 * sin(phase))),
          -.037 - .065 * v,
          .087 + along * .061 - v * (.155 + .03 * along),
        );
    }
    uv = vec3f(u, v, q.z);
  }
  q.x += .169 * sin(phase + 4.8 * q.z) * pow(sat(.42 - q.z), 2.);
  let xy = turnDish(bank) * q.xy;
  let p = warp(center + size * (lateral * xy.x + up * xy.y + forward * q.z));
  let tint = g.oscillo.x + g.oscillo.y * 6.283 * (seed - .5) + .28 * (fish - .5);
  return Swimmer(clip(p), p, uv, vec3f(f32(part), tint, kind));
}

@fragment
fn shoalFS(v: Swimmer) -> ZonePixel {
  let view = normalize(g.eye.xyz - v.p);
  let norm = normalize(cross(dpdx(v.p), dpdy(v.p)) + 1e-10);
  let n = norm * sign(dot(norm, view));
  let x = v.shape.x;
  let y = v.shape.y;
  let fin = v.detail.x > 0.;
  let kind = v.detail.z;
  let pigment = terminalInk(v.detail.y);
  let gold = vec3f(1.11, .49, .024);
  let pearl = vec3f(1.04, .96, .84);
  let dark = vec3f(.012, .022, .038);
  let chroma = .008 + pigment * 1.12;
  var albedo = chroma;
  let eyes = length(vec2f(x - .815, .235 * y - .061));
  let footprint = clamp(fwidth(eyes) * g.sampling.x, .001, .025);
  if (fin) {
    let ray = .8 + .2 * cos(x * 45.);
    let edge = smoothstep(.71, .86, y);
    albedo = mix(chroma, gold, .39 + .58 * edge) * ray * (.67 + .33 * y);
    albedo = mix(albedo, dark, .75 * exp(-abs(y - .715) * 22.));
  } else {
    let streak = x + .081 * y * y + .043 * y;
    let gill = .69 - .056 * cos(2.21 * y);
    if (kind == 0.) {
      // White saddle bands on a dark margin.
      let saddle = min(abs(streak - .32), abs(streak - .65));
      albedo = mix(albedo, dark, 1. - smoothstep(.083, .113, saddle));
      albedo = mix(albedo, pearl, 1. - smoothstep(.053, .078, saddle));
    } else if (kind == 1.) {
      let bars = cos(20. * streak + 2.);
      albedo = mix(mix(chroma, pearl, .49), dark, smoothstep(.44, .73, bars));
      albedo = mix(albedo, gold, smoothstep(.65, .98, y));
    } else {
      let ribbon = abs(.24 * y - .02 - .032 * sin(6. * x));
      albedo = mix(albedo, dark, 1. - smoothstep(.048, .08, ribbon));
      albedo = mix(albedo, gold, 1. - smoothstep(.007, .032, ribbon));
    }
    let scales = sin(108. * x + 1.9 * cos(y * 26.)) * cos(y * 22.);
    albedo *= 1. + .06 * scales - .58 * exp(-abs(gill - x) * 104.);
    albedo = mix(albedo, pearl, .57 * (1. - smoothstep(-.93, -.43, y)));
    albedo = mix(albedo, gold, 1. - smoothstep(.051 - footprint, .051 + footprint, eyes));
    albedo = mix(albedo, dark, 1. - smoothstep(.038 - footprint, .038 + footprint, eyes));
    albedo += 2.95 * exp(-172. * length(vec2f(x - .828, .23 * y - .074)));
  }
  let sheen = pow(sat(dot(n, normalize(view + vec3f(-.43, .93, .1)))), 24.);
  let rim = pow(1. - sat(dot(n, view)), 2.);
  let key = vec3f(1., .96, .92) * (.12 + .86 * sat(n.y * .89 + .24 * n.z));
  let patterns = .5 + .5 * sin(9.51 * v.p.x + 1.38 * sin(v.p.z * 11.76 + g.eye.w));
  let light = key + lightColor() * .074 * sat(dot(g.sun.xyz, n)) + .35 * g.reef.y + .17 * patterns;
  let shine = select(.51, .15, fin);
  return
    gradeSample(
      vec4f(albedo * light + shine * (.31 * rim + .51 * sheen), 47.),
      Z_PROPS,
      v.p.y,
      1.,
      0.,
      v.pos.xy,
    );
}

// Air beads rise on one swaying plume per circuit. All surfaces remain
// below the water, so the pool pass handles distortion and absorption.
@vertex
fn aeratorVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Swimmer {
  let lane = f32(i / 18u);
  let key = f32(i) * 7.81;
  let radius = .038 * g.tank.y * (.39 + hash(key + 3.));
  let strain = bubbleStrain(radius, .12);
  let drag = 1. + .39 * sqrt(g.thermal.w * inverseSqrt(max(1.e-11, g.thermal.z * radius)));
  let buoyancy = sqrt(abs(g.physics.x) / 9.81);
  let rise = g.enamel.w * (.34 + .29 * hash(key + 2.)) * buoyancy / drag;
  let age = fract(hash(key) + g.eye.w * rise);
  let q = deskCorner(id) * 2. - 1.;
  let r = radius * smoothstep(0., .17, age);
  let axis = vec2f(-.53, g.diving.w) + (vec2f(hash(lane + 4.21), hash(lane + 9.49)) - .5) * 5.94 * g.diving.y;
  let drift = vec2f(sin(key + 6. * age), cos(key + 4. * age)) * (.13 + .18 * age);
  let surface = floatingSurface(axis + drift);
  let top = surface.x - .006;
  let y = top + (age - 1.) * min(g.pool.z, 1.7);
  let p = warp(vec3f(axis.x + drift.x, y, axis.y + drift.y));
  let position = clip(p);
  let squash = 1. - strain * (.43 + .108 * sin(age * 17. + key));
  let offset = q * r * vec2f(g.screen.y / g.screen.x * inverseSqrt(squash), squash) * 2.39;
  let rate = abs(rise);
  let tangent = vec2f(6. * cos(key + 6. * age), -4. * sin(key + 4. * age)) * (.13 + .18 * age);
  let speed = rate * length(vec3f(tangent, 1.7));
  return Swimmer(vec4f(position.xy + offset, position.zw), p, vec3f(q, age), vec3f(speed, 0., 0.));
}

@fragment
fn aeratorFS(v: Swimmer) -> ZonePixel {
  let q = v.shape.xy;
  let rim = length(q);
  let shine = exp(-9. * abs(.69 - rim)) + .9 * exp(-6. * distance(q, vec2f(-.39, .31)));
  let alpha =
    sat(g.tank.x * g.tank.w * shine)
      * (1. - smoothstep(.86, 1., rim))
      * (1. - smoothstep(.954, 1., v.shape.z));
  return gradeSample(vec4f(.81, 1.74, 2.31, alpha), Z_SPRAY, v.p.y, 1., v.detail.x, v.pos.xy);
}
