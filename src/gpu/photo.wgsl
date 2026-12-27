// Samples are the final graded SDR picture. Integrate light in linear
// display space, above eight-bit precision, before quantizing the PNG.
struct Exposure {
  sampleIndex: u32,
  count: u32,
  weight: f32,
}

@group(0) @binding(0) var scene: texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> radiance: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> result: array<u32>;
@group(0) @binding(3) var<uniform> exposure: Exposure;

fn linearRGB(srgb: vec3f) -> vec3f {
  let c = clamp(srgb, vec3f(0.), vec3f(1.));
  return select(pow((c + .055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(.04045));
}

fn encodeRGB(linear: vec3f) -> vec3f {
  return select(1.055 * pow(linear, vec3f(1. / 2.4)) - .055, linear * 12.92, linear <= vec3f(.0031308));
}

@compute @workgroup_size(8, 8)
fn develop(@builtin(global_invocation_id) id: vec3u) {
  let size = textureDimensions(scene);
  if (any(id.xy >= size)) {
    return;
  }
  let index = id.y * size.x + id.x;
  var value = vec4f(linearRGB(textureLoad(scene, id.xy, 0).rgb), 1.) * exposure.weight;
  if (exposure.sampleIndex > 0u) {
    value += radiance[index];
  }
  if (exposure.sampleIndex + 1u < exposure.count) {
    radiance[index] = value;
  } else {
    result[index] = pack4x8unorm(vec4f(encodeRGB(value.rgb / value.a), 1.));
  }
}
