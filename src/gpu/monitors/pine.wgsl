// Evergreen leaves material 95 in alpha. Resolve the silhouette against
// the transparent page, keeping the warm tips of individual twigs.
@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  var sum = vec4f(0.);
  for (var i = 0u; i < 4u; i++) {
    let c = sampled(p.uv, i);
    let cover = min(1., c.a / 95.);
    sum += vec4f(printed(c.rgb / max(.001, cover)) * cover, cover);
  }
  return sum * .25;
}
