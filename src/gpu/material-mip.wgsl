// Downsample on the GPU. Each invocation covers four adjacent texels.
// Weight transparent leaf edges by coverage to keep a dark matte out.

@group(0) @binding(0) var source: texture_2d_array<f32>;
@group(0) @binding(1) var dest: texture_storage_2d_array<rgba8unorm, write>;

@compute @workgroup_size(8, 8)
fn mip(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= textureDimensions(dest))) {
    return;
  }
  let p = vec2i(id.xy) * 2;
  let layer = i32(id.z);
  // The last panorama level is 2 by 1. Replicate the single row to
  // preserve coverage instead of sampling beyond the texture.
  let end = min(p + 1, vec2i(textureDimensions(source, 0)) - 1);
  let a = textureLoad(source, p, layer, 0);
  let b = textureLoad(source, vec2i(end.x, p.y), layer, 0);
  let c = textureLoad(source, vec2i(p.x, end.y), layer, 0);
  let d = textureLoad(source, end, layer, 0);
  let w = a.a + b.a + c.a + d.a;
  let rgb = (a.rgb * a.a + b.rgb * b.a + c.rgb * c.a + d.rgb * d.a) / max(.0001, w);
  textureStore(dest, vec2i(id.xy), layer, vec4f(rgb, w * .25));
}
