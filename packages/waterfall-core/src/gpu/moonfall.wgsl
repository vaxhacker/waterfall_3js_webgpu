// The example waterfall of Moonbeamz. `picture` holds three stills of it under
// each other: the night without a moon, the same in moonlight, and a mask that
// is white where water falls. Light adds up, so the moon is the difference.
struct Look {
  cut: vec4f,
  // Moonlight, then the seconds the water has fallen.
  moon: vec3f,
  time: f32,
  mist: f32,
  bow: f32,
  glint: f32,
  spare: f32,
}

@group(0) @binding(2) var<uniform> look: Look;

// Where things are in a still, as in exampleFalls of moon-optics.ts.
const lip = 0.279;
const foot = 0.693;
const middle = 0.5;
const shape = 1.7778;

fn linear3(c: vec3f) -> vec3f {
  return pow(max(c, vec3f(0.)), vec3f(2.2));
}

fn still(at: vec2f, row: f32) -> vec3f {
  // A wide window sees a little past the sides, where the rocks are mirrored.
  let across = 1. - abs(1. - abs(at.x));
  let uv = clamp(vec2f(across, at.y), vec2f(0.001), vec2f(0.999));
  return textureSampleLevel(picture, linear, vec2f(uv.x, (uv.y + row) / 3.), 0.).rgb;
}

// Whole numbers, because cells share their corners: with fractions some cards
// round the same corner two ways, and the water tears. The pattern repeats
// after 256 cells, so the clock can start over without a jump.
fn hash(p: vec2f) -> f32 {
  let i = vec2u(vec2i(p)) & vec2u(255u);
  var n = (i.x * 0x9E3779B1u) ^ (i.y * 0x85EBCA77u);
  n = (n ^ (n >> 15u)) * 0x2C1B3C6Du;
  n = n ^ (n >> 12u);
  return f32(n & 0xffffffu) / 16777216.;
}

fn square(x: f32) -> f32 {
  return x * x;
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3. - 2. * f);
  return
    mix(mix(hash(i), hash(i + vec2f(1., 0.)), u.x), mix(hash(i + vec2f(0., 1.)), hash(i + 1.), u.x), u.y);
}

fn cloud(p: vec2f) -> f32 {
  return .53 * noise(p) + .27 * noise(p * 2. + 7.3) + .13 * noise(p * 4. + 19.6) + .07 * noise(p * 9. + 41.2);
}

// The still in both lights.
fn lit(at: vec2f) -> vec3f {
  let night = linear3(still(at, 0.));
  return night + max(vec3f(0.), linear3(still(at, 1.)) - night) * look.moon;
}

@fragment
fn fragment(p: Point) -> @location(0) vec4f {
  var at = look.cut.xy + (p.uv - .5) * look.cut.zw;
  let t = look.time;
  // The pool moves in low waves that grow toward the viewer.
  let pool = smoothstep(foot - .01, foot + .05, at.y);
  let near = max(0., at.y - foot);
  at.x += pool * (noise(vec2f(at.x * 14., at.y * 90. - t * 1.1)) - .5) * (.004 + .03 * near);
  at.y += pool * (noise(vec2f(at.x * 9. + 5., at.y * 60. - t * .8)) - .5) * .008;
  var c = lit(at);

  // Falling water: the still slides down and starts again, twice, half a turn
  // apart, and each one is hidden while it jumps back.
  let wet = still(at, 2.).r;
  if (wet > .004) {
    let room = clamp((at.y - lip) * 1.6, .0, .11);
    let lane = noise(vec2f(at.x * 160., 3.)) * .7;
    let a = fract(t * .85 + lane);
    let b = fract(a + .5);
    let slid = mix(lit(at - vec2f(0., room * a)), lit(at - vec2f(0., room * b)), abs(2. * a - 1.));
    let strand = .8 + .4 * noise(vec2f(at.x * 230., at.y * 9. - t * 3.4));
    c = mix(c, slid * strand, wet);
  }

  let light = dot(look.moon, vec3f(.3, .5, .2));
  let spot = vec2f((at.x - middle) * shape, at.y - foot);

  // Spray over the foot of the falls, where it catches the moon.
  let drift = cloud(vec2f(spot.x * 5. - t * .04, spot.y * 9. + t * .1));
  let bank = exp(-square(spot.x / .36) - square((spot.y + .02) / select(.06, .15, spot.y < -.02)));
  let spray = bank * smoothstep(.22, .82, drift);
  c += look.moon * spray * look.mist * vec3f(.055, .088, .16);

  // The moonbow stands in that spray, red outside and violet inside.
  let arc = length(spot - vec2f(0., .853));
  let across = (arc - .943) / .03;
  if (abs(across) < 1.6) {
    let hue = clamp(.5 - .5 * across, 0., 1.);
    let band = exp(-across * across * 1.9);
    let spectrum =
      clamp(
        vec3f(1.5 - abs(hue - .1) * 3.4, 1.4 - abs(hue - .47) * 3.6, 1.45 - abs(hue - .87) * 3.2),
        vec3f(0.),
        vec3f(1.),
      );
    let faint = smoothstep(.6, .22, abs(spot.x)) * (.6 + .4 * drift);
    // The eye sees most of a moonbow as white.
    c += mix(vec3f(.8, .95, 1.2), spectrum, .58) * light * band * faint * look.bow * .06;
  }

  // Glint: broken light on the water under the moon.
  let wave =
    noise(vec2f(at.x * 95., at.y * 330. - t * 1.7)) * noise(vec2f(at.x * 41. + t * .5, at.y * 190. + t * .9));
  let road = exp(-square(spot.x / (.07 + .36 * near))) * smoothstep(.015, .07, spot.y);
  c += look.moon * road * smoothstep(.34, .72, wave) * look.glint * vec3f(.3, .4, .56);

  c = c / (1. + .16 * c);
  return vec4f(pow(c, vec3f(1. / 2.2)), 1.);
}
