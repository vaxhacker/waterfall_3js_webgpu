@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  let pitch = vec2f(dpdx(p.uv.x), dpdy(p.uv.y));
  var sum = vec3f(0.);
  for (var i = 0u; i < 32u; i++) {
    let d = pitch * offsets[i];
    sum += textureSampleLevel(picture, linear, p.uv + d, 0.).rgb;
    sum += textureSampleLevel(picture, linear, p.uv - d, 0.).rgb;
  }
  let color = sum * (1. / 64.);
  let luma = dot(vec3f(.213, .715, .072), color);
  return vec4f(mix(vec3f(luma), color, 1.25), 1.);
}
