// The camera's forest fog, for passes that blend over the finished picture.
// redAirMarch in air.wgsl fills the grid between these two depths.
const RED_AIR_NEAR = .5;
const RED_AIR_FAR = 130.;

@group(1) @binding(6) var redHaze: texture_3d<f32>;
@group(1) @binding(7) var redHazeSampler: sampler;

// Light of the fog in front of a fragment, and how much of the fragment still
// comes through. `at` is its @builtin(position): the slices go by depth.
fn redHazeAt(at: vec4f) -> vec4f {
  let slices = f32(textureDimensions(redHaze).z);
  let slice = saturate(log(max(1., 1. / (at.w * RED_AIR_NEAR))) / log(RED_AIR_FAR / RED_AIR_NEAR)) * slices;
  let air =
    textureSampleLevel(redHaze, redHazeSampler, vec3f(windowUV(at.xy), max(.5, slice - .5) / slices), 0.);
  return mix(vec4f(0., 0., 0., 1.), air, saturate(slice));
}

// A graded color as it looks through that fog, the same as under the layer
// that redAirFS lays over everything solid.
fn redHazed(color: vec3f, p: vec3f, at: vec4f) -> vec3f {
  let air = redHazeAt(at);
  let cover = 1. - air.a;
  let fog = gradeSample(vec4f(air.rgb / max(.0001, cover), cover), Z_PLANTS, p.y, 0., 1., at.xy).color.rgb;
  return mix(color, fog, cover);
}
