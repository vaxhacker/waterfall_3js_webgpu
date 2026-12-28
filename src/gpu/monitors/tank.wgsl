fn water(uv: vec2f) -> vec3f {
  let down = uv.y;
  let slant = uv.x * 2.6 + down * .55;
  let shafts =
    pow(.5 + .5 * sin(slant * 5.1 + sin(slant * 2.3) * 1.7), 3.) * (1. - smoothstep(0., .85, down));
  let c = mix(vec3f(.20, .55, .60), vec3f(.012, .075, .14), pow(down, .62));
  return c + vec3f(.10, .16, .14) * shafts + vec3f(.55, .62, .55) * (1. - smoothstep(0., .018, down));
}

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  var sum = vec4f(0.);
  for (var i = 0u; i < 4u; i++) {
    let c = sampled(p.uv, i);
    let cover = min(c.a / 44., 1.);
    sum += vec4f(printed(c.rgb / max(cover, .001)) * cover, cover);
  }
  sum *= .25;
  return vec4f(sum.rgb + water(p.uv) * (1. - sum.a), 1.);
}
