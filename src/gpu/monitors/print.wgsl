@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  var sum = vec3f(0.);
  for (var i = 0u; i < 4u; i++) {
    sum += printed(sampled(p.uv, i).rgb);
  }
  return vec4f(sum * .25, 1.);
}
