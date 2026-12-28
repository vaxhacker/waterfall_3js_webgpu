// Pool shading and the pressure solver use the same curved landing band.
// Outside a channel the secondary streams have their own outlets. Keep
// their origins in one place for the fall, spray and impact calculation.
fn freeOutlet(i: u32) -> vec4f {
  switch i {
    case 1u: {
      return vec4f(-3.86, 0.78, 6.39, -3.25);
    }
    case 2u: {
      return vec4f(1.63, 0.69, 6.32, -3.28);
    }
    case 3u: {
      return vec4f(-2.42, 0.52, 6.43, -3.17);
    }
    case 4u: {
      return vec4f(-3.86, 1.05, 2.64, -2.58);
    }
    default: {
      return vec4f(-0.72, 3.63, 6.48, -3.26);
    }
  }
}

fn landingRadius(velocity: f32, frozen: f32, span: vec4f) -> f32 {
  return max(.19, span.x * mix(.13 + .87 * velocity, 1., frozen) + .48 * span.z + .41 * span.y + .11);
}

// Returns normalized coordinates along the crest and across the current.
fn landing(p: vec2f, wind: f32, velocity: f32, frozen: f32, span: vec4f, axis: vec4f) -> vec2f {
  let reach = mix(axis.w * (1.48 + .75 * velocity), 3.02, span.w);
  let q = p - vec2f(-.53 + .38 * wind, -3.26 + reach + .12);
  let halfWidth = landingRadius(velocity, frozen, span);
  let axial = dot(q, axis.xy);
  let along = axial / halfWidth;
  let arc = .62 * span.y * (1. - cos(1.365 * clamp(along, -1., 1.)));
  let broad = .13 * span.z * sin(6. * along);
  let across = dot(q, vec2f(-axis.y, axis.x)) - arc - broad;
  return vec2f(along, across / axis.z);
}

// Coordinates in units of one ribbon pitch. Two triangular waves give
// each gap a stable bank and width. Moving the phase through one turn is
// continuous. Keep each split inside its pitch so openings never cross.
fn ribbonBreak(lane: f32, bands: f32, gap: f32, cuts: vec4f) -> vec3f {
  let index = floor(lane + .5);
  let wave = abs(2. * fract(index * vec2f(.618034, .414214) + vec2f(cuts.y, .19 - cuts.y)) - 1.);
  let pattern = 2. * smoothstep(vec2f(0.), vec2f(1.), wave) - 1.;
  let interior = index > 0. && index < bands;
  let width = gap * (1. + cuts.x * (.65 * pattern.y - .08));
  let h = clamp(.39 * width - .025, -.025, .36);
  let offset = cuts.x * pattern.x * min(.153, .415 - h);
  let thread = h * (.39 * pattern.x - .18 * pattern.y);
  return vec3f(select(0., offset, interior), h, select(2., thread, interior));
}

fn foldedPitch(p: f32, gap: f32) -> f32 {
  return p + gap * sin(6.2831853 * p) / 6.2831853;
}

// Longitudinal offset and relative pressure of a folded or split curtain.
// Project the edges cut by ribbonCoverage through the lateral sine fold in
// sculptFall. Diffuse over a physical distance, so nearby streams coalesce.
fn impactLane(q: vec2f, radius: f32, axis: vec4f, ribbons: vec4f, shape: f32, cuts: vec4f) -> vec2f {
  let gap = shape * ribbons.y;
  let pleat = shape * ribbons.w;
  if (gap + pleat <= 0.) {
    return vec2f(q.y, 1.);
  }
  let k = .5 * ribbons.x / (radius - .11);
  let lane = .5 * ribbons.x + clamp(q.x * radius, .11 - radius, radius - .11) * k;
  let phase = 6.2831853;
  let d = q.y - axis.x * pleat * cos(phase * lane) / axis.z;
  let at = fract(lane + .5) - .5;
  let spread = min(.49, k * (.116 + .072 * axis.z));
  let loss = smoothstep(.0, .19, gap) * (1. - smoothstep(.32, 1.26, k * .15));
  if (gap > 0. && (cuts.x + cuts.z + cuts.w) > 0.) {
    let notch = ribbonBreak(lane, ribbons.x, gap, cuts);
    // Map both edges through the same fold used by the falling sheet.
    let left = foldedPitch(notch.x - notch.y, gap);
    let right = foldedPitch(notch.x + notch.y, gap);
    let dry = min(at - left, right - at);
    let roll = min(.49, spread + .084 * cuts.z * min(1., gap * 3.));
    let open = smoothstep(-roll, roll, -dry);
    let silk = foldedPitch(notch.x + notch.z, gap);
    let drizzle =
      cuts.w * .41 * smoothstep(.01, .12, notch.y) * (1. - smoothstep(.0, .063 + roll, abs(at - silk)));
    return vec2f(d, mix(1., mix(open, 1., drizzle), loss * smoothstep(0., .05, notch.y)));
  }
  let split = foldedPitch(max(0., .39 * gap - .025), gap);
  let open = smoothstep(split - spread, split + spread, abs(at));
  return vec2f(d, mix(1., open, loss));
}

// Long transverse surges and short, opposing pressure waves. Sample these
// at the surface as well as in the solver so the roller breaks on the same
// pulses that send waves and entrained air out across the basin.
fn landingPulse(x: f32, across: f32, t: f32) -> vec2f {
  let surge =
    .61 * sin(3.53 * x - 4.88 * t + .83 * sin(t * 1.34)) + .39 * cos(2.66 * across + 2.78 * x + 5.71 * t);
  let pulse = sin(x * 8. + t * 10.) * cos(across * 8. - t * 14.) + .5 * sin(x * 21. + across * 14. + t * 22.);
  return vec2f(surge, pulse);
}

// The same as besideScale in designer.ts.
fn besideScale(scale: f32, gather: f32, strength: f32) -> f32 {
  return
    mix(1., min(1., scale), smoothstep(0., .4, gather)) * min(
      max(1., scale),
      1. / max(.01, 1. - strength * gather),
    );
}

// Small independent jets have no fixed place on the main pressure band.
// Translate their outlets into the same local frame, accounting for the
// designer's gather and flare. Return pressure and its world-space slope.
fn sidePressure(q: vec2f, radius: f32, axis: vec4f, jets: vec4f, t: f32, land: array<vec4f, 3>) -> vec3f {
  let strength = jets.x * (1. - smoothstep(.32, .87, jets.y * jets.w));
  let p = q * vec2f(radius, axis.z);
  if (strength <= 0. || abs(p.y) > 3.2 || abs(p.x) > 10. + radius) {
    return vec3f(0.);
  }
  let source = freeOutlet(0u);
  let position = (1. - jets.y * jets.w) * mix(1., besideScale(min(2.5, jets.z), jets.w, jets.y), jets.y);
  let axes = mat2x2f(axis.xy, vec2f(-axis.y, axis.x));
  var sum = vec3f(0.);
  for (var i = 1u; i < 5u; i++) {
    let jet = freeOutlet(i);
    let dz = jet.w - source.w;
    let local = p - vec2f((jet.x - source.x) * position, 0.) - axis.yx * dz;
    let size = vec2f(.12 + jet.y * (radius - .11) / source.y, .19 + .16 * axis.z);
    if (abs(local.x) > 3. * size.x) {
      continue;
    }
    let phase = t * (3.74 + .36 * f32(i)) + 2.83 * f32(i);
    let d = (local - vec2f(.057 * sin(phase), .09 + .083 * cos(phase))) / size;
    let gain = .58 * strength * sqrt(jet.z / source.z) * (.86 + .27 * sin(1.62 * phase));
    let captured = select(0., land[min(i - 1u, 2u)].z, i <= 3u);
    let weight = gain * exp(-dot(d, d)) * (1. - captured);
    sum += weight * vec3f(1., axes * (-2. * d / size));
  }
  return sum;
}

// RockContact.land groups the crest into eighths. The surface, pressure
// solver and submerged air all keep the same fraction on the main sheet.
const STRIKE_TRANSFER = .85;

struct StrikePair {
  left: vec3f,
  right: vec3f,
  blend: f32,
}

fn strikePair(along: f32, strikes: array<vec4f, 8>) -> StrikePair {
  let x = clamp(4. * along + 3.5, 0., 7.);
  let i = min(u32(x), 6u);
  return StrikePair(strikes[i].xyz, strikes[i + 1u].xyz, x - f32(i));
}

fn divertedShare(along: f32, strikes: array<vec4f, 8>) -> f32 {
  if (strikes[0].w <= 0.) {
    return 0.;
  }
  let pair = strikePair(along, strikes);
  return STRIKE_TRANSFER * mix(pair.left.z, pair.right.z, pair.blend);
}

// Pick one of the two real outlets. Interpolating their positions would
// create a third stream through the stone. Zero means stay on the sheet.
fn strikeOutlet(along: f32, seed: f32, strikes: array<vec4f, 8>) -> vec3f {
  if (strikes[0].w <= 0.) {
    return vec3f(0.);
  }
  let pair = strikePair(along, strikes);
  let left = STRIKE_TRANSFER * pair.left.z * (1. - pair.blend);
  let right = STRIKE_TRANSFER * pair.right.z * pair.blend;
  if (seed < left) {
    return pair.left;
  }
  if (seed < left + right) {
    return pair.right;
  }
  return vec3f(0.);
}

// The same water again where it lands beyond that rock, with its gradient.
fn strikePressure(p: vec2f, axis: vec4f, t: f32, strikes: array<vec4f, 8>) -> vec3f {
  if (strikes[0].w <= 0.) {
    return vec3f(0.);
  }
  let size = vec2f(.27, .2 + .12 * axis.z);
  var sum = vec3f(0.);
  for (var i = 0u; i < 8u; i++) {
    let hit = strikes[i];
    let local = p - hit.xy;
    if (hit.z <= 0. || abs(local.x) > 3. * size.x || abs(local.y) > 1.4) {
      continue;
    }
    let phase = t * (4.3 + .31 * f32(i)) + 2.39 * f32(i);
    let d = (local - vec2f(.05 * sin(phase), .07 * cos(phase))) / size;
    let gain = .62 * hit.z * (.86 + .27 * sin(1.62 * phase));
    sum += gain * exp(-dot(d, d)) * vec3f(1., -2. * d / size);
  }
  return sum;
}

fn rockPressure(p: vec2f, axis: vec4f, jets: vec4f, t: f32, land: array<vec4f, 3>) -> vec3f {
  if (land[0].w + land[1].w + land[2].w <= 0. || abs(p.x) > 6. || abs(p.y) > 4.) {
    return vec3f(0.);
  }
  let size = vec2f(.37, .19 + .16 * axis.z);
  var sum = vec3f(0.);
  for (var i = 0u; i < 3u; i++) {
    let local = p - land[i].xy;
    if (land[i].w <= 0. || abs(local.x) > 3. * size.x) {
      continue;
    }
    let phase = t * (4.1 + .36 * f32(i)) + 2.83 * f32(i + 1u);
    let d = (local - vec2f(.057 * sin(phase), .083 * cos(phase))) / size;
    let gain = .58 * jets.x * land[i].w * (.86 + .27 * sin(1.62 * phase));
    sum += gain * exp(-dot(d, d)) * vec3f(1., -2. * d / size);
  }
  return sum;
}
