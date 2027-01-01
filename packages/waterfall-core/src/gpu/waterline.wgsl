// The moving pool and floating props share the same analytic wake height.
fn plungeRing(delta: vec2f, feed: f32) -> f32 {
  let impact = length(delta * vec2f(1.17, g.impactAxis.z));
  return
    g.wakeSize.x
      * (1. - g.ice.x)
      * sin(impact * 8. / g.wakeSize.w - g.poolPlaces[3].w)
      * exp(-impact * 0.65 / g.wakeSize.z)
      * feed
      * .009
      * sat(abs(g.cascadePhase.z) * 5.);
}

// A frog presses a trough behind an expanding crest. Both pool vertices
// and the floating leaf sample the height and its analytic xz gradient.
// Keep the pulse broad enough for the current water grid. It never uses
// a pour or tap slot and has no history to reconstruct after a seek.
fn frogLanding(d: vec2f, body: f32, pulse: f32, pad: bool) -> vec3f {
  let age = (1. - pulse) * 1.08;
  let speed = (.835 + .8 * body) * sqrt(g.physics.x / 9.81);
  let radius = speed * age;
  let width = max(.184 + .25 * body, 1.68 * g.pool.x / g.detail.x);
  let core = .001296;
  let r2 = dot(d, d) + core;
  if (r2 >= (radius + width) * (radius + width)) {
    return vec3f(0.);
  }
  let r = sqrt(r2);
  let u = (r - radius) / width;
  let bell = max(0., 1. - u * u);
  // Differentiate -0.5 * |d|^2 * bell^4 radially and divide by
  // |d|. The annulus displaces zero net volume on an open surface.
  // A rounded 36 mm core keeps its normal finite at the impact site.
  // Write s = |d|. The area element 2πs ds cancels the division by s in the
  // height. Only boundary values of the primitive remain. It vanishes at the
  // centre and outside the ring.
  let strength =
    select(.101, .079, pad) * body * smoothstep(0., .061, age) * pulse * pulse / (1. + 4. * radius / width);
  let v = dot(d, d) / (r * width);
  let height = bell * (4. * v * u - bell);
  let slope = 4. * (bell * (v + u * (3. + core / r2)) - 6. * v * u * u) / (r * width);
  return vec3f(height, slope * d) * (strength * bell * bell);
}

fn impactWakes(coord: vec2f, t: f32) -> vec3f {
  var wake = vec3f(0.);
  for (var j = 0; j < 8; j++) {
    let hit = g.rings[j];
    let age = t - hit.z;
    let tail = age / g.wakeSize.z;
    if (age >= 0. && tail < 2.6 && hit.w > 0.) {
      let d = (coord - hit.xy - vec2f(0., g.wakeWave.y * age)) * vec2f(1. / g.wakeWave.z, 1.);
      let radius = max(.001, length(d));
      var path = radius - age * sqrt(g.physics.x * .64) * g.wakeSize.y;
      if (abs(g.wakeFx.x) > .0001) {
        path += g.wakeFx.x * .24 * sin(3. * atan2(d.y, d.x + .00001) - age * 4.) * min(1., radius);
      }
      let k = 19. / g.wakeSize.w;
      let phase = k * path;
      let echo = .46 * g.wakeWave.w;
      let magnitude =
        .068
          * g.wakeSize.x
          * sqrt(hit.w)
          * exp(-path * path * 3.4 * g.wakeWave.x - tail * 1.8)
          * (1. - smoothstep(2.25, 2.6, tail))
          * (1. - g.ice.x);
      let height = sin(phase) + echo * sin(phase * .53 - 2. * age);
      // Differentiate height × exp(−3.4 sharp path²). The carrier supplies k and
      // the envelope supplies −6.8 sharp path. When twist bends a ring the height
      // follows the bend, but the slope still treats path as radial.
      let slopeAt =
        k * (cos(phase) + .53 * echo * cos(phase * .53 - 2. * age)) - 6.8 * g.wakeWave.x * path * height;
      // The first division by skew changed the distance. The second comes from the
      // chain rule when converting the x slope back to world coordinates.
      wake += vec3f(height, slopeAt * d * vec2f(1. / g.wakeWave.z, 1.) / radius) * magnitude;
    }
  }
  if (g.pondLife.z > 0.) {
    for (var i = 0u; i < u32(g.pondLife.z); i++) {
      let pulse = g.pondLeaps[i].w;
      if (pulse == 0.) {
        continue;
      }
      let site = select(i, i + 6u, pulse < 0.);
      let root = g.pondSites[site];
      let body = frogLength(g.pondSites[i].w);
      wake += frogLanding(coord - root.xy, body, abs(pulse), site < u32(g.pondLife.x)) * (1. - g.ice.x);
    }
  }
  return wake;
}

fn pondHue(angle: f32) -> vec3f {
  let bands = abs(fract(angle / (PI * 2.) + vec3f(0., .666667, .333333)) * 6. - 3.);
  let rgb = clamp(bands - 1., vec3f(0.), vec3f(1.));
  return rgb * rgb;
}

// Per-individual size is shared by the mesh, pad shadow and meniscus.
fn frogLength(seed: f32) -> f32 {
  return g.pondFrog.x * (.91 + .19 * hash(35. * seed));
}

// The patterns that every pixel of the pool looks up. As for the falls in common.wgsl,
// the processor hands over how far the current has carried each of them. What only
// few pools have starts from the wrinkles and scales them by one or two decimals.
const WRINKLES = 0u;
const CROSS_WRINKLES = 1u;
const CHURN = 2u;
const BUBBLING = 3u;
const RAFTS = 4u;
const FOAM_CELLS = 5u;
const GLINTS = 6u;

fn onCurrent(p: vec2f, pattern: u32) -> vec2f {
  let pair = g.poolPlaces[pattern / 2u];
  return p + select(pair.xy, pair.zw, (pattern & 1u) == 1u);
}

// Fine wrinkles of the pool, and a second train of them across the first. The flames
// on lava ride its crust, so they count them the same way. In quarters of a metre.
fn ripples(p: vec2f) -> f32 {
  return noise(p) * 0.57 + noise(p * 2.3 + 11.2) * 0.27 + noise(p * 5.1) * 0.16;
}

fn poolWrinkles(at: vec2f) -> vec2f {
  return vec2f(ripples(onCurrent(at, WRINKLES)), ripples(onCurrent(at.yx * 1.3, CROSS_WRINKLES))) - .5;
}
