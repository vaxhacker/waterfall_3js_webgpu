@group(0) @binding(0) var depth: texture_depth_2d;
@group(0) @binding(1) var<storage, read> waves: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> sampleData: array<u32>;
@group(0) @binding(3) var tags: texture_2d<f32>;

@compute @workgroup_size(1)
fn pick() {
  let pos = vec2i(i32(sampleData[0]), i32(sampleData[1]));
  let wave = waves[sampleData[2]];
  sampleData[4] = bitcast<u32>(textureLoad(tags, pos, 0).a);
  sampleData[0] = bitcast<u32>(textureLoad(depth, pos, 0));
  sampleData[1] = bitcast<u32>(wave.x);
  sampleData[2] = bitcast<u32>(wave.y);
  sampleData[3] = bitcast<u32>(wave.z);
}
