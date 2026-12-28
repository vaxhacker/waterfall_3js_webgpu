// The terrain grid samples vertices at integer coordinates. Keep the
// repeating material sampler inside the first and last texel centers.
@group(0) @binding(14) var bankMap: texture_2d<f32>;

// Weight each horizon by 1 + dot(direction, normal.xz). The sum of
// those eight weights is still eight, so a level face keeps its old fill.
// Filter the signed moment *before* the dot product. Do not normalize it:
// opposite walls must cancel and a flat horizon has no preferred side.
fn bankObstruction(texel: vec4f, normal: vec3f) -> f32 {
  let blocked = (texel.ba * 255. - 128.) / 256.;
  return clamp(texel.r + dot(blocked, normal.xz), 0., 1.);
}

fn bankSkyFill(p: vec3f, normal: vec3f) -> f32 {
  if (g.bankLight.x <= 0.) {
    return g.ambient.x;
  }
  let uv = (p.xz - vec2f(0., g.pool.y)) / g.pool.x + .5 + g.bankLight.z;
  let edge = .5 - max(abs(uv.x - .5), abs(uv.y - .5));
  if (edge <= g.bankLight.z) {
    return g.ambient.x;
  }
  let sample = textureSampleLevel(bankMap, linear, uv, 0.);
  let height = sample.y * 32. - 8.;
  let near = 1. - smoothstep(.2 + g.bankLight.y, 1.6, abs(p.y - height));
  let amount = bankObstruction(sample, normal) * near * smoothstep(g.bankLight.z, g.bankLight.w, edge);
  return g.ambient.x * (1. - g.bankLight.x * amount);
}
