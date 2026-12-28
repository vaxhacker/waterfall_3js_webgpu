// The rock under a slide, shaded as the banks are. Its vertices carry how far
// the nearest water is, so the stone beside it is dark and wet.
@vertex
fn slideStoneVS(v: Geometry) -> Varyings {
  let p = warp(v.p);
  // The stone of a lake cliff looks up its place along the shore.
  let along = select(1., 1. + (v.p.x + .72) / 128., atLake());
  return
    Varyings(
      clip(p),
      p,
      v.n,
      vec2f(select(0., .25, atLake()), along),
      vec3f(v.kind.y, 0., 0.),
      vec3f(1.),
      0.,
    );
}

fn slideDamp(away: f32, p: vec3f, blotch: f32, fine: f32) -> f32 {
  let ragged =
    away + .45 * (blotch - .5) + .12 * (fine - .5) + .30 * (noise(vec2f(p.x * 2.3 + p.z, p.y * .8)) - .5);
  // Soaked at the water, and damp in tongues as far as its spray reaches.
  return .72 * (1. - smoothstep(.1, .5, ragged)) + .28 * (1. - smoothstep(.35, 1.15, ragged));
}

fn bankWater(cap: vec2f, damp: f32, away: f32, p: vec3f, blotch: f32, fine: f32) -> BankWater {
  let soaked = slideDamp(away, p, blotch, fine);
  return BankWater(max(damp, .92 * soaked), .95 * soaked, 0., soaked);
}
