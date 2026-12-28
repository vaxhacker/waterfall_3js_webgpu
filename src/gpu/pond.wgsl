fn pondTurn(a: f32) -> mat2x2f {
  return mat2x2f(vec2f(cos(a), -sin(a)), vec2f(sin(a), cos(a)));
}

fn pondGrid(index: u32, columns: u32, rows: u32) -> vec2f {
  return vec2f(f32(index / (rows + 1u)) / f32(columns), f32(index % (rows + 1u)) / f32(rows));
}

fn pondView(p: vec3f) -> vec3f {
  return normalize(g.eye.xyz * vec3f(1., 1. - 2. * g.detail.z, 1.) - p);
}

fn pondLight(p: vec3f, normal: vec3f, paint: vec3f, rough: f32, ao: f32, transmit: f32) -> vec3f {
  return pondLightAt(p, normal, paint, rough, ao, transmit, normalize(g.eye.xyz - p));
}

fn pondLightAt(p: vec3f, normal: vec3f, paint: vec3f, rough: f32, ao: f32, transmit: f32, v: vec3f) -> vec3f {
  let n = normal * select(-1., 1., dot(normal, v) >= 0.);
  let facing = dot(n, g.sun.xyz);
  let mu = sat(dot(n, v));
  let day = lightColor() * shadow(p + n * .004);
  let bounce = vec3f(.158, .164, .134) * (.76 + .24 * n.y);
  let hemi = skyTint() * (.31 + .15 * n.y) * (.33 + .67 * g.ambient.x) + bounce * .87;
  let scatter = .31 * max(.0, facing) + transmit * (.12 + .22 * max(0., -facing));
  let light = paint * (hemi + day * scatter) + rig(p, n, v, paint, rough) + fireLight(p, n, v, paint, rough);
  let sky = environment(reflect(-v, n), rough);
  let shine = sky * schlick(.025, mu) * (.83 - .53 * rough) + day * ggx(n, v, rough, .029) * .57;
  return light * ao + shine * sqrt(ao);
}

// A frog depresses the middle of its leaf. The same displacement under
// the toes prevents them from skimming above a bent pad after a landing.
fn padLoad(i: u32) -> vec2f {
  if (i >= 12u || i % 6u >= u32(g.pondLife.z)) {
    return vec2f(0.);
  }
  let leap = g.pondLeaps[i % 6u];
  let weight = select(1. - leap.x, leap.x, i >= 6u) * (1. - smoothstep(.0, .068, abs(leap.z)));
  let pulse = max(0., leap.w * select(1., -1., i >= 6u));
  return vec2f(weight, pulse * pulse * sin((1. - pulse) * 19.));
}

fn padLevel(r: f32, radius: f32, load: vec2f) -> f32 {
  let weight = load.x * (.012 + .036 * load.y);
  return .0046 + radius * (.019 + .014 * smoothstep(.05, .36, r) - weight * (1. - .95 * r));
}

// Use the same leaf shape for the blade and its rider's feet. Curl is
// negligible in the center and rises as the sixth power toward the edge.
fn padRotation(phase: f32) -> f32 {
  return phase * 13. + .048 * sin(1.17 * g.eye.w + phase);
}

fn padExtent(phase: f32) -> vec2f {
  return vec2f(.92 + .09 * sin(phase * 4.), 1. + .04 * cos(phase * 7.));
}

fn padSize(theta: f32, phase: f32) -> f32 {
  return
    1.
      + .027 * sin(theta * 3. + phase)
      + .026 * cos(theta * 5. - phase)
      + .009 * sin(theta * 11. + phase * 4.);
}

fn padGap(seed: f32, r: f32) -> f32 {
  return .016 + (.028 + .16 * seed) * r + .213 * pow(r, 14.);
}

fn padBend(theta: f32, phase: f32, tuck: f32, r: f32) -> f32 {
  let ridges = .54 * sin(theta * 3. + phase) + .36 * sin(theta * 5. - phase) + .1 * sin(12. * theta);
  let curl = g.pondLeaf.y * (.48 + .52 * sin(17. * phase) * sin(17. * phase));
  return curl * (.057 + .051 * ridges + .083 * tuck) * pow(r, 6.);
}

struct Pad {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) normal: vec3f,
  @location(2) local: vec4f, // flat leaf coords, radius, polar angle
  @location(3) info: vec4f, // seed, orientation, side wall, frog weight
  @location(4) cargo: vec4f, // frog coordinates, sunlit displacement
}

@vertex
fn padVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Pad {
  let root = g.pondSites[i];
  let rows = 6u + 3u * u32(g.pondFlower.w);
  let u = f32(id / (rows + 1u)) / g.pondFrog.w;
  let j = id % (rows + 1u);
  // A cosine distribution adds rings at the tightest turn of the lobes.
  let r = sin(.5 * PI * min(1., f32(j) / f32(rows - 1u)));
  let edge = select(0., 1., j == rows);
  let seed = root.w;
  let phase = seed * 2. * PI;
  let rotation = padRotation(phase);
  let turn = pondTurn(rotation);
  // The sinus reaches nearly to the petiole. Flare both lobes outwards
  // where the blade rounds the ends of the cleft.
  let gap = padGap(seed, r);
  let theta = (2. * u - 1.) * (PI - gap);
  let radial = vec2f(sin(theta), cos(theta));
  let size = padSize(theta, phase);
  let tuck = smoothstep(2.45, PI, abs(theta));
  let extent = padExtent(phase);
  var local = vec2f(0., -.154) + r * (radial * size * extent + vec2f(0., .157 + .157 * tuck));
  let world = turn * local;
  let xz = root.xy + world * root.z;
  let swell = floatingSurface(xz);
  let bend = padBend(theta, phase, tuck, r);
  let load = padLoad(i);
  let y = padLevel(r, root.z, load) + root.z * (bend - .011 * edge);
  let p = warp(vec3f(xz.x, swell.x + y, xz.y));
  let slope = swell.yz + turn * radial * (6. * bend / max(.01, r) + .05 * (1. - r));
  let n = normalize(vec3f(-slope.x, 1., -slope.y));
  let wall = vec3f(world.x, .18, world.y);
  let norm = normalize(mix(n, wall, edge));
  var frog = vec4f(0.);
  if (load.x > 0.) {
    let trip = g.pondLeaps[i % 6u];
    let home = g.pondSites[i % 6u];
    let away = g.pondSites[i % 6u + 6u];
    let toLocal = pondTurn(-trip.y);
    let rider = mix(home.xy, away.xy, trip.x) - root.xy;
    let fromBody = toLocal * (world * root.z - rider) / frogLength(home.w);
    let offset = toLocal * g.sun.xz * .161 / max(.44, g.sun.y);
    frog = vec4f(fromBody, fromBody + offset);
  }
  var pos = clip(p);
  if (root.z <= 0.) {
    pos = vec4f(2., 2., 2., 1.);
  }
  return Pad(pos, p, norm, vec4f(local, r, theta), vec4f(seed, rotation, edge, load.x), frog);
}

fn veinWidth(distance: f32, width: f32, pixel: f32) -> f32 {
  return (1. - smoothstep(max(0., width - pixel), width + pixel, abs(distance))) * min(1., width / pixel);
}

// A bead's footprint darkens the wax. Its spherical cap reflects the sky
// and places a narrow caustic on the light-facing side of the footprint.
fn padDew(q: vec2f, pixel: f32, seed: f32) -> vec4f {
  let f = q * 5.64 + seed * 73.;
  let cell = floor(f);
  let pattern = textureSampleLevel(grain, linear, (cell + .5) / 512., 0.);
  let radius = .048 + .145 * pattern.z * pattern.z;
  let d = (fract(f) - .28 - .44 * pattern.xy) / radius;
  let r = length(d);
  let pitch = pixel * 5.64 / radius;
  let keep = smoothstep(.0, .15, g.pondLeaf.w - pattern.w) * (1. - smoothstep(.45, 2., pitch));
  let mask = (1. - smoothstep(1. - pitch, 1. + pitch, r)) * keep;
  return vec4f(d, mask, keep * exp(-2.3 * dot(d - vec2f(.14, .48), d - vec2f(.14, .48))));
}

// At macro distances the free tips shade the pad independently. Each
// short segment runs from a knuckle to the flattened end of the digit.
fn toeShadow(d: vec2f, base: f32, tip: vec2f) -> f32 {
  let q = d - vec2f(base, 0.);
  let v = q - tip * clamp(dot(q, tip) / dot(tip, tip), .0, .95);
  return dot(v, v);
}

fn frogFeet(p: vec2f) -> f32 {
  var distance2 = 1.;
  if (p.y > .214 && p.y < .47 && p.x > .13 && p.x < .50) {
    let d = p - vec2f(.302, .255);
    distance2 =
      min(
        min(toeShadow(d, -.0275, vec2f(-.085, .065)), toeShadow(d, -.009, vec2f(-.025, .144))),
        min(toeShadow(d, .009, vec2f(.077, .16)), toeShadow(d, .0275, vec2f(.121, .046))),
      );
  } else if (p.y > -.22 && p.y < .049 && p.x > .3 && p.x < .63) {
    let d = p - vec2f(.418, -.17);
    distance2 =
      min(
        toeShadow(d, -.0275, vec2f(-.04, .096)),
        min(
          min(toeShadow(d, -.014, vec2f(-.004, .145)), toeShadow(d, .0, vec2f(.065, .178))),
          min(toeShadow(d, .014, vec2f(.151, .144)), toeShadow(d, .0275, vec2f(.129, .028))),
        ),
      );
  }
  return 1. - smoothstep(.000046, .00094, distance2);
}

@fragment
fn padFS(v: Pad) -> ZonePixel {
  let q = v.local.xy;
  let r = v.local.z;
  let a = v.local.w;
  let seed = v.info.x;
  let view = normalize(g.eye.xyz - v.p);
  let turn = pondTurn(v.info.y);
  let px = max(.0002, max(length(dpdx(q)), length(dpdy(q))) * g.sampling.x * .69);
  let fine = 1. - smoothstep(.015, .079, px);
  let age = g.pondLeaf.z * (.36 + .93 * hash(seed * 63. + 5.));
  let oldLeaf = smoothstep(.26, .8, age);
  let grainCoord = q + 37. * seed;
  let marble = fbm(grainCoord * 5.1);
  let marks = noise(grainCoord * 18.);
  let speck = mix(.5, noise(grainCoord * 51.), fine);
  let rust = smoothstep(.78, .93, .32 * marks + .22 * speck + .41 * marble + .19 * age + .075 * oldLeaf);
  let edge = 1. - r;
  let bite = smoothstep(.6, .92, marks * .6 + marble * .4) * oldLeaf;
  if (edge < .036 * bite || rust * age > 1.03) {
    discard;
  }
  // Main veins fan out from the petiole. Smaller veins diverge toward
  // neighbouring ribs and dissolve under the projected pixel footprint.
  let count = 10. + floor(5. * seed);
  let lane = a * count / (2. * PI) + .063 * sin(4. * r + 3. * a) + .11 * (marble - .5);
  let gap = fract(lane + .5) - .5;
  let arc = 6.2832 * r / count;
  let major = veinWidth(gap * arc, .003 + .006 * (1. - r), px);
  let curve = abs(gap) * 1.91 - .69 * gap * gap;
  let spread = .069 * sin(5. * a + 18. * r) + .11 * (marble - .5);
  let rate = 8.3 + .9 * sin(2. * a + 19. * seed);
  let limb = rate * r - curve + spread;
  let twig = fract(limb + .5) - .5;
  let fork = veinWidth(twig / rate, .0033, px) * (1. - smoothstep(.29, .54, abs(gap)));
  let cells = veinWidth((fract(2. * limb + .55 * gap + spread) - .5) / (2. * rate), .0017, px);
  let split = (fork + cells * .39) * smoothstep(.12, .38, r);
  let base = .76 + .44 * marble + .16 * (marks - .5) + .11 * (speck - .5);
  let tint = g.pondLeaf.x + .61 * (seed - .5) + .35 * (marble - .5) - .24 * oldLeaf;
  let pigment = pondHue(tint);
  let lightness = (.105 + .093 * hash(seed * 78.4)) * (.82 + .15 * r + .28 * r * r);
  var paint = base * (vec3f(.033, .028, .019) + pigment * lightness);
  let amber = oldLeaf * smoothstep(.86, 1.16, r + .15 * marks);
  paint = mix(paint, vec3f(.29, .091, .014) * base, sat(rust * .8 + amber));
  paint += vec3f(.111, .128, .027) * (major * (1. - .5 * r) + .46 * split + .39 * exp(-r * 23.));
  let rim = veinWidth(edge, .007 + .004 * age, px);
  paint += vec3f(.17, .156, .026) * rim;
  let defect = 1. - smoothstep(.1, .75, v.info.z);
  paint = mix(vec3f(.217, .087, .026), paint, defect);
  let carrier = turn * vec2f(cos(a), -sin(a));
  let slope3 = (.065 * sin(lane * 2. * PI) + .092 * major * sign(gap)) * (1. - smoothstep(.03, .15, px));
  let rippled = carrier * slope3 + turn * vec2f(marks - .5, speck - .5) * .085 * fine;
  var n = normalize(v.normal + vec3f(rippled.x, 0., rippled.y));
  var rough = .33 + .079 * marble + .12 * age + .23 * (1. - fine);
  let bead = padDew(q, px, seed);
  let cover = bead.z * smoothstep(.012, .15, edge);
  let cap = turn * bead.xy;
  n = normalize(mix(n, vec3f(cap.x, sqrt(max(.04, 1. - dot(cap, cap))), cap.y), cover));
  rough = mix(rough, .116, cover);
  paint *= 1. - .34 * bead.w - .17 * cover;
  var ao = 1.;
  if (v.info.w > 0.) {
    // Occlusion stays under both haunches, wrists and the webbed feet.
    // Only the broader cast shadow follows the azimuth of the sun.
    let frog = vec2f(abs(v.cargo.x), v.cargo.y);
    let chest = length(frog * vec2f(3.43, 2.01));
    let thigh = length((frog - vec2f(.249, -.22)) * vec2f(5.98, 3.62));
    let arm = length((frog - vec2f(.309, .246)) * vec2f(11.2, 5.91));
    let foot = length((frog - vec2f(.409, -.194)) * vec2f(10.6, 4.45));
    let torso = 1. - smoothstep(.48, 1.38, min(chest, thigh));
    let feet = 1. - smoothstep(.36, 1.34, min(arm, foot));
    var digits = 0.;
    if (px < .026) {
      digits = frogFeet(frog) * (1. - smoothstep(.009, .026, px));
    }
    let thrown = 1. - smoothstep(.64, 1.34, length(v.cargo.zw * vec2f(2.89, 1.87)));
    ao -= v.info.w * (max(.59 * torso, .56 * feet) + .21 * thrown * smoothstep(.0, .27, g.sun.y));
    ao *= 1. - .348 * v.info.w * digits;
  }
  let lit = pondLight(v.p, n, paint, rough, ao, .055) + ao * cover * (skyTint() * .09 + paint * .33);
  let glint = cover * pow(sat(dot(n, normalize(view + vec3f(-.48, .84, .23)))), 47.);
  let color = gradeTarget(lit + skyTint() * glint * ao, g.plantGrade);
  return gradeSample(vec4f(atmospheric(v.p, color), 38.), Z_PLANTS, v.p.y, 1., 0., v.pos.xy);
}

struct Blossom {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) norm: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) petal: vec3f, // whorl, individual seed, opening
}

// Three overlapping whorls, a crown of stamens and a short submerged stalk.
@vertex
fn blossomVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Blossom {
  let root = g.pondSites[48u + i];
  let water = floatingSurface(root.xy);
  let seed = root.w;
  let late = hash(seed * 14.1);
  let open = sat((g.pondFlower.z - .69 * pow(late, 4.)) * (1.09 + .11 * seed));
  let tilt = water.yz * .42 + .032 * sin(g.eye.w * 1.9 + seed * 2. * PI) * vec2f(1., .47);
  let up = normalize(vec3f(-tilt.x, 1., -tilt.y));
  let xx = normalize(vec3f(1., tilt.x, 0.));
  let zz = cross(xx, up);
  let stalk = .076 + .17 * seed;
  let base = vec3f(root.x, water.x, root.y) + stalk * root.z * up;
  let detail = u32(g.pondFlower.w);
  let columns = 4u + 2u * detail;
  let rows = 6u + 4u * detail;
  let petal = (columns + 1u) * (rows + 1u);
  let stamenSize = (4u + detail) * (3u + detail);
  let pollen = 24u * petal;
  let stem = pollen + 24u * stamenSize;
  var q = vec3f(0.);
  var normal = up;
  var uv = vec2f(0.);
  var kind = 0.;
  var variety = seed;
  if (id < pollen) {
    let leaf = id / petal;
    uv = pondGrid(id % petal, columns, rows);
    let across = uv.x * 2. - 1.;
    let t = uv.y;
    kind = select(select(0., 1., leaf >= 9u), 2., leaf >= 17u);
    let layer = .5 * kind;
    variety = hash(seed * 87.6 + f32(leaf) * 6.1);
    let count = 9. - kind;
    let a = 2. * PI * f32(leaf) / count + kind * 2.39996 + seed * 27. + .12 * (variety - .5);
    let out = xx * cos(a) + zz * sin(a);
    let side = -xx * sin(a) + zz * cos(a);
    let reach = (.92 - .28 * layer) * (.95 + .14 * variety);
    let elev = mix(1.42 + .06 * layer, .14 + .68 * layer, open) + .17 * (variety - .5);
    let curve = (.31 + .23 * variety) * reach;
    let width = (.279 - .091 * layer) * pow(max(0., sin(PI * t)), .68 + .12 * variety) * (.81 + .28 * t);
    let twist = (variety - .47) * .47 * t;
    let lip = width * across * (.38 * across + twist);
    // Start nearly vertical at the receptacle, then splay and recurve.
    let l = t * reach;
    let recurve = (.037 + .09 * variety) * open;
    let fold = curve * t * (1. - t) + lip - recurve * t * t * t * t;
    let radial = .093 + l * cos(elev) - fold * sin(elev);
    let y = .081 * layer + l * sin(elev) + fold * cos(elev);
    let slope = elev + atan((curve * (1. - 2. * t) - 4. * recurve * t * t * t) / reach);
    let blade = out * radial + up * y + side * (width * across + .16 * (variety - .5) * t * t);
    let flat = normalize(up * cos(slope) - out * sin(slope) - side * (.76 * across + twist));
    // Closed petals wrap a spindle without passing through its centre.
    // The outer sepals peel away ahead of the inner layers.
    let bell = pow(max(0., sin(PI * t)), .77);
    let budRadius = .021 + .067 * (1. - t) + (.168 - .073 * layer) * bell;
    let budWidth = (.103 - .034 * layer) * bell;
    let bud =
      up * (.063 * layer + (.849 - .246 * layer) * t)
        + out * (budRadius - .21 * budWidth * across * across)
        + side * (budWidth * across);
    let curved = normalize(out + side * (.46 * across) + up * (.112 - .67 * cos(PI * t)));
    let peel = smoothstep(.026 + .083 * layer, .41 + .14 * layer, open);
    q = mix(bud, blade, peel);
    normal = normalize(mix(curved, flat, peel));
  } else if (id < stem) {
    kind = 3.;
    let stamen = (id - pollen) / stamenSize;
    uv = pondGrid((id - pollen) % stamenSize, 3u + detail, 2u + detail);
    let t = uv.y;
    let ring = f32(stamen / 12u);
    let a = 2. * PI * f32(stamen) / 12. + seed * 36. + ring * .2618;
    let phi = uv.x * 2. * PI;
    let out = xx * cos(a) + zz * sin(a);
    let side = -xx * sin(a) + zz * cos(a);
    variety = hash(f32(stamen) + seed);
    normal = normalize(out * cos(phi) + side * sin(phi) + up * (2. * t - 1.));
    q = out * (.097 + open * (.083 * ring + .084 * t)) + up * t * (.31 - .086 * ring + .091 * variety);
    q += normal * (.017 + .022 * sin(PI * t));
  } else {
    let index = id - stem;
    let stalkEnd = 13u * 3u;
    uv = select(pondGrid(index - stalkEnd, 12u, 4u), pondGrid(index, 12u, 2u), index < stalkEnd);
    let a = uv.x * PI * 2.;
    let out = xx * cos(a) + zz * sin(a);
    if (index < stalkEnd) {
      kind = 4.;
      normal = out;
      let tail = 1. - uv.y;
      q = normal * (.044 - .023 * tail) + up * (-1.47 * tail) + xx * (.27 * tail * tail);
    } else {
      kind = 5.;
      let lat = (uv.y - .5) * PI;
      normal = out * cos(lat) + up * sin(lat);
      q = normal * .166 + up * .056;
    }
  }
  let p = warp(base + root.z * q);
  var pos = clip(p);
  if (root.z <= 0.) {
    pos = vec4f(2., 2., 2., 1.);
  }
  return Blossom(pos, p, normal, uv, vec3f(kind, variety, open));
}

@fragment
fn blossomFS(v: Blossom) -> ZonePixel {
  let n = normalize(v.norm);
  let a = 2. * v.uv.x - 1.;
  let t = v.uv.y;
  let kind = v.petal.x;
  let seed = v.petal.y;
  let px = max(.0001, fwidth(a) * g.sampling.x);
  var color = vec3f(.94, .49, .035);
  var occlusion = .93;
  var trans = .09;
  if (kind <= 2.) {
    let layer = .5 * kind;
    let blush = g.pondFlower.y;
    let edge = smoothstep(.56, 1., abs(a));
    let rose = pondHue(g.pondFlower.x + .19 * (seed - .5));
    let yellow = vec3f(.98, .61, .134);
    let vein =
      pow(sat(.5 + .5 * cos((11. + 3. * seed) * a * PI + 1.7 * t)), 4.) * (1. - smoothstep(.034, .15, px));
    let stripe = .022 * vein + .029 * exp(-abs(a) * 16.);
    let gradient = (.31 + .73 * t + .19 * edge + .34 * (seed - .5) - .29 * layer);
    color = mix(vec3f(.94, .903, .832), rose + .041, sat(blush * gradient - stripe));
    color = mix(yellow, color, smoothstep(0., .48, t));
    // Veins scatter light and a gold center warms the inner throat.
    color += vec3f(.93, .39, .041) * exp(-3. * t) * (.26 + .42 * layer);
    occlusion = .44 + .56 * smoothstep(0., .81, t);
    color *= .69 + .21 * seed + .11 * edge + .026 * vein;
    trans = .34;
    if (kind == 0.) {
      let sepals = (1. - v.petal.z) * (1. - smoothstep(.21, .97, t));
      color = mix(color, vec3f(.074, .166, .026), sepals * .87);
    }
  } else if (kind == 3.) {
    color = mix(vec3f(.58, .134, .002), vec3f(1., .73, .033), t) * (.71 + .43 * seed);
    occlusion = .54 + .46 * t;
    trans = .28;
  } else if (kind == 4.) {
    color = vec3f(.094, .179, .036) * (.74 + .26 * t);
  } else {
    let grain = noise(v.uv * 47.);
    // The receptacle below a closed bud is green. Pollen covers the
    // upper face, which only becomes visible as the whorls open.
    let pollen = vec3f(.91, .367, .009) * (.64 + .59 * grain);
    color = mix(vec3f(.087, .148, .024), pollen, smoothstep(.49, .72, t));
  }
  let lit = pondLight(v.p, n, color, .48, occlusion, trans);
  return
    gradeSample(
      vec4f(atmospheric(v.p, gradeTarget(lit, g.plantGrade)), 39.),
      Z_PLANTS,
      v.p.y,
      1.,
      0.,
      v.pos.xy,
    );
}
