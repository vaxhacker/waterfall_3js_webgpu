@group(0) @binding(2) var<uniform> cut: vec4f;

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  let uv = clamp(cut.xy + (p.uv - .5) * cut.zw, vec2f(0.), vec2f(1.));
  return vec4f(clamp(textureSampleLevel(picture, linear, uv, 0.).rgb, vec3f(0.), vec3f(1.)), 1.);
}
