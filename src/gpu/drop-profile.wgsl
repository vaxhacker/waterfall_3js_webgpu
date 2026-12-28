// Local axes are transverse X and forward Y. Keep the unshaped path
// identical for existing scenes. See shapeAt and dropSample in sim/drop-profile.
fn dropAxes(strain: f32, seed: f32) -> vec2f {
  var scale = (1. + strain) * g.dropShape.x;
  if (g.dropWave.x > 0.) {
    scale *= 1. + g.dropWave.x * sin(g.eye.w * g.dropWave.y + 6.28318530718 * seed);
  }
  // x*x*y = 1 for the reference ellipsoid before the optical contour.
  return vec2f(inverseSqrt(scale), scale);
}

fn shapeAt(y: f32) -> vec2f {
  let y2 = y * y;
  let rr = max(0., 1. - y2);
  let taper = 1. - .9 * max(0., -y * g.dropShape.y);
  let waist = 1. - g.dropShape.z * rr * rr * rr * rr;
  return vec2f(.4 * g.dropShape.w * y2, waist * taper);
}

fn dropUV(uv: vec2f) -> vec2f {
  let profile = shapeAt(uv.y);
  return vec2f((uv.x - profile.x) / profile.y, uv.y);
}

// Gradient of the contour in object space. Keep the inner highlights
// aligned to the actual waist and bend, not a circle inside the silhouette.
fn dropNormal(uv: vec2f) -> vec2f {
  if (all(g.dropShape.yzw == vec3f(0.))) {
    return uv;
  }
  let profile = shapeAt(uv.y);
  // Here uv.x is already u = (x−offset)/width from dropUV. For the contour F =
  // (u²+y²)/2, Fₓ = u/width and Fᵧ = y − Fₓ(offset′ + u width′). The samples
  // straddle y by 0.001 on each side, hence 1/0.002 = 500.
  let derivative = (shapeAt(uv.y + .001) - shapeAt(uv.y - .001)) * 500.;
  let dx = uv.x / profile.y;
  return vec2f(dx, uv.y - dx * (derivative.x + uv.x * derivative.y));
}
