// One pulse and transverse coordinate for the fall, the wet surface and
// the wave stencil. No frame clocks here. A reversed flight retraces the
// same path and a stopped one holds its contact point exactly.
fn silverDrift(position: f32, phase: Fallen, wobble: f32) -> f32 {
  return
    (.098 * sin(clockAngle(phase, 9.4, position * .86)) + .047 * sin(
      clockAngle(phase, -6.3, position * 2.43),
    )) * wobble;
}

fn silverWidth(across: f32, phase: Fallen, cords: f32, wobble: f32, pull: f32) -> vec4f {
  let position = (across + .5) * cords;
  let lane = position + silverDrift(position, phase, wobble);
  var h = fract(vec3f(floor(lane) + .37) * vec3f(.1031, .1030, .0973));
  h += dot(h, h.yzx + 33.33);
  let seed = fract((h.x + h.y) * h.z);
  let pulse = 6.283185 * clockWithin(clockLater(clockPaced(phase, 4.7 + 3.74 * seed), seed), 1.);
  let wave = .24 * sin(pulse) + .17 * (seed - .5) + .11 * sin(clockAngle(phase, 15.24, seed * 9.));
  return vec4f(2. * fract(lane) - 1., max(.035, 1.12 - pull * (.71 + wave)), pull, pulse);
}

// Signed distance to the centre of the nearest thread, expressed in
// metres in the local frame of the impact. xy is the horizontal vector,
// z the cap radius and w the portion resolvable on this mesh.
fn silverFoot(delta: vec2f, radius: f32, depth: f32, cell: f32, phase: Fallen, section: vec4f) -> vec4f {
  let width = max(.006, 2. * (radius - .11));
  let pitch = width / section.x;
  let x = delta.x * radius;
  let sample = silverWidth(x / width, phase, section.x, section.y, section.z);
  let cross = delta.y * depth;
  let center = .5 * pitch * sample.x;
  // Small jets merge into a low continuous lip when there is no room
  // for two slopes per side. Never alias sub-cell needles into the mesh.
  let resolved = smoothstep(2.35, 5.2, pitch / cell);
  let r = clamp(.34 * pitch * sample.y + .047, .07, .28) * section.w;
  let src = vec2f(center, cross);
  let footprint = sqrt(r * r + 1.65 * cell * cell);
  let fraction = 1. - smoothstep(.34, .5, abs(x) / width);
  let edges = 1. - smoothstep(.74, 1., abs(sample.x));
  return vec4f(src, footprint, resolved * edges * fraction);
}
