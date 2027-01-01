// Water curls around the blade and darkens in its penumbra. Only resolve
// the outline of the closest pad. The wide pass uses squared distances.
fn pondContact(p: vec2f, pixel: f32) -> vec4f {
  var result = vec4f(0.);
  if (p.y < .7 || p.y > 12.) {
    return result;
  }
  var best = vec4f(0.);
  var near = 2.;
  for (var i = 0u; i < u32(g.pondLife.x); i++) {
    let pad = g.pondSites[i];
    let d = p - pad.xy;
    let rr = pad.z * pad.z;
    let distance2 = dot(d, d);
    if (distance2 < near * rr) {
      near = distance2 / rr;
      best = pad;
    }
  }
  if (best.z > 0.) {
    let phase = best.w * 2. * PI;
    let rotation = phase * 13. + .048 * sin(1.17 * g.eye.w + phase);
    let axis = vec2f(sin(rotation), cos(rotation));
    let d = (p - best.xy) / best.z;
    let uv = vec2f(dot(d, vec2f(axis.y, -axis.x)), dot(d, axis));
    let a = atan2(uv.x, uv.y + .154);
    let fold = smoothstep(2.45, PI, abs(a));
    let extent = vec2f(.92 + .09 * sin(phase * 4.), 1. + .04 * cos(phase * 7.));
    let radius =
      1. + .027 * sin(a * 3. + phase) + .026 * cos(a * 5. - phase) + .009 * sin(a * 11. + phase * 4.);
    let distance = length((uv - vec2f(0., .157 * fold)) / extent) - radius;
    let aa = min(.17, pixel / best.z);
    let rim = 1. - smoothstep(.019, .153 + aa, abs(distance));
    let shade = 1. - smoothstep(-.06, .266 + aa, distance);
    let outward = d / max(.01, length(d));
    let fringe = .078 * rim * (1. - smoothstep(.006, .043, pixel));
    result = vec4f(outward * fringe, .42 * shade, rim);
  }
  for (var i = 0u; i < u32(g.pondLife.y); i++) {
    let flower = g.pondSites[48u + i];
    let d = p - flower.xy + flower.z * .34 * g.sun.xz;
    let radius = flower.z * (.77 + .36 * g.pondFlower.z);
    if (radius > 0.) {
      result.z = max(result.z, .49 * (1. - smoothstep(.05, 1.3, dot(d, d) / (radius * radius))));
    }
  }
  // The landing itself is in impactWakes. Only unsupported frogs
  // need the fine meniscus pass, starting with the first missing leaf.
  for (var i = u32(max(0., g.pondLife.x - 6.)); i < u32(g.pondLife.z); i++) {
    let trip = g.pondLeaps[i];
    // Without a supporting leaf the head parts the floating film.
    // A small wave from the throat runs through the meniscus.
    if (abs(trip.z) < .056) {
      let site = mix(g.pondSites[i], g.pondSites[i + 6u], trip.x);
      let afloat = select(trip.x, 1., i >= u32(g.pondLife.x));
      let delta = p - site.xy;
      let body = g.pondFrog.x;
      if (site.z > 0. && afloat > 0. && dot(delta, delta) < body * body * 2.89) {
        let forward = vec2f(sin(trip.y), cos(trip.y));
        let seed = g.pondSites[i].w;
        let d = vec2f(dot(delta, vec2f(forward.y, -forward.x)), dot(delta, forward)) / frogLength(seed);
        let r = length((d - vec2f(0., .059)) * vec2f(1.77, .957));
        let strength = afloat * (1. - smoothstep(0., .056, abs(trip.z)));
        let waterline = strength * (1. - smoothstep(.32, .654, r));
        let lip = 1. - smoothstep(.0, .102, abs(r - .419));
        let wave =
          sin(19. * r - (8.1 + 2.7 * seed) * g.eye.w - 2. * PI * seed) * exp(-2.7 * r) * g.pondFrog.z;
        let bend = strength * (.115 * lip + .15 * wave * (1. - smoothstep(.88, 1.52, r)));
        let offset = delta * bend / max(.001, length(delta));
        result = vec4f(result.xy + offset, max(result.z, .42 * waterline), max(result.w, 4.8 * waterline));
      }
    }
  }
  return result;
}

// A frond carries one smaller daughter. Filter the two ellipses before
// they disappear under a pixel, then use their average area in the raft.
fn duckweedPair(xz: vec2f, pixel: f32) -> vec3f {
  let cell = g.pondFilm.w * 1.73;
  let pitch = pixel / cell;
  let mean = vec3f(.246, 1., 0.);
  if (pitch > .58) {
    return mean;
  }
  // Jitter each center by almost a full cell. Test all four candidates
  // that can cover this point, including leaves across lattice edges.
  let q = xz / cell;
  let aa = max(.045, 1.94 * pitch);
  var best = vec3f(0., 1., 0.);
  for (var i = 0u; i < 4u; i++) {
    let index = floor(q) + vec2f(f32(i & 1u), f32(i >> 1u));
    let pattern = textureSampleLevel(grain, linear, (index + .5) / 512., 0.);
    let d = q - index - .96 * (pattern.xy - .5);
    if (dot(d, d) > .36) {
      continue;
    }
    let angle = pattern.z * PI * 2.;
    let turn = mat2x2f(vec2f(cos(angle), -sin(angle)), vec2f(sin(angle), cos(angle)));
    let local = turn * d / (.73 + .43 * pattern.w);
    let a = (local - vec2f(.119, 0.)) * vec2f(3.71, 4.7);
    let b = (local + vec2f(.209, .068)) * vec2f(5.3, 6.1);
    let da = length(a);
    let db = length(b);
    let r = min(da, db);
    let shape = 1. - smoothstep(1. - aa, 1. + aa, r);
    if (shape <= best.x) {
      continue;
    }
    let midrib = exp(-18. * abs(a.y)) * (1. - smoothstep(.3, .9, da));
    let tilt = dot(turn * g.sun.xz, select(b, a, da < db));
    let volume = 1.24 - .39 * pattern.x + .21 * tilt - .15 * r + .41 * midrib;
    let edge = exp(-36. * (r - 1.) * (r - 1.));
    best = vec3f(shape, volume, edge);
  }
  return mix(best, mean, smoothstep(.083, .58, pitch));
}

fn pondLayer(
  under: ZonePixel,
  p: vec3f,
  n: vec3f,
  pixel: f32,
  falloff: f32,
  light: f32,
  speed: f32,
  screen: vec2f,
) -> ZonePixel {
  let xz = p.xz;
  let coverage = max(g.pondFilm.x, g.pondFilm.y);
  let offset = (xz - g.pondBed.xy) * vec2f(.214, .305) / g.pondBed.z;
  let extent = dot(offset, offset);
  if (extent > 2.5 || p.z < 1.18 || falloff <= .01) {
    return under;
  }
  let t = g.eye.w * g.pondBed.w;
  let phase = vec2f(.052 * sin(.35 * t + xz.y), .074 * cos(.26 * t + xz.x));
  let origin = xz + g.pondLife.w * .137 + phase;
  let curl = vec2f(fbm(origin * 1.47), fbm(origin.yx * 1.86 + 39.5)) - .5;
  let q = origin + curl * .51;
  // Independent scales keep a transparent edge of scattered leaves and
  // narrow, curling strands outside the dense interior of each colony.
  let field = fbm(q * 2.13);
  let cover = 1. - smoothstep(.15, 2.4, extent);
  let density = field + .19 * (cover - .68) + .13 * curl.y;
  if (density + .36 * coverage < .459) {
    return under;
  }
  let close = 1. - smoothstep(.007, .061, pixel);
  let strand = fbm(q * vec2f(8.4, 21.6));
  let fine = mix(.5, noise(q * 161.), close);
  let flow = sin(218. * q.y + 38. * strand + 4.1 * sin(14. * q.x));
  let threads = .52 * strand + .34 * fine + .14 * (.5 + .5 * flow * close);
  let layer = density + .31 * (threads - .5);
  var algae = 0.;
  var leaves = vec3f(0.);
  if (g.pondFilm.x > 0.) {
    let threshold = .88 - .397 * g.pondFilm.x;
    algae = smoothstep(threshold - .073, threshold + .132, layer) * smoothstep(.0, .12, g.pondFilm.x);
  }
  if (g.pondFilm.y > 0.) {
    let fringe = smoothstep(.657, .814, density + .241 * g.pondFilm.y + .31 * (strand - .5));
    let broad = smoothstep(.73, .92, density + .216 * g.pondFilm.y);
    let rafts = fringe * smoothstep(.0, .15, g.pondFilm.y);
    if (rafts > .003) {
      let pair = duckweedPair(origin, pixel);
      var layer2 = vec3f(0.);
      if (broad > .02) {
        let turbid = mat2x2f(vec2f(.93, .83), vec2f(-.83, .93)) * origin;
        layer2 = duckweedPair(turbid, pixel * 1.24);
      }
      let overlap = broad * layer2.x * (1. - pair.x);
      leaves =
        vec3f(rafts * (pair.x + overlap), mix(pair.yz, layer2.yz, overlap / max(.001, pair.x + overlap)));
    }
  }
  let alpha = sat(leaves.x + algae * (1. - leaves.x)) * falloff * cover * smoothstep(1.18, 2.12, p.z);
  if (alpha < .004) {
    return under;
  }
  let weed = vec3f(.052, .043, .011) + (.074 + .129 * threads) * pondHue(g.pondFilm.z - .206 + .41 * curl.x);
  let duck = vec3f(.087, .073, .016) + (.22 + .114 * strand) * pondHue(g.pondFilm.z + .473 * curl.y + .154);
  let base =
    mix(
      weed * (.39 + .94 * threads),
      duck * leaves.y,
      leaves.x / max(.001, leaves.x + algae * (1. - leaves.x)),
    );
  let shine = .029 * leaves.z + .14 * smoothstep(.63, .87, threads);
  let lit =
    base * (skyTint() * .5 * g.ambient.x
      + vec3f(.078, .069, .033)
      + lightColor() * .27 * light * sat(n.y * g.sun.y))
      + skyTint() * shine
      + rig(p, n, normalize(g.eye.xyz - p), base, .43);
  let plant =
    gradeSample(vec4f(atmospheric(p, gradeTarget(lit, g.plantGrade)), 40.), Z_PLANTS, p.y, 1., speed, screen);
  let tag = select(under.color.w, 40., alpha > .5);
  return
    ZonePixel(
      vec4f(mix(under.color.rgb, plant.color.rgb, alpha), tag),
      mix(under.dry, plant.dry, alpha),
      mix(under.wet, plant.wet, alpha),
      mix(under.matte, plant.matte, alpha),
    );
}
