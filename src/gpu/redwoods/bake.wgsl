// What the redwoods' baked textures share: noise that closes on itself, thin
// leaves, and the mip levels that keep detail finer than a pixel out of the
// picture. SEQUOIA is 1 for the giant sequoia and 0 for the coast redwood.
@group(0) @binding(0) var bakeFrom: texture_2d_array<f32>;
@group(0) @binding(1) var bakeTo: texture_storage_2d_array<rgba8unorm, write>;
// Two half floats in one number, since the bark needs no more and this is large.
@group(0) @binding(2) var bakeScratch: texture_storage_2d_array<r32uint, write>;
@group(0) @binding(3) var bakeRough: texture_2d_array<u32>;

fn bakeDice(v: vec3u) -> vec3f {
  var q = v * 1664525u + 1013904223u;
  q.x += q.y * q.z;
  q.y += q.z * q.x;
  q.z += q.x * q.y;
  q ^= q >> vec3u(16u);
  q.x += q.y * q.z;
  q.y += q.z * q.x;
  q.z += q.x * q.y;
  return vec3f(q >> vec3u(8u)) / 16777216.;
}

fn bakeCell(c: vec2i, n: vec2i, salt: u32) -> vec3f {
  return bakeDice(vec3u(vec2u(((c % n) + n) % n), salt));
}

// Smooth noise on a lattice of n cells that closes on itself.
fn bakeNoise(uv: vec2f, n: vec2i, salt: u32) -> f32 {
  let q = uv * vec2f(n);
  let c = vec2i(floor(q));
  let f = fract(q);
  let u = f * f * f * (f * (f * 6. - 15.) + 10.);
  let a = mix(bakeCell(c, n, salt).x, bakeCell(c + vec2i(1, 0), n, salt).x, u.x);
  let b = mix(bakeCell(c + vec2i(0, 1), n, salt).x, bakeCell(c + vec2i(1, 1), n, salt).x, u.x);
  return mix(a, b, u.y);
}

// Upright stripes that wander, split and join. Each cell adds a few wavelets
// that share one rhythm around the trunk but not their exact beat. The angle
// of the sum is the place across a ridge, its length how sure the ridge is.
fn bakeStripes(uv: vec2f, count: f32, cells: vec2i, loose: f32, salt: u32) -> vec2f {
  let q = uv * vec2f(cells);
  let c = vec2i(floor(q));
  var sum = vec2f(0.);
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      for (var k = 0u; k < 3u; k++) {
        let at = c + vec2i(x, y);
        let a = bakeCell(at, cells, salt + 7u * k);
        let b = bakeCell(at, cells, salt + 7u * k + 3u);
        let d = q - vec2f(at) - a.xy;
        let w = max(0., 1. - dot(d * d, vec2f(1.)));
        if (w <= 0.) {
          continue;
        }
        let step = d / vec2f(cells);
        let beat = count * (1. + .62 * (b.x - .5)) * (step.x + .34 * (b.y - .5) * step.y);
        let phase = 2. * PI * (count * (uv.x - step.x) + beat + loose * (a.z - .5));
        sum += w * w * (.6 + .8 * b.z) * vec2f(cos(phase), sin(phase));
      }
    }
  }
  return vec2f(atan2(sum.y, sum.x) / (2. * PI) + .5, length(sum));
}

// 0 in the furrow, 1 on the middle of the ridge.
fn bakeRidge(stripe: vec2f) -> f32 {
  return 1. - abs(2. * fract(stripe.x) - 1.);
}

// Leaves are drawn as distances, below zero inside. Red holds the tone, green
// how thin the leaf is, blue how much of it is wood.
// Distance to a thin leaf from a to b, below zero inside it.
fn bakeBlade(p: vec2f, a: vec2f, b: vec2f, wide: f32, tip: f32) -> vec2f {
  let d = b - a;
  let t = clamp(dot(p - a, d) / dot(d, d), 0., 1.);
  let w = wide * mix(1., tip, t) * smoothstep(-.12, .16, t) * sqrt(max(0., 1.02 - t));
  return vec2f(length(p - a - d * t) - w, t);
}

struct BakeLeaf {
  near: f32,
  tone: f32,
  thin: f32,
  wood: f32,
}

fn bakeJoin(a: BakeLeaf, b: BakeLeaf) -> BakeLeaf {
  if (b.near < a.near) {
    return b;
  }
  return a;
}

// Sixteen places inside one texel, for leaves with clean edges.
fn bakeSub(i: u32) -> vec2f {
  return (vec2f(vec2u(i % 4u, i / 4u)) + .5) * .25;
}

fn bakeMean(sum: vec4f) -> vec4f {
  return vec4f(sum.rgb / max(1., sum.a), sum.a / 16.);
}

@compute @workgroup_size(8, 8)
fn bakePlain(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= textureDimensions(bakeTo))) {
    return;
  }
  var sum = vec4f(0.);
  for (var i = 0u; i < 4u; i++) {
    sum +=
      textureLoad(
        bakeFrom,
        min(2u * id.xy + vec2u(i & 1u, i >> 1u), textureDimensions(bakeFrom) - 1u),
        id.z,
        0,
      );
  }
  textureStore(bakeTo, id.xy, id.z, .25 * sum);
}

// Colours weigh by how much leaf there is, so bare gaps do not darken it.
@compute @workgroup_size(8, 8)
fn bakeCut(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= textureDimensions(bakeTo))) {
    return;
  }
  var sum = vec4f(0.);
  for (var i = 0u; i < 4u; i++) {
    let c =
      textureLoad(
        bakeFrom,
        min(2u * id.xy + vec2u(i & 1u, i >> 1u), textureDimensions(bakeFrom) - 1u),
        id.z,
        0,
      );
    sum += vec4f(c.rgb * c.a, c.a);
  }
  textureStore(bakeTo, id.xy, id.z, vec4f(sum.rgb / max(.0001, sum.a), .25 * sum.a));
}
