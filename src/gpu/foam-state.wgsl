// A grid cell stays four words. Height, velocity and air coverage keep
// full precision, including the negative shoreline marker. Word four
// holds two normalized channels. Offset the upper word so that every
// stored pattern is a normal float (or the all-zero clear value).
fn foamState(wet: f32, liquid: f32) -> f32 {
  let film = u32(round(65535. * clamp(wet, 0., 1.)));
  let fraction = u32(round(16383. * clamp(liquid, 0., 1.)));
  // The float exponent occupies bits 23–30. It sees (8192 + fraction) >> 7, which
  // ranges from 64 to 191. Without the bias the lowest 128 liquid codes would put
  // wetness in a zero or subnormal float. Even a dry cell packs to a nonzero word.
  return bitcast<f32>(film | ((8192u + fraction) << 16u));
}

fn rockWetness(state: f32) -> f32 {
  return f32(bitcast<u32>(state) & 65535u) * (1. / 65535.);
}

fn foamLiquid(state: f32) -> f32 {
  let code = bitcast<u32>(state) >> 16u;
  return max(0., f32(code) - 8192.) * (1. / 16383.);
}

// Each shoulder of the landing sheds a return current. In metres the
// inner edge runs with the jet and the outer edge feeds back upstream.
// Keep the two cores out of phase. Match dyeCurrent in dye-current.ts.
fn shoulderCore(span: vec2f, side: f32, t: f32, motion: vec4f) -> vec3f {
  if (motion.y > 0. && side != 0.) {
    let point = select(motion.xy, motion.zw, side > 0.);
    let width = max(.14, min(.39 * span.x, .72 * span.y)) * (1. + .13 * point.x);
    return vec3f(side * (.84 + .08 * point.x), point.y, width);
  }
  let surge = sin(1.73 * t + side * 1.94);
  let center = vec2f(side * (.84 + .08 * surge), 1.02 + .26 * sin(1.17 * t + side));
  let radius = max(.14, min(.39 * span.x, .72 * span.y)) * (1. + .13 * surge);
  return vec3f(center, radius);
}

fn shoulderRoll(offset: vec2f, span: vec2f, side: f32, t: f32, motion: vec4f) -> vec2f {
  let core = shoulderCore(span, side, t, motion);
  let r = (offset - core.xy) * span / core.z;
  // Rotating r a quarter turn keeps the flow tangent. Its speed at radius s is s
  // exp((1−s²)/2). The derivative changes sign at s=1, so speed peaks at 1 on the
  // core rim and falls to .446 at twice that radius.
  return side * vec2f(r.y, -r.x) * exp(.5 * (1. - dot(r, r)));
}

// One velocity field for transport and the sub-grid detail on the rafts.
// Work in the jet basis, then add the local pool vortex in world units.
fn foamCurrent(
  coord: vec2f,
  q: vec2f,
  t: f32,
  flow: f32,
  axis: vec2f,
  span: vec2f,
  curl: f32,
  current: f32,
  whirl: vec4f,
  draw: f32,
  film: f32,
  motion: vec4f,
  wake: vec4f,
) -> vec2f {
  let tangent = axis;
  let downstream = vec2f(-tangent.y, tangent.x);
  let spread = clamp(q.x, -1., 1.);
  let outward = clamp(q.y * 4. + .54, -.48, 1.);
  let reach = 1. / (1. + .43 * dot(q, q));
  var slip = reach * vec2f(.87 * spread, outward * 1.51);
  if (flow > 0. && curl > 0. && abs(q.x) < 3. && abs(q.y) < 5.) {
    let pair = shoulderRoll(q, span, -1., t, motion) + shoulderRoll(q, span, 1., t, motion);
    slip += curl * 1.16 * pair;
  }
  slip *= sqrt(flow);
  var travel = tangent * slip.x + downstream * (slip.y + current);
  if (whirl.w != 0.) {
    let r = (coord - whirl.xy) / whirl.z;
    let swirl = whirl.w * vec2f(-r.y, r.x) - draw * r;
    travel += swirl * exp(.5 * (1. - dot(r, r))) * film;
  }
  if (wake.z > 0.) {
    return wakeTravel(coord, travel, wake);
  }
  return travel;
}
