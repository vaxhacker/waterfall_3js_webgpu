// A periodic film. Red and green are substrate and activator, blue marks
// the advancing front, alpha holds the seed pores used by musical pulses.
struct Film {
  reaction: vec4f, // diffusion of A and B, feed, loss
  water: vec4f, // pool width, wave grid side, global wetness, rainfall
  seed: vec4f, // layout, pulse, moisture threshold, tile width
}

@group(0) @binding(0) var<uniform> film: Film;
@group(0) @binding(1) var field: texture_2d<f32>;
@group(0) @binding(2) var destination: texture_storage_2d<rgba16float, write>;
@group(0) @binding(3) var<storage, read> waves: array<vec4f>;

fn random(x: u32) -> f32 {
  let state = x * 747796405u + 2891336453u;
  let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return f32((word >> 22u) ^ word) * (1. / 4294967296.);
}

@compute @workgroup_size(8, 8)
fn plant(@builtin(global_invocation_id) gid: vec3u) {
  let cell = gid.xy / 16u;
  let id = (u32(film.seed.x) * 17713u + cell.x * 521u + cell.y * 1567u) * 7u;
  let d = vec2f(gid.xy % 16u) - 7.5 - (vec2f(random(id), random(id + 1u)) - .5) * 7.;
  let a = random(id + 2u) * 6.2831853;
  let axis = vec2f(cos(a), sin(a));
  let q = vec2f(dot(axis, d), dot(vec2f(-axis.y, axis.x), d));
  // Jitter each nucleus and vary its aspect and size to break symmetry.
  let radius = 2.8 + 1.5 * random(id + 3u);
  let spot = 1. - smoothstep(radius - 1., radius + .8, length(q * vec2f(.76, 1.07)));
  let b = spot * select(.0, .49 + .12 * random(id + 4u), random(id + 5u) > .2);
  let pore = spot * select(.0, 1., random(id + 6u) > .59);
  textureStore(destination, vec2i(gid.xy), vec4f(1. - 1.12 * b, b, 0., pore));
}

fn near(x: i32, y: i32) -> vec2f {
  return textureLoad(field, vec2i(x, y), 0).xy;
}

@compute @workgroup_size(8, 8)
fn grow(@builtin(global_invocation_id) gid: vec3u) {
  let p = vec2i(gid.xy);
  let n = i32(textureDimensions(field).x);
  let local = textureLoad(field, p, 0);
  let ab = local.xy;
  // Wrap each axis once for all eight samples, also on non-power-of-two tiles.
  let prev = select(p - 1, vec2i(n - 1), p == vec2i(0));
  let succ = select(p + 1, vec2i(0), p == vec2i(n - 1));
  let sides = near(prev.x, p.y) + near(succ.x, p.y) + near(p.x, prev.y) + near(p.x, succ.y);
  let corners = near(prev.x, prev.y) + near(succ.x, succ.y) + near(succ.x, prev.y) + near(prev.x, succ.y);
  let lap = .2 * sides + .05 * corners - ab;

  // Draw moisture from the same packed shoreline film as the stone shader.
  // Survey one tile around the plunge. The material clips each projection
  // again against the precise cap, spray, rain and shore at that fragment.
  let xz = ((vec2f(p) + .5) / f32(n) - .5) * film.seed.w + vec2f(0., -1.7);
  let pool = film.water.x;
  let grid = film.water.y;
  let sample = (xz + vec2f(pool * .5, 12.)) * grid / pool;
  let at = vec2u(clamp(round(sample), vec2f(0.), vec2f(grid - 1.)));
  let splash = rockWetness(waves[at.x + at.y * u32(grid)].w);
  let water = film.water.z * max(max(film.water.w, splash), 1. - smoothstep(6., 9., length(xz)));
  let supply = smoothstep(max(0., film.seed.z - .13), min(1., film.seed.z + .13), water);

  let reaction = ab.x * ab.y * ab.y;
  let feed = film.reaction.z + .004 * splash * film.water.z;
  let drain = feed + film.reaction.w + .12 * (1. - supply);
  let delta = film.reaction.xy * lap + vec2f(feed * (1. - ab.x) - reaction, reaction - drain * ab.y);
  let injected = local.w * film.seed.y * supply;
  let next = clamp(ab + .9 * delta + injected * vec2f(-.042, .065), vec2f(0.), vec2f(1.));
  let surge = clamp((next.y - ab.y) * 24., 0., 1.);
  textureStore(destination, p, vec4f(next, max(surge, local.z * .89), local.w));
}
