// ---- The clock. The lower fall is the same water a little later, and it falls
// faster: a fraction of the flight of the upper one takes it down.
fn lowerPace() -> f32 {
  let tall = log(max(1., g.realLand.y / 6.4));
  let asked = select(0., sat(-2. * log(g.fallPace.w) / max(.01, tall)), tall > .02);
  return pow(LOWER_DROP / 6.4, .5 * (1. - asked)) * pow(21. / 165., .5 * asked);
}

// The upper drop takes one flight. Count from that impact through the
// intermediate pool and down the second sheet, once per parcel.
fn lowerLane(t: f32) -> f32 {
  return 1. + POOL_FLIGHTS + lowerPace() * t;
}

fn gorgeDischarge(lane: f32) -> f32 {
  return runoffFlow(lane) * releasePulse(releaseSeconds(lane));
}
