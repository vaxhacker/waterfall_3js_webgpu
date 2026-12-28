// Parallax from the stored radial distance. Refine the intersection
// with the range sphere twice. On silhouettes fall back toward the
// uncorrected local ray to keep remote scenery continuous.
struct LocalHit {
  color: vec3f,
  offset: vec3f,
}

fn localHit(world: texture_cube<f32>, offset: vec3f, rayDirection: vec3f, rough: f32, cone: f32) -> LocalHit {
  let tangent = offset - rayDirection * dot(offset, rayDirection);
  let footprint = f32(textureDimensions(world).x) * max(.51 * cone, .27 * rough * rough);
  let level = clamp(log2(max(1., footprint)), 0., 5.);
  var direction = rayDirection;
  var hit = textureSampleLevel(world, linear, direction, level);
  for (var i = 0u; i < 2u; i++) {
    // Offset perpendicular to the ray divided by distance is sin(theta).
    let lateral = tangent * hit.a;
    let scale = dot(lateral, lateral);
    let trust = 1. - smoothstep(.45, 1.2, scale);
    let corrected = rayDirection * sqrt(max(.03, 1. - scale)) + lateral;
    direction = normalize(mix(rayDirection, corrected, trust));
    hit = textureSampleLevel(world, linear, direction, level);
  }
  return LocalHit(hit.rgb, direction / max(.00001, hit.a));
}

fn reflectedScene(
  world: texture_cube<f32>,
  offset: vec3f,
  rayDirection: vec3f,
  rough: f32,
  cone: f32,
) -> vec3f {
  return localHit(world, offset, rayDirection, rough, cone).color;
}
