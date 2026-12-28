// Fog that hangs between the redwoods, and the sun that comes through it.
// Each view has a grid of its own, as the mist of the falls has. It is a
// function of place, settings and scene time, so pause and Photo repeat it.
@group(1) @binding(0) var redAirOut: texture_storage_3d<rgba16float, write>;
@group(1) @binding(1) var redBillows: texture_3d<f32>;
@group(1) @binding(2) var redRepeat: sampler;

fn redAirSlice(s: f32) -> f32 {
  return RED_AIR_NEAR * pow(RED_AIR_FAR / RED_AIR_NEAR, s);
}

// Fog in a metre of air: a thin sheet on the water, clear air between the
// trunks, and banks that drift through the crowns.
fn redFog(p: vec3f) -> f32 {
  // The crosswind added up over time, so that a new wind only changes the pace.
  let drift = vec3f(.34, .007, .12) * g.stormTravel.z;
  let slow = textureSampleLevel(redBillows, redRepeat, (p - drift) * vec3f(.016, .043, .016), 0.);
  let quick =
    textureSampleLevel(
      redBillows,
      redRepeat,
      (p - 1.6 * drift) * vec3f(.047, .093, .047) + .13 * slow.zwz,
      0.,
    );
  let y = max(0., p.y - poolStage());
  let crowns = smoothstep(14., 46., y) * (1. - smoothstep(78., 118., y));
  let sheet = exp(-y / 2.4);
  let bank = smoothstep(.28, .82, .62 * slow.x + .38 * quick.x);
  // Past the last trunk of the grove the forest goes on, and the fog with it.
  let on = smoothstep(34., 76., length(p.xz - RED_MIDDLE.xz)) * (1. - smoothstep(30., 80., y));
  return
    g.redwoods.y * (.34 + .25 * crowns + .5 * sheet + (.95 + .35 * crowns) * bank + 2.2 * on * g.redwoods.x);
}

// The nearest trunks stand in clearer air, so that their bark still shows.
fn redOpening(metres: f32) -> f32 {
  return mix(.20 + 3. * g.redwoods.y, 1., smoothstep(3., 30., metres));
}

// The setting Light shafts, 1 at 70 %. canopyRays in air.ts took a share of it
// from the rays that are drawn over the picture.
fn redShafts() -> f32 {
  return g.optics.z / (.7 * (1. - .9 * g.redwoods.x * (.6 + .4 * min(1., g.redwoods.y / .012))));
}

// Sun and sky that fog at a place sends toward the eye. u is the cosine
// between the line of sight and the sun.
fn redGlow(p: vec3f, u: f32, sun: f32) -> vec3f {
  let q = 1.42 - u;
  // Under closed crowns the little sun that comes in has to show. In the open
  // all of the fog stands in it and must not turn white.
  let shade = g.redwoods.x * g.redwoods.x;
  let strong = (.06 + .94 * min(1., 1.7 * shade * shade)) * redShafts();
  let beam = lightColor() * (.44 + .082 / (q * sqrt(q))) * sun * strong;
  // Under the crowns the sky is mostly wood. It opens on the way up, so the
  // fog is dark at the feet of the trees and pale between their tops.
  let up = smoothstep(2., 64., p.y - poolStage());
  let shut = g.redwoods.x * (1. - up);
  let sky = skyTint() * mix(.21, .064, shut) * (.33 + .67 * g.ambient.x);
  return sky + vec3f(.010, .014, .007) * shut + lightColor() * .007 * (1. + .8 * up) + beam;
}

fn redAirSun(p: vec3f, pace: f32) -> f32 {
  if (g.detail.w == 0.) {
    return 1.;
  }
  var gaps = canopyGaps(p, pace);
  if (g.redwoods.x > 0.) {
    // Only the heart of a gap makes a shaft. The little sun that closed crowns
    // let by everywhere would lie on the whole wood as a veil.
    let through = saturate(1. - (1. - gaps) / g.redwoods.x);
    let shaft = mix(smoothstep(.20, .86, through), .55 * through, smoothstep(.5, 2.2, pace));
    gaps = mix(gaps, shaft, smoothstep(0., .5, g.redwoods.x));
  }
  if (gaps < .01) {
    return 0.;
  }
  return gaps * castShadow(p) * redFarShade(p);
}

@compute @workgroup_size(8, 8, 1)
fn redAirMarch(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(redAirOut);
  let dir = mistRay((vec2f(id.xy) + .5) / vec2f(dims.xy));
  let seen = length(dir);
  let line = normalize(dir) * vec3f(1., 1. - 2. * g.detail.z, 1.);
  let u = dot(line, g.sun.xyz);
  let count = f32(dims.z);
  let looks = select(1, 2, dims.z > 40u);
  // Metres that one look moves across the sun's rays.
  let across = length(cross(line, g.sun.xyz)) * seen / f32(looks);
  var light = vec3f(0.);
  var clear = 1.;
  var a = 0.;
  for (var k = 0u; k < dims.z; k++) {
    let b = redAirSlice(f32(k + 1u) / count);
    if (clear > .004) {
      let p = scenePoint(g.eye.xyz + dir * (.5 * (a + b)));
      var sun = 0.;
      for (var i = 0; i < looks; i++) {
        let s = (f32(i) + .5) / f32(looks);
        sun += redAirSun(scenePoint(g.eye.xyz + dir * mix(a, b, s)), across * (b - a));
      }
      let through = exp(-redFog(p) * redOpening(.5 * seen * (a + b)) * seen * (b - a));
      light += clear * (1. - through) * redGlow(p, u, sun / f32(looks));
      clear *= through;
    }
    // Where many shafts line up toward the sun they still leave the trunks to see.
    let shown = light / (1. + .55 * dot(light, vec3f(.2126, .7152, .0722)));
    textureStore(redAirOut, vec3u(id.xy, k), vec4f(shown, clear));
    a = b;
  }
}

struct RedAirView {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn redAirVS(@builtin(vertex_index) i: u32) -> RedAirView {
  let c = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return RedAirView(vec4f(c * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.), c);
}

// Trunks farther off than the grove goes: three rings of them around it, flat
// shapes that stay where they are when the eye moves. x is how much of the
// view one covers, y its distance along the ray, z 1 for wood and 0 for leaves.
// fine is the width of a pixel, a metre away.
const RED_RINGS = array<vec3f, 3>(vec3f(47., 31., .2), vec3f(63., 37., .55), vec3f(84., 43., .8)); // radius, trunks, seed

fn redRing(dir: vec3f, ring: vec3f, fine: f32) -> vec3f {
  let stand = g.eye.xz - RED_MIDDLE.xz;
  let a = dot(dir.xz, dir.xz);
  let b = dot(stand, dir.xz);
  let c = dot(stand, stand) - ring.x * ring.x;
  if (c >= 0. || a < 1e-6) {
    return vec3f(0.);
  }
  let w = (sqrt(b * b - a * c) - b) / a;
  let p = scenePoint(g.eye.xyz + dir * w);
  let y = p.y - poolStage();
  let round = atan2(p.z - RED_MIDDLE.z, p.x - RED_MIDDLE.x) / (2. * PI) + .5;
  let turn = round * ring.y;
  let k = floor(turn) + 97. * ring.z + 13. * g.redwoods.w;
  let one = hash(k + .37);
  let two = hash(k + 41.7);
  let wide = 2. * PI * ring.x / ring.y; // metres from one trunk to the next
  let x = (fract(turn) - .5 - .52 * (one - .5)) * wide - (two - .5) * .05 * y;
  let thick = (.55 + 1.05 * two * two) * (1. - .0075 * y) + .55 * exp(-max(0., y) / 2.6);
  let coarse = fine * w; // metres in a pixel
  let soft = max(.10 + .0022 * ring.x, .8 * coarse);
  let wood = 1. - smoothstep(thick - soft, thick + soft, abs(x));
  // Single boughs that droop, each with a height, a length and a load of leaves
  // of its own. Some are missing. The crown thins out toward the top. From
  // steeply below a flat shape has no true limbs to show, so there are none.
  let low = 20. + 17. * one;
  let out = abs(x);
  let bend = .30 + .35 * two;
  let rung =
    (y + bend * out + .012 * out * out) / 3.3
      + 1.3 * noise(vec2f(k * 3.1, y * .13))
      + select(0., .47, x > 0.)
      + 7. * one;
  let bough = floor(rung) + 53. * k + select(0., 19., x > 0.);
  let load = hash(bough + .71);
  let long =
    (2.6 + 5.2 * hash(bough + 5.3))
      * smoothstep(low - 2., low + 9., y)
      * (1. - .62 * smoothstep(low + 12., 82., y));
  let along = saturate(out / max(.3, long));
  let rag =
    noise(vec2f(x * 1.15 + k * 17., y * .8)) - .5 + .7 * (noise(vec2f(x * 3.1 + k * 5., y * 2.3)) - .5);
  let deep = (.07 + (.22 + .52 * load) * sqrt(along) * (1. - along * along)) * max(0., 1. + 2.4 * rag);
  let below = (fract(rung) - .5 - .66 * (hash(bough + 9.1) - .5)) * 3.3;
  let edge = max(.09, .7 * coarse);
  let steep = abs(dir.y) / length(dir.xz);
  let leaves =
    (1. - smoothstep(deep - edge, deep + edge, abs(below + .35 * deep)))
      * step(.24, load)
      * step(.3, long)
      * mix(.35, 1., smoothstep(.34, .50, noise(vec2f(x * 2.3 + k * 11., y * 2.9))))
      * (1. - smoothstep(.86, 1., along))
      * (1. - smoothstep(.30, .65, coarse))
      * (1. - smoothstep(.55, 1.25, steep));
  // Never close to the eye, which can stand near a ring.
  let off = smoothstep(26., 44., w * length(dir));
  return vec3f(max(wood, .86 * leaves) * smoothstep(-1., 7., y) * off, w, wood);
}

@fragment
fn redAirFS(v: RedAirView) -> ZonePixel {
  let dir = mistRay(v.uv);
  let fine = length(fwidth(dir)) / 1.4;
  let w = mistBehind(v.pos.xy, dir);
  let deep = log(RED_AIR_FAR / RED_AIR_NEAR);
  let whole = mistSample(v.uv, sat(log(max(1., w / RED_AIR_NEAR)) / deep));
  var light = vec3f(0.);
  var clear = 1.;
  var before = vec3f(0.);
  // They come with the fog that hides their flatness, and with a grove.
  let much = smoothstep(0., .006, g.redwoods.y) * smoothstep(.30, .62, g.redwoods.x);
  if (much > 0. && w > 26.) {
    let shade = skyTint() * (.33 + .67 * g.ambient.x) * .022;
    for (var i = 0; i < 3; i++) {
      let one = redRing(dir, RED_RINGS[i], fine);
      let cover = one.x * much;
      if (cover <= .002 || one.y >= w) {
        continue;
      }
      let air = mistSample(v.uv, sat(log(max(1., one.y / RED_AIR_NEAR)) / deep));
      light +=
        clear * (air.rgb - before) + clear
          * cover
          * air.a
          * shade
          * mix(vec3f(.8, 1.1, .75), vec3f(1.05, .95, .85), one.z);
      before = air.rgb;
      clear *= 1. - cover;
    }
  }
  light += clear * (whole.rgb - before);
  let cover = 1. - whole.a * clear;
  return
    gradeSample(vec4f(light / max(.0001, cover), cover), Z_PLANTS, g.eye.y + dir.y * w, 0., 1., v.pos.xy);
}
