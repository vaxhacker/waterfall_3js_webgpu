// Shared free-surface response where the sheet meets the plunge pool.
// The incoming momentum flux scales as Q times vertical speed. The
// square root converts to a length scale for the bulge and jet spread.
// A stopped or frozen stream adds no momentum.
fn plungePower(flow: f32) -> f32 {
  let speed = 2. * g.jetSection.y * abs(g.cascadePhase.z) / g.physics.z;
  let mobility = 1. / (1. + .31 * g.fluid.y * g.fluid.y);
  return min(1.64, flow * sqrt(speed / 11.)) * mobility;
}

// Follow the descending parcels in metres across the projected stream.
// In the pool the release phase is evaluated at flight fraction one.
// The wide lobes carry momentum, the narrow ones split their leading edge.
fn smoothCell(p: vec2f) -> f32 {
  let f = fract(p);
  return noise(floor(p) + .5 + f * f * (3. - 2. * f));
}

fn plungeTongue(across: f32, released: Fallen) -> vec2f {
  let lane = across / max(.59, sqrt(g.breakupFlow.w));
  let roll = smoothCell(vec2f(1.36 * lane + 28., clockCells(released, 3.73, 0.)));
  let split = smoothCell(vec2f(3.51 * lane + .42 * roll, clockCells(released, 6.38, 21.)));
  let finger = smoothstep(.12, .88, .58 * roll + .42 * split);
  return vec2f(finger, split - .5);
}

fn plungeThrow(tongue: vec2f, power: f32) -> f32 {
  return g.jetSpray.z * power * (.054 + .336 * tongue.x + .109 * tongue.y);
}

// Bubble clusters stretch over the curling rim. Project in the frame
// of the jet so the same detail moves down the sheet and out onto the
// surface. Filter the smallest cells using the world-space footprint.
fn plungeFroth(p: vec3f, pixel: f32) -> vec3f {
  let tangent = g.impactAxis.xy;
  let axis = vec2f(-tangent.y, tangent.x);
  let along = dot(p.xz, tangent);
  let travel = dot(p.xz, axis) - .76 * (p.y - poolStage());
  let clock = splashClock(0.);
  let size = max(.45, sqrt(g.entrain.z));
  let phase = vec2f(along, travel) / size;
  let q = drifting(phase * 4.34, clock, -vec2f(.64, 5.51));
  let swirl =
    textureSampleLevel(
      grain,
      linear,
      driftAt(driftMoved(driftScaled(q, vec2f(.74)), vec2f(3.1))) / 512.,
      0.,
    ).rg - .5;
  let curl = driftMoved(q, g.raft.y * vec2f(swirl.y, -swirl.x) * 1.32);
  let eddy = driftNoise(curl);
  let body = driftNoise(driftMoved(driftScaled(curl, vec2f(2.16)), swirl * 2.9));
  let fine = driftNoise(driftScaled(driftMoved(curl, vec2f(body * .57)), vec2f(4.74)));
  let cells = driftNoise(driftMoved(driftScaled(curl, vec2f(12.86)), vec2f(eddy, body) * 3.1));
  let mip = smoothstep(.005, .039, pixel / size);
  let air = .49 * eddy + .31 * body + .2 * fine;
  let bead = mix(fine, .5, mip) + .64 * (cells - .5) * (1. - mip);
  // A second projection carries fine bubbles even on nearly vertical
  // faces, where the downward and outward coordinates can cancel.
  let skin = vec2f(.91 * along + .32 * p.y, -.72 * p.y + .83 * dot(axis, p.xz));
  let film =
    textureSampleLevel(
      grain,
      linear,
      driftAt(drifting(skin * 128. / size + 12. * swirl, clock, -vec2f(6., 42.))) / 512.,
      0.,
    ).rg;
  let glint = smoothstep(.71, 1., film.x) * film.y;
  let pores = (film.x - .5) * .77 + glint;
  let lace = 1. - smoothstep(.03, .29, abs(air + .37 * (bead - .5) - .51));
  return vec3f(air, bead, lace * .27 + pores * (1. - smoothstep(.003, .018, pixel / size)));
}

fn plungeLight(froth: vec3f, normal: vec3f, visibility: f32) -> vec3f {
  let sky = skyTint() * (.38 + .34 * max(0., normal.y));
  let beam = lightColor() * visibility * (.041 + .092 * sat(dot(normal, g.sun.xyz)));
  let density = sat(.59 * froth.x + .41 * froth.y);
  let pockets = g.jetAir.y * (.71 * (froth.y - .5) + 1.29 * froth.z);
  let scattering = .32 + 1.03 * froth.x + pockets;
  var bubbleLight = (sky + beam) * max(.24, scattering);
  if (stained()) {
    bubbleLight = stainMilk(bubbleLight, 1.5 * density - .1);
  }
  let hollow = skyTint() * .16 + finishTint() * .08;
  return mix(hollow, bubbleLight, .35 + .65 * smoothstep(.06, .45, density));
}

// Both pools fracture along the boundaries of stationary ice plates.
fn poolFissure(st: vec2f, grainIce: f32) -> f32 {
  let domain =
    st * vec2f(.94, 1.62) + .23 * vec2f(fbm(st * 2.87), fbm(st * 4.74 + 15.)) + .065 * fbm(st * 11.7);
  let q = floor(domain);
  var first = 10.;
  var second = 10.;
  for (var j = -1; j <= 1; j++) {
    for (var k = -1; k <= 1; k++) {
      let cell = q + vec2f(f32(j), f32(k));
      let m = dot(cell, vec2f(3.728, 49.13));
      let center = cell + .13 + .74 * vec2f(hash(m), hash(m + 17.));
      let d = distance(center, domain);
      second = min(second, max(first, d));
      first = min(first, d);
    }
  }
  return exp(-59. * (second - first)) * smoothstep(.22, .68, grainIce);
}
