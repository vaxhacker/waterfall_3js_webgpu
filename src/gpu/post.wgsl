@group(1) @binding(0) var hdr: texture_2d<f32>;
@group(1) @binding(1) var sceneDepth: texture_depth_2d;
@group(1) @binding(4) var trailHistory: texture_2d<f32>;
@group(1) @binding(3) var destination: texture_2d<f32>;
@group(1) @binding(2) var glow: texture_2d<f32>;

@group(1) @binding(5) var dryZones: texture_2d<f32>;
@group(1) @binding(6) var wetZones: texture_2d<f32>;
@group(1) @binding(7) var effectMask: texture_2d<f32>;

struct CoveragePair {
  dry: vec4f,
  wet: vec4f,
}

fn coverageAt(uv: vec2f) -> CoveragePair {
  let halfTexel = .5 / vec2f(textureDimensions(dryZones));
  let p = clamp(passUV(uv), halfTexel, 1. - halfTexel);
  let d = textureSampleLevel(dryZones, linear, p, 0.).rgb;
  let w = textureSampleLevel(wetZones, linear, p, 0.).rgb;
  // Normalize the at-most-three-byte rounding residual on accumulated
  // translucent fragments. Uncovered material belongs to props.
  let total = dot(d + w, vec3f(1.));
  let div = 1. / max(1., total);
  var matte = 1.;
  if (g.coverage.y != 0.) {
    matte = textureSampleLevel(effectMask, linear, p, 0.).r;
  }
  return CoveragePair(vec4f(d * div, w.x * div), vec4f(w.yz * div, max(0., 1. - total), matte));
}

fn zoneLevel(z: CoveragePair, i: u32) -> f32 {
  if ((u32(g.coverage.x) & (1u << i)) == 0u) {
    return 1.;
  }
  let wet = g.sends[2u * i + 1u];
  let level = sat(dot(g.sends[2u * i], z.dry) + dot(wet.xyz, z.wet.xyz));
  return level * mix(1., z.wet.w, wet.w);
}

// Screen effects use true film coordinates. Only the texture lookups
// convert back to the current exposure's interleaved camera lattice.
fn passUV(uv: vec2f) -> vec2f {
  return uv * g.photoUV.xy + g.photoUV.zw;
}

fn filmUV(uv: vec2f) -> vec2f {
  return (uv - g.photoUV.zw) / g.photoUV.xy;
}

fn filmPixel(q: Quad) -> Quad {
  let uv = filmUV(q.uv);
  return Quad(vec4f(uv * g.screen.xy, q.pos.zw), uv);
}

fn passPixel(uv: vec2f) -> vec2i {
  let dims = textureDimensions(sceneDepth);
  return clamp(vec2i(passUV(uv) * vec2f(dims)), vec2i(0), vec2i(dims) - 1);
}

fn sampleHDR(uv: vec2f) -> vec3f {
  let halfTexel = .5 / vec2f(textureDimensions(hdr));
  return textureSampleLevel(hdr, linear, clamp(passUV(uv), halfTexel, 1. - halfTexel), 0.).rgb;
}

fn sampleZ(uv: vec2f) -> f32 {
  return textureLoad(sceneDepth, passPixel(uv), 0);
}

fn luma(c: vec3f) -> f32 {
  return dot(c, vec3f(0.2126, 0.7152, 0.0722));
}

// Work on the actual pass lattice, including interleaved Photo exposures.
// Reconstruct at texel centers so a tilted plane cannot shadow itself.
fn contactPosition(pixel: vec2i, size: vec2f, z: f32) -> vec3f {
  let uv = (vec2f(pixel) + .5) / size;
  let p = g.inv * vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), z, 1.);
  return p.xyz / max(.000001, p.w);
}

fn contactStep(center: vec3f, at: vec2i, step: vec2i, size: vec2i) -> vec3f {
  let a = clamp(at - step, vec2i(0), size - 1);
  let b = clamp(at + step, vec2i(0), size - 1);
  let left = center - contactPosition(a, vec2f(size), textureLoad(sceneDepth, a, 0));
  let right = contactPosition(b, vec2f(size), textureLoad(sceneDepth, b, 0)) - center;
  return select(right, left, any(a != at) && (all(at == b) || dot(left, left) < dot(right, right)));
}

// The highest nearby obstruction along each spoke blocks ambient light.
// Return some of its visible colour to the receiver, bounded so a bright
// reflection or a backlit gap cannot illuminate an entire bank.
fn contactLight(at: vec2i, z: f32, base: vec3f) -> vec3f {
  let size = vec2i(textureDimensions(sceneDepth));
  let p = contactPosition(at, vec2f(size), z);
  // The depth attachment under the pool belongs to the bed or a submerged
  // curtain. Their silhouettes must not shade the reflection above them.
  let waterline = poolStage();
  let exposed = smoothstep(-.02, .16, p.y - waterline);
  if (exposed <= 0.) {
    return base;
  }
  let dx = contactStep(p, at, vec2i(1, 0), size);
  let dy = contactStep(p, at, vec2i(0, 1), size);
  let face = cross(dy, dx);
  let n = face * inverseSqrt(max(1e-24, dot(face, face)));
  let pitch = max(.0001, min(length(dx), length(dy)));
  let range = min(56., .34 / pitch);
  var occlusion = 0.;
  var bounce = vec3f(0.);
  for (var i = 0; i < 8; i++) {
    let angle = f32(i) * 2.399963;
    let axis = vec2f(cos(angle), sin(angle));
    var horizon = 0.;
    var reflected = vec3f(0.);
    for (var j = 0; j < 3; j++) {
      let k = (f32(j) + 1.) / 3.;
      let radius = 1. + max(0., range - 1.) * k * k * k;
      let q = at + vec2i(round(axis * radius));
      if (any(q < vec2i(0)) || any(q >= size)) {
        continue;
      }
      let depth = textureLoad(sceneDepth, q, 0);
      if (depth >= 1.) {
        continue;
      }
      let delta = contactPosition(q, vec2f(size), depth) - p;
      let d2 = dot(delta, delta);
      let elevation = dot(n, delta) * inverseSqrt(max(1e-10, d2));
      let weight = sat((elevation - .09) * 1.1) * (1. - smoothstep(.008, .18, d2));
      if (weight > horizon) {
        horizon = weight;
        reflected = clamp(textureLoad(hdr, q, 0).rgb, vec3f(0.), vec3f(.55));
      }
    }
    occlusion += horizon;
    bounce += horizon * reflected;
  }
  let shaded = base * (1. - .091 * occlusion);
  let returnLight = bounce * .058 * sqrt(clamp(base, vec3f(0.), vec3f(.45)));
  return mix(base, shaded + returnLight, exposed);
}

fn antialias(uv: vec2f, c: vec3f) -> vec3f {
  let px = 1. / g.screen.xy;
  let a = luma(sampleHDR(uv + vec2f(-px.x, -px.y)));
  let b = luma(sampleHDR(uv + vec2f(px.x, -px.y)));
  let e = luma(sampleHDR(uv + vec2f(-px.x, px.y)));
  let d = luma(sampleHDR(uv + px));
  let lo = min(luma(c), min(min(a, b), min(e, d)));
  let hi = max(luma(c), max(max(a, b), max(e, d)));
  if (hi - lo < max(0.016, hi * 0.12)) {
    return c;
  }
  let dir = vec2f(e + d - a - b, a + e - b - d);
  let fit = 1. / (min(abs(dir.x), abs(dir.y)) + max(0.008, (a + b + e + d) * 0.032));
  let shift = clamp(dir * fit, vec2f(-7.), vec2f(7.)) * px;
  let sharp = 0.5 * (sampleHDR(uv - shift / 6.) + sampleHDR(uv + shift / 6.));
  let soft = 0.5 * sharp + 0.25 * (sampleHDR(uv - shift / 2.) + sampleHDR(uv + shift / 2.));
  return select(soft, sharp, luma(soft) < lo || luma(soft) > hi);
}

// March toward a source at infinity and count the open sky on the way.
// The Sun and the Moon share it. Leak is the light an obstacle lets by.
// Haze scatters light, so each step may look a little to the side, up to wide.
// The shadow of a straight edge then softens on its way instead of cutting the haze.
fn openSky(uv: vec2f, delta: vec2f, jitter: f32, leak: f32, wide: f32) -> f32 {
  let aspect = g.screen.x / g.screen.y;
  let side = vec2f(-delta.y / aspect, delta.x * aspect) * wide;
  var rays = 0.;
  for (var i = 0; i < 32; i++) {
    let k = (f32(i) + jitter) / 32.;
    let coord = uv + (delta + side * (2. * fract(f32(i) * .618034 + jitter) - 1.)) * k * 0.79;
    rays += max(leak, smoothstep(0.9974, 0.99999, sampleZ(coord))) * (1. - k);
  }
  return rays;
}

const SHAFT_SPREAD = .2;

fn shaftField(uv: vec2f, delta: vec2f, jitter: f32) -> f32 {
  let distance = length(delta);
  if (distance >= 1.45) {
    return 0.;
  }
  // Open water shows where the light stops, so it fades out over the lake.
  let fade = select(1., 1. - smoothstep(.85, 1.45, distance), g.style.w == 14.);
  return openSky(uv, delta, jitter, 0., SHAFT_SPREAD) * exp(-distance * 2.48) * 0.0625 * fade;
}

// Density of the air and light along the ray, for one point of the picture.
fn moonShafts(uv: vec2f, center: vec2f, jitter: f32) -> vec2f {
  // Angular gaps in the scattered light. Work in disc-relative
  // coordinates so texture does not slide as the Moon travels.
  let delta = (center - uv) * vec2f(g.screen.x / g.screen.y, 1.);
  let radial = delta / max(.001, length(delta)) * g.moonRays.x;
  var gaps = noise(vec2f(125., 270.) + radial * 6.2) * .65 + noise(vec2f(175., 214.) + radial * 13.5) * .35;
  if (g.moonRays.y != 1.) {
    gaps = sat(.5 + (gaps - .5) * g.moonRays.y);
  }
  let density = mix(.58, .16 + 1.05 * gaps * gaps, smoothstep(.04, .2, length(delta)));
  let distance = length(center - uv) * g.moonRays.z;
  let mist = moonMist(uv);
  if (distance >= 1.45 && mist <= 0.) {
    return vec2f(0.);
  }
  let open = openSky(uv, center - uv, jitter, g.moonRays.w, 0.);
  let air = select(0., open * exp(-distance * 2.48) * .0625, distance < 1.45);
  // The cloud around the falls is denser than clear air and close to the
  // camera, so its light falls off more slowly with the angle to the disc.
  return vec2f(density, air + mist * open * exp(-distance * .9) * .0625);
}

// A quarter-size texel integrates its entire source tile. Apply the highlight
// threshold and the material send before reducing, so a moving pin of light
// never falls between spaced samples or borrows its neighbour's mask.
@fragment
fn highlightsFS(q: Quad) -> @location(0) vec4f {
  let uv = filmUV(q.uv);
  let stepUV = .25 / (ceil(.25 * vec2f(textureDimensions(hdr))) * g.photoUV.xy);
  let local = (u32(g.coverage.x) & 3u) != 0u;
  let red = vec3f(.39, .061, .016) * g.emulsion.z;
  var light = vec3f(0.);
  for (var j = 0; j < 4; j++) {
    for (var i = 0; i < 4; i++) {
      let pos = uv + (vec2f(f32(i), f32(j)) - 1.5) * stepUV;
      var hot = max(vec3f(0.), sampleHDR(pos) - .71);
      if (local) {
        let hit = coverageAt(pos);
        hot *= g.optics.y * zoneLevel(hit, 0u) + red * zoneLevel(hit, 1u);
      }
      light += hot;
    }
  }
  if (!local) {
    light *= g.optics.y + red;
  }
  return vec4f(light * .0625, 0.);
}

// Blur in film space. A single bilinear read combines two neighbouring
// Gaussian taps. Use consecutive pairs so the halo has no gaps or copies of
// the source, even when a highlight is smaller than one glow texel.
fn diffuseGlow(uv: vec2f, axis: vec2f) -> vec3f {
  let dims = vec2f(textureDimensions(hdr));
  let pixels = dot(axis, dims * g.photoUV.xy * vec2f(g.screen.y / g.screen.x, 1.));
  let sigma = clamp(pixels * mix(.0034, .0126, g.whitewater.w), .7, 16.);
  let falloff = -.5 / (sigma * sigma);
  let radius = ceil(3. * sigma);
  let stepUV = axis / dims;
  let edge = .5 / dims;
  var light = textureSampleLevel(hdr, linear, uv, 0.).rgb;
  var weight = 1.;
  for (var i = 1.; i <= radius; i += 2.) {
    let d = vec2f(i, i + 1.);
    let w = exp(d * d * falloff);
    let pair = w.x + w.y;
    let offset = stepUV * (i + w.y / pair);
    let a = textureSampleLevel(hdr, linear, clamp(uv - offset, edge, 1. - edge), 0.);
    let b = textureSampleLevel(hdr, linear, clamp(uv + offset, edge, 1. - edge), 0.);
    light += pair * (a.rgb + b.rgb);
    weight += 2. * pair;
  }
  return light / weight;
}

@fragment
fn horizontalGlowFS(q: Quad) -> @location(0) vec4f {
  return vec4f(diffuseGlow(q.uv, vec2f(1., 0.)), 0.);
}

// Clip each sunlit cylinder to the visible interval. Three Gauss samples
// integrate its quartic cross section exactly, including partial chords.
// Compare the shadow map at all three positions so a branch can split
// the shaft. Sample the more gradual change in drifting haze at the centre.
fn sunColumns(uv: vec2f) -> vec3f {
  let film = passUV(uv);
  let at = g.inv * vec4f(film * vec2f(2., -2.) + vec2f(-1., 1.), sampleZ(uv), 1.);
  let segment = at.xyz / at.w - g.eye.xyz;
  let dir = normalize(segment);
  var stop = min(length(segment), 48.);
  let level = poolStage();
  if (g.eye.y <= level) {
    return vec3f(0.);
  }
  if (dir.y < 0.) {
    stop = min(stop, (g.eye.y - level) / (-dir.y));
  }
  return columnIntegral(g.eye.xyz, dir, .12, stop);
}

// Both cameras see the same air. Distances start where the ray enters
// the atmosphere, so the virtual camera never lights the water from below.
fn columnIntegral(origin: vec3f, dir: vec3f, first: f32, stop: f32) -> vec3f {
  let level = poolStage();
  let across = acrossSun(dir);
  let speed2 = max(1e-10, dot(across, across));
  var density = 0.;
  for (var i = 0u; i < GAP_COUNT; i++) {
    let gap = SUN_GAPS[i];
    let start = gapOffset(origin, gap);
    let t = -dot(start, across) / speed2;
    let nearest = start + t * across;
    let span2 = gap.z * gap.z - dot(nearest, nearest);
    if (span2 <= 0.) {
      continue;
    }
    let span = sqrt(span2 / speed2);
    let lo = max(first, t - span);
    let hi = min(stop, t + span);
    if (lo >= hi) {
      continue;
    }
    let mid = .5 * (lo + hi);
    let point = origin + dir * mid;
    let offset = start + mid * across;
    let stepSize = .38729833 * (hi - lo);
    let delta = stepSize * across;
    let near = gapWeight(offset - delta, gap) * sprayLight(point - stepSize * dir);
    let center = gapWeight(offset, gap) * sprayLight(point);
    let far = gapWeight(offset + delta, gap) * sprayLight(point + stepSize * dir);
    let mean = (8. * center + 5. * (near + far)) / 18.;
    let drift = point.xy + point.z * vec2f(.37, -.22) - vec2f(g.stormTravel.z * .27, g.eye.w * .062);
    let air = .68 + .46 * noise(drift * .76) + .20 * noise(drift * 2.1);
    let mist = 1. + .47 * exp(-.64 * (point.y - level));
    density += mean * (hi - lo) * air * mist * exp(-mid * .032);
  }
  let forward = sat(dot(dir, g.sun.xyz));
  let phase = .078 + .088 * forward * forward;
  let scatter = phase * g.cinemaSurface.y * density;
  return solarColor() * scatter / (1. + 1.45 * scatter);
}

// The mirror renders Y-reflected geometry. Unproject its depth, undo
// that reflection once, then clip off the virtual eye to surface segment.
@fragment
fn reflectedColumnsFS(q: Quad) -> @location(0) vec4f {
  let pixel = vec2i(q.uv * vec2f(textureDimensions(sceneDepth)));
  let z = textureLoad(sceneDepth, pixel, 0);
  let at = g.inv * vec4f(q.uv * vec2f(2., -2.) + vec2f(-1., 1.), z, 1.);
  let segment = (at.xyz / max(at.w, 1e-7) - g.eye.xyz) * vec3f(1., -1., 1.);
  let reach = length(segment);
  let dir = segment / max(reach, 1e-6);
  let height = g.eye.y - poolStage();
  let entry = height / max(dir.y, 1e-5);
  if (height <= 0. || dir.y <= 1e-5 || reach <= entry) {
    return vec4f(0.);
  }
  let origin = mirrorEye() + entry * dir;
  let stop = min(48., reach - entry);
  return vec4f(columnIntegral(origin, dir, 0., stop), stop);
}

// Reconstruct only from samples that see approximately the same stretch
// of air. A dark bank must not borrow a bright shaft from the sky.
@fragment
fn addColumnsFS(q: Quad) -> @location(0) vec4f {
  let z = textureLoad(sceneDepth, vec2i(q.pos.xy), 0);
  let at = g.inv * vec4f(q.uv * vec2f(2., -2.) + vec2f(-1., 1.), z, 1.);
  let segment = at.xyz / max(at.w, 1e-7) - g.eye.xyz;
  let height = g.eye.y - poolStage();
  if (height <= 0. || -segment.y <= height) {
    return vec4f(0.);
  }
  let stop = min(48., length(segment) * (1. + height / segment.y));
  let dims = vec2i(textureDimensions(hdr));
  let st = q.uv * vec2f(dims) - .5;
  let f = fract(st);
  var sum = vec4f(0.);
  for (var j = 0; j < 2; j++) {
    for (var i = 0; i < 2; i++) {
      let sample = textureLoad(hdr, clamp(vec2i(floor(st)) + vec2i(i, j), vec2i(0), dims - 1), 0);
      let w = select(1. - f.x, f.x, i == 1) * select(1. - f.y, f.y, j == 1);
      let delta = (sample.a - stop) / (.2 + .12 * stop);
      sum += vec4f(sample.rgb, 1.) * (w / (1. + delta * delta));
    }
  }
  return vec4f(sum.rgb / max(.08, sum.a), 0.);
}

@fragment
fn bloomFS(q: Quad) -> @location(0) vec4f {
  let uv = filmUV(q.uv);
  var light = vec3f(0.);
  if (g.optics.y + g.emulsion.z > 0.) {
    light = diffuseGlow(q.uv, vec2f(0., 1.));
  }
  var rays = 0.;
  var jitter = 0.;
  if (g.optics.z + g.beams.x + g.bounce.z > 0.) {
    jitter = noise(uv * g.screen.xy * .25);
  }
  if (g.optics.z > 0.) {
    rays = shaftField(uv, g.screen.zw - uv, jitter);
  }
  if (g.cinemaSurface.y > 0.) {
    light += sunColumns(uv);
  }
  if (g.beams.x > 0.) {
    light += lampHaze(uv, jitter);
  }
  // One shared glow pass. Project the same infinite direction used to
  // draw the lunar disc, including the offset for each Photo subframe.
  if (g.bounce.z > 0.) {
    let axis = vec3f(sin(g.moon.y) * cos(g.moon.z), sin(g.moon.z), -cos(g.moon.y) * cos(g.moon.z));
    let clip = g.vp * vec4f(axis, 0.);
    if (clip.w > 0.0001) {
      let center = filmUV(clip.xy / clip.w * vec2f(.5, -.5) + .5);
      let shafts = moonShafts(uv, center, jitter);
      light += moonTint() * g.bounce.z * shafts.x * shafts.y;
    }
  }
  return vec4f(light, rays);
}

// Six hue anchors and a neutral axis. Each chromatic sample is a
// nonnegative combination of one primary, one secondary and grey.
fn dyePrint(v: vec3f, turquoise: bool) -> vec3f {
  let neutral = min(v.x, min(v.y, v.z));
  let ink = v - vec3f(neutral);
  let pair = min(ink, ink.yzx);
  let primary = ink - pair - pair.zxy;
  if (turquoise) {
    return
      vec3f(neutral)
        + primary.r * vec3f(.045, .33, .94)
        + primary.g * vec3f(.02, .49, .28)
        + primary.b * vec3f(1., .7, .11)
        + pair.r * vec3f(.06, .86, .84)
        + pair.g * vec3f(.67, .78, .34)
        + pair.b * vec3f(.56, .29, .21);
  }
  return
    vec3f(neutral)
      + primary.r * vec3f(.96, .12, .075)
      + primary.g * vec3f(.7, .17, .86)
      + primary.b * vec3f(.1, .7, .41)
      + pair.r * vec3f(1., .39, .68)
      + pair.g * vec3f(.46, .72, .84)
      + pair.b * vec3f(.86, .41, .29);
}

// IDs 0–5 retain the original print response and order. ILFORD SFX is
// an RGB approximation with a red filter. The scene has no IR channel.
fn stockColor(v: vec3f, stock: f32) -> vec3f {
  var c = v;
  if (stock == 1.) {
    c = vec3f(.98, .92, .87) * v + vec3f(.042, .045, .059);
  }
  if (stock == 2.) {
    c = pow(v, vec3f(.92, 1., 1.14)) * vec3f(1.04, 1., .96);
  }
  if (stock == 3.) {
    c = mix(vec3f(luma(v)), v, 1.32) * vec3f(1.04, 1.06, 1.11) - .052;
  }
  if (stock == 4.) {
    c = v * vec3f(1.04, .97, .93) + (1. - v) * vec3f(.008, .054, .097);
  }
  if (stock == 5.) {
    c = vec3f(dot(v, vec3f(.31, .59, .10)) * 1.12 - .053);
  }
  if (stock == 6.) {
    let y = dot(v, vec3f(.265, .615, .12));
    c = vec3f(y + .33 * (y - .46) * y * (1. - y));
  }
  if (stock == 7.) {
    let y = dot(v, vec3f(.32, .56, .12));
    c = vec3f(.035 + .905 * y + .09 * y * (1. - y));
  }
  if (stock == 8.) {
    c = vec3f(dot(v, vec3f(.012, .625, .363)) * 1.05 - .025);
  }
  if (stock == 9.) {
    let leaf = smoothstep(.01, .18, v.g - max(v.r, v.b));
    let sky = smoothstep(.01, .32, v.b - v.r);
    let density = dot(v, vec3f(.76, .22, .02)) * (1. - .72 * sky);
    c = vec3f(mix(density, .94, leaf * .92));
  }
  if (stock == 10. || stock == 11.) {
    c = dyePrint(v, stock == 11.);
  }
  return c;
}

// Photographic stage. ISO is relative to a metered ISO 100 exposure.
fn printFilm(v: vec3f, p: vec2f) -> vec3f {
  let c = stockColor(v, g.film.x);
  let result = (mix(v, c, g.emulsion.w) - .44) * g.emulsion.y + .44;
  if (g.style.y == 0.) {
    return result;
  }
  let frame = floor(g.eye.w * g.emulsion.x);
  let xy = p / g.film.z + vec2f(37., 113.) * frame;
  let grains = textureSampleLevel(grain, linear, xy / 512., 0.).rgb - .5;
  let chroma = vec3f(noise(xy + 7.), noise(xy + 67.), noise(xy + 117.)) - .5;
  let grainPower = g.style.y * select(.36, .42, g.style.x == 2.) * sqrt(g.film.y / 100.);
  return result + mix(vec3f(grains.r), chroma, g.film.w) * grainPower * (1. - .6 * sat(luma(result)));
}

fn satColor(c: vec3f) -> vec3f {
  return clamp(c, vec3f(0.), vec3f(1.));
}

struct Composite {
  exit: vec2f,
  enter: vec2f,
  weight: f32,
}

fn transitionUV(point: vec2f, printed: bool) -> Composite {
  var uv = point;
  // Two independently simulated worlds. The moving seam follows a different
  // path at each column and keeps both endpoints free of lens displacement.
  let t = abs(g.signal.w);
  var blendWeight = 0.;
  var arrivalUV = uv;
  if (t > 0.) {
    let cascade = g.signal.w < 0.;
    let ripple = uv / g.passage.x;
    let motion = t * g.passage.y;
    let water = fbm(vec2f(ripple.x * 19., ripple.y * 4. - motion * 3.)) - .5;
    let seam = (uv.y - .5) * select(.17, .82, cascade) + water * select(.06, .17, cascade);
    let feather = .055 + g.materials.y * select(.86, .53, cascade);
    let edge = .5 * select(.23, .99, cascade) + feather;
    // Full feather gives a soft dissolve over the whole stroke. At low
    // feather retain the directional front, and always keep it for Cascade.
    // A second smoothstep packed most of the old blend into the middle third.
    let softness = select(smoothstep(.02, .64, g.materials.y), 0., cascade);
    let eased = mix(t * t * (3. - 2. * t), t, softness * .76);
    let k = eased + g.passage.z * eased * (1. - eased);
    let front = smoothstep(seam - feather, seam + feather, (2. * k - 1.) * edge);
    let dissolve = k - (1. - g.materials.y) * seam * (4. * k * (1. - k));
    blendWeight = mix(front, dissolve, softness);
    if (g.passage.w > 0. && t < 1.) {
      let pos = passUV(point);
      if (printed) {
        // The filtered pass has already tone-mapped and displaced the source.
        // Use the exact weight saved before that displacement.
        blendWeight = textureSampleLevel(hdr, linear, pos, 0.).a;
      } else {
        // Only real coverage advances the wave. A bright sky stays dry.
        let wet = textureSampleLevel(wetZones, linear, pos, 0.).rgb;
        let foam = smoothstep(.14, 1.32, luma(textureSampleLevel(hdr, linear, pos, 0.).rgb));
        let lead = sat(wet.z + wet.y * (.59 + .41 * foam) + wet.x * (.08 + .38 * foam));
        // Fan out from the crest, opening separate parts of the picture at
        // different times. Feather controls how long they coexist locally.
        let contour = (uv.y - .44) * select(.26, .45, cascade) + (abs(uv.x - .5) - .23) * .49 + .37 * water;
        let centre = clamp(.66 + contour - .46 * lead, .035, .965);
        let width = .045 + .365 * g.materials.y;
        // A narrow front already eases each pixel. Keep its travel close
        // to linear so scrubbing the first and last quarter still responds.
        let travel = mix(t, eased, .25);
        let arrival = travel + g.passage.z * travel * (1. - travel);
        let keyed = smoothstep(centre - width, centre + width, mix(-width, 1. + width, arrival));
        blendWeight = mix(blendWeight, keyed, g.passage.w);
      }
    }
    let p = uv - .5;
    let spin = g.materials.w * vec2f(-p.y, p.x) * exp(-dot(p, p) * 5.);
    let wave = vec2f(water, .24 * sin(ripple.x * 19. + motion * 6.) + water) * select(.085, .21, cascade);
    // 4w(1−w) peaks at equal contributions and vanishes at both endpoints. Scaling
    // the exit offset by w and the arrival offset by −(1−w) moves the dominant
    // image least. Before clamping, the offsets differ by exactly field.
    let lens = 4. * blendWeight * (1. - blendWeight);
    let field = (spin + wave * g.materials.z * (1. + g.passage.w * lens * lens)) * sin(PI * t);
    uv = clamp(uv + field * blendWeight, vec2f(.001), vec2f(.999));
    arrivalUV = clamp(arrivalUV - field * (1. - blendWeight), vec2f(.001), vec2f(.999));
  }
  return Composite(uv, arrivalUV, blendWeight);
}

fn composite(unprinted: vec3f, blend: Composite) -> vec4f {
  let color = pressDraw(unprinted, blend.exit * g.screen.xy, blend.exit);
  // Fade after display effects so the two ends meet on the same
  // neutral or tinted light. Capture and preview use this path too.
  if (g.transition.x == 4.) {
    let v = g.transition.y;
    let toned = mix(vec3f(luma(color)), color, mix(g.passage.w, 1., v));
    let ceiling = select(1., g.flags.w, g.flags.z > 0.);
    return vec4f(clamp(mix(g.passage.xyz, toned, v), vec3f(0.), outputSRGB(vec3f(ceiling))), 1.);
  }
  if (blend.weight <= 0.) {
    return vec4f(color, 1.);
  }
  let centre = passUV(blend.enter);
  var other = textureSampleLevel(destination, linear, centre, 0.).rgb;
  if (blend.weight >= 1.) {
    return vec4f(other, 1.);
  }
  // Dispersion follows the refraction, with a radial component for a
  // straight dissolve. Keep the two extra samples local to the overlap.
  if (g.transition.z > 0.) {
    let delta = blend.enter - blend.exit;
    let ray = delta * inverseSqrt(.0016 + dot(delta, delta));
    let reach = 4. * blend.weight * (1. - blend.weight);
    let offset = (ray + (blend.enter - .5) * 1.25) * g.photoUV.xy * (.014 * g.transition.z * reach * reach);
    other.r = textureSampleLevel(destination, linear, centre + offset, 0.).r;
    other.b = textureSampleLevel(destination, linear, centre - offset, 0.).b;
  }
  let base = sqrt(mix(color * color, other * other, blend.weight));
  if (g.transition.w <= 0.) {
    return vec4f(base, 1.);
  }
  // The band follows the overlap. Use the local contrast and two actual
  // hues so matching shots stay quiet. Roll off into the display headroom.
  let w = 4. * blend.weight * (1. - blend.weight);
  let band = w * w * w * w;
  let separation = smoothstep(.03, .72, length(other - color));
  let tint = max(color, other);
  let ceiling = outputSRGB(vec3f(select(1., g.flags.w, g.flags.z > 0.)));
  let energy = g.transition.w * separation * band * (.17 + .68 * band * band * band);
  let light = (.14 + .86 * satColor(tint)) * max(ceiling - base, vec3f(0.)) * energy;
  return vec4f(base + light, 1.);
}

@fragment
fn display(pixel: Quad) -> @location(0) vec4f {
  let q = filmPixel(pixel);
  let c = sampleHDR(q.uv);
  if (g.filterFx.x <= 0. || g.filterFx.y <= 0.) {
    return composite(c, transitionUV(q.uv, true));
  }
  // Palette effects expect values up to reference white. Pass the excess around them on
  // the dry path so a partial mix still carries highlights above white.
  let formatted = displayFormat(min(c, vec3f(1.)), q.pos.xy) + max(vec3f(0.), c - 1.) * (1. - g.filterFx.y);
  return composite(formatted, transitionUV(q.uv, true));
}

// The canvas carries extended sRGB. Headroom is a multiple of *linear*
// reference white. A value of 2 encodes to ~1.353 on the float target.
fn outputSRGB(v: vec3f) -> vec3f {
  return select(1.055 * pow(max(v, vec3f(0.)), vec3f(1. / 2.4)) - .055, v * 12.92, v <= vec3f(.0031308));
}

struct Print {
  base: vec3f,
  specular: vec3f,
}

fn standardPrint(c: vec3f) -> vec3f {
  return clamp(c * (2.51 * c + 0.03) / (c * (2.43 * c + 0.59) + 0.14), vec3f(0.), vec3f(1.));
}

fn lightRange(c: vec3f, peak: f32, sdr: vec3f, headroom: f32) -> Print {
  let base = outputSRGB(sdr);
  let room = headroom - 1.;
  if (room <= 0. || peak <= 1.) {
    return Print(base, vec3f(0.));
  }
  // A continuous shoulder with zero initial slope keeps diffuse tones
  // identical. Drive all primaries from one peak to retain highlight hue.
  let slope = (peak - 1.) * (peak - 1.);
  let light = room * slope / (slope + 8. * room);
  return Print(base, outputSRGB(sdr + light * (c / peak)) - base);
}

fn printRange(scene: vec3f, headroom: f32) -> Print {
  let c = clamp(scene, vec3f(0.), vec3f(8192.));
  return lightRange(c, max(c.r, max(c.g, c.b)), standardPrint(c), headroom);
}

// Both arcs of the transfer curve meet at 18% with the same tangent.
// Scale from one peak, then take the shortest path towards neutral.
// Leave the radiance ratio available to the extended-range output.
fn developLight(c: vec3f, peak: f32, shape: vec4f, dyes: vec4f) -> vec3f {
  if (peak <= 0.) {
    return vec3f(dyes.y);
  }
  let ev = log2(peak / .18);
  let depth = select(1. - shape.y, shape.y - dyes.y, ev < 0.);
  let bend = select(dyes.x, shape.w, ev < 0.);
  let offset = ev * shape.z / depth;
  let value = shape.y + depth * offset * pow(1. + pow(abs(offset), bend), -1. / bend);
  let glare = max(0., ev - dyes.z);
  let hue = mix(vec3f(1.), c / peak, exp2(-dyes.w * glare * glare));
  return vec3f(dyes.y) + hue * (value - dyes.y);
}

fn developPrint(scene: vec3f, headroom: f32, shape: vec4f, dyes: vec4f) -> Print {
  if (shape.x <= 0.) {
    return printRange(scene, headroom);
  }
  let c = clamp(scene, vec3f(0.), vec3f(8192.));
  let peak = max(c.r, max(c.g, c.b));
  let base = mix(standardPrint(c), developLight(c, peak, shape, dyes), shape.x);
  return lightRange(c, peak, base, headroom);
}

// Register the plates in paper space. Linear radiance differences can
// exceed the entire ink gamut at a sun disk even on a plain white sky.
fn plateShift(radiance: vec3f, exposure: f32) -> vec3f {
  let plate = printRange(radiance * exposure - .012, 1.).base;
  let delta = plate.yz - plate.xx;
  return vec3f(delta.x, .86 * delta.y, delta.y) * .63;
}

fn magnifiedUV(uv: vec2f) -> vec2f {
  if (g.timeLens.z > 0.) {
    return mix(uv, g.timeLens.xy + (uv - g.timeLens.xy) / g.lensTrim.x, lensMask(uv));
  }
  return uv;
}

fn airSource(uv: vec2f) -> vec2f {
  if (g.airLens.x > 0.) {
    // Film coordinates keep the distortion fixed across photo tiles. Use
    // the simulation clock so a pause freezes both the air and the water.
    let aspect = g.screen.x / g.screen.y;
    let ray = uv * vec2f(aspect, 1.);
    let h = smoothstep(g.airLens.w - .32, g.airLens.w + .04, uv.y);
    let t = g.eye.w * g.airLens.y;
    let cell = ray * vec2f(39., 17.) / g.airLens.z;
    let drift = vec2f(.17 * sin(1.5 * t + cell.y), t);
    let flow = noise(cell + drift) - .5;
    let fine = noise(cell * 1.91 + drift * 2.43 + flow) - .5;
    let offset = vec2f((flow + .41 * fine) / aspect, .42 * flow - fine);
    return saturate(uv + offset * g.airLens.x * h * 1.7);
  }
  return uv;
}

// Match CameraRig.scenePoint before any scene or depth reads. Compute
// the optical loss on the full film. Grain, bars and rim stay on output.
fn sampleObjective(film: vec2f) -> vec3f {
  var uv = film;
  var cornerLoss = 0.;
  if (g.lensCurve.z > 0.) {
    let offset = film - g.lensPlane.xy;
    let radius2 = dot(offset * offset, g.lensPlane.zw);
    if (g.lensCurve.x != 0.) {
      uv = g.lensPlane.xy + offset * ((1. + g.lensCurve.x * radius2) * g.lensCurve.y);
    }
    cornerLoss = g.lensCurve.z * radius2 * radius2;
  }
  if (g.lensCurve.w > 0.) {
    let height = dot(film - .5, g.filterAxis.xy) + g.filterAxis.z;
    cornerLoss += g.lensCurve.w * smoothstep(0., 1., height);
  }
  return vec3f(uv, cornerLoss);
}

@fragment
fn finish(pixel: Quad) -> @location(0) vec4f {
  let q = filmPixel(pixel);
  // The amber coverage pattern must remain legible under any film,
  // display filter, lens or exposure. It never enters the saved image.
  if (g.gradeMode.x > 0.) {
    return vec4f(outputSRGB(satColor(sampleHDR(q.uv) * .54)), 1.);
  }
  var uv = q.uv;
  let blend = transitionUV(uv, false);
  uv = blend.exit;
  let fade = 1. - g.transition.y;
  let radiusFromCenter = length((uv - .5) * vec2f(g.screen.x / g.screen.y, 1.));
  let phaseAngle = 2. * PI * (g.passage.x * radiusFromCenter - g.passage.y * g.transition.z);
  if (g.transition.x == 1.) {
    let row = floor(q.pos.y / max(1., g.screen.y / g.passage.x));
    let glitch = hash(row + floor(g.transition.z * g.passage.y) * 67.);
    uv.x = fract(uv.x + round((glitch - .5) * 64. * g.passage.z * fade * fade) / 128.);
  } else if (g.transition.x == 2.) {
    uv = clamp(uv + (uv - .5) * sin(phaseAngle) * g.passage.z * fade, vec2f(.001), vec2f(.999));
  } else if (g.transition.x == 3.) {
    uv = .5 + (uv - .5) / (1. + g.passage.x * (1. - g.transition.z) * (1. - g.transition.z));
  }
  uv = magnifiedUV(uv);
  uv = airSource(uv);
  let optics = sampleObjective(uv);
  uv = optics.xy;
  var film = vec3f(0.);
  var wetLine = g.dive.z;
  if (g.dive.x > 0. && abs(wetLine) < .16) {
    let edge = wetEdge(uv);
    wetLine = edge.x;
    uv = clamp(uv + edge.yz / g.photoUV.xy, vec2f(0.), vec2f(1.));
  }
  if (g.dive.x > 0. && g.diveGlass.x > 0. && g.dive.w < 1.) {
    film = drainingFilm(uv);
    uv = clamp(uv + film.xy, vec2f(0.), vec2f(1.));
  }
  // Gather once in the pre-warp frame so the effect cannot move its
  // own eligibility. Global scenes never sample a material map.
  var routed = CoveragePair(vec4f(0.), vec4f(0.));
  if ((u32(g.coverage.x) & 124u) != 0u) {
    routed = coverageAt(uv);
  }
  let fractalLevel = g.julia.x * zoneLevel(routed, 2u);
  let lensLevel = g.orbitGrade.w * zoneLevel(routed, 3u);
  let trapLevel = g.orbitGrade.y * zoneLevel(routed, 4u);
  let damageLevel = g.damage.x * zoneLevel(routed, 5u);
  let demoLevel = g.demo.y * zoneLevel(routed, 6u);
  let phase = paceCome(g.demo.z, PACE_DEMO);
  if (g.demo.x > 0. && demoLevel > 0. && g.demo.x != 3.) {
    let aspect = vec2f(g.screen.x / g.screen.y, 1.);
    let center = (uv - .5) * aspect;
    var sampleAt = uv;
    if (g.demo.x == 1. || g.demo.x == 2.) {
      let r = max(.001, length(center));
      let angle = atan2(center.y, center.x + .00001);
      if (g.demo.x == 1.) {
        let a = angle + .21 * sin(2. * angle + phase) + phase * .25;
        let depth = -log(r) * g.demo.w + phase;
        sampleAt = vec2f(a * g.globe.x / (2. * PI), depth * .76 + .27 * sin(3. * a + phase));
      } else {
        let slice = 2. * PI / g.globe.x;
        let a = abs(fract((angle + phase * .27) / slice + .5) - .5) * slice + phase * .18;
        sampleAt = .5 + r * g.demo.w * vec2f(sin(a), -cos(a)) / aspect;
      }
    } else {
      let p = center * 11. * g.demo.w;
      sampleAt +=
        .061 * vec2f(sin(phase * 2. + p.y + cos(p.x - phase)), sin(p.x + .8 * cos(p.y + phase) - phase));
    }
    let repeatUV = 1. - abs(fract(sampleAt * .5) * 2. - 1.);
    uv = mix(uv, repeatUV, demoLevel);
  }
  var orbitColor = vec3f(0.);
  if (g.julia.x > 0.) {
    let angle = g.eye.w * g.fractal.z + g.orbitFrame.w;
    let point = (uv - .5) * vec2f(g.screen.x / g.screen.y, 1.) * 2.6 / g.julia.w;
    let location =
      g.orbitFrame.xy + mat2x2f(cos(angle), sin(angle), -sin(angle), cos(angle)) * point / g.orbitFrame.z;
    var z = location * (1. - g.orbitMap.x);
    let c = mix(g.julia.yz, location, g.orbitMap.x);
    var distanceToAxis = 2.;
    var iterations = 0.;
    for (var j = 0; j < 12 + 6 * i32(g.fractal.w) + i32(g.orbitTrap.x); j++) {
      let f = mix(z, abs(z), g.orbitMap.y) * vec2f(1., 1. - 2. * g.orbitMap.z);
      let square = vec2f(f.x * f.x - f.y * f.y, 2. * f.x * f.y);
      let cube = vec2f(square.x * f.x - square.y * f.y, square.y * f.x + square.x * f.y);
      z = mix(square, cube, g.orbitMap.w) + c;
      let trap = select(abs(z.y), abs(length(z) - g.orbitTrap.y), g.orbitTrap.y > 0.);
      distanceToAxis = min(distanceToAxis, trap);
      iterations += 1.;
      if (dot(z, z) > 64.) {
        iterations -= log2(log2(length(z)));
        break;
      }
    }
    let curl = iterations * .35 * g.orbitTrap.w + angle;
    let trap = exp(-g.orbitTrap.z * distanceToAxis);
    // Integrate contours that become narrower than a pixel. Filtering
    // also limits the change in refraction near the escape boundary.
    let resolution = 1. - smoothstep(.9, 4.8, fwidth(curl) * g.sampling.x);
    let palette = .5 + .5 * resolution * cos(curl + g.orbitGrade.x + vec3f(.2, 2.23, 4.27));
    orbitColor = palette * (.34 + .66 * trap) * trapLevel;
    // sampleHDR knows both the working resolution and the interleaved
    // Photo grid. A fixed inset here would move even untouched border pixels.
    let distortion = fractalLevel * lensLevel * (.016 + .084 * trap) * resolution;
    if (distortion > 0.) {
      uv = saturate(uv + distortion * vec2f(cos(curl), sin(curl)));
    }
  }
  var block = 0.;
  var tear = 0.;
  var loss = 0.;
  if (damageLevel > 0.) {
    let transport = select(g.eye.w * g.signal.x, g.packet.w, g.videoPass.x > 0.);
    let clock = floor(transport) + g.signal.y;
    let band = hash(floor(q.pos.y / g.bash.x) + clock * 3.1);
    block = noise(floor(q.pos.xy / (g.filterFx.z * 5. * g.bash.y)) + clock * 173.);
    if (g.syncFault.x > 0.) {
      // Continuous loss of horizontal sync, underneath hard digital cuts.
      let y = q.uv.y;
      let drift = transport + .017 * g.signal.y;
      let roll = sin(17. * y - 1.32 * drift) + .36 * sin(51. * y + .47 * drift);
      let hashNoise = hash(floor(q.pos.y) * 11. + clock) - .5;
      uv.x += damageLevel * g.syncFault.x * (.058 * roll + .007 * hashNoise);
    }
    tear = step(1. - damageLevel * .38, band) * g.damage.y;
    loss = step(1. - damageLevel * g.damage.w * .78, block);
    uv.x = fract(uv.x + damageLevel * ((hash(band) - .5) * tear + loss * (block - .5) * .5));
    uv.y = fract(uv.y + loss * (band - .5) * .38);
  }
  if (drawing) {
    uv = drawingCoordinates(uv);
  }
  if (g.style.x == CONSOLE) {
    uv = (floor(uv * raster()) + .5) / raster();
  }
  if (g.style.x == 7.) {
    let cells = g.screen.xy / max(1., g.screen.y / 420.);
    uv = (floor(uv * cells) + .5) / cells;
  }
  if (g.style.x == N64 || g.style.x == GUILD) {
    let lines = select(g.cartridge.w, g.realm.w, g.style.x == GUILD);
    let dims = lines * vec2f(g.screen.x / g.screen.y, 1.);
    if (g.style.x == N64) {
      uv.x += g.video.w * sin(uv.y * 47. + g.eye.w * 3.3) / dims.x;
    }
    uv = (floor(uv * dims) + .5) / dims;
  }
  var c = sampleHDR(uv);
  if (drawing && g.style.x == OILS) {
    c = wetPigment(uv, c);
  }
  if (g.style.x == N64) {
    let dx = vec2f(g.screen.y / (g.screen.x * g.cartridge.w), 0.);
    c = mix(c, (sampleHDR(uv - dx) + sampleHDR(uv + dx)) * .5, g.cartridge.z * .47);
  }
  if (g.post.x > 0.) {
    c = antialias(uv, c);
  }
  if (g.lens.y > 0. && g.style.x >= 2.) {
    let z = sampleZ(uv);
    let depth = 0.07 / (1. - z * 0.9995625);
    let close = g.closeFocus.x;
    let radius = focusRadius(depth, uv.y);
    if (radius * g.screen.y > .24) {
      var blur = vec3f(0.);
      var weights = 0.;
      let count = min(12. + 10. * g.post.w, 6. + radius * g.screen.y * 3.);
      let taps = i32(ceil(count));
      let blades = g.lensKit.y;
      let halfArc = PI / blades;
      for (var i = 0; i < taps; i++) {
        let a = f32(i) * 2.39996 + g.lensKit.z;
        let theta = (fract((a - g.lensKit.z) / (2. * halfArc) + .5) - .5) * 2. * halfArc;
        let polygon = mix(cos(halfArc) / cos(theta), 1., g.iris.x);
        let offset = vec2f(cos(a) * g.screen.y / g.screen.x * g.iris.y, sin(a) / sqrt(g.iris.y));
        let loc = uv + radius * polygon * sqrt(f32(i) / count) * offset;
        let b = sampleHDR(loc);
        let aperture = polygon * sqrt(f32(i) / count) * vec2f(cos(a), sin(a));
        let clipPupil = aperture + (uv - .5) * close * g.closeFocus.z * 1.36;
        let visible = 1. - smoothstep(1., 1.14, dot(clipPupil, clipPupil));
        let weight =
          visible
            * sat(count - f32(i))
            * (1. + min(luma(b), 5.) * g.filterFx.w)
            * (.03 + .97 * smoothstep(-.005, .0001, sampleZ(loc) - z));
        weights += weight;
        blur += weight * b;
      }
      c = mix(c, blur / max(.000001, weights), smoothstep(0.24, 1.65, radius * g.screen.y));
    }
  }
  if (g.transition.x == 4. && g.transition.w > .05) {
    let radius = g.transition.w / g.screen.xy;
    var soft = vec3f(0.);
    for (var j = 0.; j < 12.; j += 1.) {
      let a = j * 2.39996;
      soft += sampleHDR(uv + radius * sqrt((j + .5) / 12.) * vec2f(cos(a), sin(a)));
    }
    c = mix(c, soft / 12., smoothstep(.05, 1.6, g.transition.w));
  }
  if (g.lensTrim.w > 0.) {
    let exposed = textureSampleLevel(trailHistory, linear, uv, 0.).rgb;
    let tint = .72 + .28 * cos(g.trail.y + vec3f(0., -2.094, 2.094));
    let glowColor = mix(exposed, vec3f(luma(exposed)) * tint, g.trail.z);
    let difference = sat((luma(exposed) - luma(c)) / max(.025, luma(exposed)));
    c = mix(c, max(c, glowColor * g.trail.x), difference * g.expose.z);
  }
  var ao = 0.;
  if (g.post.y > 0.) {
    let z = sampleZ(uv);
    // The sky keeps the farthest depth and takes no shadow. From forty meters on
    // its depth is so close to a tree's that it was darkened all around the tree.
    for (var i = 0; i < 8 && z < 1. && g.cinemaSurface.w < 1.; i++) {
      let a = f32(i) * 2.4;
      let dz = z - sampleZ(uv + vec2f(cos(a), sin(a)) * 0.002 * (f32(i) + 1.));
      ao += smoothstep(0.000007, 0.0002, dz) * (1. - smoothstep(0.0003, 0.0014, dz));
    }
    // The sheet and bed depth can shade the transmitted light.
    // poolFS already lights the reflection and opaque plunge foam.
    let tag = textureLoad(hdr, passPixel(uv), 0).a;
    // Among redwoods (121) none is drawn: soft leaf edges keep the depth of what
    // lies behind them, and would turn into dark dots. The sky and far land between
    // the leaves get none either, for it would lie over the fog before them: it
    // fades out between 20 m (.9969) and 45 m (.9989) from the eye.
    let grove = select(smoothstep(.9969, .9989, z), 1., tag == 121.);
    let foam = select(0., 4. * (tag - 1.), tag > 1. && tag <= 1.25);
    let cover = max(foam, select(0., grove, g.redwoods.x > 0.));
    var shaded = c * (1. - ao * .055);
    if (g.cinemaSurface.w > 0. && z < 1. && cover < 1.) {
      shaded = mix(shaded, contactLight(passPixel(uv), z, c), g.cinemaSurface.w);
    }
    if (g.cinemaSurface.w > 0.) {
      c = mix(shaded, c, cover);
    } else {
      c *= 1. - ao * .055 * (1. - cover);
    }
  }
  if (g.prismSource.w > 0.) {
    c = mistPrism(c, uv);
  }
  if (g.optics.y + g.emulsion.z + g.beams.x + g.bounce.z + g.optics.z + g.cinemaSurface.y > 0.) {
    // Light shafts and haze still need their own reconstruction filter.
    var b = vec4f(0.);
    if (g.beams.x + g.bounce.z + g.optics.z > 0.) {
      for (var j = -1; j <= 1; j++) {
        for (var i = -1; i <= 1; i++) {
          b +=
            textureSampleLevel(
              glow,
              linear,
              passUV(clamp(uv + vec2f(f32(i), f32(j)) * 0.003, vec2f(0.008), vec2f(0.992))),
              0.,
            ) / 9.;
        }
      }
    } else {
      let edge = .5 / vec2f(textureDimensions(glow));
      b = textureSampleLevel(glow, linear, clamp(passUV(uv), edge, 1. - edge), 0.);
    }
    if (g.optics.y + g.emulsion.z + g.beams.x + g.bounce.z + g.cinemaSurface.y > 0.) {
      c += b.rgb;
    }
    c += lightColor() * b.a * g.optics.z * .35;
  }
  if (g.flare.x + g.lensLight.x > 0.) {
    c += cameraFlare(uv);
  }
  if (g.dive.x > 0.) {
    if (wetLine > -.008) {
      c = divePath(c, uv, wetLine);
    }
    c += film.z * vec3f(.91, .985, 1.);
  }
  if (damageLevel > 0.) {
    if (g.damage.z > 0.) {
      let shift = vec2f(g.damage.z * damageLevel * (.3 + tear) / g.screen.x, 0.);
      c = mix(c, vec3f(sampleHDR(uv + shift).r, c.g, sampleHDR(uv - shift).b), damageLevel);
    }
    if (g.syncFault.y > 0.) {
      let slip = vec2f((.003 + g.syncFault.y * .028) * g.bash.y, 0.);
      let trail = .68 * sampleHDR(uv - slip) + .32 * sampleHDR(uv - 2.23 * slip);
      c = mix(c, trail, .66 * damageLevel * g.syncFault.y);
    }
    c = mix(c, abs(c.brg - vec3f(block, .15, .3)), loss * damageLevel);
  }
  if (g.soap.y + g.plasma.y + g.desktop.x + g.saver.y > 0.) {
    let tag = textureLoad(hdr, passPixel(uv), 0).a;
    let actor = tag == 61. || tag == 62. || (tag >= 44. && tag <= 47.);
    let p = (uv - .5) * vec2f(g.screen.x / g.screen.y, 1.);
    let t = g.eye.w * g.enamel.w;
    var desktop = c * (1. - .91 * g.desktop.x);
    if (g.plasma.y > 0.) {
      desktop = plasmaField(desktop, p, uv, t);
    }
    if (g.soap.y > 0.) {
      desktop = soapFilm(desktop, p, uv, t);
    }
    if (g.saver.y > 0.) {
      desktop = patrolLight(desktop, uv, t);
    }
    c = select(desktop, c, actor);
  }
  if (optics.z > 0.) {
    c *= exp2(-optics.z);
  }
  c *= g.filterGlass.rgb;
  c *= g.film.y / 100. * exp2(g.sun.w);
  c = max(vec3f(0.), mix(vec3f(luma(c)), c, g.optics.x));
  // Recover dark texture lost to the fixed black subtraction, then
  // reserve highlight headroom. Leave authored curves and HDR peaks alone.
  let finish = g.cinemaSurface.w * (1. - g.printCurve.x);
  if (finish > 0.) {
    let peak = max(c.r, max(c.g, c.b));
    let toe = 1. - smoothstep(.0, .105, peak);
    c += min(c * .66, vec3f(.009)) * toe * finish;
    if (g.flags.z == 0. && peak > .56) {
      let over = peak - .56;
      let shoulder = .56 + over / (1. + .19 * over);
      c *= mix(1., shoulder / peak, finish);
    }
  }
  c = max(vec3f(0.), c - .012 * (1. - g.printCurve.x));
  if (g.darkGrade.w + g.midGrade.w + g.brightGrade.w > 0.) {
    let y = luma(c);
    let shadows = 1. - smoothstep(.01, .19, y);
    let highlights = smoothstep(.23, .95, y);
    c =
      shadows * gradeTarget(c, g.darkGrade)
        + (1. - shadows - highlights) * gradeTarget(c, g.midGrade)
        + highlights * gradeTarget(c, g.brightGrade);
  }
  // The styles work on encoded display colours. lightRange holds the difference
  // between two encoded highlights so it can be added back without applying the
  // transfer curve twice.
  let paper = developPrint(c, select(1., g.flags.w, g.flags.z > 0.), g.printCurve, g.printColor);
  c = paper.base;

  if (g.style.x == 1.) {
    // Ink and pigment at a fixed page size. Integrate the hatch strokes
    // over a pixel to suppress shimmer as the plate moves through the lens.
    let page = uv * g.screen.xy * (1080. / g.screen.y);
    let fibers = noise(page * vec2f(.19, 1.86));
    let stain = fbm(page * .022);
    let y = sat(luma(c));
    let cut = page / g.folio.w + stain * .44;
    let aa = clamp(1080. / (g.screen.y * g.folio.w), .035, .48);
    let stroke = abs(fract(vec2f(cut.x + .74 * cut.y, cut.y - .78 * cut.x)) - .5);
    let hatch = 1. - smoothstep(vec2f(.075) - aa * .5, vec2f(.075) + aa * .5, stroke);
    let ink = sat(g.folio.x * (2.46 * length(vec2f(dpdx(y), dpdy(y))) + .32 * abs(fibers - .5)));
    let lines = sat(g.folio.z * (hatch.x * sat(.98 - 1.7 * y) + hatch.y * sat(.66 - 1.74 * y)));
    let leaf = vec3f(1., .62, .083) * (.87 + .31 * fibers) + .22 * smoothstep(.58, .86, stain);
    let vellum = vec3f(1., .876, .64) * (1. + g.vellum.x * (.23 * (stain - .5) + .17 * (fibers - .5)));
    let black = vec3f(.095, .054, .073);
    let azurite = vec3f(.073, .25, .39);
    let verdigris = vec3f(.21, .49, .4);
    let clay = vec3f(.72, .19, .093);
    let chroma = c.r - c.b + .15 * (stain - .5);
    var mineral = mix(azurite, verdigris, smoothstep(-.13, .03, c.g - c.b));
    mineral = mix(mineral, clay, smoothstep(.015, .18, chroma));
    let axis = vec3f(.57735027);
    mineral =
      mineral * cos(g.vellum.w)
        + cross(axis, mineral) * sin(g.vellum.w)
        + axis * dot(axis, mineral) * (1. - cos(g.vellum.w));
    // Contours follow the relief, never the frame. Reserve leaf for fine
    // lit edges of middle-tone objects. White spray keeps its local hue.
    let depth = log(max(.00042, 1. - sampleZ(uv) * .99956));
    let etched = smoothstep(.015, .32, fwidth(depth)) * g.vellum.z;
    let wash = mix(mix(black, mineral, smoothstep(.0, .46, y)), vellum, smoothstep(.38, .94, y));
    let preserve = smoothstep(.58, .96, y);
    let pigment = mix(wash, vec3f(y), .22 + .56 * preserve);
    c = mix(c, pigment, g.folio.y * .79);
    c = mix(c, black, sat(.58 * ink + .58 * lines + .44 * etched) * (1. - .62 * preserve));
    let gild =
      smoothstep(.24, .64, y) * (1. - preserve) * sat(.65 * ink + .41 * etched) * smoothstep(.34, .72, stain);
    c = mix(c, leaf, sat(g.vellum.y * gild));
  } else if (g.style.x == 2.) {
    c = mix(vec3f(0.042, 0.066, 0.083), vec3f(1., 0.937, 0.822), c);
  } else if (g.style.x == FANTASY) {
    let y = luma(c);
    let amber = smoothstep(.34, .88, y);
    let sepia = mix(vec3f(.59, .76, .83), vec3f(1.15, .98, .72), amber);
    c = mix(c, sepia * y, .54);
    c = (c - .37) * 1.14 + .35 + vec3f(.017, .028, .034);
  } else if (g.style.x >= 3.) {
    let graded = c * (1.06 - 0.025 * c) - 0.017;
    c = mix(c, graded, 0.75);
  }

  if (g.demo.x == 3. && demoLevel > 0.) {
    for (var i = 0.; i < 6.; i += 1.) {
      let y = .5 + .39 * sin(phase * 1.8 + i * 1.6 + .62 * sin(uv.x * 5. * g.demo.w + phase + i));
      let k = sat(1. - abs(y - uv.y) * 22. / g.demo.w);
      if (k == 0.) {
        continue;
      }
      let hue = .54 + .46 * cos(i * 2. + phase + vec3f(0., 2., 4.));
      c = mix(c, hue * (.33 + .98 * k) + pow(k, 8.) * .82, k * demoLevel);
    }
  }
  if (fractalLevel > 0.) {
    c = mix(c, orbitColor * (.28 + 1.35 * luma(c)) + c * g.orbitGrade.z, fractalLevel);
  }
  c = printFilm(c, q.pos.xy);
  if (g.style.x == GUILD) {
    let y = max(.018, luma(c));
    c = mix(vec3f(y), c, 1.28) * ((round(y * g.guild.y) + .12) / g.guild.y) / y;
    c *= mix(vec3f(1.), vec3f(1.21, 1.03, .77), g.realm.x * smoothstep(.12, .72, y));
  }
  if (g.style.x == CONSOLE || g.style.x == N64) {
    let grid = select(raster(), g.cartridge.w * vec2f(g.screen.x / g.screen.y, 1.), g.style.x == N64);
    let p = vec2u(floor(uv * grid)) % 4u;
    let pattern = array<f32, 16>(-4., 0., -3., 1., 2., -2., 3., -1., -3., 1., -4., 0., 3., -1., 2., -2.);
    let offset = (pattern[p.y * 4u + p.x] + .5) * select(g.signal.z, g.video.y, g.style.x == N64) / 8.;
    let scale = select(31., exp2(round(g.video.z)) - 1., g.style.x == N64);
    c = round(c * scale + offset) / scale;
  }
  if (g.style.x == 8.) {
    let px = g.outline.x * vec2f(max(1., g.screen.y / 840.)) / g.screen.xy;
    let xstep = vec2f(px.x, 0.);
    let ystep = vec2f(0., px.y);
    let zd = vec2f(sampleZ(uv + xstep) - sampleZ(uv - xstep), sampleZ(uv + ystep) - sampleZ(uv - ystep));
    let y = max(.006, luma(c));
    let edges = smoothstep(g.outline.y, g.outline.y + .36, length(zd) / max(.001, 1. - sampleZ(uv)));
    let detail = smoothstep(.058, .39, length(vec2f(dpdx(y), dpdy(y)))) * g.outline.z;
    let tone = max(.0, floor(y * g.paint.z + .45 + g.paper.w) / g.paint.z);
    let ink = g.press.x * (.63 + .37 * cos(g.outline.w + vec3f(0., -2.094, 2.094)));
    let r = vec2f(cos(g.press.z), sin(g.press.z));
    let xy = mat2x2f(r, vec2f(-r.y, r.x)) * q.pos.xy * (1080. / max(720., g.screen.y));
    let pen = 2. * PI * xy / g.press.w;
    let hatch = smoothstep(.42, .82, sin(pen.x)) * (1. - smoothstep(.06, .44, y));
    let crossed = smoothstep(.42, .82, sin(pen.y)) * (1. - smoothstep(.05, .27, y)) * g.dots.x;
    let radius = .48 * sqrt(sat(.95 - y));
    let dots = 1. - smoothstep(radius - .065, radius + .065, length(fract(xy / g.dots.z) - .5));
    let reserve = 1. - g.paper.y * smoothstep(.67, 1., y);
    var pigment = max(vec3f(.01), mix(vec3f(y), c, g.press.y)) * (tone + .045) / y;
    if (g.dots.w > 0.) {
      let dx = vec2f(g.dots.w / g.screen.x, 0.);
      let plate = vec3f(luma(sampleHDR(uv)), luma(sampleHDR(uv + dx)), luma(sampleHDR(uv - dx)));
      pigment += plateShift(plate, g.film.y / 100. * exp2(g.sun.w));
    }
    let tooth = noise(q.pos.xy * .53);
    pigment *= 1. + g.paper.x * (vec3f(.05, -.01, -.13) + (tooth - .5) * .52);
    let black = g.paper.z * (1. - smoothstep(.1, .34, y));
    c =
      mix(
        pigment,
        ink,
        sat(
          g.paint.x * (edges + detail) + reserve * (black
            + g.dots.y * dots
            + .72 * g.paint.y * (hatch + crossed)),
        ),
      );
  }
  if (g.timeLens.z > 0.) {
    let border = abs(lensDistance(q.uv) - 1.) * g.screen.y * g.timeLens.z;
    c += vec3f(.62, .9, 1.) * g.lensTrim.y * exp(-border * .59);
  }
  if (drawing) {
    c = studioFinish(c, uv, q.pos.xy);
  }
  var result = satColor(c) + select(paper.specular, vec3f(0.), drawing && g.style.x == 12.);
  // Destructive video operations work on display codes after the
  // sensor response. Preserve HDR values outside the wet signal.
  if (damageLevel > 0. && (g.bash.z < 8. || g.bash.w > 0.)) {
    let levels = exp2(g.bash.z) - 1.;
    let codes = round(satColor(result) * levels) / levels;
    let negative = vec3u(round(codes * 255.)) ^ vec3u(u32(g.bash.w));
    result = mix(result, vec3f(negative) / 255., damageLevel);
  }
  if (g.lens.z > 0. && abs(q.uv.y - .5) > .394) {
    result = vec3f(0.);
  }
  if (g.transition.x == 1.) {
    let shift = u32(round(fade * g.passage.w));
    let bytes = vec3u(round(satColor(result) * 255.));
    let crushed = vec3f((bytes >> vec3u(shift)) << vec3u(shift)) / 255.;
    result = mix(result, crushed, fade) * g.transition.y;
  } else if (g.transition.x == 2.) {
    let carrier = cos(phaseAngle + vec3f(0., 2.0944, -2.0944));
    result *= g.transition.y * (1. + g.passage.w * fade * carrier);
  } else if (g.transition.x == 3.) {
    result = mix(result, vec3f(1.), g.passage.y * (1. - g.transition.z) * (1. - g.transition.z));
  }
  if (g.transition.x == 2. && g.flags.z > 0.) {
    result = clamp(result, vec3f(0.), outputSRGB(vec3f(g.flags.w)));
  }
  // When another pass follows, alpha transports the original water reveal weight
  // through video-rack.wgsl. The display pass reads it at the output pixel even when a
  // glitch has moved the RGB sample elsewhere.
  if (g.videoPass.x + g.videoPass.y > 0. || (g.filterFx.x > 0. && g.filterFx.y > 0.)) {
    return vec4f(result, blend.weight);
  }
  return composite(result, blend);
}

// Un-tonemapped highlight retention. Tint and gain are applied on display,
// outside the feedback path, to avoid accumulating energy while paused.
@fragment
fn shutterFS(q: Quad) -> @location(0) vec4f {
  let src = sampleHDR(q.uv);
  let prev = textureSampleLevel(destination, linear, q.uv, 0.).rgb;
  let y = luma(prev);
  let trail = prev * g.expose.y * smoothstep(g.expose.w * .5, g.expose.w + .001, y);
  return vec4f(max(src, trail), 1.);
}
