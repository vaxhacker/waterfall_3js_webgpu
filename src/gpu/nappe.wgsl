// Rectangular jet section at normalized time of flight, shared by the
// refracting crest and the airborne spray. Width here is the projected
// width at the lip. A dense sheet narrows as speed rises. Entrained air
// adds optical area without inventing discharge. Match sim/nappe.ts.
fn waterSection(t: f32, discharge: f32) -> vec2f {
  let reach = g.impactAxis.w * (1.48 + .75 * sqrt(discharge / 10.5));
  let speed = length(vec2f(reach, 2. * g.jetSection.y * t)) / g.physics.z;
  let core = discharge / (g.jetSection.x * speed);
  let spread = 2. * g.jetSection.z * g.jetSection.y * t * t;
  return vec2f(core, select(0., spread / max(.000001, core + spread), discharge > 0.));
}

// Direct glints still see the sharp shadow. Bubbles intercept light
// from a volume around the point, so use a wider receiver for diffuse
// scattering. Four single samples keep the cost to one extra tent filter.
// World-space offsets stay pinned through camera motion and shutter samples.
fn sheetIrradiance(p: vec3f, sharp: f32, depth: f32, gas: f32, phase: f32) -> f32 {
  let weight = sat(g.jetAir.x * (.32 + .9 * gas)) * smoothstep(.01, .19, depth + .1 * gas);
  if (g.detail.w == 0. || weight < .01) {
    return sharp;
  }
  let r = (.045 + .41 * gas + .23 * depth) * (.83 + .34 * phase);
  let a = vec3f(.78, .28, .18) * r;
  let b = vec3f(-.34, .91, .14) * r;
  let wide = .25 * (sprayLight(p + a) + sprayLight(p - a) + sprayLight(p + b) + sprayLight(p - b));
  // An aerated path admits fill from open sky even in the wall's umbra.
  let diffuse = mix(.22 * sharp + .78 * wide, .61, .45 * gas);
  return mix(sharp, diffuse, weight);
}

// Broad forward scattering from a dense cloud, with a narrower lobe for
// light transmitted through individual drops. Clamp the forward cosine
// before the inverse power so looking directly into the sun stays finite.
fn sprayScatter(cosine: f32) -> vec2f {
  let q = 1. - clamp(cosine, -1., 1.);
  let d = vec2f(.16 + 1.2 * q, .04 + 1.6 * q);
  return vec2f(.064, .008) * inverseSqrt(d) / d;
}

// Real drops send most light onward and very little to the side. x: light
// that met one drop, y: light passed about inside a cloud of them. Both
// integrate to one over the sphere, close to the total of the lobes above.
fn dropPhase(cosine: f32) -> vec2f {
  let u = clamp(cosine, -1., 1.);
  let q = 1.36 - 1.2 * u;
  return
    vec2f(min(1.3, .0509 * (1. + 30. * u * u) / (18.2 * q * sqrt(q))), .052 + .0209 / pow(1.25 - u, 1.5));
}

// Share of the sunlight that loose spray turns toward the eye.
fn sprayGlow(cosine: f32) -> f32 {
  let lobes = sprayScatter(cosine);
  let plain = .04 + .39 * lobes.x + .28 * lobes.y;
  if (g.realMist.y <= 0.) {
    return plain;
  }
  let real = dropPhase(cosine);
  return mix(plain, mix(real.x, real.y, .3), g.realMist.y);
}

fn photoSheet() -> bool {
  return g.style.x == 3. || g.style.x == 4.;
}

// At the waterline the two banks pinch the flow. Follow the same profile
// on both sides of the release row, including when the source is the short
// feeder inside the rock. Distances are in metres, time in flight cycles.
fn sillCurrent(x: f32, u: f32, d: f32, lane: f32, t: f32) -> vec3f {
  // A short feeder needs a deeper tuck behind the lip stone. Release
  // it over a longer arc so the margin keeps falling as it clears.
  let tuck = select(0., openWater(), photoSheet() && g.channel.x <= 0.);
  let weight =
    (1. - smoothstep(.05, 1.32, d))
      * (1. - smoothstep(.028, .15 + .16 * tuck, t))
      * smoothstep(0., .35, g.fluid.x);
  if (weight <= 0.) {
    return vec3f(0.);
  }
  let bank = smoothstep(.345 - .047 * tuck, .5, abs(u));
  let bed = sillProfile(x);
  let cut = bed.x;
  let surge = noise(vec2f(2.7 * x + .47 * cut, clockCells(fallFlight(lane), 5.12, 0.))) - .5;
  let rib = g.jetEdge.x * cut;
  let wave = g.brinkLight.x * g.fallMotion.y * surge;
  let roll = weight * openWater();
  // Divert the head down the two flanks of a tooth. The bounded gradient
  // keeps the mapping ordered even at the maximum lip channel setting.
  let pressure = smoothstep(-.39, -.11, lane) * (1. - smoothstep(-.075, .09, lane));
  let side = -.021 * bed.y * g.jetEdge.x * pressure;
  // A rising bank turns the edge inward. Sink the very last strip into
  // the stone, even on flat (non-volumetric) sheets.
  // Between stones that stand beside it the water stays level.
  let edge =
    bank * (1. + .36 * cut) * (roll + weight * g.sugar.w * (1. - g.ice.x)) * select(1., .3, g.channel.x < 0.);
  let moving =
    vec3f(side + .047 * wave, (.054 + .047 * pressure) * rib + .078 * wave, .091 * rib + .042 * wave);
  return moving * roll - edge * vec3f(0., .155 + .142 * tuck, .107);
}

// Carry the roughness of the bed into the moving sheet. Use the integrated
// cycle clock when gravity or fluidity is being modulated.
fn crestPath(across: f32, t: f32, lane: f32, layer: f32, seed: f32) -> vec3f {
  let width = across + seed * 1.91;
  let cut = noise(vec2f(width * 2.37, seed * 6.64)) - .5;
  let bulb = noise(vec2f(2.83 * width + cut, clockCells(fallFlight(lane), 6.48, layer * .31))) - .5;
  let scale = g.jetEdge.x * smoothstep(0., .12, t);
  let lift = (1. - smoothstep(.02, .43, t)) * scale;
  let rib = cut + .36 * bulb;
  return
    vec3f(
      .047 * lift * bulb,
      .093 * lift * rib,
      .117 * lift * rib + t * g.jetEdge.y * (.42 * cut + .29 * bulb),
    );
}

// A broad pressure ridge with a narrower crest. In flight coordinates
// the same parcel stretches vertically as it accelerates. Both interfaces
// must move together, and their shading follows the same relief.
fn waterRidge(x: f32, lane: f32) -> vec3f {
  let size = max(.57, g.breakupFlow.w);
  let along = vec2f(1.51 * x, 5.26 * lane) / size;
  let q = carried(along, RIDGE);
  let p = floor(q) + .5 + smoothstep(vec2f(0.), vec2f(1.), fract(q));
  let roll = textureSampleLevel(grain, linear, p / 512., 0.).rg - .5;
  let curl = carried(along * vec2f(2.47, 1.94) + 1.49 * vec2f(roll.y, -roll.x), RIDGE_CURL);
  let split = textureSampleLevel(grain, linear, curl / 512., 0.).rg - .5;
  return vec3f(.69 * roll + .31 * split, split.x);
}

// Air drag is linear over the short life of one spray particle. Solve
// displacement by integrating dv/dt = −g − βv, with the ballistic limit
// handled explicitly to avoid cancellation at very small β.
fn flightIntegral(beta: f32, time: f32) -> vec2f {
  // Height is v₀ A − g B, where A=(1−exp(−βt))/β and B=(t−A)/β. As drag vanishes
  // the velocity integral A tends to t and the gravity integral B to t²/2.
  let x = beta * time;
  if (x < .25) {
    // In f32 (time-travel)/beta loses precision twice for small x.
    // Evaluate the gravity term first, then derive travel from it.
    // Expanding exp(−x) cancels the first two terms on paper. That leaves B/t² =
    // (x−1+exp(−x))/x² = 1/2 − x/6 + x²/24 − … . At x=.0001 the series gives
    // .499983, while direct f32 subtraction can even reverse the sign.
    let loss = .5 - x * (1. / 6. - x * (1. / 24. - x * (1. / 120. - x / 720.)));
    return vec2f(time * (1. - x * loss), time * time * loss);
  }
  let travel = (1. - exp(-x)) / beta;
  return vec2f(travel, (time - travel) / beta);
}

// Return an arc ending on the surface. Start with the no-drag time,
// then refine the positive root of y(t)=0, away from the launch root.
fn sprayDuration(speed: f32, beta: f32) -> f32 {
  let free = 2. * speed / g.physics.x;
  let x = beta * free;
  if (x < .045) {
    return free * (1. - x / 6. + x * x / 18.);
  }
  // For a 5 m/s launch at g=10 m/s², the drag-free flight takes 1 s. At β=1, 2 and
  // 4 per second, two steps give .8742, .7968 and .7054 s, respectively, agreeing
  // with bisection of the descending arc.
  var t = free * (.5 + .5 / (1. + .28 * x));
  for (var i = 0; i < 2; i++) {
    let motion = flightIntegral(beta, t);
    let y = speed * motion.x - g.physics.x * motion.y;
    let v = speed * exp(-beta * t) - g.physics.x * motion.x;
    // Newton's step is t - y/v. On the way down v is negative, so a drop still above
    // the surface needs more time. The lower bound keeps the iteration away from the
    // other root at launch.
    t = clamp(t + y / max(.00001, -v), .5 * free, free);
  }
  return t;
}

// Convert hydraulic core depth to an inward distance. A smooth saturation
// near the head keeps low-gravity, high-Q scenes inside the stone outlet.
// The air envelope increases the apparent section below the turn.
fn fallingDepth(t: f32, section: vec2f, feed: f32) -> f32 {
  let wet = smoothstep(.0, .76, feed);
  let depth = section.x;
  let reference = .32 / (1. + t * 1.5);
  let water = mix(reference, .65 * depth / (.56 + depth), g.jetSection.w);
  let shell = .12 * t * t * section.y;
  let trim = clamp(sqrt(g.breakup.x / .118), .34, 1.7);
  return min(.94, (.048 + water + shell) * trim * g.jetSpray.y) * wet;
}

// The two interfaces meet at the margins. Use the same chord when
// measuring the optical path through the contracted sheet.
fn sectionChord(x: f32) -> f32 {
  let radius = smoothstep(.32, .5, abs(x));
  return sqrt(max(0., 1. - radius * radius));
}

// At the brink the free surface faces up. As the vertical speed grows,
// rotate the cross-section with the tangent of the falling stream. Taper
// the very last strip to a common seam at both sides of the volume.
fn depthOffset(t: f32, x: f32, feed: f32, back: bool, throwDistance: f32) -> vec3f {
  let section = waterSection(t, feed);
  let h = fallingDepth(t, section, feed);
  let chord = sectionChord(x);
  let outward = normalize(vec3f(0., max(.01, throwDistance), 2. * g.jetSection.y * t));
  let raise = .23 * smoothstep(.12, .72, t);
  // At release the top skin must start on channelSurface, independently
  // of bulk. The underside enters the rock and the two edges still meet.
  // Without this return, the first free row could drop by half a section.
  let shoulder = .5 * (1. - chord) * (1. - smoothstep(0., .15, t));
  let position = raise - .5 + select(.5, -.5, back) * chord + shoulder;
  return h * outward * position;
}

fn impactTongue(across: f32, cycle: Fallen, flow: f32) -> vec2f {
  let span =
    mix(.13 + .87 * flow, 1., g.ice.x)
      * (.94 + g.cascadePhase.w)
      * mix(1., min(2.5, g.fallShape.y), g.fallShape.x);
  return plungeTongue(across * span, cycle);
}

// Layer-specific lobes just above the pool. Bigger fingers throw out
// farther. New lobes arrive with the moving sheet, independent of frame rate.
fn impactFan(x: f32, across: f32, cycle: Fallen, t: f32, layer: f32, flow: f32, tongue: vec2f) -> vec3f {
  let power = plungePower(flow);
  // Bend the arriving water in the last metre. Starting the full fan
  // high above the pool folds adjacent strips across one another.
  let wet = openWater();
  let head =
    mix(smoothstep(.926 - .104 * tongue.x, 1.006, t), smoothstep(.961 - .045 * tongue.x, 1., t), wet);
  let energy = g.jetSpray.z * head * power;
  let outer = smoothstep(.15, .5, abs(x));
  let lateral = outer * sign(x);
  var side =
    mix(
      .24 * tongue.y + lateral * (.05 + .26 * tongue.x),
      .045 * tongue.y + lateral * (.11 + .14 * tongue.x),
      wet,
    );
  if (g.fallRibbons.y > 0.) {
    // Flare about each ribbon's own centre. Bound lateral travel by
    // the spacing so a narrow pleat cannot fold across its neighbours.
    let band = g.fallRibbons.x;
    let phase = 2. * PI * (x + .5) * band;
    let flare = min(.135, .27 * g.impactSpan.x / band) * sat(2. * g.fallShape.x * g.fallRibbons.y);
    side -= flare * sin(phase) * (.44 + .94 * tongue.x);
  }
  let axis = g.impactAxis.xy;
  let downstream = vec2f(-axis.y, axis.x);
  // Land in the hollow of plungeSurface, just behind the raised roller.
  let thrust = plungeThrow(tongue, power) * mix(1., .78, wet);
  let spread = axis * side * energy + downstream * head * thrust;
  // Both skins of the core stay together below the surface. The outer
  // filaments curl back up independently as they meet the displaced pool.
  var lift = .12 * energy * tongue.y;
  if (layer > .5) {
    let spray = noise(vec2f(across * 6.41 + layer * 4., clockCells(cycle, 8.27, 0.)));
    let turn = energy * smoothstep(.907, .996, t) * (1. - smoothstep(.996, 1.046, t));
    lift += turn * (spray - .3) * .85;
  }
  return vec3f(spread.x, lift, spread.y);
}
