// Four samples soften every pixel. Around a whole tree the picture is clear,
// and the top of a very high one fades into the fog.
override whole: bool;

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  var sum = vec4f(0.);
  for (var i = 0u; i < 4u; i++) {
    let texel = sampled(p.uv, i);
    let coverage = select(1., step(.5, texel.a), whole);
    sum += vec4f(printed(texel.rgb), 1.) * coverage;
  }
  if (!whole) {
    return sum * .25;
  }
  let fog = .75 * max(0., 1. - p.uv.y / .42);
  return vec4f(mix(sum.rgb, vec3f(.86, .885, .87) * sum.a, fog), sum.a) * .25;
}
