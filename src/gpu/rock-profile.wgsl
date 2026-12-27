// The front of a cliff as one surface, for the stone and for the water on it.
// The same arithmetic as src/sim/rock-profile.ts. Change both together.
// Whoever uses this file says where the packed numbers of packRock() are:
//   fn rockPart(i:u32)->vec4f {return ...;}

fn rockLattice(i: i32, j: i32, seed: i32) -> f32 {
  var h = u32(i) * 374761393u + u32(j) * 668265263u + u32(seed) * 1442695041u;
  h = (h ^ (h >> 13u)) * 1274126177u;
  return f32((h ^ (h >> 16u)) & 0xffffffu) / 16777216.;
}

fn rockGrain(p: vec2f, seed: i32) -> f32 {
  let c = floor(p);
  let f = smoothstep(vec2f(0.), vec2f(1.), p - c);
  let i = vec2i(c);
  return
    mix(
      mix(rockLattice(i.x, i.y, seed), rockLattice(i.x + 1, i.y, seed), f.x),
      mix(rockLattice(i.x, i.y + 1, seed), rockLattice(i.x + 1, i.y + 1, seed), f.x),
      f.y,
    );
}

// How far a ledge lies above its own height at this place, u from the middle.
fn rockWander(i: u32, u: f32, amount: f32, seed: i32) -> f32 {
  if (i == 0u) {
    return 0.;
  }
  return amount * (2. * rockGrain(vec2f(.83 * u + 3.7 * f32(i), 1.5 + f32(i)), seed) - 1.);
}

// What the stone in the front adds: a flat top and a longer, ragged foot.
fn rockBoss(u: f32, y: f32, boss: vec3f, seed: i32) -> f32 {
  if (boss.z <= 0.) {
    return 0.;
  }
  let a = (u - boss.x) / boss.z;
  let b = (y - boss.y) / boss.z;
  let d =
    a * a
      + select(.6, 4., b > 0.) * b * b
      + .5 * (rockGrain(vec2f(2.1 * u / boss.z + 50., 2.3 * y / boss.z), seed) - .5);
  if (d >= 1.) {
    return 0.;
  }
  return .95 * boss.z * pow(min(1., 1. - d), .6);
}

// How far the stone stands out in z, at x and a height over the pool.
fn rockOut(x: f32, y: f32) -> f32 {
  let place = rockPart(0u);
  let side = rockPart(1u);
  let lean = rockPart(2u);
  let grain_ = rockPart(3u);
  let seed = i32(rockPart(4u).x);
  let count = u32(side.w);
  let first = rockPart(5u);
  let u = x - place.x;
  let d = clamp(place.y - y, 0., place.y - place.w) / place.y;
  var z = lean.x * d + 4. * lean.y * d * max(0., 1. - d);
  var notch = rockPart(6u).xy;
  for (var i = 0u; i < count; i++) {
    let a = rockPart(5u + 2u * i);
    let b = rockPart(6u + 2u * i);
    let drop = a.x + rockWander(i, u, lean.w, seed) - y;
    if (drop <= 0.) {
      break;
    }
    let s = 1. - pow(1. - min(1., drop / a.y), a.w);
    z +=
      a.z
        * select(1., 1. + (.4 + 2. * lean.w) * (rockGrain(vec2f(1.17 * u, 9.5 + f32(i)), seed) - .5), i > 0u)
        * s;
    var next = place.w;
    if (i + 1u < count) {
      next = rockPart(7u + 2u * i).x;
    }
    let r = (drop - a.y) / max(.05, a.x - a.y - next);
    notch = mix(notch, vec2f(b.x, b.y * mix(1., b.w, clamp(r, 0., 1.))), s);
    if (r > 0. && r < 1.) {
      z -= b.z * sin(3.14159265 * pow(r, .6));
    }
  }
  let beside = max(0., abs(u - notch.x) - notch.y);
  z += lean.z * (1. - exp(-beside * beside / .2));
  let k = (y + .5 * grain_.y * rockGrain(vec2f(.6 * u, 21.5), seed)) / grain_.y;
  let bed = floor(k);
  let beds =
    mix(
      rockLattice(i32(bed), 5, seed),
      rockLattice(i32(bed) + 1, 5, seed),
      smoothstep(.72, 1., k - bed),
    ) - .5;
  z += grain_.x * beds * (.3 + 1.4 * rockGrain(vec2f(.9 * u, .7 * bed), seed));
  z +=
    grain_.z * (rockGrain(vec2f(.71 * u + 40., .93 * y), seed)
      + .4 * rockGrain(vec2f(2.3 * u, 2.9 * y + 20.), seed)
      - .7);
  let across = min(1., abs(u) / side.x);
  z += grain_.w * (1. - across * across) + rockBoss(u, y, rockPart(4u).yzw, seed);
  return place.z - first.z + mix(z, first.z - side.z, smoothstep(side.x, side.x + side.y, abs(u)));
}

// The way the stone faces, measured over a span of 2 r metres.
fn rockFacing(x: f32, y: f32, r: f32) -> vec3f {
  return
    normalize(
      vec3f(
        (rockOut(x - r, y) - rockOut(x + r, y)) / (2. * r),
        (rockOut(x, y - r) - rockOut(x, y + r)) / (2. * r),
        1.,
      ),
    );
}
