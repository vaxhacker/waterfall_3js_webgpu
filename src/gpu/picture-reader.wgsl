// Sixteen soft samples in each cell, so that thin lines and grain average out.
override mosaicWidth: f32;
override mosaicHeight: f32;

@group(0) @binding(0) var picture: texture_2d<f32>;
@group(0) @binding(1) var linear: sampler;

@vertex
fn vertex(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32((i << 1u) & 2u) * 2. - 1., 1. - f32(i & 2u) * 2., 0., 1.);
}

@fragment
fn fragment(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let cell = floor(at.xy);
  var sum = vec3f(0.);
  for (var y = 0; y < 4; y++) {
    for (var x = 0; x < 4; x++) {
      let uv = (cell + (vec2f(f32(x), f32(y)) + .5) * .25) / vec2f(mosaicWidth, mosaicHeight);
      sum += clamp(textureSampleLevel(picture, linear, uv, 0.).rgb, vec3f(0.), vec3f(1.));
    }
  }
  return vec4f(sum / 16., 1.);
}
