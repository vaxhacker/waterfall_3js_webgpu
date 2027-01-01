// The fog around a redwood that is shown on its own: thin at its foot, closing
// in overhead and between where the other trunks would stand.
struct Numbers {
  vp: mat4x4f,
  inverse: mat4x4f,
  others: array<vec4f, 4>,
  eye: vec4f,
} // the first of Globals

struct Fog {
  ground: f32,
  clear: f32,
  much: f32,
} // height of the ground, metres of clear air before the eye, Forest fog

@group(0) @binding(0) var<uniform> numbers: Numbers;
@group(0) @binding(1) var<uniform> fog: Fog;
@group(0) @binding(2) var depths: texture_depth_2d;

@vertex
fn vertex(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32((i << 1u) & 2u) * 2. - 1., 1. - f32(i & 2u) * 2., 0., 1.);
}

@fragment
fn fragment(@builtin(position) at: vec4f) -> @location(0) vec4f {
  let uv = at.xy / vec2f(textureDimensions(depths));
  let depth = textureLoad(depths, vec2i(at.xy), 0);
  let q = numbers.inverse * vec4f(uv.x * 2. - 1., 1. - uv.y * 2., depth, 1.);
  let p = q.xyz / q.w;
  let up = max(0., p.y - fog.ground);
  let far = max(0., distance(p, numbers.eye.xyz) - fog.clear);
  let thick =
    select(
      .020 * far * (1. + 1.6 * exp(-up / 3.)) + .010 * max(0., up - 9.),
      20.,
      depth == 1.,
    ) * (.5 + fog.much);
  // The light comes in from the upper left.
  let glow =
    mix(vec3f(.115, .150, .140), vec3f(.430, .470, .425), smoothstep(1.05, -.05, .45 * uv.x + .75 * uv.y));
  return vec4f(glow, 1. - exp(-thick));
}
