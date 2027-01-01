// Keep the off-camera landscape in linear light. Store inverse radial
// range in alpha so mirrors away from the capture centre can correct parallax.
@group(0) @binding(0) var surface: texture_2d<f32>;
@group(0) @binding(1) var visibility: texture_depth_2d;

@vertex
fn radianceVS(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(select(-1., 3., i == 1u), select(-1., 3., i == 2u), 0., 1.);
}

@fragment
fn recordFace(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let p = vec2i(pos.xy);
  let q = 2. * pos.xy / vec2f(textureDimensions(surface)) - 1.;
  let z = textureLoad(visibility, p, 0);
  // Depth interpolates reciprocal forward distance between the two clip planes. A
  // ray through q has length √(1 + q·q) per unit forward. At the corner, 8 m
  // forward is 13.86 m from the eye. Sky stores zero reciprocal range.
  let inverse = (1. - z) / .055 + z / 180.;
  let sample = textureLoad(surface, p, 0).rgb;
  return vec4f(max(sample, vec3f(0.)), select(inverse * inverseSqrt(1. + dot(q, q)), 0., z >= 1.));
}

@fragment
fn filterFace(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let p = vec2i(pos.xy) * 2;
  // Alpha averages reciprocal ranges. Two texels at 4 m and two sky texels give (¼
  // + ¼ + 0 + 0)/4 = ⅛. Reading back 8 m at that edge does not imply a surface
  // there.
  return
    .25 * (textureLoad(surface, p, 0)
      + textureLoad(surface, p + vec2i(1, 0), 0)
      + textureLoad(surface, p + vec2i(0, 1), 0)
      + textureLoad(surface, p + vec2i(1), 0));
}
