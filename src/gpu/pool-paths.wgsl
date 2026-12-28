// The survey and the local radiance camera have complementary coverage.
// March geometry first. A direction into an unseen side of a rock gets
// light at that point, never a foreground color from the camera image.
@group(1) @binding(7) var<storage, read> solidCells: array<u32>;
@group(1) @binding(8) var<storage, read_write> reflectionMemory: array<atomic<u32>>;
@group(1) @binding(9) var surroundings: texture_cube<f32>;

struct StoneHit {
  p: vec3f,
  n: vec3f,
  material: f32,
}

fn findStone(origin: vec3f, d: vec3f) -> StoneHit {
  let side = g.paths.z;
  let stepSize = g.pool.x / side;
  let base = vec3f(0., 0., g.pool.y) - vec3f(.5, .25, .5) * g.pool.x;
  let q = (origin - base) / stepSize;
  let inv = 1. / select(d, vec3f(.000001), abs(d) < vec3f(.000001));
  let low = -q * inv;
  let high = (side - q) * inv;
  let entry = min(low, high);
  let exit = max(low, high);
  var t = max(1.1, max(entry.x, max(entry.y, entry.z)) + .001);
  let far = min(exit.x, min(exit.y, exit.z));
  var pos = vec3i(floor(q + d * t));
  let delta = select(vec3i(-1), vec3i(1), d >= vec3f(0.));
  var next = (vec3f(pos + max(delta, vec3i(0))) - q) * inv;
  let n = i32(side);
  for (var i = 0; i < 3 * n; i++) {
    if (t >= far || any(pos < vec3i(0)) || any(pos >= vec3i(n))) {
      break;
    }
    let bits = solidCells[pos.x + n * (pos.y + n * pos.z)];
    if (bits != 0u) {
      let data = unpack4x8unorm(bits);
      let normal = normalize(2. * data.xyz - 1.);
      return StoneHit(origin + d * t * stepSize, select(normal, -normal, dot(normal, d) > 0.), data.w);
    }
    t = min(next.x, min(next.y, next.z));
    let axis = next <= vec3f(t);
    pos += select(vec3i(0), delta, axis);
    next += select(vec3f(0.), abs(inv), axis);
  }
  return StoneHit();
}

fn stoneReflectance(hit: StoneHit) -> vec3f {
  let stone = select(vec3f(.29, .275, .24), vec3f(.41, .33, .22), hit.material > .65);
  return select(stone, vec3f(.11, .26, .062), hit.material < .4);
}

fn worldLight(hit: StoneHit) -> vec3f {
  let offset = hit.p - g.sheetMirror.xyz;
  let range = max(.001, length(offset));
  let probe = textureSampleLevel(surroundings, linear, offset / range, 0.);
  let visible = 1. - smoothstep(.025, .13, abs(1. - range * probe.a));
  let illumination =
    skyTint() * (.22 + .18 * hit.n.y) + lightColor()
      * sat(dot(hit.n, g.sun.xyz))
      * shadow(hit.p + .04 * hit.n)
      * sprayTransmission(hit.p);
  return mix(stoneReflectance(hit) * illumination, probe.rgb, visible);
}

fn hemisphere(n: vec3f, xi: vec2f) -> vec3f {
  let t = normalize(cross(n, select(vec3f(0., 1., 0.), vec3f(1., 0., 0.), abs(n.y) > .95)));
  let phi = 6.2831853 * xi.y;
  return sqrt(1. - xi.x) * n + sqrt(xi.x) * (cos(phi) * t + sin(phi) * cross(n, t));
}

// Cosine sampling cancels the Lambertian cosine / PDF. Account for
// attenuation only on the submerged fraction of each segment. Stop on
// sky escape or when the remaining throughput cannot affect a print.
fn indirectPath(start: vec3f, normal: vec3f, albedo: vec3f, seed: vec2f) -> vec3f {
  var origin = start;
  var n = normal;
  var weight = clamp(albedo, vec3f(0.), vec3f(.7));
  var radiance = vec3f(0.);
  var xi = seed;
  for (var i = 0; i < i32(g.paths.w); i++) {
    let d = hemisphere(n, xi);
    let hit = findStone(origin + n * (.55 * g.pool.x / g.paths.z), d);
    if (hit.material == 0.) {
      let air = refract(d, vec3f(0., -1., 0.), g.fluid.w);
      let depth = max(0., poolStage() - origin.y);
      if (depth <= 0.) {
        radiance += weight * environment(d, .46);
      } else if (d.y > 0. && dot(air, air) > .1) {
        radiance += weight * environment(air, .46) * exp(-depth * (.32 + g.tint.w) / max(.1, d.y));
      }
      break;
    }
    // A 5 m segment rising from 1 m below to 2 m above the water spends ⅓ of its
    // length submerged, whichever way it runs. The 1 mm floor softens this rule
    // near the surface. A level ray .5 mm below counts half its length.
    let lengthInWater =
      distance(origin, hit.p) * sat(
        (poolStage() - min(origin.y, hit.p.y)) / max(.001, abs(origin.y - hit.p.y)),
      );
    weight *= exp(-lengthInWater * (vec3f(.26, .12, .1) + g.tint.w * .35));
    radiance += weight * min(vec3f(5.), worldLight(hit));
    weight *= stoneReflectance(hit);
    if (max(weight.x, max(weight.y, weight.z)) < .008) {
      break;
    }
    origin = hit.p;
    n = hit.n;
    xi = fract(xi * vec2f(2.31, 3.17) + xi.yx * vec2f(.47, .91) + vec2f(.2, .61));
  }
  return radiance;
}

// Read only the previous bank. Frame stamps reject newly exposed water,
// depth and normals reject disocclusions and fast-moving facets. Each
// camera and A/B partner owns its own buffer. No film sample uses it.
fn reflectionIndex(pixel: vec2f, frame: u32) -> u32 {
  let size = vec2u(ceil(vec2f(textureDimensions(opaque)) / g.paths.y));
  let q = vec2u(pixel / g.paths.y);
  return 2u * (q.x + size.x * (q.y + (frame & 1u) * size.y));
}

// Depth is positive. Reserve its half-float sign bit for contested pixels.
const REFLECTION_OVERLAP = 0x8000u;

fn previousReflection(p: vec3f, n: vec3f) -> vec4f {
  if (g.paths.x < 2.) {
    return vec4f(0.);
  }
  let old = g.previousWater * vec4f(p, 1.);
  if (old.w <= .01) {
    return vec4f(0.);
  }
  let uv = .5 + old.xy / old.w * vec2f(.5, -.5);
  if (any(abs(uv - .5) >= vec2f(.499))) {
    return vec4f(0.);
  }
  let id = reflectionIndex(uv * vec2f(textureDimensions(opaque)), u32(g.paths.x) - 1u);
  let sample = unpack4x8unorm(atomicLoad(&reflectionMemory[id]));
  if (abs(sample.a * 255. - g.paths.x + 1.) > .1) {
    return vec4f(0.);
  }
  let bits = atomicLoad(&reflectionMemory[id + 1u]);
  if ((bits & REFLECTION_OVERLAP) != 0u) {
    return vec4f(0.);
  }
  let z = unpack2x16float(bits & 65535u).x;
  let normal = unpack4x8snorm(bits).zw;
  // These errors act independently. A change of .0875 in the projected normal and
  // .12 in depth each halve trust. Together they leave ¼.
  let trust =
    (1. - smoothstep(.025, .15, length(n.xz - normal))) * (1. - smoothstep(.04, .2, abs(z - old.w)));
  return vec4f(sample.rgb * sample.rgb * 8., trust);
}

fn saveReflection(pixel: vec2f, color: vec3f, n: vec3f, z: f32) {
  if (g.paths.x <= 0. || any(vec2u(pixel) % vec2u(u32(g.paths.y)) != vec2u(0))) {
    return;
  }
  let id = reflectionIndex(pixel, u32(g.paths.x));
  // A colour code b reads back as 8·(b/255)². A channel at .001 survives as code 3
  // (.00111 on readback). Linear encoding over 0–8 would round it to black. Alpha
  // tags the frame so a reused slot can reject stale light.
  let value = pack4x8unorm(vec4f(sqrt(max(color, vec3f(0.)) * .125), g.paths.x / 255.));
  // Low 16 bits hold half-float depth. The two high bytes carry signed normal X
  // and Z. The zero lanes let the two packings share one word.
  let shape = pack2x16float(vec2f(z, 0.)) | pack4x8snorm(vec4f(0., 0., n.xz));
  // Displaced triangles may cover the same pixel. Two separate stores
  // could pair one surface's color with another's depth and normal.
  // The stamp makes every value nonzero. OR preserves the conflict flag
  // even if the first writer finishes last. Trace those pixels afresh.
  let prior = atomicOr(&reflectionMemory[id], value);
  let conflict = select(0u, REFLECTION_OVERLAP, prior != 0u);
  atomicOr(&reflectionMemory[id + 1u], shape | conflict);
}
