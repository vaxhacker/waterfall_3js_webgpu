/** Around every leg of a deer in the water the surface rises a little, and a
 * small ring runs out from it. */
fn wadersContact(p: vec2f, pixel: f32) -> vec3f {
  var result = vec3f(0.);
  let fine = 1. - smoothstep(.012, .05, pixel);
  for (var i = 0u; i < 9u; i++) {
    let legs = g.waders[i];
    let along = legs.xy - legs.zw;
    let tall = 1.37 * length(along);
    if (tall == 0.) {
      break;
    }
    let away = p - .5 * (legs.xy + legs.zw);
    if (dot(away, away) > 1.7 * tall * tall) {
      continue;
    }
    let fore = normalize(along);
    let side = vec2f(fore.y, -fore.x);
    for (var k = 0; k < 2; k++) {
      let d = p - select(legs.zw, legs.xy, k == 0);
      let across = dot(d, side);
      let leg = vec2f(across - .1 * tall * select(-1., 1., across > 0.), dot(d, fore));
      let r = length(leg) / tall;
      let out = (side * leg.x + fore * leg.y) / max(.001, r * tall);
      let wave =
        .055 * sin(58. * r - 3.1 * g.eye.w - 2.4 * f32(i) - f32(k)) * exp(-6.5 * r) * sat(3. * g.waves.x);
      result += vec3f(out * fine * (wave + .12 * exp(-30. * r)), .34 * (1. - smoothstep(.02, .16, r)));
    }
  }
  return vec3f(result.xy, min(.5, result.z));
}

// A small ring travels out as the lower jaw closes. At the lips the
// surface climbs toward the muzzle. A bank drinker can have four dry feet.
fn drinkingContact(p: vec2f, pixel: f32) -> vec3f {
  var result = vec3f(0.);
  let fine = 1. - smoothstep(.008, .035, pixel);
  for (var i = 0u; i < 9u; i++) {
    let sip = g.sips[i];
    if (all(sip.zw == vec2f(0.))) {
      break;
    }
    let d = p - sip.xy;
    if (dot(d, d) > .16) {
      continue;
    }
    let r = length(d);
    let touch = length(sip.zw);
    let angle = 49. * r + 1.4;
    let wave = dot(sip.zw, vec2f(sin(angle), -cos(angle)));
    let slope = .072 * wave * exp(-6. * r) * smoothstep(0., .035, r) * (1. - smoothstep(.25, .4, r));
    let edge = touch * (1. - smoothstep(.012, .064, r));
    result += vec3f(d / max(.002, r) * fine * (.13 * edge + slope * sat(3. * g.waves.x)), .28 * edge);
  }
  return result;
}

@group(1) @binding(0) var<storage, read> field: array<vec4f>;
@group(1) @binding(1) var opaque: texture_2d<f32>;
@group(1) @binding(2) var depth: texture_depth_2d;
@group(1) @binding(3) var mirror: texture_2d<f32>;
@group(1) @binding(6) var mirrorDepth: texture_depth_2d;

struct Pool {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) foam: vec2f,
  @location(3) bank: vec2f,
  @location(4) glint: f32,
  @location(5) surge: vec3f, // upward wave speed, lingering spray and liquid fraction
  @location(6) roller: vec2f, // entrained air and signed distance from jet
  @location(7) beacons: f32,
  @location(8) riseSpeed: f32,
  @location(9) foamVelocity: vec2f,
  @location(10) film: f32,
  @location(11) shelter: f32,
}

fn cell(p: vec2i) -> vec4f {
  let n = i32(g.detail.x);
  let q = clamp(p, vec2i(0), vec2i(n - 1));
  return field[q.y * n + q.x];
}

fn heightAt(p: vec2i, center: f32) -> f32 {
  let sample = cell(p);
  return select(sample.x, center, sample.z < 0.);
}

// The wave solver marks solid cells with negative foam. Take the gradient
// of that mask over two physical radii to soften the stepped collision grid.
fn bankAt(p: vec2i, r: f32) -> vec2f {
  let a = vec2i(max(1, i32(round(r))), 0);
  let b = vec2i(max(1, i32(round(r * .707))));
  let c = vec2i(-b.x, b.y);
  let axis =
    vec2f(sat(-cell(p + a).z) - sat(-cell(p - a).z), sat(-cell(p + a.yx).z) - sat(-cell(p - a.yx).z));
  let diag = sat(-cell(p + b).z) - sat(-cell(p - b).z);
  let other = sat(-cell(p + c).z) - sat(-cell(p - c).z);
  return (axis + .707 * vec2f(diag - other, diag + other)) * .414;
}

// Each of the wheel's 24 blades strikes the upstream edge of the pool,
// then draws water away as it clears the downstream edge. The two roots
// of the rim/waterline intersection set both the sites and the phase.
fn paddleWake(coord: vec2f) -> vec4f {
  let hub = g.wheelHub;
  let drive = g.isleTurn.z;
  let span = 1.79 * hub.w;
  let offset = coord - hub.xz;
  if (dot(offset, offset) > 9. * span * span) {
    return vec4f(0.);
  }
  let mouth = sqrt(max(0., span * span - hub.y * hub.y));
  let angle = acos(sat(hub.y / span));
  let axis = sign(drive) * vec2f(cos(g.isleTurn.x), -sin(g.isleTurn.x));
  let axle = vec2f(-axis.y, axis.x);
  let strip = dot(offset, axle);
  let fromEdge = offset - axle * clamp(strip, -.35 * hub.w, .35 * hub.w);
  let omega = 24. * abs(drive);
  // A scooped blade's copper lip leads its centreline by 0.034 rad.
  let stroke =
    select(omega * g.eye.w, 24. * sign(drive) * g.forgeGear.x, g.forgeBase.w > 0.) - 24. * sign(drive) * .034;
  let c = sqrt(g.physics.x * min(g.timing.w, .27 * span)) * g.waves.y;
  let k = min(omega / max(.12, c), 1.8 * g.detail.x / g.pool.x);
  let strength = sat(mouth * abs(drive) * 2.5) * (1. - g.ice.x);
  var response = vec4f(0.);
  for (var side = -1.; side < 2.; side += 2.) {
    let d = fromEdge - side * mouth * axis;
    let r = sqrt(dot(d, d) + .0025);
    let phase = stroke - 24. * side * angle - k * r;
    let attenuation = 2.1 / span;
    let envelope = exp(-attenuation * r) * strength;
    let crest = cos(phase);
    let height = -side * .045 * envelope * hub.w;
    let slope = (k * sin(phase) - attenuation * crest) * d / r;
    let churn = envelope * (.76 + .87 * envelope + .33 * crest);
    response += vec4f(height * crest, height * slope, churn);
  }
  return response;
}

// The grid propagates long waves. Short capillary ripples below its
// resolution bend the reflection. Travel is radially outward from each
// contact. Adjacent trains cross instead of reflecting at strand edges.
fn silverWakes(p: vec2f, pixel: f32, stream: f32, radius: f32) -> vec2f {
  let drive =
    ingredientShare(2.)
      * g.metalFoot.w
      * min(1., stream)
      * g.waves.x
      * sqrt(g.hydraulic.y)
      * (1. - g.ice.x)
      * sat(5. * abs(g.cascadePhase.z));
  let width = max(.006, 2. * (radius - .11));
  let pitch = width / g.bowTrim.z;
  let q = landing(p + vec2f(0., .12), g.jetFlight.x, landingSpeed(), g.ice.x, g.impactSpan, g.impactAxis);
  let at = q * vec2f(radius, g.impactAxis.z);
  if (drive < .0001 || abs(at.y) > 1.9 || abs(at.x) > .5 * width + 1.45 || pixel > .1 || pitch < .065) {
    return vec2f(0.);
  }
  let count = g.bowTrim.z;
  let phase = clockPaced(beadFlight(1.), 1.18);
  let k = 24. / sqrt(g.metalFoot.z);
  let omega = sqrt(g.physics.x * k + .001 * g.fluid.z * k * k * k / 13534.);
  let frequency = clockPaced(clockPaced(clockPaced(splashClock(0.), omega), g.physics.z), g.waves.y);
  let blur = (1. - smoothstep(.49, 2.4, pixel * k)) * smoothstep(.065, .29, pitch);
  let along = at.x / pitch + .5 * count;
  var tilt = vec2f(0.);
  for (var j = -2; j <= 2; j++) {
    let i = clamp(floor(along), 0., count - 1.) + .5 + f32(j);
    if (i < 0. || i > count) {
      continue;
    }
    // Moving centres fade into a travelling echo with a fixed centre.
    let gap = at - vec2f((i - .5 * count) * pitch, 0.);
    let slide = silverDrift(i, phase, g.bowTrim.w) * pitch * exp(-1.24 * dot(gap, gap));
    let d = gap + vec2f(slide, 0.);
    let r = sqrt(dot(d, d) + .0036);
    let edge = 1. - smoothstep(.78, 1.45, r);
    let angle = clockLater(clockLater(clockPaced(frequency, -1.), k * r), i * 1.71);
    let second = clockSum(clockPaced(angle, 1.46), clockPaced(frequency, -.24));
    let train = cos(clockAngle(angle, 1., 0.)) + .41 * sin(clockAngle(second, 1., i * 4.3));
    let wake = edge * exp(-2.17 * r) * smoothstep(.045, .15, r);
    tilt += d * (wake * train / r);
  }
  return mat2x2f(g.impactAxis.xy, vec2f(-g.impactAxis.y, g.impactAxis.x)) * tilt * (.29 * blur * drive);
}

// The glass in TENSION walks the Young–Laplace profile by arc length.
// A pool pixel knows horizontal distance instead. In capillary lengths,
// x(s)=s+4p/(1+p)-extra, p=q exp(-2s). Start with a rational approximation
// that matches the contact tangent and far offset, then invert by Newton.
fn wallHeight(x: f32, bend: f32) -> f32 {
  let q = bend * bend;
  let extra = 4. * q / (1. + q);
  let c = .5 * (1. + q);
  let b = x + extra - c;
  var arc = .5 * (b + sqrt(b * b + 4. * c * x));
  for (var j = 0; j < 2; j++) {
    let p = q * exp(-2. * arc);
    let a = p / (1. + p);
    arc -= (arc + 4. * a - extra - x) / (1. - 8. * a * (1. - a));
  }
  let z = bend * exp(-arc);
  return 4. * z / (1. + z * z);
}

// Average the signed slope over the wet part of the pixel. At very high
// magnification use the tangent itself to avoid subtracting equal heights.
fn wallFilm(gap: f32, pixel: f32, film: vec4f) -> f32 {
  if (film.y == 0. || pixel >= 12. * film.x || gap >= 12. * film.x + .5 * pixel) {
    return 0.;
  }
  let x = gap / film.x;
  let w = pixel / film.x;
  if (w < .002) {
    let y = wallHeight(x, film.y);
    return y * sqrt(1. - .25 * y * y) / (1. - .5 * y * y);
  }
  let lo = max(0., x - .5 * w);
  let hi = x + .5 * w;
  let fall = wallHeight(lo, film.y) - wallHeight(hi, film.y);
  return fall / (hi - lo) * (1. - smoothstep(3., 12., w));
}

// The grid cannot resolve millimetre ripples. Sample a circular packet at
// k=1/ℓ from the same hits as impactWakes. Its amplitude falls with the
// circumference and with viscous loss exp(-2νk²t). Fade before aliasing.
fn capillaryWake(at: vec2f, age: f32) -> vec2f {
  let film = g.capillary;
  let d = length(at);
  let r = select(.5 * (film.x + d * d * g.capillaryTrain.z), d, d > film.x);
  let path = (r - film.z * age) * g.capillaryTrain.z;
  if (abs(path) > 26.) {
    return vec2f(0.);
  }
  let loss = exp(-.014 * path * path - g.capillaryTrain.w * age);
  let far = 1. - smoothstep(.85, 1.2, age);
  let wave = cos(path) - (.028 * path + .5 * film.x / (film.x + r)) * sin(path);
  return at / max(d, film.x) * (wave * far * loss * inverseSqrt(1. + r * g.capillaryTrain.z));
}

fn capillaryPower(pixel: f32, water: f32) -> f32 {
  return water * g.waves.x * g.wakeSize.x * (1. - smoothstep(.48, 2., pixel * g.capillaryTrain.z));
}

fn fineWakes(p: vec2f, pixel: f32, water: f32) -> vec2f {
  let film = g.capillary;
  if (film.w == 0. || water == 0. || pixel >= 2. * film.x) {
    return vec2f(0.);
  }
  var tilt = vec2f(0.);
  for (var j = 0; j < 8; j++) {
    let hit = g.rings[j];
    let age = g.eye.w - hit.z;
    if (hit.w > 0. && age >= 0. && age < 1.2) {
      let at = p - hit.xy - vec2f(0., g.wakeWave.y * age);
      tilt += capillaryWake(at, age) * sqrt(hit.w);
    }
  }
  let slope = .26 * film.w * capillaryPower(pixel, water) * tilt;
  return slope * inverseSqrt(1. + dot(slope, slope));
}

// Short trains escape the aerated lip of the roller. Keep them on the wet
// ribbons of the entering sheet, in the frame of the curved landing band.
// Stagger each pulse along the crest so the whole bank never fires at once.
fn landingRipples(along: f32, lane: vec2f, radius: f32, stream: f32, pixel: f32, water: f32) -> vec2f {
  let drive = g.capillaryTrain.x * water * lane.y * min(1., stream) * min(1., 5. * abs(g.cascadePhase.z));
  if (drive <= 0. || pixel >= 2. * g.capillary.x || abs(along) >= 1.1) {
    return vec2f(0.);
  }
  let depth = g.impactAxis.z;
  let d = abs(lane.x) * depth - .32 * (.4 + .6 * depth);
  if (d <= 0. || d > 1.2 * g.capillary.z + 26. * g.capillary.x) {
    return vec2f(0.);
  }
  let x = along * radius;
  let age = 1.2 * fract(g.capillaryTrain.y + .16 * sin(4.72 * x) + .05 * sin(9.34 * x));
  let out = vec2f(-g.impactAxis.y, g.impactAxis.x) * sign(lane.x);
  let edge = (1. - smoothstep(.74, 1.1, abs(along))) * smoothstep(0., .074, age) * smoothstep(0., .036, d);
  return capillaryWake(out * d, age) * (.18 * edge * drive * capillaryPower(pixel, 1.));
}

// A narrow hollow under each entering tongue feeds the raised, aerated
// roller just downstream. Spread its footprint on coarse meshes so narrow
// pressure peaks cannot skip from one vertex to the next.
fn plungeSurface(p: vec2f, q: vec2f, power: f32, radius: f32, cellSize: f32) -> vec3f {
  let along = q.x * radius;
  let tongue = plungeTongue(along, fallFlight(1.));
  let lane = impactLane(q, radius, g.impactAxis, g.fallRibbons, g.fallShape.x, g.fallNotches);
  let pulse = landingPulse(p.x, lane.x, g.eye.w);
  let surge = pulse.x * g.raft.w;
  let thrust = plungeThrow(tongue, power) * ingredientShare(0.) * (1. - g.ice.x);
  let width = (.4 + .6 * g.impactAxis.z) * (.71 + .29 * power);
  let d = (lane.x * g.impactAxis.z - .78 * thrust) / width - .116 * surge;
  let spread = 1. + cellSize * cellSize * 17.;
  let fringe = 1. - smoothstep(.79, 1.09 + .14 / radius, abs(q.x));
  let wet = fringe * lane.y;
  let fine = 1. - smoothstep(.064, .17, cellSize);
  let roll = smoothCell(vec2f(3.6 * along + .57 * tongue.y, clockCells(splashClock(0.), -4.71, d * 2.36)));
  let turn = .226 + .074 * tongue.x + .14 * (roll - .5);
  let shoulder = exp(-11.4 * (d - turn) * (d - turn) / spread);
  let hollow = exp(-37. * d * d / spread);
  let backwash = exp(-7.8 * (d + .34) * (d + .34) / spread);
  let curl = exp(-5.4 * (d - .58) * (d - .58)) * sin(clockAngle(fallSeconds(0.), -8., d * 13.4) + roll * 5.7);
  let burst = fine * .104 * g.raft.w * pulse.y + .235 * (roll - .5) + .147 * surge;
  let head = (.135 + .141 * tongue.x + burst) * shoulder - .068 * hollow + .117 * backwash + .055 * curl;
  let foam = wet * sat(.63 * backwash + 1.07 * shoulder + .53 * hollow + .32 * curl);
  return vec3f(wet * head / sqrt(spread), foam, d);
}

fn gridPosition(ij: vec2i, n: u32) -> vec2f {
  return (vec2f(ij) / f32(n) - 0.5) * g.pool.x + vec2f(0., g.pool.y);
}

@vertex
fn poolVS(@builtin(vertex_index) id: u32) -> Pool {
  var o = waveVertex(id);
  if (atLake()) {
    o.film = lakeDepth(id);
    o.shelter = lakeShelter(id);
  }
  return o;
}

fn waveVertex(id: u32) -> Pool {
  let n = u32(g.detail.x);
  let ij = vec2i(i32(id % (n + 1u)), i32(id / (n + 1u)));
  let coord = gridPosition(ij, n);
  let data = cell(ij);
  let calm = lakeCalm(coord);
  let d = vec2i(1, 0);
  // Mirror solid neighbours here as in the solver, so the zero stored on
  // land cannot produce a false slope at the edge of a passing wave.
  let cells = f32(n) / g.pool.x;
  let slope =
    vec2f(
      heightAt(ij + d, data.x) - heightAt(ij - d, data.x),
      heightAt(ij + d.yx, data.x) - heightAt(ij - d.yx, data.x),
    ) * (.5 * cells);
  let t = g.eye.w;
  let bank = .62 * bankAt(ij, .18 * cells) + .38 * bankAt(ij, .42 * cells);
  let feed = arrivalFlow(1.) * flowPulse(-g.fallPace.z);
  let stream = sqrt(feed / 10.5);
  let projection = landingSpeed();
  let delta = landing(coord, g.jetFlight.x, projection, g.ice.x, g.impactSpan, g.impactAxis);
  let ring = plungeRing(delta, feed);
  let scale = g.waves.x * (1. - g.crystal.w * smoothstep(.35, .96, g.ice.x));
  var wake = impactWakes(coord, t);
  var foam = data.z;
  if (g.wheelHub.w > 0. && g.isleTurn.z != 0.) {
    let mill = paddleWake(coord);
    wake += mill.xyz;
    if (foam >= 0.) {
      foam = max(foam, mill.w);
    }
  }
  // Project the analytic swells onto the bank tangent, leaving the
  // reflected finite-difference wave and its pressure at the wall intact.
  let wave = poolSwell(coord + bank * .16) + wake;
  let funnel = whirlSurface(coord);
  var h = (wave.x + data.x + ring) * scale;
  var grad = (slope + wave.yz - bank * dot(wave.yz, bank)) * scale;
  var roller = vec2f(0.);
  let power = plungePower(stream);
  let strike = openWater() * power * sqrt(g.hydraulic.y) * min(1.35, scale);
  let strength =
    min(1.73, strike)
      * (1. - .71 * sat(length(bank)))
      * select(0., 1., data.z >= 0.)
      * (1. - divertedShare(delta.x, g.strikes));
  let radius = landingRadius(projection, g.ice.x, g.impactSpan);
  if (strength > 0. && abs(delta.x) * radius < 1.09 * radius + .14 && abs(delta.y) * g.impactAxis.z < 5.) {
    let step = 1. / cells;
    let jump = plungeSurface(coord, delta, power, radius, step);
    // Use the same centred stencil as the simulated free surface. This
    // also includes curvature of the brink and the changing local throw.
    var tilt = vec2f(0.);
    for (var side = 0; side < 2; side++) {
      let axis = select(vec2f(step, 0.), vec2f(0., step), side > 0);
      let a = landing(coord - axis, g.jetFlight.x, projection, g.ice.x, g.impactSpan, g.impactAxis);
      let b = landing(coord + axis, g.jetFlight.x, projection, g.ice.x, g.impactSpan, g.impactAxis);
      let lo = plungeSurface(coord - axis, a, power, radius, step);
      let hi = plungeSurface(coord + axis, b, power, radius, step);
      tilt[side] = .5 * cells * (hi.x - lo.x);
    }
    h += strength * jump.x;
    grad += strength * (tilt - .71 * bank * dot(tilt, bank));
    roller = vec2f(sat(strength * jump.y), jump.z);
  }
  if (strength > 0. && g.channel.x <= 0. && g.style.w != 12. && g.plunging.z == 0.) {
    let jets = vec4f(g.entrain.w, g.fallShape.xy, g.fallPath.w);
    let branch = sidePressure(delta, radius, g.impactAxis, jets, t, g.rockLand);
    let loose = strength * (1. - roller.x);
    h += .29 * loose * branch.x;
    grad += .29 * loose * branch.yz;
    roller.x = sat(roller.x + 2.7 * loose * branch.x);
    if (foam >= 0.) {
      foam = max(foam, loose * branch.x * mix(1., sat(g.bubbleFeed.x), g.bubbleSkin.x));
    }
  }
  if (data.z >= 0. && g.rockLand[0].w + g.rockLand[1].w + g.rockLand[2].w > 0.) {
    let jets = vec4f(g.entrain.w, g.fallShape.xy, g.fallPath.w);
    let branch = rockPressure(coord, g.impactAxis, jets, t, g.rockLand);
    let loose = openWater() * plungePower(1.) * sqrt(g.hydraulic.y) * min(1.35, scale) * (1. - roller.x);
    h += .29 * loose * branch.x;
    grad += .29 * loose * branch.yz;
    roller.x = sat(roller.x + 2.7 * loose * branch.x);
    foam = max(foam, loose * branch.x * mix(1., sat(g.bubbleFeed.x), g.bubbleSkin.x));
  }
  if (data.z >= 0. && strike > 0.) {
    let branch = strikePressure(coord, g.impactAxis, t, g.strikes);
    let loose = min(1.73, strike) * (1. - roller.x);
    h += .29 * loose * branch.x;
    grad += .29 * loose * branch.yz;
    roller.x = sat(roller.x + 2.7 * loose * branch.x);
    foam = max(foam, loose * branch.x * mix(1., sat(g.bubbleFeed.x), g.bubbleSkin.x));
  }
  // Mercury carries little entrained air. Instead a curved mirror climbs
  // the outside of each jet, with a shallow trough and a spreading lip.
  let metalForce =
    ingredientShare(2.)
      * (1. - g.ice.x)
      * min(1.45, stream)
      * sqrt(g.hydraulic.y)
      * sat(5. * abs(g.cascadePhase.z));
  if
    (metalForce > 0.
      && g.metalFoot.y > 0.
      && data.z >= 0.
      && abs(delta.x) < 1.14
      && abs(delta.y) * g.impactAxis.z < 2.6)
  {
    let pull = g.quicksilver.w * sqrt(sat(g.fluid.z / 485.)) * smoothstep(.012, .8, g.physics.z);
    let q = landing(coord + vec2f(0., .12), g.jetFlight.x, projection, g.ice.x, g.impactSpan, g.impactAxis);
    let section = vec4f(g.bowTrim.zw, pull, g.metalFoot.z);
    let depth = g.impactAxis.z;
    let foot = silverFoot(q, radius, depth, 1. / cells, clockPaced(beadFlight(1.), 1.18), section);
    let axes = mat2x2f(g.impactAxis.xy, vec2f(-g.impactAxis.y, g.impactAxis.x));
    let r = foot.z;
    let d2 = dot(foot.xy, foot.xy) / (r * r);
    let core = exp(-.81 * d2);
    let dip = exp(-.19 * d2);
    let scaleRise = g.metalFoot.y * metalForce * mix(.64, 1., sat(pull)) * (1. - .8 * sat(length(bank)));
    let bell = scaleRise * foot.w;
    let height = bell * (1.38 * core - .46 * dip);
    let slopeAt = bell * (-2.2356 * core + .1748 * dip) * foot.xy / (r * r);
    let spread = exp(-2.44 * pow(abs(q.x), 6.) - 15. * foot.y * foot.y);
    let apron = .42 * scaleRise * spread;
    h += height + apron;
    grad += axes * (slopeAt + vec2f(0., -30. * apron * foot.y));
  }
  if (g.sugar.w > 0.) {
    // The buckling tip pushes up a short elliptical mound. Its derivative
    // bends the reflected strand with the moving contact line.
    let span = radius;
    let halfWidth = span - .11;
    let pitch = max(.16, 2. * halfWidth / g.syrup.z);
    let bend = syrupBend(1., -.72 + .63 * delta.x * span / pitch);
    let offset =
      landing(coord - bend - vec2f(0., .12), g.jetFlight.x, projection, g.ice.x, g.impactSpan, g.impactAxis);
    let radii = vec2f(span * 1.24 + .14, .32 + .24 * g.impactAxis.z);
    let axes = mat2x2f(g.impactAxis.xy, vec2f(-g.impactAxis.y, g.impactAxis.x));
    let local = offset * vec2f(span, g.impactAxis.z) / radii;
    let r2 = dot(local, local);
    let rise = g.fallMotion.w * min(1.22, stream) * (1. - .81 * g.syrup.x) * (1. - g.ice.x);
    let mound = rise * .41 * exp(-r2);
    let shoulder = rise * .33 * exp(-1.9 * (r2 - 1.18) * (r2 - 1.18));
    let slopeAt = (-2. * mound - 7.6 * (r2 - 1.18) * shoulder) * local / radii;
    // Resolve separate mounds when a wide lip has formed several cords.
    let angle = 2. * PI * syrupLane(offset.x * span / pitch, fallFlight(1.));
    let foot = smoothstep(.23, .62, pitch) * g.syrup.y * (1. - smoothstep(.7, 1.08, abs(offset.x)));
    let coil = .94 * rise * foot * exp(.61 * (cos(angle) - 1.) - 1.68 * local.y * local.y);
    let tilt = coil * vec2f(-.61 * 2. * PI * sin(angle) / pitch, -3.36 * local.y / radii.y);
    let damp = .51 + .36 * g.syrup.x;
    h = mix(h, h * damp + mound + shoulder + coil, g.sugar.w);
    grad = mix(grad, grad * damp + axes * (slopeAt + tilt), g.sugar.w);
  }
  if (ingredientShare(12.) > 0.) {
    let wind = vec2f(.88, -.47);
    let ridge = dot(coord, wind) * 9. + 1.62 * sin(coord.y * 2.08) + noise(coord * 4.1) * .53;
    let strength = ingredientShare(12.) * g.sand.w * (1. - .54 * g.sand.y);
    h = .21 * h + .037 * strength * sin(ridge);
    grad = .21 * grad + .333 * strength * cos(ridge) * wind;
  }
  let freshness = foamLiquid(data.w);
  let lift = g.bubbleBody.z * g.bubbleSkin.x * openWater() * g.fx.y;
  h += lift * max(0., foam) * (.23 + .77 * freshness);
  h += funnel.x;
  grad += funnel.yz;
  var foamVelocity = vec2f(0.);
  if (g.bubbleSkin.x > 0. && openWater() > 0. && g.fx.y > 0.) {
    let flow = feed / 10.5 * (1. - g.ice.x) * min(1.5, abs(g.cascadePhase.z));
    let carried =
      foamCurrent(
        coord,
        delta,
        t,
        flow,
        g.impactAxis.xy,
        vec2f(radius, g.impactAxis.z),
        g.raft.y,
        g.river.x,
        g.whirl,
        g.funnel.y,
        g.bubbleSkin.x,
        g.labEddies[0],
        g.labWake,
      );
    foamVelocity = (carried - bank * dot(bank, carried)) * g.raft.x * (1. - g.ice.x) * g.syrup.x;
  }
  var film = -1.;
  if (g.checkTone.y > 0.) {
    let floor = floorSample(coord);
    film = floor.y;
    let scale = smoothstep(.0, .21, film);
    // Oscillations ride on top of the conserved water. The bed remains
    // exposed where no water has arrived, even with a very large swell.
    h = floor.x + film + clamp(h * scale, -.45 * film, .45 * film);
    grad = floorGradient(coord, 1.) + grad * scale;
    foamVelocity = floor.zw / max(.0001, film);
    foam *= smoothstep(.001, .051, film);
    roller.x *= smoothstep(.001, .083, film);
  }
  if (calm < 1.) {
    h *= calm;
    grad *= calm;
    foam = max(0., foam) * calm;
    roller *= calm;
  }
  if (inGorge()) {
    // The short fall stirs its pool only a little.
    let off = coord - GORGE_LANDING;
    let quiet = 1. - .75 * exp(-1.2 * dot(off, off));
    h = mix(poolStage(), h, quiet);
    grad *= quiet;
  }
  let at = lakeReach(ij, coord, n);
  let world = warp(vec3f(at.x, h, at.y));
  return
    Pool(
      clip(world),
      world,
      vec3f(-grad.x, 1., -grad.y),
      vec2f(foam, h),
      bank * calm,
      sat(20. * scale * (wake.x + ring)),
      vec3f(sat(data.y * scale), rockWetness(data.w), freshness),
      roller,
      webBeacons(world),
      data.y * scale,
      foamVelocity,
      film,
      0.,
    );
}

fn readDepth(uv: vec2f) -> f32 {
  let size = vec2i(textureDimensions(depth));
  return textureLoad(depth, clamp(vec2i(uv * vec2f(size)), vec2i(0), size - 1), 0);
}

fn point(uv: vec2f, z: f32) -> vec3f {
  let p = g.inv * vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), z, 1.);
  return p.xyz / p.w;
}

// The sampler repeats. Half a texel in, a small mirror cannot blend its last
// row with the opposite edge.
fn mirrorAt(uv: vec2f) -> vec3f {
  let rim = .5 / vec2f(textureDimensions(mirror));
  return textureSampleLevel(mirror, linear, clamp(uv, rim, 1. - rim), 0.).rgb;
}

// Take a step inside the picture. Toward its edge the step shrinks with the
// room left there: what lies near the edge is drawn out, 2.5 times at most,
// and never turns back or repeats. The sampler repeats: stay half a pixel in.
fn within(uv: vec2f, shift: vec2f) -> vec2f {
  let room = select(uv, 1. - uv, shift > vec2f(0.)) / max(abs(shift), vec2f(.00001));
  let rim = .5 / vec2f(textureDimensions(opaque));
  return clamp(uv + shift * (1. - exp(-.6 * room)), rim, 1. - rim);
}

// The mirror covers the whole picture, including when Photo tiles the view.
fn mirrorUV(uv: vec2f) -> vec2f {
  if (g.sampling.w > 0.) {
    return (uv - g.photoUV.zw) / g.photoUV.xy;
  }
  return uv;
}

// A short trace can miss distant falls, mist and sky still visible in
// the mirror. Fade to the world survey only beyond the mirror's edge.
fn beyondMirror(end: vec4f) -> f32 {
  if (end.w <= .001) {
    return 1.;
  }
  let uv = mirrorUV(end.xy / end.w * vec2f(.5, -.5) + .5);
  let d = abs(uv - .5);
  return smoothstep(.5, .54, max(d.x, d.y));
}

// Intersect the mirrored camera ray with the depth of this frame. Retain
// the displaced UV from the water normal, including camera roll. The
// radiance map covers the sky and geometry outside the visible buffer.
fn compactReflection(coords: vec2f, surface: vec3f) -> vec4f {
  let direction = ray(coords) * vec3f(1., -1., 1.);
  let range = length(surface - g.eye.xyz);
  // Near the horizon bound the intersection to the fragment's footprint.
  // This also prevents a strong wave from putting it behind the camera.
  let travel = clamp((g.eye.y - poolStage()) / max(.02, direction.y), .79 * range, 1.22 * range);
  let origin = mirrorEye() + travel * direction;
  let src = g.vp * vec4f(origin, 1.);
  let inc = g.vp * vec4f(direction, 0.);
  var lo = 0.;
  var d = .16;
  for (var i = 0; i < 11; i++) {
    let probe = src + d * inc;
    let uv = .5 + probe.xy / probe.w * vec2f(.5, -.5);
    if (any(abs(uv - .5) >= vec2f(.5)) || probe.w <= 0.) {
      break;
    }
    if (readDepth(uv) * probe.w < probe.z) {
      var hi = d;
      for (var j = 0; j < 4; j++) {
        let mid = (lo + hi) * .5;
        let test = src + mid * inc;
        let here = .5 + test.xy / test.w * vec2f(.5, -.5);
        if (readDepth(here) * test.w < test.z) {
          hi = mid;
        } else {
          lo = mid;
        }
      }
      let hit = src + hi * inc;
      let site = .5 + hit.xy / hit.w * vec2f(.5, -.5);
      // Average the smaller mirror's footprint to avoid turning single
      // bright foreground pixels into flashing streaks across the pool.
      let offset = vec2f(.81) / vec2f(textureDimensions(opaque));
      let pair = offset * vec2f(1., -1.);
      let col =
        (textureSampleLevel(opaque, linear, site - offset, 0.).rgb
          + textureSampleLevel(opaque, linear, site + offset, 0.).rgb
          + textureSampleLevel(opaque, linear, site - pair, 0.).rgb
          + textureSampleLevel(opaque, linear, site + pair, 0.).rgb) * .25;
      return vec4f(col, travel + hi);
    }
    lo = d;
    d = d * 1.61 + .1;
  }
  return vec4f(environment(direction, .2), 1e5);
}

// March a secondary ray in camera clip space. In the reflected view the
// origin and direction have already been flipped across the pool. Its
// depth sees banks and falls outside the main camera. Never wrap a miss
// to the other side of the image or accept a foreground depth jump.
fn waterHit(start: vec3f, direction: vec3f, mirrored: bool, steps: i32, reach: f32) -> vec4f {
  let base = g.vp * vec4f(start, 1.);
  let delta = g.vp * vec4f(direction, 0.);
  var lo = 0.;
  var hi = 0.;
  var site = vec2f(0.);
  var refining = false;
  var error = 1e5;
  let count = select(3i, 5i, g.fx.w >= 3.);
  var remaining: i32 = count;
  for (var i = 1; i <= steps + count; i++) {
    let f = f32(i) / f32(steps);
    // Squaring the step fraction puts more tests near the origin. With 8 steps
    // over 8 m the last gap spans 8·(1−(7/8)²) = 1.875 m. On a flat depth field,
    // three bisections narrow it to 23.44 cm and five to 5.86 cm.
    let d = select(.035 + reach * f * f, .5 * (lo + hi), refining);
    let q = base + d * delta;
    if (q.w <= .001) {
      break;
    }
    var uv = q.xy / q.w * vec2f(.5, -.5) + .5;
    if (mirrored) {
      uv = mirrorUV(uv);
    }
    if (any(abs(uv - .5) >= vec2f(.499))) {
      break;
    }
    var z = 1.;
    if (mirrored) {
      z = textureLoad(mirrorDepth, vec2i(uv * vec2f(textureDimensions(mirrorDepth))), 0);
    } else {
      z = readDepth(uv);
    }
    if (refining) {
      remaining--;
    }
    // Depth 1 is clear sky. A surface at z lies in front of the ray if z <
    // q.z/q.w. The positive w check lets us multiply through without reversing
    // that comparison.
    if (z < 1. && z * q.w < q.z) {
      hi = d;
      site = uv;
      error = (q.z - z * q.w) * q.w;
      refining = true;
    } else {
      lo = d;
      if (!refining && i == steps) {
        break;
      }
    }
    if (remaining == 0) {
      break;
    }
  }
  let edge = .5 - max(abs(site.x - .5), abs(site.y - .5));
  let trust = smoothstep(.002, .04, edge) * (1. - smoothstep(.004, .025, error));
  var outside = 0.;
  if (mirrored && g.paths.z > 0.) {
    outside = beyondMirror(base + reach * delta);
  }
  return vec4f(site, trust * smoothstep(.04, .15, hi), outside);
}

// A cosine-weighted diffuse bounce after refraction. Reconstruct a normal
// from the bed depth, facing the incident ray. The opaque pass supplies
// outgoing radiance and an estimate of diffuse reflectance. Small previews
// without a scene grid keep the single camera-space bounce.
fn bedBounce(uv: vec2f, p: vec3f, incoming: vec3f, bed: vec3f, xi: vec2f) -> vec3f {
  let texel = 1. / vec2f(textureDimensions(opaque));
  let u = uv + vec2f(texel.x, 0.);
  let v = uv + vec2f(0., texel.y);
  let a = point(u, readDepth(u)) - p;
  let b = point(v, readDepth(v)) - p;
  let axis = cross(a, b);
  if (dot(axis, axis) < 1e-16 || max(length(a), length(b)) > .25) {
    return vec3f(0.);
  }
  let n = normalize(axis) * select(1., -1., dot(axis, incoming) > 0.);
  if (g.paths.z > 0.) {
    return indirectPath(p, n, bed, xi);
  }
  let t = normalize(a);
  let angle = 6.2831853 * xi.y;
  let bounce = sqrt(1. - xi.x) * n + sqrt(xi.x) * (cos(angle) * t + sin(angle) * cross(n, t));
  let hit = waterHit(p + .023 * n, bounce, false, select(8, 20, g.fx.w >= 4.), 3.);
  if (hit.z <= 0.) {
    return vec3f(0.);
  }
  let donor = point(hit.xy, readDepth(hit.xy));
  let light = textureSampleLevel(opaque, linear, hit.xy, 0.).rgb;
  let loss = exp(-distance(donor, p) * (.24 + .34 * g.tint.w));
  return hit.z * loss * min(light, vec3f(3.)) * clamp(bed, vec3f(0.), vec3f(.65));
}

// The mark that iceGroundFS leaves. It floats, so the bed goes on below it.
const FLOE = 117.;

fn floe(uv: vec2f) -> bool {
  let size = vec2i(textureDimensions(opaque));
  return textureLoad(opaque, clamp(vec2i(uv * vec2f(size)), vec2i(0), size - 1), 0).a == FLOE;
}

// Both textures use the same screen position. Read the ice mark before
// the distance test so the GPU can fetch it alongside the depth.
fn pastSolid(q: vec3f, uv: vec2f) -> bool {
  let hit = point(uv, readDepth(uv));
  let ice = floe(uv);
  return length(hit - g.eye.xyz) < length(q - g.eye.xyz) && !ice;
}

fn trace(origin: vec3f, dir: vec3f, thickness: f32, budget: f32) -> vec3f {
  var prev = 0.;
  let fallback = project(origin + dir * min(1., thickness) * 0.63);
  // Keep the same 9.4 metre reach at each budget.
  let samples = select(select(10, 18, g.fx.w >= 2.), select(28, 40, g.fx.w >= 4.), g.fx.w >= 3.);
  let steps = i32(round(f32(samples) * budget));
  for (var i = 1; i <= steps; i++) {
    let f = f32(i) / f32(steps);
    let dist = 9.396 * f * f;
    let q = origin + dir * dist;
    let uv = project(q);
    // Return the plane estimate and signal a miss to the scene tracer.
    if (any(uv < vec2f(0.)) || any(uv > vec2f(1.))) {
      return vec3f(project(origin + dir * max(dist, (g.pool.z + origin.y) / max(.26, -dir.y))), 0.);
    }
    if (pastSolid(q, uv)) {
      var lo = prev;
      var hi = dist;
      for (var j = 0; j < select(3, 5, g.fx.w >= 2.); j++) {
        let mid = (lo + hi) * 0.5;
        let pos = origin + dir * mid;
        if (pastSolid(pos, project(pos))) {
          hi = mid;
        } else {
          lo = mid;
        }
      }
      return vec3f(project(origin + dir * lo), 1.);
    }
    prev = dist;
  }
  return vec3f(fallback, 0.);
}

// The narrow impact under the arch spreads sideways. Broken tongues of
// foam carry on downstream before the dark reflection closes around them.
const GORGE_LANDING = vec2f(-.56, 2.65);

fn gorgeFoam(p: vec2f, rough: f32, foam: f32, discharge: f32, froth: vec3f) -> vec2f {
  let d = p - GORGE_LANDING;
  let power = openWater() * sat(discharge / 8.) * sat(2. * g.fx.y);
  let scale = mix(.64, 1.09, sat(sqrt(discharge / 13.)));
  let width = .39 + .18 * smoothstep(0., .68, d.y);
  let off = length(vec2f(d.x / width, (d.y - .06) / .37)) / scale;
  let far = off + 1.1 * rough + .54 * (.5 - froth.x);
  let fresh = (1. - smoothstep(.38, 1.36, far)) * power;
  let air = .48 * froth.x + .32 * froth.y + .2 * froth.z + .45 * rough;
  let fan =
    (1. - smoothstep(.65, 1.46, abs(d.x) / width + .32 * rough))
      * (1. - smoothstep(.21, 1.13, d.y))
      * smoothstep(-.15, .21, d.y);
  let tail = fan * smoothstep(.29, .68, air) * power;
  let broken = foam * mix(.67, .19, smoothstep(.6, 1.7, far));
  return vec2f(max(broken, sat(fresh + tail)), sat(fresh + .8 * tail));
}

// Sparse, unequal air pockets in a raft of finer froth. Look up the
// four surrounding centres. Even with jitter, a fifth cannot overlap.
// Return the thin centre and the sunlit side of its thicker rim.
fn foamPockets(q: vec2f, span: f32) -> vec2f {
  let tile = floor(q);
  var gap = 1.;
  var light = 0.;
  for (var j = 0; j < 2; j++) {
    for (var i = 0; i < 2; i++) {
      let corner = tile + vec2f(f32(i), f32(j));
      let rnd = textureLoad(grain, vec2i(corner) & vec2i(511), 0).rgb;
      let d = q - corner - .54 * (rnd.xy - .5);
      let radius = .115 + .326 * rnd.z * rnd.z;
      let edge = length(d) - radius;
      if (edge < gap) {
        gap = edge;
        light = sat(.53 + .67 * dot(d, g.sun.xz) / radius);
      }
    }
  }
  let aa = .027 + .55 * span;
  let inside = 1. - smoothstep(-.058 - aa, -.058 + aa, gap);
  let border = (1. - smoothstep(.0, .067 + aa, abs(gap))) * (.26 + .74 * light);
  return vec2f(inside, border);
}

// Wind the coarse foam texture around the same moving shoulder as the
// solver. Angular speed drops toward the rim, stretching patches into
// tails. Both sides fade to zero at the middle of the sheet.
fn currentLace(p: vec2f, velocity: vec2f, micro: vec2f, q: vec2f, radius: f32, stream: f32) -> vec2f {
  let side = sign(q.x);
  let span = vec2f(radius, g.impactAxis.z);
  let core = shoulderCore(span, side, g.eye.w, g.labEddies[0]);
  let d = (q - core.xy) * span;
  let r = d / core.z;
  let spin = side * exp(-.62 * dot(r, r)) * smoothstep(0., .42, abs(q.x));
  let turn = spin * min(5., 3.8 * g.raft.y * g.raft.x * stream) * sat(3. * abs(g.cascadePhase.z));
  let c = cos(turn);
  let s = sin(turn);
  let bend = mat2x2f(c - 1., s, -s, c - 1.) * d;
  let axis = g.impactAxis.xy;
  let at = p + axis * bend.x + vec2f(-axis.y, axis.x) * bend.y;
  // Match the two film samples. Each resets while invisible.
  let phase = fract(g.eye.w * 1.1);
  let fade = smoothstep(0., 1., abs(2. * phase - 1.));
  let drift = velocity / 1.1;
  let a = at - drift * (phase - .5);
  let b = at - drift * (fract(phase + .5) - .5);
  let first = textureSampleLevel(grain, linear, (a * 3.5 + .37 * micro) / 512., 0.).rg;
  let second = textureSampleLevel(grain, linear, (b * 3.5 + .37 * micro) / 512., 0.).rg;
  return mix(first, second, fade);
}

// Keep clear channels open between foam streaks even when the source
// field saturates. Denser foam survives directly under breaking water.
fn coverBand(coverage: f32, gap: f32, air: f32, pulse: f32, breaking: f32) -> f32 {
  let envelope = .49 * gap + .23 * air + .17 * pulse + .11 * breaking;
  return coverage * mix(.27, 1., smoothstep(.25, .82, envelope));
}

fn liquidPath(p: vec3f, end: vec3f, dir: vec3f, water: f32, seen: f32) -> f32 {
  var dist = min(12., length(end - p));
  if (water > 0. && seen > 0. && seen < .999) {
    // The front interface ends as the submerged sheet mixes into the
    // pool. Its coverage drops before it stops writing depth. Restore
    // the missing optical path to a local plane at the basin depth.
    let path = clamp((g.pool.z + p.y) / max(.26, -dir.y), .2, 12.);
    let face = sat(seen) * (1. - smoothstep(.0, .48, max(.0, p.y - end.y)));
    dist = mix(dist, max(dist, path), water * (1. - face));
  }
  return dist;
}

fn poolAnalyzer(view: vec3f, n: vec3f, mu: f32, water: f32, footprint: f32) -> f32 {
  var analyzer = 1.;
  if (g.filterGlass.w > 0. && water > 0.) {
    // Fresnel power reflectances determine the polarized fraction. Resolve
    // the camera's pass axis in the plane perpendicular to this view ray.
    // The base transmission is already included in lensExposure.
    let eta = max(1.0001, g.fluid.w);
    let ct = sqrt(max(0., 1. - (1. - mu * mu) / (eta * eta)));
    let rs = (mu - eta * ct) / (mu + eta * ct);
    let rp = (eta * mu - ct) / (eta * mu + ct);
    // At Brewster incidence, tan θ = η, the p reflection vanishes. For η = 1.333
    // that is 53.12°. With full filter and water, footprint zero, the gain then
    // runs 2, 1, 0 at 0°, 45°, 90° to the s axis.
    let degree = (rs * rs - rp * rp) / max(.000001, rs * rs + rp * rp);
    let axis = g.filterAxis.xyz;
    let plane = cross(view, n);
    let alignment = dot(axis, plane);
    let length2 = dot(plane, plane) * (1. - dot(axis, view) * dot(axis, view));
    // The squared projection divided by both squared lengths gives cos²θ. Using
    // cos 2θ = 2 cos²θ − 1 makes a half-turn repeat the same brightness. The
    // smoothstep removes the angle when a projected axis collapses.
    let angle = 2. * sat(alignment * alignment / max(.000001, length2)) - 1.;
    analyzer +=
      degree * angle * g.filterGlass.w * water * (1. - .64 * footprint) * smoothstep(0., .001, length2);
  }
  return analyzer;
}

// A pool without a film, an icy crust, a dive or submerged plants.
fn poolExtras() -> bool {
  return true;
}

// Only a falling sheet writes fractional coverage. Keep rocks, props and
// the opaque ice cap out of the join.
fn sheetContact(film: f32, wet: f32, molten: f32) -> f32 {
  return select(0., select(molten, 1., wet > 0.), film > 0. && film < .999);
}

// The mirrored collar climbs the thread with the moving wave surface.
// Bound the distance along the view ray too. At a grazing angle a distant
// sheet can project onto the waterline without touching the same wave.
fn silverContact(overlap: f32, separation: f32, rise: f32, spread: f32) -> f32 {
  let height = min(.24, .035 + .7 * rise);
  let reach = .16 + .14 * spread;
  return 1. - smoothstep(0., 1., max(overlap / height, separation / reach));
}

@fragment
fn poolFS(v: Pool) -> ZonePixel {
  let p = v.world;
  let view = normalize(g.eye.xyz - p);
  let uv = v.pos.xy / vec2f(textureDimensions(opaque));
  let z = readDepth(uv);
  let ground = point(uv, z);
  // Reconstruct the local tangent plane before discarding occluded
  // fragments. Reject depth jumps so silhouettes cannot grow a halo.
  let pixel = max(length(dpdx(p)), length(dpdy(p))) * g.sampling.x;
  // Seen from low down a pixel is long and narrow. The lace keeps detail that
  // still shows across it.
  let narrow = max(.4 * pixel, sqrt(length(dpdx(p)) * length(dpdy(p))) * g.sampling.x);
  // Take derivatives before the foam coverage branch and any discard.
  let raft = vec4f(p.xz, v.foamVelocity);
  let raftX = dpdx(raft) * g.sampling.x;
  let raftY = dpdy(raft) * g.sampling.x;
  let dx = dpdx(ground);
  let dy = dpdy(ground);
  let hard = g.checkTone.y > 0.;
  if (hard && v.film < .0001) {
    discard;
  }
  if (g.skyPort.x > 0.) {
    // A rounded cap on the last row of wave cells meets the inner face
    // of the suspended basin. Leave the outer air visible below the rim.
    let d = vec2f(abs(p.x + .72) - g.cityPlan.w - .63, max(-3.9 - p.z, p.z - g.skyPort.x));
    if (length(max(vec2f(0.), d + 2.35)) > 2.48) {
      discard;
    }
  }
  // Falling sheets write fractional coverage, unlike stones and props.
  // At their contact with the moving grid, let foam ride a short distance
  // up the sheet instead of cutting a sharp depth-test edge at every fold.
  let molten = ingredientShare(5.) * (1. - g.ice.x);
  var join = 0.;
  var collar = 0.;
  let overlap = ground.y - p.y;
  let thickness = length(ground - p);
  let filmAlpha = textureLoad(opaque, vec2i(v.pos.xy), 0).a;
  if (z < v.pos.z) {
    // Only the waterline can meet the film. A transparent strand may
    // have a second sheet behind it. Projecting the whole pool onto
    // that strand made a bright, straight strip up the face of the fall.
    if (v.foam.x < 0. || overlap > .27 || overlap < 0. || thickness > 1.28) {
      discard;
    }
    join = sheetContact(filmAlpha, openWater() + g.sugar.w, molten);
    let silver = sheetContact(filmAlpha, 0., ingredientShare(2.) * (1. - g.ice.x));
    if (silver > 0.) {
      collar = silver * silverContact(overlap, thickness, g.metalFoot.y, g.metalFoot.z);
    }
    if (join + collar <= 0.) {
      discard;
    }
  }
  let water = openWater();
  let bank = v.bank;
  // Fractional alpha is the transmitted waterfall. Its submerged
  // continuation is miscible. No hard bank, capillary rim or rock wash.
  let falling = water > 0. && filmAlpha > 0. && filmAlpha < .999;
  // A thin film is close to the floor everywhere. Reserve the bank foam
  // and wall-normal response for actual vertical obstacles in the water.
  // A swimming frog already parts the film through pondContact. Its
  // submerged legs are visible through refraction and do not make bank foam.
  let frog = g.pondLife.z > 0. && filmAlpha == 48.;
  var gap = select(thickness, max(thickness, 2.45), falling || frog || (hard && filmAlpha == 91.));
  // A tree root, the leg of a deer and what hangs on a Christmas tree are thin posts, not a bank. Their foam is a narrow collar.
  let post = filmAlpha == 113. || filmAlpha == 118. || filmAlpha == 119.;
  if (post) {
    gap *= 4.5;
  }
  let shore = exp(-gap * 3.);
  var wall = bank;
  if (water > 0. && gap < .75) {
    let face = cross(dx, dy);
    let normal = face * inverseSqrt(max(1e-20, dot(face, face)));
    let incidence = dot(normal, view);
    let span = max(length(dx), length(dy)) / max(.0001, pixel);
    let trust = (1. - smoothstep(2., 5., span)) * (1. - smoothstep(.37, .75, thickness));
    gap *= mix(1., max(.34, abs(incidence)), trust);
    wall = mix(bank, -normal.xz * sign(incidence), trust);
  }
  // Capillary rise turns the normal toward open water. At the join,
  // the reflected image and transmitted bed meet the true silhouette.
  var meniscus = 0.;
  if (water > 0.) {
    meniscus = water * wallFilm(gap, pixel, g.capillary);
  }
  let contact =
    water * (1. - smoothstep(
      .0,
      select(.105, .105 + g.pondFrog.x, frog),
      select(gap, thickness, frog || post),
    ));
  // Bend the current around the same contour. Cross-fade two bounded
  // displacements so the flow map cannot stretch with simulation time.
  let current = vec2f(-.33, .49 + g.river.x * 3.9);
  var orbit = vec2f(0.);
  var spirals = 0.;
  var throat = 0.;
  if (g.whirl.w != 0.) {
    let q = (p.xz - g.whirl.xy) / g.whirl.z;
    let r = length(q);
    if (r < 3.7) {
      let speed = exp(.5 * (1. - r * r));
      let flow = (g.whirl.w * vec2f(-q.y, q.x) - g.funnel.y * q) * speed;
      let strength = sat(abs(g.whirl.w));
      throat = strength * sat(g.funnel.x) * exp(-r * r * 4.9);
      if (g.funnel.z > 0. && r > .02) {
        // Backtrack the local angular velocity. The inner streaks overtake
        // the rim, and neither changing the speed nor reversing time can
        // wind up a displacement proportional to the age of the scene.
        let phase = fract(g.eye.w * 1.1);
        let travel = (vec2f(phase, fract(phase + .5)) - .5) / 1.1;
        let angle = atan2(q.y, q.x) - g.patterns[7].w + sign(g.whirl.w) * 2.7 * log(.18 + r);
        let omega = g.whirl.w * (speed - .38) / g.whirl.z;
        let arms = g.funnel.w * angle - clamp(g.funnel.w * omega, -4., 4.) * travel;
        let first = fbm((p.xz - flow * travel.x) * 2.9);
        let second = fbm((p.xz - flow * travel.y) * 2.9);
        let rough = vec2f(first, second) - .5;
        let crest = cos(arms + rough * 2.6);
        let fringe = smoothstep(vec2f(.25), vec2f(.97), crest + rough * 1.7);
        let strands = mix(fringe.x, fringe.y, smoothstep(0., 1., abs(2. * phase - 1.)));
        let span = g.funnel.w * pixel / (r * g.whirl.z);
        let resolved = 1. - smoothstep(.48, 2.3, span);
        spirals = g.funnel.z * strength * sat(speed) * smoothstep(.02, .42, r) * mix(.18, strands, resolved);
      }
      orbit = flow * .7;
    }
  }
  // Let the incoming flow separate across both shoulders and peel off
  // downstream. The local advection resets with the same pair of phases
  // as the bank current, without dragging distant rafts along with it.
  let wake = vec2f(-g.impactAxis.y, g.impactAxis.x) * clamp(v.roller.y * 4., -1., 1.);
  var runoff = orbit + .77 * v.roller.x * g.raft.x * wake;
  if (hard) {
    runoff += 4. * v.foamVelocity;
  }
  let turning = bank * dot(current + runoff, bank) - runoff;
  let q = p.xz * 4.;
  let phase = fract(g.poolPlaces[3].z);
  let q0 = q + turning * (phase * 2. - 1.);
  let q1 = q + turning * (fract(phase + .5) * 2. - 1.);
  var micro = poolWrinkles(q0);
  if (dot(turning, turning) > .001) {
    micro = mix(micro, poolWrinkles(q1), abs(phase * 2. - 1.));
  }
  let detail = textureSampleLevel(grain, linear, onCurrent(p.xz * 37., GLINTS) / 512., 0.).rg - 0.5;
  let small = 1. - water * smoothstep(.008, .036, pixel);
  // A hydraulic roller still wrinkles a clear surface when air supply
  // is zero. Keep the perturbation tangential and footprint filtered.
  let chopWeight = g.bubbleDetail.w * g.bubbleSkin.x * sat(1.63 * v.roller.x) * small;
  let local =
    micro * (0.53 + v.foam.x + shore + .74 * chopWeight) + detail * ((.14 + .53 * chopWeight) * small);
  let scale = g.hydraulic.z * g.waves.z * g.waves.x / (1. + g.fluid.y * 0.53 + g.fluid.z * 0.001);
  let smoothSkin = mix(1., .38 + .44 * g.syrup.x, g.sugar.w);
  let slope =
    (local * scale * smoothSkin - fineWakes(p.xz, pixel, water)) * (1. - .73 * contact) - meniscus * wall;
  var ring = vec4f(0.);
  if (g.cityBuild.w > 0. && g.cityDrain.x * g.cityDrain.w > 0.) {
    ring = drainRing(p.xz, pixel);
  }
  var pads = vec4f(0.);
  if (poolExtras() && g.pondLife.x + g.pondLife.y + g.pondLife.z > 0.) {
    pads = pondContact(p.xz, pixel);
  }
  if (any(g.waders[0] != vec4f(0.))) {
    let legs = wadersContact(p.xz, pixel);
    pads = vec4f(pads.xy + legs.xy, max(pads.z, legs.z), pads.w);
  }
  if (any(g.sips[0].zw != vec2f(0.)) && pixel < .035) {
    let lips = drinkingContact(p.xz, pixel);
    pads = vec4f(pads.xy + lips.xy, max(pads.z, lips.z), pads.w);
  }
  var discharge = arrivalFlow(1.) * flowPulse(-g.fallPace.z);
  if (inGorge()) {
    discharge = gorgeDischarge(lowerLane(1.));
  }
  let stream = sqrt(discharge / 10.5);
  let projection = landingSpeed();
  let radius = landingRadius(projection, g.ice.x, g.impactSpan);
  let raw = landing(p.xz, g.jetFlight.x, projection, g.ice.x, g.impactSpan, g.impactAxis);
  let lane = impactLane(raw, radius, g.impactAxis, g.fallRibbons, g.fallShape.x, g.fallNotches);
  let capillarySlope = landingRipples(raw.x, lane, radius, stream, pixel, water) * (1. - contact);
  var silver = vec2f(0.);
  if (otherLiquids() && ingredientShare(2.) > 0.) {
    silver = silverWakes(p.xz, pixel, stream, radius);
  }
  var open = vec3f(0.);
  if (atLake()) {
    open = lakeWaves(p.xz, pixel, v.shelter) * vec3f(vec2f(scale), scale * scale);
    // The swell goes on where the grid no longer carries it.
    let swellSlope =
      poolSwell(p.xz).yz * (1. - lakeCalm(p.xz)) * (1. - smoothstep(.1, .5, pixel)) * g.waves.x;
    open = vec3f(-(open.xy + swellSlope) * (1. - .7 * contact), open.z);
  }
  let detailSlope = slope + ring.xy + pads.xy + silver + open.xy - capillarySlope;
  let n = normalize(v.normal + vec3f(detailSlope.x, 0., detailSlope.y));
  // Integrate the sun over the unresolved spread of water normals before
  // the underwater branch. Photo subframes cover a smaller footprint.
  let nx = dpdx(n) * g.sampling.x;
  let ny = dpdy(n) * g.sampling.x;
  let slopeVariance = (dot(nx, nx) + dot(ny, ny)) * .08333333;
  // The procedural grid uses fwidth. Filter it before the per-pixel
  // upper/lower interface split, while this branch is still uniform.
  var board = vec3f(0.);
  if (!hard && g.checkArc.w > 0.) {
    board = checkerBoard(p.xz);
  }
  // Enter through the bottom of the same sheet. The smooth surface
  // controls sidedness so high frequency capillary normals cannot flip it.
  if (poolExtras() && g.dive.x > 0. && !hard && g.dive.z > -.09 && dot(v.normal, view) < 0.) {
    return belowSurface(v, n, view, pixel);
  }
  let dir = refract(-view, n, 1. / g.fluid.w);
  var through = uv + n.xz * min(1., thickness) * 0.048 * (g.fluid.w - 1.);
  // Concentrate intersections around the optical axis. Preserve the
  // same ray reach everywhere and full sampling on frozen exposures.
  let frameRadius = length(uv - .5);
  let budget = 1. - g.transport.z * smoothstep(.19, .58, frameRadius) * mix(.6, .38, g.transport.w);
  var missed = false;
  if (g.fx.w > 0.) {
    let refracted = trace(p, dir, thickness, budget);
    through = refracted.xy;
    missed = refracted.z == 0.;
  }
  through = within(uv, (through - uv) * (1. - contact));
  var end = point(through, readDepth(through));
  let opaqueSize = textureDimensions(opaque);
  var seen =
    textureLoad(opaque, clamp(vec2i(through * vec2f(opaqueSize)), vec2i(0), vec2i(opaqueSize) - 1), 0).a;
  if (end.y > p.y + .05 || seen == FLOE) {
    through = uv;
    end = ground;
    seen = filmAlpha;
  }
  var remote = StoneHit();
  if (g.paths.z > 0. && missed && seen != FLOE && water > 0.) {
    remote = findStone(p, dir);
    if (remote.material > 0.) {
      end = remote.p;
    }
  }
  let dist = liquidPath(p, end, dir, water, seen);
  let phases = stirred(p.xz + .23 * micro);
  var tint = phaseTint(phases.weights);
  var swimming = g.resort.x > 0. && abs(p.x + .72) < g.resort.x && p.z >= -3.26 && p.z <= g.resort.y;
  if (swimming && g.resortShape.x > 0.) {
    let corner =
      max(
        vec2f(0.),
        g.resortShape.x + vec2f(abs(p.x + .72) - g.resort.x, max(-3.26 - p.z, p.z - g.resort.y)),
      );
    swimming = dot(corner, corner) <= g.resortShape.x * g.resortShape.x;
  }
  if (swimming) {
    tint = mix(tint, g.resortWater.rgb * .71, g.resortWater.w * water);
  }
  var trans = exp(-g.tint.w * dist / g.surface.y * (vec3f(2.05, 0.85, 0.88) - min(tint, vec3f(0.66)) * 0.83));
  let juice = phaseShare(7., phases.weights);
  if (juice > 0.) {
    trans = mix(trans, exp(-vec3f(.36, 3.4, 2.38) * dist * (.75 + g.aim.w) * g.tint.w / g.surface.y), juice);
  }
  var bed = textureSampleLevel(opaque, linear, through, 0.).rgb;
  if (remote.material > 0.) {
    bed = worldLight(remote);
  }
  var l = shadow(p) * sprayTransmission(p);
  // A fixed direction for live Ultra. Frozen photos rotate a low-discrepancy
  // sequence per pixel and integrate each distinct path in the film buffer.
  var xi = vec2f(.36, .125);
  if (g.fx.w >= 4.) {
    let seed = dot(floor(v.pos.xy), vec2f(.06711056, .00583715));
    let shift = fract(vec2f(52.982, 37.731) * fract(vec2f(seed, seed * 1.731)));
    xi = fract(shift + (g.fx.w - 4.) * vec2f(.75487767, .56984029));
  }
  if (g.fx.w >= 3. && water > 0. && end.y < p.y - .04 && seen != FLOE) {
    if (remote.material > 0.) {
      bed += water * indirectPath(end, remote.n, bed, xi);
    } else {
      bed += water * bedBounce(through, end, dir, bed, xi);
    }
    if (g.detail.w > 0. && g.sun.y > 0.) {
      // The camera depth includes the falling sheet that a static shadow
      // map misses. Its coverage attenuates the direct beam at the water.
      let blocker = waterHit(p + vec3f(0., .04, 0.), normalize(g.sun.xyz), false, 10, 5.);
      if (blocker.z > 0.) {
        let coverage = textureSampleLevel(opaque, linear, blocker.xy, 0.).a;
        l *= 1. - .5 * blocker.z * sat(coverage) * water;
      }
    }
  }
  var volume = tint * (0.24 + 0.35 * l + 0.12 * exp(-dist * 0.5));
  if (atLake() && g.scene.w == 0.) {
    let depth = select(v.film, max(.001, v.film + p.y), g.shore.w > 0.);
    var body =
      lakeBody(
        min(length(end - p), depth / max(.35, -dir.y)),
        depth,
        l,
        poolPigment(tint),
        smoothstep(20., 60., length(g.eye.xyz - p)),
      );
    if (stainedPool()) {
      let cove = stainWater(trans, volume, dist + max(0., p.y - end.y), l);
      let share = stainCove(p.xz);
      body = LakeBody(mix(body.through, cove.bed, share), mix(body.glow, cove.body, share));
    }
    trans = mix(trans, body.through, water);
    volume = mix(volume, body.glow, water);
  } else if (stainedPool()) {
    // Light also crosses the water on its way down to the bottom.
    let water = stainWater(trans, volume, dist + max(0., p.y - end.y), l);
    trans = water.bed;
    volume = water.body;
  }
  // Under the shadow of its walls a gorge keeps the light from the bottom.
  if (inGorge()) {
    trans *= .08 + .92 * exp(-2.5 * dist);
  }
  // Combine the local flow-map speed (four units per metre) with the
  // actual vertical wave velocity. The curtain already has its own grade.
  let drift = (current - turning) * g.waves.y * g.pattern.w / (4. * (1. + g.fluid.y * .57));
  let surfaceSpeed = length(vec3f(drift, v.riseSpeed)) * (1. - g.ice.x);
  var color = mix(volume, bed, trans);
  if (g.reveal.x == 1.) {
    let strength = zoneStrength(Z_POOL, p.y, 1., surfaceSpeed);
    if (strength > 0.) {
      let behind = mix(volume, partnerLight(uv, through), pathGain(trans));
      color = mix(color, behind, strength);
    }
  }
  if (g.focusRays.x > 0. && end.y < poolStage()) {
    let uvBed = (end.xz - vec2f(0., g.pool.y)) / g.pool.x + .5;
    let unit = 1. / f32(textureDimensions(sunMap).x);
    let focus = sampleBeam(uvBed, unit);
    let flux = pow(max(focus - .74, vec3f(0.)), vec3f(.68));
    let fadeDepth = exp(-dist * .19) * smoothstep(.0, .16, dist);
    color +=
      (bed + .061)
        * trans
        * min(flux, vec3f(4.))
        * fadeDepth
        * l
        * g.focusRays.x
        * (1. - g.ice.x)
        * max(.0, g.sun.y);
  }
  if (g.cinemaSurface.y > 0. && water > 0. && dist > .02 && end.y < p.y && dir.y < 0.) {
    let litWater = submergedColumns(p, dir, dist);
    color += litWater * (1. - trans) * (1. - sat(v.foam.x)) * (1. - contact);
  }
  let reflectedDir = reflect(-view, n);
  let mu = abs(dot(view, n));
  let f0 = pow((g.fluid.w - 1.) / (g.fluid.w + 1.), 2.);
  var fresnel = schlick(f0, mu);
  if (atLake()) {
    fresnel = schlick(f0, lakeSheen(mu, open)) - .06;
  }
  var offset = vec2f(n.x, -n.z) * .19;
  if
    ((ingredientShare(0.)
      + ingredientShare(2.)
      + ingredientShare(3.)
      + g.sugar.w > 0.) && (g.style.x == 3. || g.style.x == 4.))
  {
    // Project the ray into the Y-mirrored scene so waves still bend the
    // reflection in the right direction when the camera orbits or rolls.
    let travel = min(2., .16 / v.pos.w);
    let deltaUV = project(p + reflectedDir * vec3f(1., -1., 1.) * travel) - uv;
    let chop = sat(v.foam.x + .7 * length(bank) + shore);
    let edge = min(uv, 1. - uv);
    offset =
      clamp(deltaUV, vec2f(-.065), vec2f(.065))
        * mix(.4, .8, chop)
        * smoothstep(0., .052, min(edge.x, edge.y));
  }
  // Down in a gorge the wind never rests, and the mirror image comes in pieces.
  var clear = 1.;
  if (inGorge()) {
    offset += vec2f(.012, .09) * micro + vec2f(0., .03) * detail;
    clear = .36 * (.35 + .85 * smoothstep(.3, .68, noise(vec2f(2.2 * p.x, 11. * p.z) + 3. * micro)));
  }
  var sampleUV = mirrorUV(uv + offset * (1. - contact));
  sampleUV = clamp(sampleUV, vec2f(0.002), vec2f(0.998));
  var reflected: vec3f;
  if (g.sampling.w < 0.) {
    let screen = compactReflection(sampleUV, p);
    reflected = screen.rgb;
    if (g.sampling.w < -1.) {
      let forms = textureSampleLevel(mirror, linear, sampleUV, 0.);
      if (forms.a > 0.) {
        // Bilinear coverage at the edge of a small reflected drop. All
        // four taps use the same texel footprint as the premultiplied RGB.
        let a = sign(textureGather(3, mirror, linear, sampleUV));
        let f = fract(sampleUV * vec2f(textureDimensions(mirror)) - .5);
        let covered = mix(mix(a.w, a.z, f.x), mix(a.x, a.y, f.x), f.y);
        if (forms.a < screen.a * covered) {
          reflected = forms.rgb + screen.rgb * (1. - covered);
        }
      }
    }
  } else {
    reflected = mirrorAt(sampleUV);
    if (g.fx.w >= 2. && g.surface.w > 0. && g.waves.w > 0. && water > 0. && reflectedDir.y > 0.) {
      let start = vec3f(p.x, 2. * poolStage() - p.y, p.z);
      var travel = reflectedDir;
      if (g.fx.w >= 4.) {
        let phi = 6.2831853 * xi.y;
        let tangent = normalize(cross(travel, select(vec3f(0., 1., 0.), vec3f(1., 0., 0.), travel.y > .95)));
        travel =
          normalize(travel + .018 * sqrt(xi.x) * (cos(phi) * tangent + sin(phi) * cross(travel, tangent)));
      }
      let last = previousReflection(p, n);
      // Alternate the expensive intersections on stable facets. A new
      // surface or a camera cut always gets a fresh intersection.
      let reuse = last.a > .94 && ((u32(v.pos.x) + u32(v.pos.y) + u32(g.paths.x)) & 1u) == 0u;
      if (!reuse) {
        let hit =
          waterHit(
            start,
            travel * vec3f(1., -1., 1.),
            true,
            i32(round(select(9., 18., g.fx.w >= 3.) * budget)),
            14.,
          );
        var fallback = reflected;
        if (hit.w > 0. && hit.z < 1.) {
          let object = findStone(p, travel);
          if (object.material > 0.) {
            fallback = worldLight(object);
          } else {
            fallback = textureSampleLevel(surroundings, linear, travel, 0.).rgb;
          }
          fallback = mix(reflected, fallback, hit.w);
        }
        reflected = mix(reflected, mix(fallback, mirrorAt(hit.xy), hit.z), water * (1. - contact));
      }
      let limit = .09 + .45 * reflected;
      reflected =
        mix(
          reflected,
          clamp(last.rgb, reflected - limit, reflected + limit),
          last.a * select(.58, .9, reuse),
        );
      saveReflection(v.pos.xy, reflected, n, 1. / v.pos.w);
    }
    if (atLake()) {
      // Unseen waves draw a reflection out toward the viewer.
      reflected = lakeMirror(sampleUV, open.z);
      // Steeper waves show the sky higher up.
      reflected = mix(reflected, environment(normalize(reflectedDir + vec3f(0., .3, 0.)), .3), .5 * water);
    }
  }
  let metal = phaseShare(2., phases.weights);
  // A distant pixel covers many capillary waves. Widen the lobe
  // rather than letting a single facet become a flickering pin of light.
  let footprint = smoothstep(.003, .048, pixel) * water * sat(scale * 1.6);
  let rough = sqrt(.015876 + .029 * contact + .045 * footprint + 2. * open.z);
  // GGX uses perceptual roughness to the fourth power. Fold slope
  // variance into that distribution, leaving a still pool perfectly sharp.
  let spread = min(.004, slopeVariance * .54) * g.cinemaSurface.w * water;
  let lobe = sqrt(sqrt(rough * rough * rough * rough + spread));
  var spec = ggx(n, view, select(rough, lobe, spread > 0.), f0) * l;
  if (g.cinemaSurface.y > 0. && water > 0.) {
    // A sunlit facet flashes only when its slope points at the eye.
    // Gradually spread unresolved capillary waves over the pixel.
    let clear = water * (1. - contact) * (1. - sat(v.foam.x));
    let glint = ggx(n, view, mix(.081, .24, footprint), f0) * l;
    spec += glint * openingAt(p) * clear * .64;
  }
  let analyzer = poolAnalyzer(view, n, mu, water, footprint);
  // The pool reflects a little more sky than water does. Over dark water that
  // would lie as flat gray patches.
  var lift = .075;
  if (stainedPool()) {
    lift *= 1. - stainPool();
  }
  // A pool deep in a gorge is nearly black.
  if (inGorge()) {
    lift = 0.;
  }
  let reflectedShare = sat((fresnel + lift) * clear * g.waves.w * g.surface.w);
  color = mix(color, reflected * analyzer, reflectedShare) + lightColor() * spec * g.surface.w * analyzer;
  // Clean water hides that this light is far brighter than the sky in a real
  // pool. On dark water it would lie as gray sheets.
  var skyShare = 1.;
  if (stainedPool()) {
    skyShare -= .88 * stainPool();
  }
  if (inGorge()) {
    skyShare = .1;
  }
  color += skyShare * skyTint() * 0.21 * pow(sat(reflectedDir.y + 0.23), 4.) * (1. - contact) * analyzer;
  if (otherLiquids() && metal > 0.) {
    let sheen =
      sqrt(g.quicksilver.y * g.quicksilver.y + .023 * contact + .029 * smoothstep(.003, .048, pixel));
    let sky = environment(reflectedDir, sheen);
    let tilted = smoothstep(.025, .19, length(silver));
    let incident =
      mix(sky, reflected, sat(g.waves.w * g.surface.w) * (1. - .71 * sheen) * (1. - .74 * tilted));
    color = mix(color, silverLight(p, n, view, sheen, incident, l), metal);
  }
  if (swimming && g.resortLamps.w > 0.) {
    // Scattering near the lamps moves with the refracted ray. Preserve
    // the live wave normal, the propagated foam and the existing bed.
    let offsetLamp = resortLampDelta(p + .37 * dir);
    let fade = 1. / (1. + dot(offsetLamp, offsetLamp * vec3f(1.61, 3., 3.62)));
    color += g.resortLamps.rgb * water * fade * (.061 + .31 * fade) * (1. - g.ice.x);
  }
  color *= 1. - .17 * contact;
  let delta = vec2f(raw.x, lane.x);
  let turbulence = fbm(onCurrent(q * 1.3 + micro * 2., CHURN));
  let grainFoam =
    fbm(onCurrent(q * 5.3 + turbulence * 3., BUBBLING)) + g.fractal.x * (ridges(
      onCurrent(q, WRINKLES) * 3.6,
    ) - .5);
  let cells = mix(.5, grainFoam, 1. - water * smoothstep(.009, .064, pixel));
  let ridge = g.plunging.w * ((turbulence - .5) * .89 + (grainFoam - .5) * .56);
  let entry = delta.y + ridge;
  let air =
    lane.y
      * (1. - g.ice.x)
      * exp(-pow(abs(delta.x), 4.) - entry * entry * .92)
      * min(1., discharge / 8.)
      * sat(abs(g.cascadePhase.z) * 5.);
  // More aeration where water meets the upstream face, a broken seam
  // along the flanks and sheltered water in the lee.
  let pressure = max(0., dot(bank, current / max(.0001, length(current))));
  let runup =
    sqrt(1. - g.ice.x) * sat(g.fluid.x / 10. + abs(g.river.x) * .38) * (.79 * length(bank) + .35 * pressure);
  let wash = max(shore * .63, runup * (.62 + .74 * turbulence)) * g.surface.x;
  let aerated = max(air, v.foam.x) * clamp(1.14 + .73 * ridge, .74, 1.58) + abs(v.foam.y) * .68;
  let flecks = turbulence * .71 + cells * .49 - .36;
  var foam = smoothstep(.53, .95, (aerated + wash) * g.fx.y + flecks);
  var glow = ingredientShare(4.) + ingredientShare(5.);
  if (dosed()) {
    glow = phaseShare(4., phases.weights) + phaseShare(5., phases.weights);
  }
  color += tint * glow * (0.52 + 0.77 * turbulence);
  var white = skyTint() * (.78 + .45 * l + cells * .4);
  var churn = vec3f(.5, .5, 0.);
  if (water > 0.) {
    // A crest squeezes air against the upstream face. Behind the rock,
    // residual foam hangs in small eddies after the pressure subsides.
    let breaking = sat(.64 * v.surge.x + .4 * v.surge.y + .7 * pressure);
    let energy = sat(g.fluid.x * .096 + abs(g.river.x) * .38 + breaking);
    let edge = exp(-gap * 9.) * (.34 + .46 * energy + .31 * breaking);
    let raft = runup * (.38 + .56 * turbulence + .31 * breaking);
    let blend = smoothstep(.0, 1., abs(phase * 2. - 1.));
    var lace = .5;
    if ((edge + raft) * g.surface.x > .001) {
      let a = noise(onCurrent(q0 * 2.57 + micro * .85, RAFTS));
      let b = noise(onCurrent(q1 * 2.57 + micro * .85, RAFTS));
      lace = mix(a, b, blend);
    }
    let wetFoam = g.bubbleSkin.x;
    let gathered = max(raft, edge) * g.surface.x * (.61 + .86 * lace) * mix(1., g.bubbleRaft.w, wetFoam);
    let supply = mix(1., min(1.7, g.bubbleFeed.x), wetFoam);
    // The transported bubble field supplies the long-lived boundary. Within
    // that band, convection separates the foam into ridges and isolated rafts.
    let carried = sat(max(v.foam.x, 0.) * 2.4 + .42 * v.roller.x);
    let drift = sat(g.raft.x * 3.) * sat(3. * abs(g.cascadePhase.z) * stream) * (1. - g.ice.x);
    let rolling =
      wetFoam * sat(g.raft.y) * drift * carried * (1. - smoothstep(.035, .16, pixel)) * (1. - sat(air * .84));
    var trail = vec2f(.5);
    if (rolling > .001) {
      trail = currentLace(p.xz, v.foamVelocity, micro, raw, radius, stream);
    }
    let front = delta.y - .46 * ridge + rolling * .44 * (trail.y - .5);
    let decay = 1. / (1. + .91 * front * front + 4. * pow(abs(delta.x), 6.));
    let curl = g.raft.y * (turbulence - .5) + .11 * sin(clockAngle(fallSeconds(0.), 2., 11. * delta.x));
    let phaseShift = (grainFoam - .5) * 2.4 + curl + .74 * (turbulence - .5);
    let fingers = g.bubbleBody.w * wetFoam;
    let ridges =
      .5 + .5 * cos(
        clockAngle(clockScaled(fallSeconds(0.), g.raft.x, RINGS), -4.63, 12. * front)
          + 6.1 * curl
          + fingers * phaseShift * 3.84,
      );
    let streaks = smoothstep(.23, .77, trail.x + .22 * (cells - .5));
    let bands = mix(ridges, streaks, rolling);
    let bubbles = smoothstep(.16, .79, .49 * turbulence + .31 * grainFoam + .37 * bands);
    let pushed = air * .41 + sqrt(sat(v.foam.x)) * (.66 + .21 * breaking);
    let islands = g.raft.z * (.15 + .85 * bubbles) * (pushed + air * decay * .31);
    let landed =
      max(air * supply, v.foam.x) * clamp(1.14 + .73 * ridge, .74, 1.58) + abs(v.foam.y) * .68 * sat(supply);
    var coverage =
      smoothstep(
        .45,
        .93,
        (landed + gathered + islands * max(supply, sat(v.foam.x))) * g.fx.y + flecks * .91,
      );
    let channelGap = smoothstep(.14, .54, .66 * grainFoam + .34 * turbulence);
    let deepBubbles = sat(.39 * air * supply + v.foam.x * .76);
    // A vortex gathers the bubbles already here. Give even a remote
    // whirlpool a thin wake, then shade it through the same bubble films.
    let gatheredAir = sat(spirals * (.84 + .38 * carried) * (.49 + 1.18 * cells));
    let moisture = sat(max(max(v.surge.z, air * .96 * supply), .92 * gatheredAir));
    // Leave channels of clear water between the returning tails. Keep
    // the freshly aerated crest intact even at maximum curl.
    let clumps = smoothstep(.32, .69, .72 * trail.x + .28 * trail.y + .26 * (cells - .5));
    coverage = mix(coverage, sat(coverage * (.14 + 1.6 * clumps)), rolling);
    coverage += gatheredAir * (1. - coverage);
    let breaks = mix(channelGap, .68 * streaks + .32 * channelGap, rolling * (1. - .76 * air));
    let broken = max(.86 * gatheredAir, coverBand(coverage, breaks, deepBubbles, bands, breaking));
    foam = mix(foam, broken * sat(g.fx.y * 6.), water);
    if (stainedPool()) {
      foam = stainRafts(p.xz, delta.y * g.impactAxis.z, foam, pixel);
      coverage = max(coverage, foam);
    }

    // Filter small bubbles over a pixel and a short shutter interval.
    // Both patterns follow bank-tangent advection, fading out at reset.
    let speed = length(current - turning) * g.waves.y * g.pattern.w / (1. + g.fluid.y * .57);
    let span = max(pixel * 26., speed * .094) + .36 * smoothstep(.0, .52, v.roller.x);
    let resolved = 1. - smoothstep(.13, .41, span);
    var pocket = vec2f(0.);
    if (resolved > 0. && foam > .001 && wetFoam < .999) {
      let curl = micro * .84;
      pocket = foamPockets(onCurrent(q0 * 6.5 + curl, FOAM_CELLS), span);
      if (dot(turning, turning) > .000001) {
        pocket = mix(pocket, foamPockets(onCurrent(q1 * 6.5 + curl, FOAM_CELLS), span), blend);
      }
      pocket *= resolved * (1. - wetFoam);
    }
    // Fine bubbles scatter skylight. Larger cells open windows to the
    // tinted water, with a brighter lip pointing toward the sun.
    let froth =
      skyTint() * (.31 + .51 * cells + .23 * turbulence + .14 * breaking) + lightColor() * (.087 * l);
    let shade = 1. - .27 * contact - .12 * (1. - coverage);
    white = mix(white, froth * shade * (1. + .45 * pocket.y), water);
    foam *= 1. - water * pocket.x * (.67 - .31 * coverage);
    if (v.roller.x > .001) {
      let air = plungeFroth(p, pixel);
      churn = air;
      let lift = sat(v.roller.x * 1.5);
      let opacity = sat(g.fx.y * 1.52) * lift * mix(1., g.bubbleSkin.z * supply, wetFoam);
      let billow = plungeLight(air, n, l);
      let lace = sat(.51 + .72 * air.x + .16 * air.z + .23 * (air.y - .5));
      white = mix(white, billow * (1. + .19 * pocket.y), lift);
      foam = max(foam, sat(opacity * lace));
    }
    // The same sources feed the lace, which spreads them by age.
    var torn = Lace(0., 0., vec2f(0.), 0.);
    // Stained water has rafts of its own, and the lace fades out as they come in.
    var clean = 1.;
    if (stainedPool()) {
      clean -= g.stainForm.w * sat(g.stainForm.z / max(.001, g.stainForm.x));
    }
    let laced = wetFoam > 0. && g.fx.y > 0. && clean > .001;
    let boil = sat(1.5 * v.roller.x);
    if (laced) {
      let feed = min(1.7, g.bubbleFeed.x);
      let fed =
        max(air * feed, v.foam.x) * clamp(1.14 + .73 * ridge, .74, 1.58) + .5
          * islands
          * max(feed, sat(v.foam.x));
      let supplied = max(fed * mix(1., g.bubbleSkin.z, boil), .16 * gathered) * min(2., g.fx.y);
      torn = foamLace(p.xz, v.foamVelocity, supplied, moisture, narrow);
    }
    var fine = RaftDetail(1., .94, 0., 0., 0.);
    let wetTint =
      mix(vec3f(1.), .32 + .78 * tint, g.bubbleBody.y * sat(.89 - .48 * l + .33 * (1. - moisture)));
    if (wetFoam > 0. && g.fx.y > 0. && max(max(foam, deepBubbles), torn.cover) > .001) {
      fine =
        foamDetail(
          p,
          view,
          n,
          micro,
          v.foamVelocity,
          pixel,
          raftX,
          raftY,
          1. - moisture,
          l,
          coverage,
          v.roller.x,
          breaking,
        );
      let near = sat(wetFoam * water);
      let under = deepBubbles * g.bubbleBody.x * sat(g.fx.y * 2.) * (.27 + .73 * moisture) * near;
      // Dark water does not darken its foam.
      let hue = select(tint, vec3f(.62, .7, .72), inGorge());
      let tintLight = mix(skyTint(), hue, .63) * (.19 + .32 * l);
      color = mix(color, tintLight, sat(under) * (.82 - .47 * fresnel));
      let shell = white * fine.scattering * wetTint * g.bubbleLight.z;
      let specular = lightColor() * min(1.3, fine.gleam * 1.8);
      let rimLight = (skyTint() * .77 + .14 * lightColor() * l) * fine.rim;
      white = mix(white, shell + rimLight + specular, near);
      foam *= mix(1., fine.cover, near);
    }
    if (laced) {
      let near = smoothstep(0., .74, wetFoam) * sat(g.fx.y * 6.) * water * clean;
      // Bubbles too fine to rise turn the water around fresh foam pale.
      let pale = mix(skyTint(), tint, .5) * (.3 + .42 * l);
      color =
        mix(
          color,
          pale,
          near * torn.milk * sat(1.6 * g.bubbleBody.x) * (.5 + .4 * turbulence) * (1. - .6 * fresnel),
        );
      // The heaps under the jets keep their own lumps and hide the water.
      let grit = mix(cells, .5 + 1.3 * (churn.x - .5) + .9 * (churn.y - .5) + .35 * churn.z, boil);
      let bubbles = mix(1., .45 + .6 * fine.scattering, 1. - .6 * torn.thick);
      let sparkle =
        (skyTint() * .77 + .14 * lightColor() * l) * fine.rim + lightColor() * min(1.3, 1.8 * fine.gleam);
      white = mix(white, laceLight(torn, n, l, sat(grit)) * bubbles * wetTint + sparkle, near);
      let film =
        torn.cover * mix(mix(1., fine.cover, .55), 1., torn.thick) * mix(1., sat(2. * g.bubbleSkin.z), boil);
      foam = mix(foam, max(film, sat(1.6 * boil) * foam), near);
    }
    // Breaking crests have their own air supply, even away from the
    // impact plume. Keep them when the plume's bubble film recedes.
    if (atLake() && g.shore.w > 0.) {
      let grain = .42 * cells + .35 * turbulence + .23 * grainFoam;
      let surf = surfFoam(p.xz, v.film + poolStage(), gap, grain, pixel) * water;
      let light = skyTint() * (.68 + .69 * grain) + lightColor() * (.16 * l);
      white = mix(white, light, sat((surf - foam) * 2.));
      foam = max(foam, surf);
    }
  }
  foam = sat((foam + (1. - water) * spirals * (.51 + .71 * turbulence)) * (1. - .86 * throat));
  if (g.skyPort.x > 0.) {
    let drift = portCurrent(p.xz, raw, discharge);
    foam = max(foam, drift * openWater() * sat(g.fx.y * 2.));
    white += drift * (.56 * skyTint() + .081 * lightColor());
  }
  // Foam takes the same pale light as the falls that feed it.
  let pale = whiteLight() * water;
  if (pale > 0.) {
    white = mix(white, paleLight(white), pale);
  }
  if (stained()) {
    white = stainMilk(white, .55 * turbulence + .7 * cells);
  }
  if (inGorge() && water > 0.) {
    var froth = vec3f(.5, .5, 0.);
    if (distance(p.xz, GORGE_LANDING) < 1.7) {
      froth = plungeFroth(p, pixel);
    }
    let own = gorgeFoam(p.xz, .7 * turbulence + .5 * grainFoam - .6, foam, discharge, froth);
    if (own.y > 0.) {
      white = mix(white, plungeLight(froth, n, l), own.y);
    }
    foam = mix(foam, own.x, water);
  }
  let line = footLine();
  if (line > 0.) {
    let foot =
      footPool(
        white,
        foam,
        line,
        delta * vec2f(1., g.impactAxis.z),
        v.roller.xy,
        lane.y,
        churn,
        .62 * turbulence + .38 * grainFoam,
        n,
        l,
      );
    white = foot.rgb;
    foam = foot.a;
  }
  // The raised roller shades the water immediately ahead of it. Open
  // small windows through the thinning foam using its own moving pores.
  let impact = cascadeDetail() * sat(discharge) * sat(g.fx.y * 3.);
  if (impact > 0.) {
    let crest = sat(2. * v.roller.x);
    let outside = smoothstep(-.15, .65, v.roller.y);
    let pores = mix(cells, .65 * churn.y + .35 * cells + .6 * churn.z, crest);
    let holes = 1. - smoothstep(.22, .59, pores);
    let edge = smoothstep(.46, .74, pores);
    let shadow = impact * crest * outside * (1. - smoothstep(.65, 1.9, v.roller.y));
    // Thin rafts continue to break up beyond the roller. The finest
    // cavities fade as the filtered cells approach their mean.
    let rafts = foam * (1. - foam) * 3.6 * (1. - smoothstep(.012, .055, pixel));
    let film = impact * max(crest * (.36 + .64 * outside), rafts);
    foam *= 1. - .8 * film * holes;
    color *= 1. - .46 * shadow;
    white *= 1. + film * (.38 * edge - .46 * holes) - .24 * shadow;
  }
  color *= 1. - throat * vec3f(.84, .67, .58);
  color = mix(color, white, foam * (1. - .92 * metal));
  color += strike(p, n, view, volume) + fireLight(p, n, view, volume, 0.12);
  let baseColor = color;
  var sum = vec3f(0.);
  let phaseLimit = phaseCount(phases.weights);
  for (var layer = 0; layer < phaseLimit; layer++) {
    let part = phases.weights[layer];
    if (part <= 0.) {
      continue;
    }
    let materialPhase = phaseMaterial(layer);
    let materialID = materialPhase.w;
    let pigment = materialPhase.rgb;
    color = baseColor;
    if (otherLiquids()) {
      if (syrupPhase(materialID) > 0.) {
        let ribbon = noise(onCurrent(q, WRINKLES) * .36 + micro * .21);
        let hue = syrupPigment(materialID, pigment);
        let absorption = syrupTransmission(materialID, dist * 3.4 / g.surface.y);
        let body = hue * (.035 + .12 * l + .039 * ribbon) * (.56 + .78 * turbulence);
        // At contact the depth texture sees the submerged strand. In the
        // zero-path limit its radiance must pass through without an added rim.
        let edgeLight = absorption * (1. - absorption) * g.sugar.x * (.08 + .32 * l) * vec3f(.9, .47, .062);
        let glaze = mix(body, bed, absorption) + edgeLight;
        let pocket = foamPockets(onCurrent(q, WRINKLES) * 4.7 + ribbon * .81, pixel * 8.);
        let bubbles = g.sugar.y * smoothstep(.42, .76, ribbon) * (1. - smoothstep(.008, .047, pixel));
        let airLight = bubbles * (pocket.y * (.08 + .34 * l) - pocket.x * .23 * glaze);
        let mirror = sat((.081 + .93 * fresnel) * g.coiling.w * g.waves.w * g.surface.w);
        let skyLight = environment(reflectedDir, .096);
        let round = smoothstep(.032, .37, length(v.normal.xz));
        color = mix(glaze + airLight, reflected + (.11 + .42 * round) * skyLight, mirror);
        color += min(vec3f(2.), lightColor() * spec) * g.coiling.w * g.surface.w + foam * hue * g.sugar.z;
        color += fireLight(p, n, view, glaze, .12) + strike(p, n, view, glaze);
      }
      if (materialID == 3.) {
        let drift = g.eye.w * g.slick.y;
        let tile = p.xz * g.slick.x * .51 + vec2f(sin(drift * .31), -drift * .15);
        let vortex = vec2f(fbm(tile + drift * .043), fbm(tile * 1.41 - drift * .034 + 13.)) - .5;
        // Disturb the skin at submerged ledges, wakes and the impact basin.
        let shear = .045 + .22 * air + .11 * sat(v.foam.x);
        let region = tile + g.slick.z * (vortex + shear * micro + .13 * bank);
        let body = fbm(region * 1.2 + 1.2 * fbm(region * 1.74));
        let edge = sat(exp(-abs(body - g.slick.w) * 31.) + .58 * shore + .35 * length(bank));
        let mask = smoothstep(g.slick.w - .06, g.slick.w + .046, body);
        let film = max(.06, 1. + (body - .46) * 1.59 * g.oilSkin.y - .12 * edge * g.oilSkin.x);
        let slick = slickFilm(g.resin.x * film, mu);
        let baseOil = mix(vec3f(.014, .006, .002), vec3f(.21, .062, .004), exp(-dist * g.tint.w));
        let illumination = .24 + .34 * skyTint() + .2 * l + .19 * min(reflected, vec3f(1.5));
        let rainbow =
          slick * g.resin.y * mask * (.048 + .13 * fresnel + .135 * edge * g.oilSkin.x) * illumination;
        let mirror = sat((.12 + fresnel) * g.waves.w * g.oilSkin.w);
        let highlight = ggx(n, view, g.oilSkin.z, f0) * l;
        let lamps = fixtureReflection(p, reflectedDir, g.oilSkin.z);
        color =
          mix(baseOil * (.52 + .65 * l) + rainbow, reflected + lamps, mirror)
            + lightColor() * highlight * .72
            + foam * .024;
        color +=
          fireLight(p, n, view, baseOil + rainbow, g.oilSkin.z) + strike(p, n, view, baseOil + rainbow);
      }
      if (materialID == 6.) {
        let curd = smoothstep(.47, .81, cells * .48 + turbulence * .75);
        let beads = smoothstep(.74, .77, noise(onCurrent(q, WRINKLES) * 3. + cells * 4.)) * curd;
        let cream = pigment * (.37 + .24 * l + .24 * curd + .22 * beads);
        color =
          mix(cream, reflected, sat(fresnel + .08) * g.waves.w) + lightColor() * spec * .54 + foam * .12;
      }
      if (materialID == 5.) {
        // Fresh lava breaks the cooling crust at the actual second plunge.
        // Use the delayed rock impulse, independently of water-only foam.
        var renewal = exp(-.48 * dot(delta, delta)) * lane.y;
        if (g.rockLand[0].w + g.rockLand[1].w + g.rockLand[2].w > 0.) {
          let jets = vec4f(g.entrain.w, g.fallShape.xy, g.fallPath.w);
          let pressure = rockPressure(p.xz, g.impactAxis, jets, g.eye.w, g.rockLand).x;
          renewal = max(renewal, sat(4. * pressure));
        }
        let age = 1. - .78 * renewal;
        let rock = (p.xz - lavaDrift(0.)) * 1.45 + micro * .31;
        color = lavaSkin(rock, age, pixel * 1.45) + reflected * .056;
      }
      if (materialID == 7.) {
        color *= vec3f(1.1, .56, .67);
      }
      if (materialID == 8.) {
        let clay = mix(vec3f(.19, .107, .07), vec3f(.41, .31, .25), g.air.x);
        let scum = smoothstep(.51, .81, turbulence * .68 + cells * .47 + shore * .31) * g.celestial.w;
        color = mix(color, clay * (.44 + .4 * l + .22 * micro.x) + scum * vec3f(.25, .19, .1), .92);
        color += reflected * fresnel * .47 + lightColor() * spec * .45;
      }
      if (materialID == 12.) {
        let grit = noise(p.xz * 168. / g.sand.x);
        let dust = fbm(p.xz * 9.1 / g.sand.x + micro * .071);
        let sun = sat(dot(n, g.sun.xyz));
        let facet = pow(sat(grit * 1.12), 16.) * (1. - smoothstep(.009, .057, pixel / g.sand.x));
        let grains = mix(pigment, vec3f(.42, .173, .051), g.sand.y) * (.52 + .39 * dust + .47 * grit);
        color = grains * (skyTint() * .45 + lightColor() * .18 * l * sun);
        color += g.sand.z * lightColor() * facet * l * .19 + reflected * (.021 + .28 * g.sand.y) * fresnel;
      }
    }
    if (g.post.z == 1.) {
      color = n * 0.5 + 0.5;
    }
    if (g.post.z == 2.) {
      color = mix(vec3f(0.03, 0.13, 0.38), vec3f(1., 0.55, 0.07), sat(v.foam.y * 5. + 0.5));
    }
    if (g.post.z == 3.) {
      color = vec3f(dist * 0.19);
    }
    if (otherLiquids()) {
      if (materialID == 13. || materialID == 14.) {
        let lane = (p.xz + vec2f(.061 * sin(g.eye.w * .14), -g.eye.w * .37 * g.sludge.z)) / g.sludge.y;
        let raft = fbm(lane * 2.18 + micro * .15);
        let broken = noise(lane * 26.8 + raft * 3.88);
        let slick = smoothstep(.57, .73, raft + .16 * broken + .29 * foam);
        let mud = contaminated(materialID, pigment, color, raft, broken, slick * (.32 + .68 * broken));
        if (g.cityBuild.w > 0.) {
          // A steep concrete bank shades the suspended sediment. Keep the
          // specular skin independent of the light emitted by the waste.
          let wallShade = smoothstep(.17, 2.63, g.cityPlan.w - abs(p.x + .72));
          let light = (.47 + .42 * wallShade) * (1. - .46 * ring.w);
          let surface = sat((.134 + .74 * fresnel) * g.waves.w * g.surface.w);
          color = mix(mud * light, reflected, surface) + lightColor() * spec * .27;
        } else {
          color = mix(mud, reflected, fresnel * .80) + lightColor() * spec * .27;
        }
      }
      if (materialID == 11.) {
        let solids = fbm(p.xz * 8. + micro + g.eye.w * .05);
        color =
          pigment * (.25 + .69 * solids + .27 * turbulence) * (.56 + .51 * l)
            + .08 * reflected * fresnel
            + lightColor() * .062 * spec;
      }
      if (materialID == 10.) {
        color =
          mix(
            vec3f(.12, .001, .003) * (.21 + .69 * turbulence + .41 * foam),
            reflected,
            fresnel * .79,
          ) + lightColor() * spec * .44;
      }
    }
    sum += color * part;
  }
  color = sum + mixtureFoam(phases, cells);
  if (ring.z > 0.) {
    let bubbles = .29 * skyTint() + .29 * tint + .091 * lightColor() + .163;
    color += bubbles * ring.z * sat(2. * g.fx.y);
  }
  if (g.skipping.x > 0.) {
    for (var j = 0; j < 8; j++) {
      let hit = g.rings[j];
      let age = g.eye.w - hit.z;
      if (hit.w <= 0. || age < 0. || age >= 2.6) {
        continue;
      }
      let r = distance(hit.xy, p.xz);
      let path = r - age * sqrt(g.physics.x * .64);
      let phase = path * g.skipping.w;
      let crest = .5 + .5 * cos(2. * PI * phase);
      let spectrum =
        .52 + .48 * cos(
          2.
            * PI
            * (g.skipping.y + g.eye.w * g.skipping.z + .11 * phase + hit.z * .073 + vec3f(0., -.333, .333)),
        );
      let energy = exp(-4.2 * path * path - 1.5 * age) * (1. - smoothstep(2.25, 2.6, age));
      color += spectrum * (.11 + crest * crest * crest) * energy * sqrt(hit.w) * g.skipping.x;
    }
  }
  if (g.wakeFx.y + g.wakeFx.z > 0. && v.glint > 0.) {
    // Wake height is coherent across the whole front, specular glints
    // appear only on local facets and gaps of clear water.
    let slope = sat(dot(n, g.sun.xyz));
    let microFacet = sat(dot(reflect(-view, n), g.sun.xyz));
    let scatter = smoothstep(.44, .78, .51 * turbulence + .29 * grainFoam + .2 * (.5 + micro.y));
    let fragment = mix(scatter, .18, smoothstep(.018, .082, pixel));
    let blocked = (1. - .86 * sat(foam)) * sat(.18 + .82 * l);
    let gleam = (.029 + .39 * fragment + 1.09 * pow(microFacet, 46.)) * blocked;
    let crest = v.glint * mix(1., .37 + .63 * fragment, g.wakeFx.w);
    color = mix(color, vec3f(.72, .85, .91), g.wakeFx.y * crest * (.55 + .45 * turbulence));
    color += lightColor() * g.wakeFx.z * v.glint * v.glint * max(.08, slope) * mix(1., gleam, g.wakeFx.w);
  }
  color += rig(p, n, view, volume, .11);
  if (!hard && g.checkArc.w > 0.) {
    let gloss = mix(board * (.62 + .34 * skyTint()), reflected, .12 + .28 * fresnel);
    color = mix(color, gloss, g.checkArc.w * (1. - .84 * foam));
  }
  if (g.webShrine.z + g.webMill.z + g.webMill.w + g.webStudy.y + g.webOrbit.x + g.crt.x > 0.) {
    color = webPool(p, n, view, v.beacons, color);
  }
  // Project the four dominant suspended lenses along the incident ray.
  // The paraxial focus of a ball lens is nR / (2(n-1)) from its center.
  // Sample the footprint on the displaced surface. Defocus conserves the
  // integrated spot energy and a finite source caps the peak.
  if (g.sphereCast.x > 0.) {
    let elevation = max(.045, g.sun.y);
    let sky = max(0., g.droplet.w) * smoothstep(.025, .16, g.sun.y);
    for (var i = 0u; i < u32(g.sphereCast.z); i++) {
      let ball = g.sphereCenters[i];
      let vToSphere = ball.xyz - p;
      let gap = max(0., vToSphere.y - ball.w);
      let radius = max(.001, ball.w);
      let dark = g.sphereCast.y;
      let index = g.sphereCast.w;
      let depth = max(0., dot(vToSphere, g.sun.xyz));
      let radial = vToSphere - g.sun.xyz * depth;
      let x2 = dot(radial, radial) / (radius * radius);
      let btm = dot(vToSphere.xz, vToSphere.xz);
      let softRadius = radius + .32 * gap;
      let ambience = exp(-btm / (softRadius * softRadius) - 1.06 * gap / radius);
      let shadowing = mix(.17, .65, dark) * ambience;
      let loss = sky * .48 * l * exp(-1.4 * x2) * mix(sat((index - 1.) * 2.), 1., dark);
      color *= 1. - min(.75, (shadowing + loss) * g.sphereCast.x);
      if (x2 < 4. && sky > 0. && dark < 1. && index > 1.) {
        let focal = radius * index / (2. * (index - 1.));
        let defocus = 1. - depth / focal;
        let width = .032 + defocus * defocus + .009 * gap * gap;
        let beam = exp(-x2 / width) / width;
        let flux = beam * sky * l * elevation * (.67 + .33 * sat(dot(n, g.sun.xyz)));
        let energy = .36 * g.sphereCast.x * (1. - dark) * sat((index - 1.) * 3.8) * flux;
        color += energy * (.12 + color * .65) * solarColor();
      }
    }
  }
  if (!hard && g.checkBall.w > 0.) {
    color *= checkerShadow(p.xz);
  }
  if (poolExtras() && g.ice.x * g.crystal.w > 0.) {
    // Stationary fracture network in pool space. The waterfall keeps an
    // open lead below the impact while shallows and sheltered banks glaze.
    let st = p.xz / g.crystal.x;
    let grainIce = fbm(st * 1.78);
    let cover = g.crystal.w * g.ice.x;
    let glaze =
      smoothstep(.29, .61, cover + .19 * shore + .21 * grainIce - .22 * air - .32 * air * (1. - cover));
    if (glaze > 0.) {
      let fissure = poolFissure(st, grainIce);
      let hair = exp(-128. * abs(fbm(st * 5.64 + grainIce) - .54));
      let airIce = sat(.26 * g.ice.z + g.frost.y * (grainIce * .6 + .19 * hair) + .18 * shore);
      let transIce = exp(-vec3f(2.35, .76, .37) * g.crystal.z * (.21 + cover) * (.45 + grainIce));
      let blueIce = transIce * (skyTint() * .5 + vec3f(.085, .18, .23));
      let snow = mix(blueIce, skyTint() * (.73 + .26 * l), airIce);
      let trapped = bed * transIce * (1. - airIce);
      let polished = mix(snow, trapped, g.ice.w * .54);
      let frost = vec3f(.42, .63, .76) * (fissure + .19 * hair) * g.crystal.y * (.3 + .5 * l);
      let glass = mix(polished, reflected, .14 + .5 * fresnel) + frost + lightColor() * spec * .53;
      color = mix(color, glass, glaze);
      // Down in a gorge it is milky with frozen spray, in floes that grew together,
      // and dark water stays open where the lower fall comes down.
      if (inGorge()) {
        let floe = smoothstep(.36, .6, .7 * grainIce + .3 * fbm(p.xz * 3.1));
        let away =
          smoothstep(
            .55,
            1.25,
            length((p.xz - vec2f(-.56, 2.75)) / vec2f(1.15, .8)) + .7 * (floe - .5) * (1. - .5 * floe),
          );
        let milk =
          mix(
            vec3f(.25, .37, .4),
            vec3f(.58, .67, .73),
            floe,
          ) * (skyTint() * .5 + lightColor() * (.05 + .2 * l));
        color = mix(vec3f(.006, .012, .012) + .12 * reflected, mix(milk, color, .12), max(away, 1. - glaze));
      }
    }
  }
  // Far out only the open lake is left, without foam or any detail.
  if (atLake()) {
    color = mix(color, lakeAway(-view), smoothstep(70., 140., length(g.eye.xyz - p)));
  }
  // Keep the visible submerged object ID through refraction.
  var paintedPool = waterPaint(color);
  if (g.neon.w > 0.) {
    paintedPool = neonPool(paintedPool, p, pixel);
  }
  var result = dyeLayer(paintedPool, Z_POOL, p, 1., surfaceSpeed, v.pos.xy, p.xz, pixel, true, foam * water);
  // A filament of light on moving bubble fronts. Derive the shape from
  // transported foam. Still water, ice and uncovered ground contribute zero.
  if (g.bankPool.z > 0. && water > 0.) {
    let activity = smoothstep(.08, 3.4, length(v.foamVelocity));
    let air = sat(foam);
    let filament = 4. * air * (1. - air);
    let energy = g.bankPool.z * water * activity * (1. - g.ice.x);
    let phosphor = mix(vec3f(.011, .17, 1.55), vec3f(.06, 2.1, 1.4), filament);
    result += energy * (filament + .27 * air) * phosphor;
  }
  // Post sees the depth of the bed and submerged curtain. Carry the
  // coverage of reflections, crust and foam in the fraction of water tag 1 so
  // those depths cannot cast streaks across the surface. Probes round to 1.
  let shield = max(molten, select(smoothstep(.5, 1., reflectedShare), 1., falling || atLake()) * water);
  let cover = max(sat(2.32 * v.roller.x) * foam, shield);
  let waterTag = 1. + .25 * cover;
  if (join + collar > 0.) {
    let curtain = textureLoad(opaque, vec2i(v.pos.xy), 0);
    let rise = v.roller.x * (.04 + .21 * turbulence) * foam;
    let thin = water * (1. - smoothstep(.06, .82, filmAlpha)) * (1. - smoothstep(.075, .48, length(v.bank)));
    let height = min(.27, .061 + .098 * foam + .019 * micro.x + rise + .066 * thin);
    let fade = smoothstep(.0, height, overlap);
    let filmWeight = max(1. - join, max(fade, smoothstep(.61, 1.28, thickness)));
    let weight = min(1. - collar, filmWeight);
    result = mix(result, curtain.rgb, weight);
    var gate = 1.;
    if (g.coverage.y != 0.) {
      let y = mix(1., g.sand.y, finishShare(12.));
      let sheet = postGate(p.y, y, sheetSpeed(1., freeOutlet(0u).z));
      gate = mix(postGate(p.y, 1., surfaceSpeed), sheet, weight);
    }
    return
      ZonePixel(
        vec4f(result, mix(waterTag, curtain.a, weight)),
        vec4f(0., 0., 0., 1.),
        vec4f(1. - weight, weight, 0., 1.),
        vec4f(gate, 0., 0., 1.),
      );
  }
  if (hard) {
    result = mix(textureLoad(opaque, vec2i(v.pos.xy), 0).rgb, result, smoothstep(.0001, .0017, v.film));
  }
  var sample = zonePixel(vec4f(result, select(waterTag, seen, seen >= 44. && seen < 64.)), Z_POOL);
  sample.matte.r = postGate(p.y, 1., surfaceSpeed);
  if (poolExtras() && g.pondFilm.x + g.pondFilm.y > 0.) {
    let calm = (1. - smoothstep(.07, .52, foam + v.roller.x + .57 * abs(v.riseSpeed))) * (1. - .19 * pads.w);
    sample = pondLayer(sample, p, n, pixel, calm, l, surfaceSpeed, v.pos.xy);
  }
  sample.color = vec4f(sample.color.rgb * (1. - pads.z), sample.color.a);
  return sample;
}

// Trace a refracted sun ray from each moving grid vertex down to terrain.
// The receiver projection folds where rays cross. Additive blending sums
// the footprints and the Jacobian scales flux inversely with their area.
@group(1) @binding(4) var sunMap: texture_2d<f32>;
@group(1) @binding(5) var<storage, read> terrainHeight: array<f32>;

struct Beam {
  @builtin(position) position: vec4f,
  @location(0) source: vec2f,
  @location(1) strength: f32,
  @location(2) @interpolate(flat) spectrum: vec3f,
  @location(3) entry: vec3f,
}

fn receiver(p: vec2f) -> f32 {
  if (g.checkTone.y > 0.) {
    return floorSample(p).x;
  }
  let uv = (p - vec2f(0., g.pool.y)) / g.pool.x + .5;
  let cellId = vec2u(clamp(uv * 256., vec2f(0.), vec2f(255.)));
  return min(-.04, terrainHeight[cellId.y * 256u + cellId.x]);
}

// Each colour refracts through the same surface. Evaluate the wave stencil
// once per vertex, including the last row and column. Preserve the raw
// slope, foam and unwarped height at full precision in one vec4.
@group(1) @binding(10) var<storage, read_write> raySurface: array<vec4f>;

@compute @workgroup_size(64)
fn prepareRays(@builtin(global_invocation_id) gid: vec3u) {
  let side = u32(g.detail.x) + 1u;
  if (gid.x >= side * side) {
    return;
  }
  let v = waveVertex(gid.x);
  raySurface[gid.x] = vec4f(v.normal.xz, v.foam);
}

@vertex
fn rayVS(@builtin(vertex_index) id: u32, @builtin(instance_index) band: u32) -> Beam {
  // Binding zero contains the prepared field only in this pass.
  let v = field[id];
  let n = u32(g.detail.x);
  let coord = gridPosition(vec2i(i32(id % (n + 1u)), i32(id / (n + 1u))), n);
  let p = warp(vec3f(coord.x, v.w, coord.y));
  // Spectral bands refract separately. A flat receiver and a vertical sun
  // produce a white focus. The colors separate as the ray path lengthens.
  let spectrum =
    select(vec3f(1.), select(vec3f(0.), vec3f(1.), vec3u(band) == vec3u(0, 1, 2)), g.focusRays.w > 0.);
  let index = max(1., g.fluid.w + vec3f(-.0033, 0., .006)[band] * g.focusRays.w);
  let dir = refract(-normalize(g.sun.xyz), normalize(vec3f(v.x, 1., v.y)), 1. / index);
  let slope = dir.xz / max(.13, -dir.y);
  let first = p.xz + slope * max(.02, p.y - receiver(p.xz));
  var landing = p.xz + g.focusRays.y * slope * max(.02, p.y - receiver(first));
  // Refine the sun's intersection on sloping terrain. Damping prevents
  // alternating between the two sides of a steep ledge.
  if (g.fx.w >= 2.) {
    for (var i = 0; i < select(1, 3, g.fx.w >= 3.); i++) {
      landing = mix(landing, p.xz + g.focusRays.y * slope * max(.02, p.y - receiver(landing)), .56);
    }
  }
  let offset = vec2f(0., g.pool.y);
  let uv = (landing - offset) / g.pool.x;
  let incident = (p.xz - offset) / g.pool.x;
  return Beam(vec4f(uv * vec2f(2., -2.), 0., 1.), incident, sat(1. - .84 * v.z), spectrum, p);
}

@fragment
fn rayFS(v: Beam) -> @location(0) vec4f {
  let x = dpdx(v.source) * g.lensTrim.z;
  let y = dpdy(v.source) * g.lensTrim.z;
  let flux = abs(x.x * y.y - x.y * y.x);
  // Filter the incident energy before the ray footprint lands. The
  // receiver already applies its local shadow, so blend the two estimates.
  var aperture = 1.;
  if (g.cinemaSurface.y > 0.) {
    let sunlit = openingAt(v.entry) * sprayLight(v.entry);
    aperture = mix(1., .55 + .9 * sunlit, sat(g.cinemaSurface.y) * openWater());
  }
  return vec4f(min(6., pow(min(8., flux), g.expose.x) * aperture) * v.spectrum * v.strength, 1.);
}

fn sampleBeam(p: vec2f, unit: f32) -> vec3f {
  let r = unit * g.focusRays.z * vec2f(1., 0.);
  let uv = clamp(p, vec2f(r.x + unit), vec2f(1. - r.x - unit));
  let a = textureSampleLevel(sunMap, linear, uv, 0.).rgb;
  if (g.focusRays.z < .01) {
    return a;
  }
  return
    .4 * a + .15 * (textureSampleLevel(sunMap, linear, uv + r, 0.).rgb
      + textureSampleLevel(sunMap, linear, uv - r, 0.).rgb
      + textureSampleLevel(sunMap, linear, uv + r.yx, 0.).rgb
      + textureSampleLevel(sunMap, linear, uv - r.yx, 0.).rgb);
}

// Secondary bounce into small curved reflectors. Use the very same wave
// vertices, crests, pigments and wet boundary. Stop before recursively
// sampling the mirrored camera or the reflecting metal itself.
@fragment
fn probePoolFS(v: Pool) -> @location(0) vec4f {
  if (v.foam.x < 0. || (g.checkTone.y > 0. && v.film < .0001)) {
    discard;
  }
  let n = normalize(v.normal);
  let view = normalize(mirrorEye() - v.world);
  let mu = sat(dot(view, n));
  let glint = reflect(-view, n);
  let visibility = shadow(v.world);
  let metal = ingredientShare(2.);
  let water = poolTint(poolPigment(pouredTint()));
  let spec = mix(schlick(.021, mu), .82, metal);
  let sky = environment(glint, .17);
  let direct = lightColor() * visibility;
  let diffuse = .37 * skyTint() + .42 * direct * sat(dot(n, g.sun.xyz));
  let foam = sat(v.foam.x * g.fx.y) * (1. - metal);
  let silver = mix(sky * .74, sky, metal) + fixtureReflection(v.world, glint, .14) * .35;
  let radiance =
    mix(diffuse * water, silver, spec) + direct * min(1.5, ggx(n, view, .19, mix(.021, .64, metal)));
  let surface = mix(radiance, diffuse * 1.36, foam);
  return vec4f(atmospheric(v.world, gradeTarget(max(surface, vec3f(0.)), g.waterGrade)), 1.);
}
