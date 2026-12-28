// Evaluate the two light cones in a finite, depth-limited volume. A ray
// through a scaled Gaussian is another Gaussian. A logistic CDF closely
// approximates its integral between the lens and the first visible surface.
// Path length through the cloud, and the distance to its middle.
// Mist released into a crosswind accelerates over its residence time.
// Keep the source attached to the falls. Older droplets drift farther
// downwind, so the *volume* moves while optical angles stay solar.
fn prismDrift(age: f32) -> vec2f {
  let axis = vec2f(cos(g.breeze.y), sin(g.breeze.y));
  let front = 2. * PI * paceCome(g.breeze.x * g.cycle.x / g.breeze.w, PACE_GUSTS);
  let gust = 1. + g.breeze.z * .35 * sin(front - age);
  return
    g.prismCenter.w
      * gust
      * (age - log(1. + 1.2 * age) / 1.2)
      * (vec2f(g.physics.y, 0.) + axis * g.prismExtent.w);
}

fn mistSpan(dir: vec3f, stop: f32) -> vec2f {
  let v = dir * g.prismExtent.xyz;
  let shift = prismDrift(1.2);
  let q = (g.eye.xyz - g.prismCenter.xyz - vec3f(shift.x, 0., shift.y)) * g.prismExtent.xyz;
  let rate = max(.001, length(v));
  let t = -dot(q, v) / (rate * rate);
  let d = q + t * v;
  let end = 1. / (1. + exp(-1.7 * rate * (stop - t)));
  let start = 1. / (1. + exp(1.7 * rate * t));
  return vec2f(max(0., end - start) * exp(-.5 * dot(d, d)), t);
}

fn airborneSpray() -> f32 {
  return g.optics.w * .74 + g.fx.z * .55 * sqrt(max(.0, g.fluid.x) / 10.5);
}

fn mistBillow(p: vec3f) -> f32 {
  if (g.prismCenter.w <= .001) {
    return 1.;
  }
  let wind = g.eye.w * g.prismExtent.w;
  let carry = prismDrift(clamp(.7 + .31 * (p.y - poolStage()), 0., 2.8));
  let samplePoint = p.xy + .38 * p.zy + wind * vec2f(-1., .15) - vec2f(carry.x + .38 * carry.y, 0.);
  let billow = fbm(samplePoint * .46 + .08 * vec2f(wind, 0.));
  let flecks = noise(samplePoint * 3.2 - vec2f(0., wind * .83));
  return mix(1., smoothstep(.25, .73, billow + .19 * (flecks - .5)) * 1.48, g.prismCenter.w);
}

// The same cloud lit by the Moon, for the shafts in post.wgsl.
fn moonMist(uv: vec2f) -> f32 {
  if (g.moonAir.x <= 0.) {
    return 0.;
  }
  let screenUV = passUV(uv);
  let dir = ray(screenUV);
  let surface = g.inv * vec4f(screenUV * vec2f(2., -2.) + vec2f(-1., 1.), sampleZ(uv), 1.);
  let stop = distance(surface.xyz / surface.w, g.eye.xyz);
  let span = mistSpan(dir, stop);
  let amount = span.x * airborneSpray();
  if (amount < .001) {
    return 0.;
  }
  let p = g.eye.xyz + dir * clamp(span.y, .04, stop * .9);
  return g.moonAir.x * (1. - exp(-1.6 * amount * mistBillow(p))) * smoothstep(-.18, .22, p.y);
}

fn prismColumn(dir: vec3f, stop: f32) -> vec2f {
  let span = mistSpan(dir, stop);
  let path = span.x;
  let spray = airborneSpray();
  let rain = g.prismAir.w * (1. - exp(-.16 * stop));
  if (path * spray + rain < .001) {
    return vec2f(0.);
  }
  let p = g.eye.xyz + dir * clamp(span.y, .04, stop * .9);
  let density = mistBillow(p);
  let occlusion = .27 + .73 * shadow(p);
  let mist = path * spray * bowFluid() * density;
  // Only the primary owns the shadow map. A companion can illuminate
  // the same droplets from the other side of a ridge.
  let coverage = mist * vec2f(occlusion, 1.) + rain * (.58 + .42 * density);
  // Near the front pool the opaque depth is the bed. Prevent an arc from
  // shining up through the water in grazing views.
  let air = smoothstep(-.18, .22, p.y);
  return (1. - exp(-coverage * g.prismSource.w)) * air;
}

// Seven samples interpolate between the red, green and violet caustics.
// The waves are a filtered approximation to interference, not a Mie solve.
fn prismSpectrum(theta: f32, centers: vec3f, order: f32, width: f32, pixel: f32) -> vec3f {
  const dyes =
    array<vec3f, 7>(
      vec3f(.96, .006, .001),
      vec3f(.92, .26, .002),
      vec3f(.79, .78, .006),
      vec3f(.065, .94, .048),
      vec3f(.008, .57, .87),
      vec3f(.048, .086, .95),
      vec3f(.36, .015, .79),
    );
  var bands = vec3f(0.);
  let pitch = max(.0003, g.prismWave.y);
  let scatter = g.prismWave.z;
  let rings = g.prismWave.x * select(.23, 1., order > 0.);
  for (var i = 0; i < 7; i++) {
    let a = f32(i) / 3.;
    let curve = mix(centers.x, centers.y, min(1., a));
    let center = mix(curve, centers.z, max(0., a - 1.));
    let d = (center - theta) * order;
    var intensity = exp(-.5 * d * d / (width * width));
    if (rings > 0. && d > 0.) {
      let period = pitch * (1.11 - .113 * a);
      let u = d / period;
      let root = sqrt(u);
      let taper = exp(-u * (.38 + 1.52 * scatter));
      // Filter both harmonics of ((1 + cos phase)/2)^2 towards
      // their mean as each crosses the pixel Nyquist frequency.
      let cycles = 1.5 * root * pixel / period;
      let cosine = cos(2. * PI * u * root);
      let crest =
        .375
          + .5 * cosine * (1. - smoothstep(.23, .52, cycles))
          + .125 * (2. * cosine * cosine - 1.) * (1. - smoothstep(.23, .52, 2. * cycles));
      intensity += rings * crest * taper * smoothstep(.28, .87, u) * (1. - smoothstep(4., 7., u));
    }
    bands += dyes[i] * intensity;
  }
  // Equal-energy white when dispersion is zero.
  let color = bands / vec3f(3.151, 2.657, 2.667);
  return select(color, vec3f(luma(color)), abs(centers.x - centers.z) < .000001);
}

fn prismPair(view: vec3f, axis: vec3f, tint: vec3f, strength: f32, pixel: f32) -> vec4f {
  let mu = clamp(dot(view, axis), -1., 1.);
  let primary = g.bowOne.xyz;
  let secondary = g.bowTwo.xyz;
  let hasOne = all(abs(primary) <= vec3f(1.));
  let hasTwo = g.bowTwo.w > 0. && all(abs(secondary) <= vec3f(1.));
  if ((!hasOne && !hasTwo) || strength <= .0001) {
    return vec4f(0.);
  }
  let theta = acos(mu);
  let one = acos(clamp(primary, vec3f(-1.), vec3f(1.)));
  let two = acos(clamp(secondary, vec3f(-1.), vec3f(1.)));
  let fog = g.prismWave.w;
  let w = g.bowTrim.x + .023 * fog * fog;
  let gap = two.x - one.x;
  // Limit work away from the two angular caustics.
  let support = max(g.prismWave.y * 7., 4. * w);
  var bands = vec3f(0.);
  if (hasOne && abs(theta - one.y) < support + abs(one.x - one.z)) {
    bands += prismSpectrum(theta, one, 1., w, pixel);
  }
  let broad = w * g.prismAir.z;
  if (hasTwo && abs(theta - two.y) < max(support, 4. * broad) + abs(two.x - two.z)) {
    bands += g.bowTwo.w * prismSpectrum(theta, two, -1., broad, pixel);
  }
  let hue = g.prismColor.y;
  let n = vec3f(.57735027);
  let shifted = bands * cos(hue) + cross(n, bands) * sin(hue) + n * dot(n, bands) * (1. - cos(hue));
  let output = max(vec3f(0.), mix(vec3f(luma(bands)), shifted, g.prismColor.x * (1. - fog)));
  var polar = 1.;
  if (g.prismColor.z > 0.) {
    let right = normalize(vec3f(axis.z + .00001, .00001, -axis.x));
    let filtered = cos(g.prismColor.w) * right + sin(g.prismColor.w) * cross(axis, right);
    let tangent = cross(axis, view);
    let component = dot(filtered, tangent);
    polar = mix(1., component * component / max(.0001, dot(tangent, tangent)), g.prismColor.z);
  }
  var dark = 0.;
  if (hasOne && hasTwo && gap > .0001) {
    let edge = min(gap * .49, max(w * 2., .004));
    let band = smoothstep(one.x, one.x + edge, theta) * (1. - smoothstep(two.x - edge, two.x, theta));
    dark = g.prismAir.x * band * smoothstep(0., .33, g.bowTwo.w);
  }
  let inside = select(0., (1. - smoothstep(one.y - w, one.y + w, theta)) * .045 * g.prismAir.y, hasOne);
  return vec4f((output * polar + vec3f(inside)) * strength * tint, dark * smoothstep(0., .62, strength));
}

fn companionPrisms(view: vec3f, pixel: f32) -> vec4f {
  var colors = vec4f(0.);
  for (var i = 0u; i < 2u; i++) {
    let source = g.bowStars[i];
    if (source.w <= 0.) {
      continue;
    }
    colors += prismPair(view, source.xyz, g.stars[3u * i + 1u].rgb, source.w, pixel);
  }
  return colors;
}

fn mistPrism(c: vec3f, uv: vec2f) -> vec3f {
  if (g.prismSource.w <= 0. || g.bowOne.w <= 0.) {
    return c;
  }
  let power = g.droplet.w * smoothstep(0., .115, g.sun.y);
  let lunar = select(0., g.bounce.x * g.bowTrim.y * .72, g.moon.z > 0.);
  let companions = g.bowStars[0].w + g.bowStars[1].w;
  if (max(power, lunar) <= .0001 && companions <= .0001) {
    return c;
  }
  let screenUV = passUV(uv);
  let dir = ray(screenUV);
  let surface = g.inv * vec4f(screenUV * vec2f(2., -2.) + vec2f(-1., 1.), sampleZ(uv), 1.);
  let stop = distance(surface.xyz / surface.w, g.eye.xyz);
  let column = prismColumn(dir, stop);
  let weight = select(column.x, column.y, companions > .0001);
  if (weight < .0001) {
    return c;
  }
  let pixel = length(ray(passUV(uv + vec2f(0., 1. / g.screen.y))) - dir);
  let tint = mix(vec3f(1.), solarColor() / 5.4, .39);
  var colors = prismPair(-dir, g.prismSource.xyz, tint, power, pixel);
  if (lunar > .0001) {
    let moon = vec3f(sin(g.moon.y) * cos(g.moon.z), sin(g.moon.z), -cos(g.moon.y) * cos(g.moon.z));
    colors += prismPair(-dir, moon, vec3f(.58, .79, 1.) * g.moonTone.rgb, lunar, pixel);
  }
  if (companions > .0001) {
    colors = colors * (column.x / weight) + companionPrisms(-dir, pixel);
  }
  let shade = 1. - min(.64, weight * colors.w * sat(g.bowOne.w) * .64);
  let spectral = gradeLayer(colors.rgb, Z_SPRAY, g.prismCenter.y, 1., 0., uv * g.screen.xy);
  return c * shade + spectral * (weight * g.bowOne.w * .54);
}
