fn printed(c: vec3f) -> vec3f {
  return pow(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), vec3f(1. / 2.2));
}

fn sampled(uv: vec2f, i: u32) -> vec4f {
  let step = .25 * fwidth(uv);
  return
    max(
      vec4f(0.),
      textureSampleLevel(picture, linear, uv + step * (vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.), 0.),
    );
}
