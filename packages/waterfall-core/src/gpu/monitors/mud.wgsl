fn printed(c: vec3f) -> vec3f {
  let film = pow(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), vec3f(1. / 2.2));
  // Deep shadows and warm mud, like a print of the time.
  let deep = mix(film, film * film * (3. - 2. * film), .45);
  return max(vec3f(0.), mix(vec3f(dot(deep, vec3f(.3, .59, .11))), deep, 1.16));
}

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  let step = .25 * fwidth(p.uv);
  var sum = vec3f(0.);
  for (var i = 0u; i < 4u; i++) {
    sum +=
      printed(
        textureSampleLevel(
          picture,
          linear,
          p.uv + step * (vec2f(f32(i & 1u), f32(i >> 1u)) * 2. - 1.),
          0.,
        ).rgb,
      );
  }
  return vec4f(sum * .25, 1.);
}
