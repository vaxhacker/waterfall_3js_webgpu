// Instanced liquid lenses over the finished waterfall and pool.
// Center + equatorial radius, polar radius + dye + phase + volume radius,
// optional partner + blend length.
struct Globule {
  ball: vec4f,
  form: vec4f,
  link: vec4f, // neighbour, blend length, impulse age, reserved
  strike: vec4f, // outward normal at impact, strength
}

struct Suspension {
  liquid: vec4f, // index, mirror, absorption, inherited material
  hue: vec4f, // hue, spread, amount, emission
  finish: vec4f, // roughness, ripple, light, image distance
  film: vec4f, // dispersion, strength, thickness, quality
  counts: vec4f,
  profile: vec4f,
  rotation: vec4f,
  mesh: vec4f,
  glints: vec4f, // speed of the shimmer, hanging drops, first row that is a drop
  probe: vec4f,
  shape: vec4f, // spike length, points per row, exposed arc, outside scale
  drops: array<Globule, 224>,
  necks: array<Neck, 32>,
}

// What a drop hangs by. The place on the wet surface and the width there, then
// the neck at both ends, how fast it narrows and whose surface it is, then two
// small drops within it.
struct Neck {
  place: vec4f,
  line: vec4f,
  beads: vec4f,
}

@group(1) @binding(0) var imageBehind: texture_2d<f32>;
@group(1) @binding(1) var<uniform> groupLens: Suspension;
@group(1) @binding(2) var localWorld: texture_cube<f32>;

struct OrbWindow {
  @builtin(position) clip: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) index: u32,
  @location(2) point: vec3f,
  @location(3) slope: vec3f,
}

struct OrbPixel {
  @location(0) color: vec4f,
  @builtin(frag_depth) depth: f32,
  @location(1) dry: vec4f,
  @location(2) wet: vec4f,
  @location(3) matte: vec4f,
}

fn orbScale(d: Globule) -> vec3f {
  return vec3f(d.ball.w, d.form.x, d.ball.w);
}

fn orbBound(d: Globule) -> f32 {
  return max(d.ball.w, d.form.x);
}

fn orbFlip() -> vec3f {
  return vec3f(1., 1. - 2. * g.detail.z, 1.);
}

fn partner(d: Globule) -> Globule {
  return groupLens.drops[u32(max(0., d.link.x - 1.))];
}

// The first N forms use a mesh. A half-turn shifts the closing section
// by exactly half its sample count. Evaluate that column at u=0 to share
// bit-identical positions and normals with the opening edge.
fn ribbonRotate(point: vec3f) -> vec3f {
  let a = groupLens.rotation;
  let d = point.y * a.y + point.z * a.x;
  return vec3f(point.x * a.z + d * a.w, point.y * a.x - point.z * a.y, d * a.z - point.x * a.w);
}

// Spike height and its derivatives in the two sweep angles, shared by
// the primary mesh and the reflected ray. The inward side stays smooth.
fn orbSpike(u: f32, offset: vec2f) -> vec3f {
  if (offset.x <= 0. || groupLens.shape.x <= 0.) {
    return vec3f(0.);
  }
  let v = atan2(offset.y, offset.x);
  let pitch = .5 * groupLens.shape.y;
  let a = vec2f(pitch * u + select(0., .5 * PI, abs(v) > PI / 6.), 3. * v);
  let h = sin(a);
  let r = length(h);
  let left = max(0., 1. - r);
  let slope = -2. * groupLens.shape.x * left / max(.00001, r);
  return vec3f(groupLens.shape.x * left * left, slope * h * cos(a) * vec2f(pitch, 3.));
}

// Implicit ellipse normal including the twist and the sides of a spike.
fn orbGradient(radial: vec3f, radius: f32, offset: vec2f, xy: vec2f, c: f32, s: f32, spike: vec3f) -> vec3f {
  let widths = groupLens.profile.xy;
  let gxy = xy / (widths * widths);
  let norm = sqrt(max(0., dot(gxy, xy)));
  let slope = spike.z * norm / max(1e-12, dot(offset, offset));
  let across = gxy.x * c - gxy.y * s + slope * offset.y;
  let up = gxy.x * s + gxy.y * c - slope * offset.x;
  let tangent = groupLens.counts.w * (gxy.x * xy.y - gxy.y * xy.x) - spike.y * norm;
  return
    radial * across + vec3f(0., up, 0.) + vec3f(-radial.z, 0., radial.x) * (tangent / max(.00001, radius));
}

fn ribbonVertex(id: u32, index: u32, d: Globule) -> OrbWindow {
  let loc = id % 6u;
  let steps = u32(groupLens.mesh.x);
  let sides = u32(groupLens.mesh.y);
  let col = (id / 6u) / sides + select(0u, 1u, loc == 1u || loc == 4u || loc == 5u);
  let row = (id / 6u) % sides + select(0u, 1u, loc == 2u || loc == 3u || loc == 5u);
  let twist = groupLens.counts.w;
  let shift = select(0u, sides / 2u, col == steps && (u32(abs(twist) * 2.) & 1u) != 0u);
  let u = f32(col % steps) * (2. * PI) / f32(steps);
  let v = f32((row + shift) % sides) * (2. * PI) / f32(sides);
  let widths = groupLens.profile.xy;
  var xy = widths * vec2f(cos(v), sin(v));
  let alpha = groupLens.profile.z + twist * u;
  let c = cos(alpha);
  let s = sin(alpha);
  let radial = vec3f(cos(u), 0., sin(u));
  var offset = vec2f(xy.x * c - xy.y * s, xy.x * s + xy.y * c);
  var spike = vec3f(0.);
  if (groupLens.shape.x > 0. || groupLens.profile.w < widths.x) {
    // Use physical angles for the pointed surface. A full turn is
    // periodic even on an odd half twist. Close spindle caps on the axis.
    let arc = groupLens.shape.z;
    let sampleRow = select(row % sides, row, groupLens.profile.w < widths.x);
    let angle = clamp((2. * f32(sampleRow) / f32(sides) - 1.) * PI, -arc, arc);
    let ray2 = vec2f(cos(angle), sin(angle));
    spike = orbSpike(u, ray2);
    let local = vec2f(dot(ray2, vec2f(c, s)), dot(ray2, vec2f(-s, c)));
    let size = (1. + spike.x) / length(local / widths);
    xy = local * size;
    offset = ray2 * size;
    if (abs(angle) >= arc && groupLens.profile.w < widths.x) {
      offset.x = -groupLens.profile.w;
    }
    // At the cusp use the slope on this triangle's side of the point.
    if (spike.x > 0. && spike.x > .9999 * groupLens.shape.x) {
      let du = select(.0001, -.0001, loc == 1u || loc == 4u || loc == 5u);
      let dv = select(.0001, -.0001, loc == 2u || loc == 3u || loc == 5u);
      spike = orbSpike(u + du, vec2f(cos(angle + dv), sin(angle + dv)));
    }
  }
  let radius = groupLens.profile.w + offset.x;
  let gradient = orbGradient(radial, radius, offset, xy, c, s, spike);
  let normal = normalize(ribbonRotate(gradient) / orbScale(d));
  let p = d.ball.xyz + orbScale(d) * ribbonRotate(radial * radius + vec3f(0., offset.y, 0.));
  return OrbWindow(g.vp * vec4f(scenePoint(p), 1.), vec2f(0.), index, p, normal);
}

@vertex
fn sphereVS(@builtin(vertex_index) id: u32, @builtin(instance_index) index: u32) -> OrbWindow {
  let d = groupLens.drops[index];
  if (index < u32(groupLens.counts.z)) {
    return ribbonVertex(id, index, d);
  }
  let empty = OrbWindow(vec4f(-2., -2., 0., 1.), vec2f(0.), index, vec3f(0.), vec3f(0.));
  if (d.link.x < 0.) {
    return empty;
  }
  var c = d.ball.xyz;
  var r = orbBound(d);
  if (d.link.x > 0.) {
    let b = partner(d);
    let offset = b.ball.xyz - c;
    let lengthAB = max(1e-6, length(offset));
    let bound = max(max(r, orbBound(b)), .5 * (lengthAB + r + orbBound(b)));
    c += offset * sat((bound - r) / lengthAB);
    r = bound + .55 * d.link.y;
  }
  // Bound the full 3-D cluster in homogeneous clip space. Intersecting
  // the near plane promotes only that cluster to a full-screen quad.
  let q = g.vp * vec4f(scenePoint(c), 1.);
  if (q.w + r <= .07) {
    return empty;
  }
  var lo = vec2f(-1.);
  var hi = vec2f(1.);
  if (q.w > r + .07) {
    let range =
      r * vec2f(
        length(vec3f(g.vp[0].x, g.vp[1].x, g.vp[2].x)),
        length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)),
      );
    let left = q.xy - range;
    let right = q.xy + range;
    lo = max(lo, min(left / (q.w + r), left / (q.w - r)));
    hi = min(hi, max(right / (q.w + r), right / (q.w - r)));
    if (any(lo >= hi)) {
      return empty;
    }
  }
  let unit =
    vec2f(select(0., 1., id == 1u || id == 4u || id == 5u), select(0., 1., id == 2u || id == 3u || id == 5u));
  let ndc = mix(lo, hi, unit);
  return OrbWindow(vec4f(ndc, 0., 1.), ndc * vec2f(.5, -.5) + .5, index, vec3f(0.), vec3f(0.));
}

// Solve both intersections in the local metric. Projection to the line's
// closest point avoids cancellation for millimetre beads far from the eye.
fn sphereChord(origin: vec3f, dir: vec3f, center: vec3f, axes: vec3f) -> vec2f {
  let u = (origin - center) / axes;
  let v = dir / axes;
  let a = dot(v, v);
  let midpoint = -dot(u, v) / a;
  let closest = u + v * midpoint;
  let residual = 1. - dot(closest, closest);
  if (residual <= 0.) {
    return vec2f(1e6, -1e6);
  }
  let halfChord = sqrt(residual / a);
  return vec2f(midpoint - halfChord, midpoint + halfChord);
}

fn ellipsoidNormal(p: vec3f, d: Globule) -> vec3f {
  let scale = orbScale(d);
  return normalize((p - d.ball.xyz) / (scale * scale));
}

fn orbDistance(p: vec3f, d: Globule) -> f32 {
  return (length((p - d.ball.xyz) / orbScale(d)) - 1.) * min(d.form.x, d.ball.w);
}

// A bounded polynomial smooth minimum makes the neck differentiable.
// Distance and gradient use the same blend, including unequal radii.
fn fused(p: vec3f, a: Globule, b: Globule) -> vec2f {
  let sa = orbDistance(p, a);
  let sb = orbDistance(p, b);
  let k = max(.00001, a.link.y);
  let weight = sat(.5 + .5 * (sa - sb) / k);
  return vec2f(mix(sa, sb, weight) - k * weight * (1. - weight), weight);
}

fn pairGradient(p: vec3f, a: Globule) -> vec3f {
  let scale = orbScale(a);
  let delta = (p - a.ball.xyz) / scale;
  return delta / max(length(delta), .000001) / scale * min(a.form.x, a.ball.w);
}

// Restrict tracing to a joined pair. All isolated lenses use just the
// analytic entry and exit. The bracket limits work even on grazing rays.
fn pairFirst(origin: vec3f, dir: vec3f, a: Globule, b: Globule, lower: f32) -> f32 {
  let ae = orbScale(a) * (1. + .251 * a.link.y / min(a.ball.w, a.form.x));
  let be = orbScale(b) * (1. + .251 * a.link.y / min(b.ball.w, b.form.x));
  let ta = sphereChord(origin, dir, a.ball.xyz, ae);
  let tb = sphereChord(origin, dir, b.ball.xyz, be);
  let stop = max(ta.y, tb.y);
  var t = max(lower, min(ta.x, tb.x));
  if (t > stop) {
    return -1.;
  }
  let tolerance = max(.000015, .00033 * min(a.form.w, b.form.w));
  let limit = select(26u, 44u, groupLens.film.w >= 2.);
  for (var i = 0u; i < limit; i++) {
    let d = fused(origin + dir * t, a, b).x;
    if (d < tolerance) {
      return t;
    }
    t += d;
    if (t > stop) {
      break;
    }
  }
  let ta0 = sphereChord(origin, dir, a.ball.xyz, orbScale(a)).x;
  let tb0 = sphereChord(origin, dir, b.ball.xyz, orbScale(b)).x;
  let t0 = min(ta0, tb0);
  if (t0 >= lower && t0 < 1e5) {
    return t0;
  }
  return -1.;
}

// The reflected ray can cross many sky texels in one pixel, especially on
// a small bead. Measure angles in direction space, across the longitude seam.
fn orbCone(dir: vec3f) -> f32 {
  let dx = dpdx(dir);
  let dy = dpdy(dir);
  return min(.35, g.sampling.x * sqrt(.5 * (dot(dx, dx) + dot(dy, dy))));
}

fn orbSky(dir: vec3f, rough: f32, cone: f32) -> vec3f {
  let texels = cone * f32(textureDimensions(radianceMap).y) / PI;
  return environment(dir, max(rough, log2(max(1., texels)) / 7.));
}

// Limit each axis separately. Adjacent rays can leave through different
// interfaces at a critical angle; never average across the whole scene.
fn orbAxis(step: vec2f) -> vec2f {
  let span = max(.001, length(step));
  return step * (.25 * clamp(span - 1., 0., 5.) / span);
}

fn orbTap(uv: vec2f, halfTexel: vec2f) -> vec3f {
  return textureSampleLevel(imageBehind, linear, clamp(uv, halfTexel, 1. - halfTexel), 0.).rgb;
}

// The back buffer has no mip chain. Integrate a locally minified image
// with four bilinear samples aligned to the projected refraction footprint.
fn orbView(p: vec3f, dir: vec3f, rough: f32) -> vec3f {
  let cone = orbCone(dir);
  let skyColor = orbSky(dir, rough, cone);
  if (g.detail.z > 0.) {
    // A below-water view through glass cannot read the main camera's
    // unfinished image. Its exit ray sees the same world, even off screen.
    if (groupLens.probe.w <= 0.) {
      return skyColor;
    }
    let light = reflectedScene(localWorld, p - groupLens.probe.xyz, dir, rough, cone);
    return mix(skyColor, light, groupLens.probe.w);
  }
  let pr = g.vp * vec4f(p + dir * groupLens.finish.w, 1.);
  let uv = pr.xy / max(.07, pr.w) * vec2f(.5, -.5) + .5;
  let size = vec2f(textureDimensions(imageBehind));
  let dx = orbAxis(dpdx(uv) * size * g.sampling.x) / size;
  let dy = orbAxis(dpdy(uv) * size * g.sampling.x) / size;
  let edge = min(uv, 1. - uv);
  let weight = smoothstep(0., .068, min(edge.x, edge.y));
  if (pr.w <= .07 || weight == 0.) {
    return skyColor;
  }
  let halfTexel = .5 / size;
  if (groupLens.film.w < 2. || (all(dx == vec2f(0.)) && all(dy == vec2f(0.)))) {
    return mix(skyColor, orbTap(uv, halfTexel), weight);
  }
  let sample =
    .25 * (orbTap(uv + dx + dy, halfTexel)
      + orbTap(uv - dx - dy, halfTexel)
      + orbTap(uv + dx - dy, halfTexel)
      + orbTap(uv - dx + dy, halfTexel));
  return mix(skyColor, sample, weight);
}

// Trace the refracted ray through an ellipsoid. TIR at the far boundary
// redirects the ray for one internal bounce before the environment fallback.
struct OrbExit {
  origin: vec3f,
  direction: vec3f,
  path: f32,
  gain: f32,
}

fn orbRay(p: vec3f, dir: vec3f, n: vec3f, eta: f32, a: Globule, ribbon: bool) -> OrbExit {
  let inner = refract(dir, n, 1. / eta);
  if (ribbon) {
    let thickness = 2. * groupLens.profile.y * groupLens.shape.w * a.form.w / max(.12, abs(dot(inner, n)));
    return OrbExit(p + inner * thickness, normalize(mix(dir, inner, .52)), thickness, 1.);
  }
  let b = partner(a);
  var lengthA = sphereChord(p, inner, a.ball.xyz, orbScale(a)).y;
  var lengthB = -1.;
  if (a.link.x > 0.) {
    let interval = sphereChord(p, inner, b.ball.xyz, orbScale(b));
    if (lengthA < 0. || interval.x <= lengthA + a.link.y * .5) {
      lengthB = interval.y;
    }
  }
  var lens = a;
  if (lengthB > lengthA) {
    lens = b;
  }
  var path = max(lengthA, lengthB);
  // A ray on the bridge alone can miss both undeformed surfaces.
  if (path <= 0.) {
    path = max(.00001, a.link.y * .5);
  }
  var exit = p + inner * path;
  var outward = ellipsoidNormal(exit, lens);
  if (a.link.x > 0.) {
    let v = fused(exit, a, b);
    let blended = mix(pairGradient(exit, a), pairGradient(exit, b), v.y);
    if (dot(blended, inner) > .22) {
      exit -= inner * clamp(v.x / dot(blended, inner), -.49 * a.link.y, .49 * a.link.y);
      outward = normalize(blended);
    }
  }
  var outgoing = refract(inner, -outward, eta);
  var weight = 1.;
  if (dot(outgoing, outgoing) < .1) {
    let bounce = reflect(inner, outward);
    let hop = max(.00001, sphereChord(exit, bounce, lens.ball.xyz, orbScale(lens)).y);
    path += hop;
    exit += bounce * hop;
    outward = ellipsoidNormal(exit, lens);
    outgoing = refract(bounce, -outward, eta);
    if (dot(outgoing, outgoing) < .1) {
      outgoing = reflect(dir, n);
      weight = .38;
    }
  }
  return OrbExit(exit, outgoing, path, weight);
}

// Keep derivative-based filtering outside the shape-dependent branch.
fn orbTransmit(p: vec3f, dir: vec3f, n: vec3f, eta: f32, a: Globule, coat: vec3f, ribbon: bool) -> vec3f {
  let hit = orbRay(p, dir, n, eta, a, ribbon);
  let clarity = exp(-groupLens.liquid.z * hit.path * (1.04 - coat));
  let background = orbView(hit.origin, hit.direction, groupLens.finish.x);
  return hit.gain * mix(.088 * coat, background, clarity);
}

// Follow one more ray analytically. The terminating material only reads
// the existing, form-free surroundings cube. Neither the live color target
// nor a previous frame can leak into a reflection.
struct ReturnHit {
  t: f32,
  index: u32,
  n: vec3f,
  coverage: f32,
}

fn ribbonLocal(v: vec3f) -> vec3f {
  let a = groupLens.rotation;
  let d = v.x * a.w + v.z * a.z;
  return vec3f(v.x * a.z - v.z * a.w, v.y * a.x + d * a.y, d * a.x - v.y * a.y);
}

// Local gradient and signed distance shared by reflections and wet joins.
// The radial bound stays outside this function to skip empty ray steps.
fn ribbonSurface(q: vec3f, r: f32, offset: vec2f) -> vec4f {
  let widths = groupLens.profile.xy;
  let u = atan2(q.z, q.x);
  let angle = groupLens.profile.z + groupLens.counts.w * u;
  let c = cos(angle);
  let s = sin(angle);
  let uv = vec2f(dot(offset, vec2f(c, s)), dot(offset, vec2f(-s, c)));
  let grad = uv / (widths * widths);
  let norm = sqrt(max(0., dot(uv, grad)));
  let spike = orbSpike(u, offset);
  let slope = orbGradient(vec3f(q.x, 0., q.z) / r, r, offset, uv, c, s, spike);
  let gap = (norm - 1. - spike.x) * norm / max(.00001, length(slope));
  return vec4f(slope, gap);
}

// Same elliptical cross section and twist as ribbonVertex and RibbonProfile.
// The outer ellipsoid only bounds the search. A ray through the hole misses.
fn ribbonReturn(p: vec3f, dir: vec3f, index: u32, start: f32, stop: f32) -> ReturnHit {
  let a = groupLens.drops[index];
  let axes = orbScale(a);
  let o = ribbonLocal((p - a.ball.xyz) / axes);
  let v = ribbonLocal(dir / axes);
  let scale = inverseSqrt(dot(v, v));
  let widths = groupLens.profile.xy;
  var t = start;
  for (var step = 0u; step < select(18u, 36u, groupLens.shape.x > 0.); step++) {
    if (t >= stop) {
      break;
    }
    let q = o + t * v;
    let r = max(.00001, length(q.xz));
    let offset = vec2f(r - groupLens.profile.w, q.y);
    let tube = length(offset) - widths.x * (1. + groupLens.shape.x);
    if (tube > .02) {
      t += tube * scale;
      continue;
    }
    let surface = ribbonSurface(q, r, offset);
    let slope = surface.xyz;
    let gap = max(tube, surface.w);
    if (gap < min(.0016, .12 * widths.y)) {
      if (dot(slope, slope) < 1e-12) {
        break;
      }
      let n = normalize(ribbonRotate(slope) / axes);
      if (dot(n, dir) < 0.) {
        return ReturnHit(t, index, n, smoothstep(0., .12, -dot(n, dir)));
      }
      break;
    }
    t += max(tube, gap / (1. + 2. * groupLens.shape.x)) * scale;
  }
  return ReturnHit(1e6, index, vec3f(0.), 0.);
}

// Bound the lookup even in a scene with hundreds of drops. Primary forms
// come before satellites and beads. Include the source body in the pool.
fn nearbyForms(p: vec3f, dir: vec3f, owner: u32, water: bool, limit: f32, cone: f32) -> ReturnHit {
  var hit = ReturnHit(limit, 0u, vec3f(0.), 0.);
  let quality = groupLens.film.w;
  let count = min(u32(groupLens.counts.x), select(5u, select(12u, 20u, quality >= 3.), quality >= 2.));
  let partnerIndex = groupLens.drops[owner].link.x;
  let ribbons = u32(groupLens.counts.z);
  // Keep one possible second strip in addition to the body itself.
  // Even dozens of bands then cost at most two narrow-phase traces.
  var bandStart = limit;
  var bandEnd = 0.;
  var bandIndex = 0u;
  for (var i = 0u; i <= count; i++) {
    let index = select(i, owner, i == count);
    if (index == owner && i != count) {
      continue;
    }
    let band = index < ribbons;
    if (!water && ((!band && index == owner) || f32(index) + 1. == partnerIndex)) {
      continue;
    }
    // The place where a drop hangs has no picture of it.
    let hung = i32(index) - i32(groupLens.glints.z);
    if
      (!water
        && hung >= 0
        && hung < i32(groupLens.glints.y)
        && u32(groupLens.necks[max(0, hung)].line.w) == owner)
    {
      continue;
    }
    let a = groupLens.drops[index];
    let interval = sphereChord(p, dir, a.ball.xyz, orbScale(a));
    if (interval.y < .0001 || interval.x >= hit.t) {
      continue;
    }
    if (band && index != owner) {
      if (interval.x < bandStart) {
        bandStart = interval.x;
        bandEnd = interval.y;
        bandIndex = index;
      }
    } else if (band) {
      let start = max(interval.x, select(.035 * a.form.w, .0001, water));
      let other = ribbonReturn(p, dir, index, start, min(interval.y, hit.t));
      if (other.t < hit.t) {
        hit = other;
      }
    } else if (interval.x > .0001) {
      let n = ellipsoidNormal(p + interval.x * dir, a);
      let area = smoothstep(0., 1., a.form.w / max(.00001, cone * interval.x));
      hit = ReturnHit(interval.x, index, n, area * smoothstep(0., .21, -dot(dir, n)));
    }
  }
  if (bandStart < hit.t) {
    let other = ribbonReturn(p, dir, bandIndex, max(.0001, bandStart), min(bandEnd, hit.t));
    if (other.t < hit.t) {
      hit = other;
    }
  }
  return hit;
}

fn returnedLight(p: vec3f, dir: vec3f, hit: ReturnHit, rough: f32, cone: f32) -> vec3f {
  let a = groupLens.drops[hit.index];
  let location = p + dir * hit.t;
  let rayDirection = reflect(dir, hit.n);
  let spread = clamp(cone * (1. + hit.t / max(.04, a.form.w)) + .48 * rough * rough, .008, .36);
  let level = clamp(log2(max(1., f32(textureDimensions(localWorld).x) * spread * .51)), 0., 5.);
  let local = textureSampleLevel(localWorld, linear, rayDirection, level).rgb;
  let lamps = fixtureReflection(location, rayDirection, max(rough, spread));
  let metal = groupLens.liquid.y;
  let eta = groupLens.liquid.x;
  let f0 = (eta - 1.) / (eta + 1.);
  let mu = sat(-dot(dir, hit.n));
  let spec = mix(schlick(f0 * f0, mu), metalPower(mu), metal);
  let hue = groupLens.hue.x + groupLens.hue.y * a.form.y;
  let pigment = .5 + .5 * cos(2. * PI * hue + vec3f(0., -2.0944, 2.0944));
  let dye = mix(vec3f(1.), pigment, groupLens.hue.z);
  let coating = mix(vec3f(1.), sqrt(dye), .81 * metal);
  var result = (local + lamps) * coating * spec * groupLens.finish.z;
  if (metal < 1.) {
    let inside = refract(dir, hit.n, 1. / eta);
    let background = textureSampleLevel(localWorld, linear, inside, level).rgb;
    let transmission = exp(-2. * groupLens.liquid.z * a.form.w * (1.04 - dye));
    result += background * transmission * (1. - metal) * (1. - spec);
  }
  return result + groupLens.hue.w * pigment * (.34 + .88 * (1. - mu) * (1. - mu));
}

fn localMirror(p: vec3f, dir: vec3f, rough: f32, cone: f32, owner: u32) -> vec3f {
  let fallback = orbSky(dir, rough, cone);
  if (groupLens.probe.w <= 0.) {
    return fallback;
  }
  let center = groupLens.probe.xyz;
  let scene = localHit(localWorld, p - center, dir, rough, cone);
  // Very rough surfaces integrate a whole hemisphere, so individual
  // nearby silhouettes lose definition in favor of the filtered capture.
  let resolved = 1. - smoothstep(.29, .74, rough);
  if (resolved <= 0.) {
    return mix(fallback, scene.color, groupLens.probe.w);
  }
  let stop = max(.001, dot(center + scene.offset - p, dir));
  var light = scene.color;
  let footprint = max(cone, .36 * rough * rough);
  let peer = nearbyForms(p, dir, owner, false, stop, footprint);
  if (peer.coverage > 0.) {
    light = mix(light, returnedLight(p, dir, peer, rough, footprint), peer.coverage);
  } else if (dir.y < -.025 && g.waves.w * g.surface.w > 0.) {
    // Use the captured surface's depth to reject banks behind or in front
    // of the water. The pool then sees the real forms, including this one.
    let height = center.y + scene.offset.y;
    let water = 1. - smoothstep(.10, .36, abs(height - poolStage()));
    if (water > 0. && p.y > height) {
      let at = p + dir * ((height - p.y) / dir.y);
      let wave = poolSwell(at.xz);
      let normal = normalize(vec3f(-wave.y, 1., -wave.z));
      let bounce = reflect(dir, normal);
      let spread = max(.016, footprint);
      let back = localHit(localWorld, at - center, bounce, max(rough, .10), spread);
      let reflected =
        nearbyForms(at, bounce, owner, true, max(.001, dot(center + back.offset - at, bounce)), spread);
      var incident = back.color;
      if (reflected.coverage > 0.) {
        incident = mix(incident, returnedLight(at, bounce, reflected, rough, spread), reflected.coverage);
      }
      let mu = sat(-dot(dir, normal));
      let reflectance = mix(.075 + schlick(.021, mu), metalPower(mu), ingredientShare(2.));
      let strength = sat(reflectance * g.waves.w * g.surface.w) * water;
      light = mix(light, incident, strength);
    }
  }
  return mix(fallback, mix(scene.color, light, resolved), groupLens.probe.w);
}

// The finish: ripples that run over the surface, and the roughness of its shine.
struct OrbSkin {
  n: vec3f,
  rough: f32,
  delta: vec3f,
  incidence: f32,
}

fn orbSkin(p: vec3f, view: vec3f, normal: vec3f, phase0: f32, center: vec3f) -> OrbSkin {
  var n = normal;
  let ripple = groupLens.finish.y;
  var rough = groupLens.finish.x;
  let t = phase0 + g.eye.w;
  let delta = sin(n.yzx * 13. + n.zxy * 7. + t * 1.4 + 2. * sin(n.xyz * 4.2 - .72 * t));
  let wave = delta + .36 * sin(n.zxy * 30. - n * 21. - t * 2.17 + delta);
  let incidence = sat(dot(n, view));
  n = normalize(n + (wave - n * dot(wave, n)) * ripple * smoothstep(.04, .48, incidence));
  if (groupLens.mesh.z > 0.) {
    // Advect two bands in local metres. Attenuate unresolved ripples
    // and transfer their variance to the specular lobe instead of
    // sparkling randomly when the camera or the subject moves.
    let q = (p - center) * (2. * PI / groupLens.mesh.w);
    let footprint = max(length(dpdx(q)), length(dpdy(q))) * g.sampling.x;
    let power = groupLens.mesh.z;
    let envelope = 1. - smoothstep(1., 4.6, footprint);
    let phase = 2. * PI * groupLens.glints.x * g.eye.w + phase0;
    let streak =
      cos(q * .76 + q.zxy * .56 + phase + delta * .42) + .34 * sin(q.zxy * 1.34 - q.yzx * .78 - phase * 1.7);
    n =
      normalize(
        n + (streak - n * dot(streak, n)) * (.037 * power * envelope * smoothstep(.06, .46, incidence)),
      );
    rough = sqrt(rough * rough + .019 * power * power * (1. - envelope));
  }
  return OrbSkin(n, rough, delta, incidence);
}

fn orbPigment(tint: f32) -> vec3f {
  let h = groupLens.hue.x + groupLens.hue.y * tint;
  return .5 + .5 * cos(2. * PI * h + vec3f(0., -2.0944, 2.0944));
}

fn orbDye(tint: f32) -> vec3f {
  return
    mix(
      mix(vec3f(1.), orbPigment(tint), groupLens.hue.z),
      clamp(pouredTint(), vec3f(.008), vec3f(1.)),
      groupLens.liquid.w,
    );
}

// What light a surface of this liquid sends to the eye, with what comes through it.
fn orbLight(
  p: vec3f,
  dir: vec3f,
  n: vec3f,
  rough: f32,
  delta: vec3f,
  tint: f32,
  dye: vec3f,
  through: vec3f,
  owner: u32,
) -> vec3f {
  let view = -dir;
  let mu = sat(dot(n, view));
  let pigment = orbPigment(tint);
  let eta = groupLens.liquid.x;
  let metal = groupLens.liquid.y;
  let intensity = groupLens.finish.z;
  let specDirection = reflect(dir, n);
  let visibility = shadow(p);
  let f0 = (eta - 1.) / (eta + 1.);
  let fresnel = schlick(f0 * f0, mu);
  let spec = mix(fresnel, metalPower(mu), metal);
  let r =
    vec3f(1.) + groupLens.film.y * cos(
      4.
        * PI
        * 1.36
        * groupLens.film.z
        * (1. + .047 * delta.x + .023 * delta.z)
        * sqrt(.46 + .54 * mu * mu)
        / vec3f(650., 535., 451.),
    );
  let cone = orbCone(specDirection);
  // GGX takes the square root of the lobe width; the lamps use it directly.
  let gloss = max(rough, sqrt(.22 * cone));
  let lampWidth = sqrt(rough * rough + .25 * cone * cone);
  let light = ggx(n, view, max(.052, gloss), mix(f0 * f0, .62, metal)) * visibility;
  let local = localMirror(p, specDirection, rough, cone, owner);
  let environmentLight = local + fixtureReflection(p, specDirection, lampWidth);
  let reflected = intensity * (r * environmentLight * spec + min(vec3f(17.), lightColor() * light));
  var color = reflected * mix(vec3f(1.), sqrt(dye), .81 * metal);
  if (metal < 1.) {
    color += through * (1. - fresnel) * (1. - metal);
  }
  let grazing = pow(1. - mu, 2.);
  let fill = .085 * rig(p, n, view, dye, rough);
  color += fill * (1. - metal) + groupLens.hue.w * pigment * (.34 + .88 * grazing);
  color += intensity * groupLens.film.y * r * skyTint() * (.021 + .16 * grazing);
  return atmospheric(p, gradeTarget(max(color, vec3f(0.)), g.waterGrade));
}

fn orbPixel(surface: vec3f, id: f32, p: vec3f, distanceTo: f32, point: vec4f, pixel: vec2f) -> OrbPixel {
  let sample = gradeSample(vec4f(surface, id), Z_PROPS, p.y, 1., 0., pixel);
  var output = sample.color;
  // The compact mirror stores only forms over transparent black. Preserve
  // the distance in alpha to let a nearer bank hide their reflection.
  if (g.detail.z > 0. && g.sampling.w < -1.) {
    output.a = distanceTo;
  }
  return OrbPixel(output, point.z / point.w, sample.dry, sample.wet, sample.matte);
}

@fragment
fn sphereFS(v: OrbWindow) -> OrbPixel {
  let a = groupLens.drops[v.index];
  let flip = orbFlip();
  let eye = scenePoint(g.eye.xyz);
  let ribbon = v.index < u32(groupLens.counts.z);
  let dir = select(ray(v.uv) * flip, normalize(v.point - eye), ribbon);
  let b = partner(a);
  let span = sphereChord(eye, dir, a.ball.xyz, orbScale(a));
  var distanceTo = span.x;
  var interior = false;
  if (ribbon) {
    distanceTo = distance(v.point, eye);
  } else if (a.link.x > 0.) {
    distanceTo = pairFirst(eye, dir, a, b, .0001);
  } else if (distanceTo < .07) {
    distanceTo = span.y;
    interior = true;
  }
  if (distanceTo <= 0. || distanceTo > 1e5) {
    discard;
  }
  let p = select(eye + dir * distanceTo, v.point, ribbon);
  let point = g.vp * vec4f(scenePoint(p), 1.);
  if (point.w <= .07 || point.z > point.w || point.z < 0. || p.y < poolStage() - .002) {
    discard;
  }
  var n = normalize(select(ellipsoidNormal(p, a), v.slope, ribbon));
  var form = a.form;
  var impact = a.strike;
  var age = a.link.z;
  var body = v.index;
  var wet = 1.;
  if (a.link.x > 0.) {
    let weight = fused(p, a, b).y;
    n = normalize(mix(pairGradient(p, a), pairGradient(p, b), weight));
    form = mix(form, b.form, weight);
    if (weight > .5) {
      impact = b.strike;
      age = b.link.z;
      body = u32(a.link.x - 1.);
    }
    wet = smoothstep(0., .8, abs(2. * weight - 1.));
  }
  if (interior || dot(n, dir) > 0.) {
    n = -n;
  }
  if (groupLens.glints.y > 0.) {
    let pixel = .5 * (length(dpdx(p)) + length(dpdy(p))) * g.sampling.x;
    n = filmed(p, n, body, pixel, wet);
  }
  let skin = orbSkin(p, -dir, n, form.z, a.ball.xyz);
  n = skin.n;
  if (impact.w > .0001) {
    // Geodesic distance to the strike on the unit ellipsoid. Propagate a
    // short damped packet, then a much softer return from the far pole.
    let arc = acos(clamp(dot(impact.xyz, n), -1., 1.));
    let velocity = clamp(4.1 * inverseSqrt(max(.08, form.w)), 2.9, 10.);
    let d = arc - age * velocity;
    let reflected = 6.283185 - arc - age * velocity;
    let packet =
      sin(d * 18.) * exp(-5.8 * d * d) - .28 * sin(reflected * 15.) * exp(-3.6 * reflected * reflected);
    let slope = impact.xyz - n * dot(impact.xyz, n);
    n = normalize(n + slope * clamp(impact.w, 0., 2.) * .41 * packet * smoothstep(.025, .24, skin.incidence));
  }
  let dye = orbDye(form.y);
  var through = vec3f(0.);
  if (groupLens.liquid.y < 1.) {
    let eta = groupLens.liquid.x;
    through = orbTransmit(p, dir, n, eta, a, dye, ribbon);
    if (groupLens.film.x > .00001 && g.detail.z == 0.) {
      let spread = groupLens.film.x;
      let red = orbTransmit(p, dir, n, max(1., eta - .39 * spread), a, dye, ribbon);
      let blue = orbTransmit(p, dir, n, eta + .61 * spread, a, dye, ribbon);
      through = vec3f(red.r, through.g, blue.b);
    }
  }
  let light = orbLight(p, dir, n, skin.rough, skin.delta, form.y, dye, through, v.index);
  return orbPixel(light, select(103., 110., ribbon), p, distanceTo, point, v.clip.xy);
}
