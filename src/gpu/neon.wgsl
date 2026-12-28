// Thin emissive strokes in material coordinates. The unit interval is
// the period. Integrate a stroke over a pixel at the centre, fade dense
// subpixel cells into their mean coverage, then add a broader glow.
fn wireStroke(cycle: f32, pitch: f32, width: f32) -> f32 {
  let px = max(1e-5, abs(pitch));
  let d = abs(fract(cycle + .5) - .5) / px;
  let r = .5 * g.neonInk.y * width;
  let stroke = sat(min(2. * r, r + .5 - d));
  let glow = g.neonInk.z * (.43 * exp(-max(0., d - r) * .8) + .12 * exp(-d * .24));
  let envelope = 1. - smoothstep(.24, .83, px);
  return mix(.06, stroke + glow, envelope);
}

fn phosphor(hue: f32) -> vec3f {
  let ink = checkerTint(hue);
  return .015 + ink * ink;
}

fn luminous(base: vec3f, ink: vec3f, line: f32, cover: f32) -> vec3f {
  let dark = mix(base, vec3f(.006, .002, .023) + ink * .008, g.neonInk.w);
  let core = .116 * pow(sat(line), 4.);
  return mix(base, dark + (ink + core) * g.neonInk.x * line, cover);
}

fn neonFalls(base: vec3f, x: f32, travel: Fallen, t: f32, layer: f32, pixel: vec2f) -> vec3f {
  let lane = (x + .5) * g.neonFlow.x;
  let id = floor(lane + .5);
  let seed = fract(id * .61803399 + .13);
  let thickness = mix(.66, 1.29, seed);
  let long = wireStroke(lane, pixel.x * g.neonFlow.x, thickness);
  let phase = clockPaced(travel, 3.75);
  let crest = fract(clockWithin(clockLater(clockPaced(phase, -.72), seed * 7.), 1.));
  let tail = pow(1. - crest, 3.) * smoothstep(0., max(.028, pixel.y * 3.6), crest);
  let pulse = mix(.98, .22 + tail * 3.96, g.neonFlow.y);
  let cross = wireStroke(clockWithin(phase, 1.), pixel.y * 3.75, .73);
  let ink = mix(phosphor(g.neonHue.z), phosphor(g.neonHue.w), smoothstep(.1, .99, t));
  // Rear volume skins remain dark so they don't duplicate the front lines.
  let trace = (long * pulse + cross * g.neonFlow.z * (1. - .68 * sat(long))) * select(1., .16, layer > .1);
  return luminous(base, ink, trace, g.neon.z);
}

// What the lit lines of the falls throw on the mist around them.
fn neonAir(p: vec3f) -> vec3f {
  if (g.neon.z <= 0.) {
    return vec3f(0.);
  }
  let ink = mix(phosphor(g.neonHue.z), phosphor(g.neonHue.w), smoothstep(.1, .99, sqrt(sat(1. - p.y / 6.4))));
  return ink * (.3 * g.neon.z * min(2., g.neonInk.x));
}

fn neonBanks(base: vec3f, p: vec3f, pixel: f32) -> vec3f {
  let q = p / g.neonFlow.w;
  let px = pixel / g.neonFlow.w;
  let contour = wireStroke(q.y, px, .86);
  let bars = max(wireStroke(q.x * .5, px * .5, .64), wireStroke(q.z * .5, px * .5, .64));
  let ink = mix(phosphor(g.neonHue.x), phosphor(g.neonHue.y), smoothstep(.3, 8., p.y));
  return luminous(base, ink, max(contour, bars * .36) * .63, g.neon.y);
}

fn neonPool(base: vec3f, p: vec3f, pixel: f32) -> vec3f {
  let uv = (p.xz + vec2f(.15, .77) * p.y) / (1.54 * g.neonFlow.w);
  let pitch = pixel / (1.54 * g.neonFlow.w);
  let grid = max(wireStroke(uv.x, pitch, .75), wireStroke(uv.y, pitch, .8));
  let ink = mix(phosphor(g.neonHue.x), phosphor(g.neonHue.z), .42 + .22 * sin(uv.y));
  return luminous(base, ink, grid * .51, g.neon.w);
}

// Periodic piecewise linear mountain range. Sampling vertex heights in
// turns gives the same silhouette at both ends of the panorama. Rows
// converge near the foot. The radial spokes lean into each valley.
fn summit(column: f32, count: f32) -> f32 {
  let a = column * (6.28318530718 / count);
  let fold = .5 - .5 * cos(g.neonRange.y * a);
  return .32 + .57 * fold + .11 * sin(19. * a + 1.8) + .08 * sin(43. * a - 1.6) + .053 * cos(87. * a);
}

fn neonSky(base: vec3f, dir: vec3f) -> vec3f {
  let angle = atan2(dir.x, -dir.z);
  let elevation = asin(clamp(dir.y, -1., 1.));
  let aa = max(.00017, .96 / g.screen.y);
  var color = base;
  if (g.neonSun.x > 0.) {
    let radius = g.neonSun.y;
    let distance = acos(clamp(dot(dir, g.sun.xyz), -1., 1.)) / radius;
    let relative = (elevation - asin(clamp(g.sun.y, -1., 1.))) / radius;
    let edge = aa / radius;
    let disc = 1. - smoothstep(1. - edge, 1. + edge, distance);
    let y = sat(.5 * relative + .5);
    let sun = mix(phosphor(g.neonHue.y), phosphor(g.neonSun.w), sqrt(y));
    let cut = abs(fract(y * g.neonSun.z) - .5);
    let gap = .42 * pow(1. - y, 2.4);
    let lines = 1. - smoothstep(.5 - gap - edge * g.neonSun.z, .5 - gap + edge * g.neonSun.z, cut);
    let halo = exp(-max(0., distance - 1.) * 3.);
    let glow = sun * (.48 + .2 * g.neonInk.z) * halo + sun * .127 * exp(-distance * .88);
    color += glow * g.neonSun.x;
    color = mix(color, sun * mix(1.23, 3., y) + .04, g.neonSun.x * disc * lines);
  }
  if (g.neon.x <= 0.) {
    return color;
  }
  let count = g.neonRange.y * 14.;
  let u = ((angle + g.horizon.y) / 6.28318530718 + g.eye.w * g.neonRange.w) * count;
  let low = floor(u);
  let h0 = summit(low, count);
  let h1 = summit(low + 1., count);
  let height = mix(h0, h1, fract(u)) * g.neonRange.x;
  let py = elevation + g.horizon.z * PI;
  let vertical = py + .093;
  let peak = height + .093;
  let slope = (h1 - h0) * g.neonRange.x * count / 6.28318530718;
  let pitch = aa * sqrt(1. + slope * slope);
  let mask = 1. - smoothstep(height - pitch, height + pitch, py);
  if (mask <= 0.) {
    return color;
  }
  let y = sat(vertical / peak);
  let rows = g.neonRange.z;
  let row = (.88 * vertical + .12 * vertical * y) / peak * rows;
  let rowPixel = (aa + .84 * y * pitch) * rows / peak;
  let band = wireStroke(row, rowPixel, .89);
  let edge = exp(-abs(py - height) / pitch / max(.4, g.neonInk.y));
  let spoke = wireStroke(u, aa * count / 6.28318530718, .74);
  let diagonals = wireStroke(u + row, aa * count / 6.28318530718 + rowPixel, .52);
  let ink = mix(phosphor(g.neonHue.x), phosphor(g.neonHue.y), y * y);
  let line = max(max(band, .72 * spoke), .27 * diagonals) * smoothstep(-.11, .03, py);
  return luminous(color, ink, line * .58 + .76 * edge, g.neon.x * mask);
}
