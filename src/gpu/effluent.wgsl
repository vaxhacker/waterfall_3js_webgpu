// Add a suspended layer without losing the grazing reflection of the
// surrounding pool. edge = fine aeration on the curtain, scum on the pool.
fn contaminated(id: f32, tint: vec3f, base: vec3f, coarse: f32, fine: f32, edge: f32) -> vec3f {
  let foam = sat(edge * g.sludge.x);
  if (id == 13.) {
    let settled = tint * (.18 + .67 * coarse + .36 * fine);
    let raft = vec3f(.362, .284, .133) * (.52 + .53 * fine);
    return mix(mix(base, settled, g.sludge.w * .92), raft, foam);
  }
  let pulse = 1. - g.fluorescence.z * (.5 - .5 * cos(g.eye.w * 2. * PI * g.fluorescence.w));
  let fleck = g.fluorescence.y * (1. - smoothstep(.014, .091, abs(fine * .45 + coarse * .55 - .61)));
  let acid = tint * (.13 + .33 * coarse + .14 * fine) + vec3f(.061, .17, .014) * foam;
  return
    mix(base, acid, .79) + (tint * .76 + vec3f(.067, .018, .002))
      * pulse
      * g.fluorescence.x
      * (.17 + .38 * coarse + fleck * (.21 + .89 * foam));
}
