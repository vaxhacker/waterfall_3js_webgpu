// Each work item covers one world-space triangle. Sample along its two
// edges at sub-cell intervals. Atomic maximum gives overlapping faces a
// stable winner irrespective of the order in which workgroups finish.
struct Mesh {
  count: u32,
  format: u32,
  start: u32,
  base: u32,
  scale: f32,
  side: f32,
  bank: f32,
  centre: f32,
  transform: mat3x4f,
}

@group(0) @binding(0) var<uniform> mesh: Mesh;
@group(0) @binding(1) var<storage, read> vertices: array<f32>;
@group(0) @binding(2) var<storage, read> indices: array<u32>;
@group(0) @binding(3) var<storage, read_write> cells: array<atomic<u32>>;

fn corner(i: u32) -> vec3f {
  let j = i + mesh.start;
  var index = j;
  if (mesh.format == 1u) {
    index = indices[j];
  }
  // Two 16-bit indices share a word. The low bit of j selects the half. A triangle
  // starting at odd j takes its first index from the high half of the word.
  if (mesh.format == 2u) {
    index = (indices[j >> 1u] >> (16u * (j & 1u))) & 65535u;
  }
  let k = 8u * (mesh.base + index);
  let p = vec4f(vertices[k], vertices[k + 1u], vertices[k + 2u], 1.) * mesh.transform;
  return (p - vec3f(0., 0., mesh.centre)) * mesh.scale + mesh.side * vec3f(.5, .25, .5);
}

@compute @workgroup_size(64)
fn fillLightGrid(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= mesh.count) {
    return;
  }
  let i = 3u * id.x;
  let a = corner(i);
  let b = corner(i + 1u);
  let c = corner(i + 2u);
  if (any(min(a, min(b, c)) >= vec3f(mesh.side)) || any(max(a, max(b, c)) < vec3f(0.))) {
    return;
  }
  let face = cross(b - a, c - a);
  if (dot(face, face) < 1e-12) {
    return;
  }
  var material = .5;
  if (mesh.bank > 0.) {
    let kind = vertices[i * 8u + 6u];
    // Waterway banks and portals are in channel coordinates, just like
    // the moving river bed. Their raw vertices would put walls in the pool.
    if (kind == 5. || kind == 5.15625 || kind == 5.1875 || vertices[i * 8u + 7u] < 0.) {
      return;
    }
    material = select(.5, .8, kind >= 5.);
    if (kind >= 1. && kind < 4.) {
      material = .25;
    }
  }
  // The last channel occupies the high byte. The three material values pack to 64,
  // 128 and 204, so material decides atomicMax before any normal component. Ties
  // compare the encoded Z, then Y, then X.
  let packed = pack4x8unorm(vec4f(.5 + .5 * normalize(face), material));
  let side = u32(mesh.side);
  // In grid units, ceil(1.6 L) keeps adjacent samples at most 5/8 of a cell apart
  // through L = 200. Beyond that the 320-step limit lets spacing grow as L/320.
  let rows = u32(clamp(ceil(1.6 * max(length(b - a), length(c - a))), 1., 320.));
  for (var row = 0u; row <= rows; row++) {
    let f = f32(row) / f32(rows);
    let begin = mix(a, b, f);
    let end = mix(a, c, f);
    let columns = u32(clamp(ceil(1.6 * distance(begin, end)), 1., 320.));
    for (var col = 0u; col <= columns; col++) {
      let p = mix(begin, end, f32(col) / f32(columns));
      if (all(p >= vec3f(0.)) && all(p < vec3f(mesh.side))) {
        let q = vec3u(p);
        atomicMax(&cells[q.x + side * (q.y + side * q.z)], packed);
      }
    }
  }
}
