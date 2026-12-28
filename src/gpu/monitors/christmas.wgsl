// Whatever is solid leaves the number of its material in alpha, 34 or more.
// Halos leave none and shine on the page itself.

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  var sum = vec4f(0.);
  for (var i = 0u; i < 4u; i++) {
    let c = sampled(p.uv, i);
    let light = printed(c.rgb);
    sum += vec4f(light, max(min(c.a / 119., 1.), max(light.r, max(light.g, light.b))));
  }
  return sum * .25;
}
