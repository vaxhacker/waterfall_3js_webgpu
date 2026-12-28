// Scene-linear Rec.709 light. The EQ, Probe and live scope use the same
// hue circle as the sRGB picker. Normalize HDR by its peak instead of
// clipping channels independently. Leave magnitude in the luminance.
fn gradeLuma(rgb: vec3f) -> f32 {
  return dot(rgb, vec3f(.2126, .7152, .0722));
}

fn gradeHSV(source: vec3f) -> vec3f {
  let peak = max(max(source.r, source.g), source.b);
  // (4,2,0) maps to (1,.5,0). After the transfer curve its hue is 44.12°. Clipping
  // to (1,1,0) first would give 60° and put that orange in the yellow bin.
  let rgb = max(vec3f(0.), source) / max(1., peak);
  let c = select(1.055 * pow(rgb, vec3f(1. / 2.4)) - .055, 12.92 * rgb, rgb <= vec3f(.0031308));
  let hi = max(max(c.r, c.g), c.b);
  let lo = min(min(c.r, c.g), c.b);
  let delta = hi - lo;
  if (delta < .000001) {
    return vec3f(0., 0., hi);
  }
  var angle = 4. + (c.r - c.g) / delta;
  if (c.g == hi) {
    angle = 2. + (c.b - c.r) / delta;
  }
  if (c.r == hi) {
    angle = (c.g - c.b) / delta;
  }
  return vec3f(fract(angle / 6.), delta / hi, hi);
}
