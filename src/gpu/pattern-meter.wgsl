// A camera-independent sample of the chemistry. Each invocation surveys a
// column and watches one offset site for a new front. One group emits
// coverage and two 32-bit masks for the detector's hysteresis.
struct Measurement {
  coverage: f32,
  high: u32,
  low: u32,
}

@group(0) @binding(0) var field: texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> result: Measurement;
var<workgroup> columns: array<Measurement, 32>;

@compute @workgroup_size(32)
fn survey(@builtin(local_invocation_index) lane: u32) {
  let n = textureDimensions(field).x;
  var sum = 0.;
  var watch = 0.;
  for (var j = 0u; j < 32u; j++) {
    let p = vec2u(lane, j) * n / 32u;
    let b = textureLoad(field, p, 0).y;
    sum += smoothstep(.1, .31, b);
    if (j == (lane * 13u + 7u) % 32u) {
      watch = b;
    }
  }
  let bit = 1u << lane;
  columns[lane] = Measurement(sum, select(0u, bit, watch > .29), select(0u, bit, watch < .14));
  workgroupBarrier();
  if (lane == 0u) {
    var total = columns[0];
    for (var i = 1u; i < 32u; i++) {
      total.coverage += columns[i].coverage;
      total.high |= columns[i].high;
      total.low |= columns[i].low;
    }
    total.coverage /= 1024.;
    result = total;
  }
}
