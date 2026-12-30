// Same compact pair as wakeVelocity in lab-wake.ts. Skip distant cells.
// Radius sqrt(4.5) encloses both disks, whose centers are sqrt(1.25)
// widths from the rock and whose radii are each one width.
fn wakeTravel(coord: vec2f, travel: vec2f, wake: vec4f) -> vec2f {
  let delta = coord - wake.xy;
  let speed2 = dot(travel, travel);
  if (wake.z <= 0. || speed2 <= 1e-10 || dot(delta, delta) > 4.5 * wake.z * wake.z) {
    return travel;
  }
  let perpendicular = vec2f(travel.y, -travel.x);
  let scale = 1. / (wake.z * sqrt(speed2));
  let across = dot(delta, perpendicular) * scale;
  let along = dot(delta, travel) * scale - 1.;
  let edges = vec2f(across) + vec2f(.5, -.5);
  let kernel = max(vec2f(0.), vec2f(1. - along * along) - edges * edges);
  let spin = vec2f(-wake.w, wake.w) * kernel * kernel;
  return travel * (1. + dot(edges, spin)) - perpendicular * (along * (spin.x + spin.y));
}
