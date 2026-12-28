// The one shape of a redwood trunk. Geometry, shading, roots, branches and
// ferns all ask here where the wood is. Bearings a run from +x toward +z,
// h is metres along the trunk from its foot. Stumps and second tops are trunks too.
struct RedTree {
  foot: vec4f, // where the axis leaves the ground, radius above the flare
  rise: vec4f, // direction of the axis, height the taper is drawn for
  own: vec4f, // seed, folds around the foot, bearing and size of the burnt hollow
  wood: vec4f, // 0 tree, 1 stump, 2 second top; bark tiles around; bend; length
  ground: array<vec4f, 2>, // ground around the foot, eight ways, measured from it
}

struct RedGrove {
  bark: vec4f, // Bark depth, Bark color, Bark moss, size of the bark tile
  form: vec4f, // Root flare, 1 for sequoias, Redwood sway, Crown density
  place: vec4f, // foot of the falls in x and z, frost 0 to 1, Forest fog
  more: vec4f, // First branches 0 to 1, Ferns and sorrel, metres from the pool down to the floor of the wood, x that no limb of a window's tree grows past or 0
  trees: array<RedTree, 160>,
}

@group(1) @binding(0) var<uniform> red: RedGrove;
@group(1) @binding(1) var redSampler: sampler;
@group(1) @binding(2) var redBark: texture_2d_array<f32>;
@group(1) @binding(3) var redLeaves: texture_2d_array<f32>;
@group(1) @binding(4) var redFloor: texture_2d_array<f32>;
// The trunks as the sun sees them, far beyond the scene's own sun map.
@group(1) @binding(5) var redFar: texture_depth_2d;

struct RedShape {
  r: f32, // distance from the axis to the wood, without the relief of the bark
  burnt: f32, // 0 to 1, how deep inside the burnt hollow
  fold: f32, // 0 in a crease between two buttresses, 1 on the back of one
}

struct RedSurface {
  p: vec3f,
  n: vec3f,
  up: vec3f,
  around: vec3f,
  shape: RedShape,
}

fn redSequoia() -> f32 {
  return red.form.y;
}

// The shortest way round to a bearing, -pi to pi.
fn redTurn(a: f32) -> f32 {
  return a - 2. * PI * round(a / (2. * PI));
}

// The ground at the foot in one direction, measured from the foot.
fn redGround(t: RedTree, a: f32) -> f32 {
  let s = fract(a / (2. * PI)) * 8.;
  let i = u32(s);
  let f = fract(s);
  let k = (i + 1u) & 7u;
  return mix(t.ground[(i & 7u) / 4u][i & 3u], t.ground[k / 4u][k & 3u], f * f * (3. - 2. * f));
}

// Metres above the ground in that direction.
fn redUp(t: RedTree, a: f32, h: f32) -> f32 {
  return h - redGround(t, a);
}

// Columns: bearing 0, along the trunk, bearing 90 degrees.
fn redFrame(t: RedTree) -> mat3x3f {
  let axis = t.rise.xyz;
  let level = select(vec3f(1., 0., 0.), vec3f(0., 1., 0.), abs(axis.y) < .7);
  let x = normalize(level - axis * dot(level, axis));
  return mat3x3f(x, axis, cross(x, axis));
}

// Where the wind carries something. soft is its free length in metres times
// how easily it gives: about 0.1 for a limb, 1 for a hanging spray or a frond.
// Pass the place where it is attached, so that all of it moves together.
fn redWind(root: vec3f, seed: f32, soft: f32) -> vec3f {
  return windSample(root, soft * red.form.z, seed * 6.28).xyz;
}

// The middle of the trunk, leaning, bent and in the wind. trunkAt in sites.ts
// follows the same line at rest.
fn redAxis(t: RedTree, m: mat3x3f, h: f32) -> vec3f {
  let s = max(0., h) / t.rise.w;
  let still =
    t.foot.xyz
      + m[1] * h
      + t.wood.z * (m[0] * (sin(2.4 * s + t.own.x * 5.) - sin(t.own.x * 5.)) + m[2] * (sin(
        1.7 * s + t.own.x * 11.,
      ) - sin(t.own.x * 11.)));
  if (t.wood.x == 1.) {
    return still;
  }
  return still + redWind(t.foot.xyz, t.own.x, .055 * t.rise.w * s * s);
}

fn redShape(t: RedTree, a: f32, h: f32) -> RedShape {
  let bare = t.foot.w * redTaper(t, h);
  return redFootShape(t, a, h, RedShape(redBurls(t, a, h, bare), 0., 1.));
}

fn redSurface(t: RedTree, a: f32, h: f32) -> RedSurface {
  let m = redFrame(t);
  let shape = redShape(t, a, h);
  let out = m[0] * cos(a) + m[2] * sin(a);
  let around = m[2] * cos(a) - m[0] * sin(a);
  let da = .03;
  let dh = .05 * max(.4, t.foot.w);
  let ra = redShape(t, a + da, h).r;
  let rh = redShape(t, a, h + dh).r;
  let n = normalize(out * shape.r - around * (ra - shape.r) / da - m[1] * shape.r * (rh - shape.r) / dh);
  let up = normalize(m[1] - n * dot(m[1], n));
  return RedSurface(redAxis(t, m, h) + out * max(.001, shape.r), n, up, cross(n, up), shape);
}

// The far map: half its width and half its depth in metres, and its middle.
const RED_REACH = 58.;
const RED_DEEP = 170.;
const RED_MIDDLE = vec3f(-1., 16., -14.);
const RED_STRIP = 20u;

// One trunk is a flat strip through its axis that faces the sun.
@vertex
fn redFarSun(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> @builtin(position) vec4f {
  let t = red.trees[k];
  let j = array<u32, 6>(0u, 1u, 2u, 2u, 1u, 3u)[i % 6u];
  let m = redFrame(t);
  let h = t.wood.w * f32(i / 6u + (j >> 1u)) / f32(RED_STRIP);
  let side = normalize(cross(m[1], g.sun.xyz) + m[0] * .0001) * (2. * f32(j & 1u) - 1.);
  let r = redShape(t, atan2(dot(side, m[2]), dot(side, m[0])), max(0., h)).r;
  let q = sunPlane(redAxis(t, m, h) + side * r - RED_MIDDLE);
  return vec4f(q.xy / RED_REACH, .5 - .5 * q.z / RED_DEEP, 1.);
}
