// The pool from above as a street puddle, for RiPPLEZ. It adds up the same
// three layers as waveVertex in pool.wgsl, from the same functions, uniforms
// and solver buffer. Their combined slope bends a painted reflection. It
// leaves out the churn directly under the falls, the whirlpool funnel and
// the props that press on the water.
struct PoolView {
  area: vec4f, // left, top, width and height in metres
  slab: vec4f, // width and height in CSS pixels, pixels to a metre, drawing scale
  puddle: vec4f, // first and last row of the puddle, reflection margin
}

@group(0) @binding(1) var<uniform> view: PoolView;
@group(0) @binding(2) var<storage, read> water: array<vec4f>;
@group(0) @binding(3) var shoreMap: texture_2d<f32>;
@group(0) @binding(4) var lights: texture_2d<f32>;
@group(0) @binding(5) var smoothly: sampler;

struct ViewPoint {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn poolViewVertex(@builtin(vertex_index) i: u32) -> ViewPoint {
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return ViewPoint(vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.), uv);
}

fn waterCell(p: vec2i) -> vec4f {
  let n = i32(g.detail.x);
  let q = clamp(p, vec2i(0), vec2i(n - 1));
  return water[q.y * n + q.x];
}

// Height, slope and how wet it is here. The quadratic spline keeps the slope
// continuous across cells, so a coarse solver shows no facets.
fn solverSurface(coord: vec2f) -> vec4f {
  let size = g.pool.x / g.detail.x;
  let at = ((coord - vec2f(0., g.pool.y)) / g.pool.x + .5) * g.detail.x;
  let base = floor(at + .5);
  let f = at - base;
  let w = array<vec2f, 3>(.5 * (.5 - f) * (.5 - f), .75 - f * f, .5 * (.5 + f) * (.5 + f));
  // These derivatives sum to zero, so a flat wet patch gives zero slope. Dividing
  // by cell size converts a change per grid step to a change per metre.
  let dw = array<vec2f, 3>(f - .5, -2. * f, f + .5);
  var sum = vec4f(0.);
  for (var j = 0; j < 3; j++) {
    for (var i = 0; i < 3; i++) {
      let c = waterCell(vec2i(base) + vec2i(i, j) - 1);
      // Dry samples contribute zero to all four sums. Right on a dry centre with
      // eight wet neighbours at height 1, the missing weight is (¾)². Both height
      // and wet coverage read 7/16.
      if (c.z >= 0.) {
        sum +=
          vec4f(
            c.x * w[i].x * w[j].y,
            c.x * dw[i].x * w[j].y / size,
            c.x * w[i].x * dw[j].y / size,
            w[i].x * w[j].y,
          );
      }
    }
  }
  return sum;
}

fn speck(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

fn drift(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3. - 2. * f);
  return
    2. * mix(
      mix(speck(i), speck(i + vec2f(1., 0.)), u.x),
      mix(speck(i + vec2f(0., 1.)), speck(i + 1.), u.x),
      u.y,
    ) - 1.;
}

fn band(x: f32) -> f32 {
  return exp(-x * x);
}

@fragment
fn poolViewFragment(v: ViewPoint) -> @location(0) vec4f {
  let p = v.uv * view.slab.xy;
  let edge = textureSampleLevel(shoreMap, smoothly, v.uv, 0.).rg;
  let grit = edge.g * 2. - 1.;
  let coord = view.area.xy + v.uv * view.area.zw;
  let solved = solverSurface(coord);
  // A rock or bank in the scene breaks the puddle with the same rough lip.
  let cell = view.slab.z * g.pool.x / g.detail.x;
  let bank = (.5 - solved.w) * 1.5 * cell + 9. * grit + 5. * drift(p / 9.);
  let d = max((edge.r - .5) * 64., select(-32., bank, solved.w < .999));
  if (d > 1.3) {
    return vec4f(0.);
  }

  let strength = g.waves.x * (1. - g.crystal.w * smoothstep(.35, .96, g.ice.x));
  let rings = impactWakes(coord, g.eye.w);
  let sum = strength * (poolSwell(coord) + rings + solved.xyz);
  // Settle steep churn at the falls. Ordinary rings stay below the limit.
  let raw = length(sum.yz);
  // The fourth root preserves direction and approaches a length limit of 1.25. An
  // input of exactly 1.25 maps to 1.25/2^0.25 ≈ 1.051, so bending already eases
  // before the limit.
  let slope = sum.yz / sqrt(sqrt(1. + pow(raw / 1.25, 4.)));
  let X = slope.x;
  let Y = slope.y;
  let L = length(slope);
  let z = clamp(sum.x / .068, -1.6, 1.6);

  let scale = view.slab.w;
  let across = v.uv.x;
  let down = (p.y - view.puddle.x) / (view.puddle.y - view.puddle.x);
  let micro = drift(p / 9.5) + .36 * drift(p / 4.1 + 7.) + .14 * grit;
  let tremble = sin(p.x * .14 + p.y * .57 + micro * 1.2) + .53 * sin(p.x * 1.2 - p.y * .32);
  let weave = sin(p.y * .22 - p.x * .25 + 2.06 * micro) + .28 * cos(p.x * .41 + p.y * .16);
  // Surface chop wrinkles the picture between the waves.
  let rough = .4 + .6 * g.hydraulic.z * g.hydraulic.z;
  let bent =
    p + scale * (vec2f(X * 151., Y * 171. - z * 19.) + rough * vec2f(
      .7 * micro + .42 * weave + .12 * grit,
      .85 * micro + .47 * tremble + .19 * grit,
    ));
  let mirror =
    textureSampleLevel(
      lights,
      smoothly,
      (bent + view.puddle.z) / (view.slab.xy + 2. * view.puddle.z),
      0.,
    ).rgb * 255.;
  var c = mirror * (.82 + Y * .58 + z * .55);

  // Color only grazing edges: turquoise on the left, violet on the right.
  let facing = X * .54 + Y * .84;
  let steep = smoothstep(.13, .33, L);
  let glint = band((facing + .37) * 22.) * steep;
  let crest = band((z - .47) * 29.) * steep;
  let caustic = band((facing - .48) * 16.) * steep;
  let light = .36 + .28 * sin(p.x * .036 + p.y * .014) + .12 * micro + .35 * saturate(.1 - Y);
  let violet = smoothstep(.24, .84, across + down * .22 - .06);
  c +=
    vec3f(57. + violet * 101., 253. - violet * 123., 242.)
      * (glint * 1.35 + caustic * .98 + crest * .28 + L * L * .66)
      * light;
  let ice = band((.84 * Y - .52 * X - .37) * 32.) * saturate(L * 2.);
  let skim = band((Y * .13 - X * .97 - .45) * 18.) * saturate(L * 2.);
  let soft = band((Y * .52 - X * .85 + .4) * 5.) * saturate(L * 1.9);
  let sharp = band((Y * 1.1 + X * .7 - .57) * 26.) * saturate(L * 2.);
  c += (98. * ice + 91. * skim + 113. * sharp + 39. * soft) * vec3f(1., 1.15, 1.29);
  let rim =
    band((.23 * X - .96 * Y - .264) * 21.)
      * saturate(L * 4.)
      * (1. - smoothstep(.16, .47, abs(across - .46)))
      * saturate(.22 + .6 * micro + (down - .5) * 1.83);
  c += rim * vec3f(310., 140., 65.);
  let laser = band((.93 * Y - .37 * X + .26) * 38.) * saturate(L * 7.) * saturate(.45 + .44 * micro);
  c += vec3f(18. + violet * 133., 251. - 158. * violet, 238.) * laser;

  // Ring crests carry the same foam and sun glints as in the scene.
  let top = saturate(strength * rings.x / .05);
  let flecks = smoothstep(.1, .55, drift(p / 2.7 + 31.) + .5 * micro);
  let broken = mix(1., flecks, g.wakeFx.w);
  c =
    mix(
      c,
      vec3f(205., 221., 226.),
      saturate(1.3 * g.wakeFx.y * smoothstep(.12, .7, top)) * mix(1., .3 + .7 * flecks, g.wakeFx.w),
    );
  c += vec3f(255., 176., 96.) * g.wakeFx.z * .75 * top * top * broken;

  var gain =
    (.38 + .62 * smoothstep(-.05, .21, down) * (1. - smoothstep(.81, 1.1, down)))
      * (.97 + .018 * grit)
      * (1. + .14 * smoothstep(85., 175., c.g));
  var haze = .7 + 1.2 * grit + 2.5 * speck(p * 1.7) + gain * 26. * pow(saturate(c.g / 255.), 2.);
  if (d > -8.) {
    gain *= 1. - .78 * smoothstep(-7., 0., d);
    haze +=
      max(0., .67 + grit) * 145. * exp(-pow(d + 1.6 + grit, 2.) * 1.43) + max(0., grit + .05)
        * 65.
        * exp(-pow(d + 4., 2.) * .5);
  }
  let alpha = 1. - smoothstep(-.42, 1., d);
  return vec4f(saturate((c * gain + haze * vec3f(1., 1., 1.1)) / 255.) * alpha, alpha);
}
