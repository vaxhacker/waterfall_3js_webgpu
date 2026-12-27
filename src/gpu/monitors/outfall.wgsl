const PI = 3.14159265;

struct Frame {
  eye: vec4f,
  sludge: vec4f,
  fluorescence: vec4f,
  eyeAt: vec4f,
  right: vec4f,
  up: vec4f,
  ahead: vec4f,
  pipe: vec4f,
  pour: vec4f,
  push: vec4f,
}

@group(0) @binding(0) var<uniform> g: Frame;
@group(0) @binding(1) var linear: sampler;
@group(0) @binding(2) var grain: texture_2d<f32>;
@group(0) @binding(3) var still: texture_2d<f32>;

struct Point {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn vertex(@builtin(vertex_index) i: u32) -> Point {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Point(vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.), uv);
}

fn sat(x: f32) -> f32 {
  return clamp(x, 0., 1.);
}
