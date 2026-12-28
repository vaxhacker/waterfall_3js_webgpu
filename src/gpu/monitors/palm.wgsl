// Late sun: warm light, deep shade and full color, as in the pictures of the scenes.
fn sunny(c: vec3f) -> vec3f {
  let warm = c * vec3f(1.04, 1., .84);
  let light = max(dot(warm, vec3f(.2126, .7152, .0722)), 1e-5);
  return max(vec3f(0.), mix(vec3f(light), warm, 1.28)) * pow(light / .24, .38);
}

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  var sum = vec4f(0.);
  for (var i = 0u; i < 4u; i++) {
    let c = sampled(p.uv, i);
    let cover = min(c.a / 34., 1.);
    sum += vec4f(printed(sunny(c.rgb / max(cover, .001))) * cover, cover);
  }
  return sum * .25;
}
