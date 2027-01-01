fn fanVelocity(p: vec3f) -> vec3f {
  if (g.fanSource.w <= 0.) {
    return vec3f(0.);
  }
  let delta = p - g.fanSource.xyz;
  let along = dot(delta, g.fanAxis.xyz);
  if (along < 0. || along >= g.fanAxis.w) {
    return vec3f(0.);
  }
  let size = g.fanCone.x + along * g.fanCone.y;
  let cross2 = max(0., dot(delta, delta) - along * along);
  let q = along / g.fanAxis.w;
  let falloff = (1. - q * q) * sat(1. - cross2 / (size * size));
  return g.fanAxis.xyz * (g.fanSource.w * falloff * falloff);
}
