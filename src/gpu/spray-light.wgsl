// One gate for both the writer (mistSettle) and every sunlight receiver.
// transport.x requests full transport. Economy only keeps the broad
// shadow already computed for a rising plume. realLand.w is cleared when
// the mist pipeline is absent or still compiling. Never read a stale map.
// Exclude Low and boiling fog, whose pass has a different envelope.
fn sprayShadowEnabled() -> bool {
  return
    g.transport.x > 0. || (g.fx.w == 1.
      && g.post.w > 0.
      && g.detail.w > 0.
      && g.realLand.w > 0.
      && g.transport.y > 0.);
}

struct SprayDepth {
  low: vec3f,
  width: u32,
  high: vec3f,
  height: u32,
  depth: array<f32>,
}

@group(0) @binding(15) var<storage, read> sprayDepth: SprayDepth;

fn spraySlice(i: u32, w: u32, f: vec2f) -> f32 {
  let a = mix(sprayDepth.depth[i], sprayDepth.depth[i + 1u], f.x);
  let b = mix(sprayDepth.depth[i + w], sprayDepth.depth[i + w + 1u], f.x);
  return mix(a, b, f.y);
}

// Continue a receiver's sun ray to the plume boundary when it starts
// outside the volume. Interpolate optical depth before exponentiation.
fn sprayTransmission(p: vec3f) -> f32 {
  if (!sprayShadowEnabled() || g.sun.y <= 0.) {
    return 1.;
  }
  let lo = sprayDepth.low;
  let hi = sprayDepth.high;
  let inv = 1. / select(g.sun.xyz, vec3f(.000001), abs(g.sun.xyz) < vec3f(.000001));
  // Each axis gives an interval of ray times inside the box. The latest start is
  // the first candidate shared by all three. The UV check rejects it if another
  // interval has already ended.
  let entry = min((lo - p) * inv, (hi - p) * inv);
  let t = max(0., max(entry.x, max(entry.y, entry.z)));
  let uv = (p + t * g.sun.xyz - lo) / max(hi - lo, vec3f(.001));
  if (any(abs(uv - .5) > vec3f(.5001))) {
    return 1.;
  }
  let w = sprayDepth.width;
  let h = sprayDepth.height;
  if (w < 2u || h < 2u) {
    return 1.;
  }
  let dims = vec3f(vec3u(w, h, arrayLength(&sprayDepth.depth) / (w * h)));
  // Samples sit at cell centres. A point half a cell in from the boundary lands
  // exactly on sample zero. On the far edge f reaches 1 in the last pair.
  let q = clamp(uv * dims - .5, vec3f(0.), dims - 1.);
  let cell = vec3u(min(q, dims - 2.));
  let f = q - vec3f(cell);
  let i = cell.x + w * (cell.y + h * cell.z);
  // Since T = exp(−τ), halfway in depth gives √(T₀ T₁) before the cap. A midpoint
  // between depths 0 and 4 passes 13.5% of the light. Averaging brightness would
  // pass 50.9%.
  let tau = mix(spraySlice(i, w, f.xy), spraySlice(i + w * h, w, f.xy), f.z);
  return exp(-min(4., max(0., tau)));
}
