// One display-resolution pass. Reconstruct from twelve texels of the
// completed scene. No displaced UV history accumulates on moving spray.
@group(0) @binding(0) var picture: texture_2d<f32>;
@group(0) @binding(1) var<uniform> sizeGain: vec4f; // source/destination, detail gain, scrub preview

@vertex
fn spatialVS(@builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((id << 1u) & 2u), f32(id & 2u));
  return vec4f(p * 2. - 1., 0., 1.);
}

fn texel(p: vec2i) -> vec3f {
  let end = vec2i(textureDimensions(picture)) - 1;
  return textureLoad(picture, clamp(p, vec2i(0), end), 0).rgb;
}

fn luma(x: vec3f) -> f32 {
  return dot(x, vec3f(.2126, .7152, .0722));
}

// Catmull-Rom correction relative to linear interpolation. Keeping the
// two axes separate drops the four outer corners of a separable kernel.
fn curvature(left: vec3f, c0: vec3f, c1: vec3f, right: vec3f, t: f32) -> vec3f {
  // A straight ramp has three equal differences and needs no correction. Across
  // (0,1,1,0) this adds ⅛ at the halfway point. The final clamp keeps that bright
  // ridge at 1.
  let slope = c1 - c0;
  return .5 * t * (1. - t) * mix(c0 - left - slope, slope - right + c1, t);
}

fn reconstruct(pixel: vec2f) -> vec3f {
  let center = vec2i(floor(pixel));
  let w = fract(pixel);
  let a = texel(center);
  let b = texel(center + vec2i(1, 0));
  let c = texel(center + vec2i(0, 1));
  let d = texel(center + vec2i(1, 1));
  // Four taps during a drag. Playback still resolves all twelve.
  if (sizeGain.w > 0.) {
    return mix(mix(a, b, w.x), mix(c, d, w.x), w.y);
  }
  let left = mix(texel(center - vec2i(1, 0)), texel(center + vec2i(-1, 1)), w.y);
  let right = mix(texel(center + vec2i(2, 0)), texel(center + vec2i(2, 1)), w.y);
  let top = mix(texel(center - vec2i(0, 1)), texel(center + vec2i(1, -1)), w.x);
  let bottom = mix(texel(center + vec2i(0, 2)), texel(center + vec2i(1, 2)), w.x);
  let x0 = mix(a, c, w.y);
  let x1 = mix(b, d, w.y);
  let y0 = mix(a, b, w.x);
  let y1 = mix(c, d, w.x);
  let smoothColor = mix(y0, y1, w.y);
  let low = min(min(a, b), min(c, d));
  let high = max(max(a, b), max(c, d));
  let range = high - low;
  let curve = curvature(left, x0, x1, right, w.x) + curvature(top, y0, y1, bottom, w.y);
  // Prefer the more continuous diagonal. When both disagree, as on
  // checkerboard detail, reduce to ordinary bounded cubic reconstruction.
  let ad = abs(luma(a - d));
  let bc = abs(luma(b - c));
  // Positive bias favours the a–d diagonal, negative favours b–c. The .032 floor
  // suppresses unstable choices driven by tiny luma differences in near-flat areas.
  let bias = clamp((bc - ad) / (.032 + max(ad, bc)), -1., 1.);
  let along =
    select(-min(w.x * w.y, (1. - w.x) * (1. - w.y)), min(w.x, w.y) * (1. - max(w.x, w.y)), bias >= 0.);
  let diagonal = along * ((a + d) - (b + c));
  // On a unit step with texels bright only where x > y, the four centre taps
  // average to .25 at the midpoint. Following the dark a–d diagonal reduces it to
  // .053 before sharpening.
  let restored = smoothColor + mix(curve, diagonal, abs(bias) * .74);
  // A limited high-pass lift, damped near a hard edge. Clamp each channel
  // to this footprint, preserving HDR headroom without adding light halos.
  let strength = sizeGain.z / (1. + 2.3 * luma(range));
  let surround =
    .25 * (mix(left, right, w.x) + mix(top, bottom, w.y) + x0 + x1) * .5
      + .25 * (y0 + y1) * .5
      + .25 * smoothColor;
  let lift = clamp(restored - surround, -range * .36, range * .36);
  return clamp(restored + strength * lift, low, high);
}

@fragment
fn spatialFS(@builtin(position) p: vec4f) -> @location(0) vec4f {
  // Fragment positions count from the corner of the output. Scale into source pixels
  // first, then subtract half a source pixel to put integer coordinates at texel
  // centres.
  return vec4f(reconstruct(p.xy * sizeGain.xy - .5), 1.);
}
