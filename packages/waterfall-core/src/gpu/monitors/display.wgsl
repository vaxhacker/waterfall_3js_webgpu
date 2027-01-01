@group(0) @binding(0) var picture: texture_2d<f32>;
@group(0) @binding(1) var linear: sampler;

struct Point {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn vertex(@builtin(vertex_index) i: u32) -> Point {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  let xy = uv * vec2f(2., -2.) + vec2f(-1., 1.);
  return Point(vec4f(xy, 0., 1.), uv);
}
