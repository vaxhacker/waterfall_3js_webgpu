// Use the existing alpha pass and its scene depth. Each parcel owns a
// stable location, size and rise clock, including while density changes.
const SPRAY_AIR = 15.;
const SPRAY_PLUME = 16.;

// At the foot of the sheet, entrained air moves *down* first. Use
// the same split ribbons, curved impact line and pulse as the roller.
// Small bubbles are drawn in groups below their resolvable diameter.
fn entrainedAir(id: u32, i: u32, a: vec4f, b: vec3f) -> SprayParticle {
  let feed = max(0., arrivalFlow(1.) * flowPulse(-g.fallPace.z));
  let flow = landingSpeed();
  let power = plungePower(sqrt(feed / 10.5)) * sqrt(max(0., g.hydraulic.y));
  let axis = g.impactAxis;
  let stream = vec2f(-axis.y, axis.x);
  let radius = landingRadius(flow, g.ice.x, g.impactSpan);
  let reach = mix(axis.w * (1.48 + .75 * flow), 3.02, g.impactSpan.w);
  let x = (2. * a.x - 1.) * radius;
  let start = vec2f(-.53 + .38 * g.jetFlight.x, -3.14 + reach) + axis.xy * x;
  let band = landing(start, g.jetFlight.x, flow, g.ice.x, g.impactSpan, axis);
  let lane = impactLane(band, radius, axis, g.fallRibbons, g.fallShape.x, g.fallNotches);
  let tongue = plungeTongue(x, fallFlight(1.));
  let thrown = plungeThrow(tongue, power);
  let drive = sat(power * 1.74) * lane.y * openWater();
  let ripple = .28 + .72 * tongue.x;
  let limit = min(.9 * max(.1, g.pool.z + poolStage()), .14 + power * (.51 + 1.06 * b.z));
  let speed = .68 + .58 * b.y;
  let t = fract(a.z + g.eye.w * speed * sqrt(.1 * g.physics.x) / 3.8);
  let turn = t * (1.78 - .78 * t);
  let depth = 4. * turn * (1. - turn) * limit * (.54 + .46 * ripple);
  // Curl each parcel about its stream. Keep its source, initial spread
  // and downward speed independent of the turbulence setting.
  let yaw = 6.283185 * (b.y + turn * 1.7 * g.subDust.z);
  let width = (.14 + .71 * turn) * axis.z;
  let offset = thrown - lane.x * axis.z + turn * (.32 + power) + width * (a.y - .5);
  let swirl = vec2f(cos(yaw), sin(yaw)) * (.03 + .13 * b.x) * (turn + .3);
  var xz = start + stream * offset + swirl;
  if (g.strikes[0].w > 0.) {
    // One choice per parcel, stable through its descent and rise. Keep
    // the same clock, curl and downstream drift as the main cloud.
    let outlet = strikeOutlet(band.x, hash(197. + f32(i) * 2.17), g.strikes);
    if (outlet.z > 0.) {
      let spread = .27 * axis.xy * (2. * a.y - 1.);
      xz = outlet.xy + spread + stream * turn * (.32 + power) + swirl;
    }
  }
  let surface = whirlSurface(xz).x + poolSwell(xz).x * g.waves.x;
  let p = vec3f(xz.x, surface - depth, xz.y);
  let d = distance(p, g.eye.xyz);
  let fade =
    smoothstep(.17, .58, d)
      * (1. - smoothstep(11., 24., d))
      * smoothstep(0., .12, t)
      * (1. - smoothstep(.51, 1., t));
  let air = mix(1., g.bubbleBody.x * sat(g.bubbleFeed.x * 1.5), g.bubbleSkin.x);
  let alpha = sat(g.dive.w * drive * fade * ripple * air * sat(g.fx.y * 2.));
  let packet = i % 2u == 0u;
  let cell = clamp(g.bubbleCell.x, .004, .06);
  let size = select(cell * (.26 + .43 * a.w), (.045 + .12 * a.w) * (.68 + .4 * turn), packet);
  let axes = size * vec2f(1., select(.83, 1.54 - .71 * t, packet));
  var bubble = billboard(id, warp(p), axes, select(SPRAY_AIR, SPRAY_PLUME, packet), alpha, .51 * sin(yaw));
  bubble.speed = speed;
  return sprayParticle(bubble, vec4f(axes, t, b.x));
}

fn immersedBubble(id: u32, i: u32) -> SprayParticle {
  let seed = f32(i) * 1.91 + 1147.;
  let a = vec4f(hash(seed), hash(seed + 4.), hash(seed + 11.), hash(seed + 23.));
  let b = vec3f(hash(seed + 99.), hash(seed + 57.), hash(seed + 282.));
  if (i % 3u == 0u) {
    return entrainedAir(id, i, a, b);
  }
  let variance = mix(.5, a.w, g.bubbleCell.y);
  let radius = clamp(g.bubbleCell.x, .004, .059) * (.17 + 1.4 * variance * variance * variance);
  let speed = min(.6, sqrt(3.3 * radius * max(0., g.physics.x)) / (1. + .58 * g.fluid.y));
  let column = max(.3, min(5., g.pool.z + poolStage()));
  let lift = fract(a.z + g.eye.w * speed / column);
  let age = lift * column;
  let origin = (a.xy - .5) * min(18., g.pool.x - .2) + vec2f(0., 5.);
  let wave = (1.3 + 3.1 * b.x) * age + 6.28 * b.y;
  let drift =
    vec2f(.09 * sin(wave), .06 * cos(1.6 * wave)) * g.subDust.z + .073 * age * vec2f(b.y - .5, g.river.x);
  let xz = origin + drift;
  let ceiling = whirlSurface(xz).x + poolSwell(xz).x * g.waves.x;
  let p = vec3f(xz.x, ceiling - (1. - lift) * column, xz.y);
  let d = distance(p, g.eye.xyz);
  let strain = bubbleStrain(radius, speed);
  let flatten = 1. + strain * (.45 + .13 * sin(3.25 * wave));
  let axes = radius * vec2f(flatten, 1. / flatten);
  let fade =
    smoothstep(.12, .40, d)
      * (1. - smoothstep(5., 13., d))
      * smoothstep(.01, .26, age)
      * smoothstep(radius, radius + .052, ceiling - p.y)
      * g.dive.w
      * openWater();
  let weight = fade * (.51 + .48 * b.z);
  var air = billboard(id, warp(p), axes, SPRAY_AIR, weight, .42 * strain * cos(wave));
  air.speed = speed;
  return sprayParticle(air, vec4f(axes, lift, seed));
}

fn airFilm(v: SprayParticle, footprint: f32) -> vec4f {
  let radius = length(v.uv);
  if (v.attrs.y < .002 || radius >= 1.) {
    discard;
  }
  if (v.attrs.x == SPRAY_PLUME) {
    let q = v.uv * 2.47 + vec2f(v.grain.w * 223. + v.grain.z, v.grain.w * 41. - 2.7 * v.grain.z);
    let roll = noise(q);
    let fine = mix(noise(3.3 * q + roll), .5, smoothstep(.13, .43, footprint));
    let edge = 1. - smoothstep(.02, .83 + .17 * roll, radius);
    let alpha = v.attrs.y * edge * edge * (.069 + .34 * roll * fine);
    let pearl = mix(vec3f(.31, .63, .68), vec3f(.87, .97, .94), fine) * (.22 + .73 * g.droplet.w);
    return vec4f(pearl, alpha);
  }
  let z = sqrt(max(0., 1. - radius * radius));
  let fresnel = schlick(.021, z);
  let top = dot(v.uv, vec2f(-.38, .91));
  let width = max(.07, min(.36, footprint));
  let rim = 1. - smoothstep(.0, .19 + width, abs(radius - .82));
  let spark = pow(sat(.76 * top + .65 * z), 48.);
  let light = .17 + 1.06 * sat(top) + .42 * sat(-top);
  let c =
    vec3f(.048, .215, .249) * (.3 + top * .2) + vec3f(.66, .96, 1.)
      * (.24 + g.droplet.w)
      * light
      * (.95 * rim + fresnel + 2.21 * spark);
  let alpha = sat(.108 + .62 * rim + spark + fresnel) * (1. - smoothstep(1. - width, 1., radius)) * v.attrs.y;
  return vec4f(c, alpha);
}
