// A common, divergence-free current for particles at nearby positions. Each
// component depends only on the two transverse coordinates.
fn moteEddy(p: vec3f, t: f32) -> vec3f {
  return
    g.moteAir.y * (sin(p.yzx * 1.63 + t * vec3f(.61, .4, .33)) + .43 * cos(
      p.zxy * 3.63 - t * vec3f(.76, .51, .83),
    ));
}

// How far a layer has come, at so much a second of the scene. A pace that moves
// would send all of the past to another place, so mote-clocks.ts hands over what
// has to go on top, which is nothing while the setting rests.
const MOTE_FOG = 0u;
const MOTE_MIST = 1u;
const MOTE_ASH = 2u;
const MOTE_POLLEN = 3u;
const MOTE_WIND = 4u;
const MOTE_FLUTTER = 5u;
const MOTE_EMBERS = 6u;
const MOTE_BURSTS = 7u;
const MOTE_FOIL = 8u;
const MOTE_TUMBLE = 9u;
const MOTE_FLIES = 10u;
const MOTE_BLINKS = 11u;
const MOTE_JET = 12u;
const MOTE_PUFFS = 13u;

fn moteShift(clock: u32) -> f32 {
  return g.moteShifts[clock / 4u][clock % 4u];
}

fn moteCome(pace: f32, clock: u32) -> f32 {
  return g.eye.w * pace + moteShift(clock);
}

// The same in lifetimes, for a particle with this share of the usual one.
fn moteLives(life: f32, share: f32, clock: u32) -> f32 {
  return g.eye.w / (life * share) + moteShift(clock) / share;
}

// Integrate linear drag on a fragment in the hot updraft. The air turns
// toward the prevailing wind while vertical speed approaches settling speed.
fn cinderPath(age: f32, r: vec4f, ash: bool) -> vec3f {
  let k = g.plume.y * (.69 + .6 * r.z);
  let free = (1. - exp(-k * age)) / k;
  let dragTime = age - free;
  let lift = g.emberFlow.y * sqrt(g.physics.x * g.fire.y) * (.48 + .96 * r.y);
  let sink = select(.42, g.ashFlow.y, ash) * sqrt(g.physics.x / 9.81) * (.6 + .65 * r.z);
  let height = lift * free - sink * dragTime;
  let radius = g.combustion.x * sqrt(r.z) + g.emberFlow.z * free * (.35 + 1.2 * r.x);
  let turn = r.x * 2. * PI + g.emberFlow.w * (free + .33 * dragTime) * (.56 + .88 * r.y);
  let along = vec2f(cos(turn), sin(turn)) * radius;
  let p = g.pit.xyz + vec3f(along.x + g.fireFlow.x * g.moteAir.z * dragTime, .12 + height, along.y);
  return p + .21 * moteEddy(p, g.eye.w) * free;
}

// Use the same parametric landing site as the falling sheet, including the
// curved rim, split curtains, altered width and two-stage plunge.
fn mistLanding(lane: u32, x: f32, flow: f32) -> vec3f {
  // Water that ran down rock has no throw and arrives at the foot of the rock.
  if (g.impactAxis.w == 0.) {
    return vec3f(-.53 + 2. * x * g.impactSpan.x, .08, -3.14 + 3.02 * g.impactSpan.w);
  }
  let s = stream(lane);
  let span = s.y * g.cascade.y * (.13 + .87 * flow) * 1.25;
  let reach = (1.48 + .75 * flow) * g.cascade.z * mix(1., .52, sqrt(g.ice.x));
  let p = vec3f(s.x + span * x + .19 + .38 * g.jetFlight.x, .08, s.w + reach);
  return siteFlight(sculptFall(p, s, x, 1., span), x, 1., flow);
}

@vertex
fn moteVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Particle {
  let family = i / 4096u;
  let index = i % 4096u;
  let k = f32(i) * .37439 + g.moteAir.x * 4.719;
  let r = vec4f(hash(k + 1.42), hash(k + 8.72), hash(k + 3.04), hash(k + 9.19));
  let t = g.eye.w;
  let wind = g.physics.y * g.moteAir.z;
  let phase = r.x * 2. * PI;
  var p = vec3f(0.);
  var size = vec2f(0.);
  var alpha = 1.;
  var spin = 0.;
  var detail = r.z;
  // Track the carrier motion in world units. Small-scale eddies, camera
  // warps and changes in billboard size do not drive the speed mask.
  var motion = 0.;
  if (family == 0u) {
    // A finite bank continually sheds and reforms low strands. The envelope
    // is local even in a strong wind and motion stops at zero evolution.
    let clock = moteCome(g.fogFlow.z, MOTE_FOG);
    let age = fract(r.w + clock * (.042 + .054 * r.z));
    let radius = sqrt(r.y) * g.fogSite.z;
    let center = g.fogSite.xy + radius * vec2f(cos(phase), sin(phase));
    let drift = (age - .5) * g.fogSite.z * tanh(wind);
    motion = abs(g.fogFlow.z * (.042 + .054 * r.z) * g.fogSite.z * tanh(wind));
    p = vec3f(center.x + drift, g.fogSite.w * (.62 + .7 * r.z), center.y);
    let roll = moteEddy(p * .73, clock);
    p += vec3f(.39, g.fogFlow.y * .27, .32) * roll;
    size = g.fogFlow.xy * (.76 + .59 * r.z);
    spin = .105 * roll.y;
    detail = clock;
    alpha = g.fogFlow.w * .44 * sin(PI * age);
  } else if (family == 1u) {
    let lifetime = g.mistFlow.z * (.68 + .62 * r.w);
    let u = fract(r.x + moteLives(g.mistFlow.z, .68 + .62 * r.w, MOTE_MIST));
    let age = u * lifetime;
    let lane = select(0u, index % 5u, r.w < .34 * g.entrain.w && g.plunging.z == 0.);
    // Mist follows the last parcel reaching the pool after a gate shuts.
    let impact = select(g.fluid.x, g.discharge[3].w, g.glitter.w > 0.);
    let flow = sqrt(impact * flowPulse(sceneAhead() - age - g.fallPace.z) / 10.5);
    let x = r.y - .5;
    let chute = g.skyPort.x > 0. && g.cityDrain.x * g.cityDrain.w > 0. && (impact <= 0. || index % 3u != 2u);
    let drain =
      g.cityBuild.w > 0. && g.cityDrain.x * g.cityDrain.w > 0. && (impact <= 0. || index % 2u == 0u);
    var origin = mistLanding(lane, x, flow);
    if (chute) {
      let side = select(-1., 1., index % 2u == 1u && g.cityDrain.x > 1.);
      origin = vec3f(-.72 + side * drainLanding() + 1.48 * g.cityDrain.y * x, .07, -.27);
    }
    if (drain) {
      // Share the existing impact budget among active discharges. Pick
      // the same numbered row as outfallVS, including an unpaired pipe.
      let jet = select(index / 2u, index, impact <= 0.) % max(1u, u32(g.cityDrain.x));
      let side = select(-1., 1., jet % 2u == 1u);
      origin =
        vec3f(-.72 + side * drainLanding() + .58 * g.cityDrain.y * x, .04, -.27 + 2.18 * f32(jet / 2u));
    }
    let travel = log(1. + 1.2 * age) / 1.2;
    let fan = g.mistFlow.y * travel;
    let heading = (r.z - .5) * 3.5 + g.mistFlow.w * travel;
    let lift = g.mistFlow.x * travel * (.52 + .82 * r.w) * sqrt(g.physics.x / 9.81);
    p = origin + vec3f(fan * sin(heading) + wind * (age - travel), lift, fan * cos(heading));
    p += .18 * travel * moteEddy(p, t);
    let rate = 1. / (1. + 1.2 * age);
    let crosswind = wind * (1. - rate);
    let dx = rate * (g.mistFlow.y * sin(heading) + fan * cos(heading) * g.mistFlow.w);
    let dz = rate * (g.mistFlow.y * cos(heading) - fan * sin(heading) * g.mistFlow.w);
    let dy = rate * g.mistFlow.x * (.52 + .82 * r.w) * sqrt(g.physics.x / 9.81);
    motion = length(vec3f(dx + crosswind, dy, dz));
    size = g.mistShape.x * (.31 + 1.48 * u) * (.69 + .67 * r.z) * vec2f(1., g.mistShape.y);
    spin = .42 * g.mistFlow.w * travel;
    detail = t;
    alpha =
      g.mistShape.w
        * .49
        * sin(PI * u)
        * min(1., flow)
        * (1. - g.ice.x)
        * ribbonCoverage(x, 1., r.xyz)
        * bankShare();
    if (lane > 0u) {
      alpha *= 1. - g.fallShape.x * g.fallPath.w;
    }
    // Off a rock it arrives slower, and throws up less. The same in mote-air.ts.
    if (g.impactAxis.w == 0. && !chute && !drain) {
      p = mix(origin, p, .4);
      motion *= .4;
      size *= .6;
      alpha *= .35;
    }
    if (chute) {
      alpha = g.mistShape.w * .64 * sin(PI * u) * sat(g.cityDrain.w) * (1. - g.ice.x);
    }
    if (drain) {
      let energy = sat(.26 * g.cityDrain.w * sqrt(g.cityDrain.z) + .13);
      p = mix(origin, p, .24 + .36 * energy);
      motion *= .24 + .36 * energy;
      size *= .32 + .49 * energy;
      alpha = g.mistShape.w * .74 * sin(PI * u) * sat(g.cityDrain.w) * energy * (1. - g.ice.x);
    }
  } else if (family == 2u || family == 3u) {
    let ash = family == 2u;
    let settle = select(g.pollenFlow.y, g.ashFlow.y, ash) * sqrt(g.physics.x / 9.81);
    let u = fract(r.y + moteCome(settle, select(MOTE_POLLEN, MOTE_ASH, ash)) * (.61 + .8 * r.w) / 9.);
    let across = fract(r.x + moteCome(wind, MOTE_WIND) * (.76 + .41 * r.z) / 18.);
    p = vec3f(18. * (across - .5), 9. * (1. - u), 14. * r.z - 4.);
    motion = length(vec2f(wind * (.76 + .41 * r.z), settle * (.61 + .8 * r.w)));
    p += moteEddy(p * .6, t) * vec3f(.44, .25, .49);
    let flutter = moteCome(g.ashFlow.z, MOTE_FLUTTER) * (1.7 + 4.6 * r.z) + phase;
    if (ash) {
      p.x += .16 * g.ashFlow.z * sin(flutter);
      spin = flutter;
    }
    let radius = select(g.pollenFlow.x * 1.76, g.ashFlow.x, ash) * (.53 + .97 * r.w);
    size = radius * vec2f(1., select(1., .23 + .77 * abs(sin(flutter * .67)), ash));
    alpha =
      smoothstep(0., .08, u) * (1. - smoothstep(.92, 1., u)) * smoothstep(0., .06, min(across, 1. - across));
  } else if (family == 4u || family == 5u) {
    let ash = family == 4u;
    let life = g.emberFlow.x * (.68 + .66 * r.z);
    let u = fract(r.w + moteLives(g.emberFlow.x, .68 + .66 * r.z, MOTE_EMBERS));
    let age = u * life;
    p = cinderPath(age, r, ash);
    let after = g.moteAir.w;
    // Birth times precede the last dousing for the remaining wisps only.
    // Older embers follow their paths until cool instead of disappearing.
    let alive = select(g.smoke.w, select(0., 1., age >= after), after >= 0.);
    let burst =
      pow(.5 + .5 * cos(2. * PI * (moteCome(g.emberLight.w, MOTE_BURSTS) - g.emberLight.w * age)), 5.);
    alpha = alive * smoothstep(0., .07, u) * (1. - smoothstep(.63, 1., u)) * smoothstep(.0, .16, p.y);
    alpha *= select(.37 + 1.13 * burst, 1., g.emberLight.w == 0.);
    if (ash) {
      spin = phase + moteCome(g.ashFlow.z, MOTE_FLUTTER) * (1.4 + 3. * r.y);
      size = g.ashFlow.x * (.45 + r.y) * vec2f(1., .2 + .8 * abs(cos(spin)));
    } else {
      let next = cinderPath(age + .014, r, false);
      motion = distance(p, next) / .014;
      let a = clip(warp(p));
      let b = clip(warp(next));
      let delta = (b.xy / max(.01, b.w) - a.xy / max(.01, a.w)) * g.screen.xy;
      spin = atan2(-delta.x, delta.y + .00001) + radians(g.flags.y) + g.lens.w * PI;
      let radius = g.emberLight.x * (.67 + .76 * r.z);
      let tail = min(12. * radius, distance(p, next) * g.emberLight.y);
      size = vec2f(2.25 * radius, 2.25 * radius + tail);
      detail = (1. - u) * (.72 + .28 * r.x);
    }
  } else if (family == 9u) {
    // Stack mouths move with the gatehouse, never with the camera.
    let side = select(-1., 1., index % 2u == 1u);
    let lifetime = 3.1 + 1.45 * r.w;
    let u = fract(r.x + t / lifetime);
    let age = u * lifetime;
    let start = vec3f(-.72 + side * (g.cityPlan.w + .37), 8.68 + g.cityBuild.w + .48 * side, -4.41);
    let rise = log(1. + age * 1.6) * 2.38;
    let jet = vec3f(wind * (age - .42 * rise), rise, .16 * age);
    let rate = 3.808 / (1. + age * 1.6);
    motion = length(vec3f(wind * (1. - .42 * rate), rate, .16));
    let spread = .12 + .44 * u;
    p = start + jet + vec3f(sin(phase), 0., cos(phase)) * spread;
    p += moteEddy(p, t) * (.046 + .46 * u);
    spin = .52 * age + phase;
    size = vec2f(1.42, .92) * (.36 + 1.72 * u) * (.81 + .45 * r.z);
    alpha = .29 * smoothstep(0., .1, u) * (1. - smoothstep(.19, 1., u));
    detail = t * .65 + age;
  } else if (family == 8u) {
    // Birth is evaluated once along each trajectory. Closing the valve
    // leaves all puffs already in flight to disperse instead of blinking.
    let life = g.fogPulse.x * (.77 + .46 * r.z);
    let u = fract(r.w + moteLives(g.fogPulse.x, .77 + .46 * r.z, MOTE_JET));
    let age = life * u;
    let pulse = fract(moteCome(g.fogPulse.z, MOTE_PUFFS) - age * g.fogPulse.z);
    let valve =
      select(
        1. - smoothstep(g.fogPulse.w * .85, g.fogPulse.w, pulse),
        1.,
        g.fogPulse.z == 0. || g.fogPulse.w >= 1.,
      );
    let drive = (1. - exp(-.61 * age)) / .61;
    let spread = age * g.fanCone.z;
    let across = normalize(vec3f(g.fogAxis.z, 0., -g.fogAxis.x));
    let side = cos(phase) * across + sin(phase) * cross(g.fogAxis.xyz, across);
    let start = g.fogNozzle.xyz;
    let jet = g.fogAxis.xyz * (g.fogNozzle.w * drive * (.74 + .51 * r.y));
    p = start + jet + side * spread * sqrt(r.y);
    let rate = exp(-.61 * age);
    let exit = g.fogAxis.xyz * (g.fogNozzle.w * rate * (.74 + .51 * r.y));
    motion = length(exit + side * g.fanCone.z * sqrt(r.y) + vec3f(wind * (1. - rate), g.fogAxis.w, 0.));
    p += vec3f(wind * (age - drive), age * g.fogAxis.w, 0.) + .23 * drive * moteEddy(p, t);
    p += fanVelocity(start + .5 * jet) * min(.51, .25 * (age - drive));
    p.y = .036 + abs(p.y);
    let scale = g.fanCone.w * (.16 + 1.45 * sqrt(u)) * (.69 + .73 * r.z);
    size = vec2f(1.31, .94) * scale;
    alpha = g.fogPulse.y * valve * smoothstep(.0, .08, u) * (1. - smoothstep(.36, 1., u));
    spin = (r.y - .5) * 3.1 + .36 * age;
    detail = age + t * .17;
  } else if (family == 7u) {
    let height = g.sparkle.w;
    let radius = sqrt(r.z) * g.sparkle.z;
    let speed = g.foil.y * sqrt(g.physics.x / 9.81);
    let age = fract(r.y + moteCome(speed / height, MOTE_FOIL) * (.7 + .6 * r.w));
    motion = abs(speed * (.7 + .6 * r.w));
    let wave = t * .58 + phase;
    p = vec3f(-.48 + radius * cos(phase), height * (1. - age), g.glitter.z + radius * sin(phase));
    p +=
      g.glitter.y * (vec3f(
        .28 * sin(wave) + tanh(wind) * age,
        .16 * cos(2.3 * wave),
        .26 * cos(wave),
      ) + .21 * moteEddy(p, t));
    alpha = smoothstep(.0, .06, age) * (1. - smoothstep(.92, 1., age));
    spin = phase + 2. * PI * moteCome(g.foil.z, MOTE_TUMBLE) * (.41 + .86 * r.w);
    size = vec2f(.57 + .43 * abs(cos(spin)), 1.) * (g.foil.x * 3.7 * (.62 + .68 * r.y));
    detail = r.w;
  } else {
    // Persistent swarms share a slowly moving center while the members
    // beat their wings, dodge and pulse on independent shorter cycles.
    let group = f32(index % 13u) + g.moteAir.x;
    let clock = moteCome(g.flyFlow.y, MOTE_FLIES);
    let center = vec3f(hash(group + 5.4) * 9. - 4.5, .54 + 2.18 * hash(group), 7. * hash(group + .71));
    let leader = center + .42 * moteEddy(center, clock) + vec3f(.6 * tanh(wind) * sin(clock * .61), 0., 0.);
    let beat = clock * (.95 + 1.27 * r.w);
    motion = abs(g.flyFlow.y * (.95 + 1.27 * r.w) * (.4 + .84 * r.y));
    p =
      leader + vec3f(
        sin(phase + beat),
        .52 * sin(13. * r.z + beat * 1.24),
        cos(beat * .93 + 13. * r.y),
      ) * (.4 + .84 * r.y);
    p += .11 * sin(phase + beat * vec3f(4.2, 5.1, 3.7));
    p.y = .15 + abs(p.y);
    let blink = cos(phase + 2. * PI * moteCome(g.flyFlow.w, MOTE_BLINKS) * (.85 + .31 * r.z));
    detail = select(.03 + .97 * pow(sat(.48 + .52 * blink), 4.), 1., g.flyFlow.w == 0.);
    size = vec2f(g.flyFlow.x * (.74 + .52 * r.w) * 5.);
    spin = .53 * sin(phase + beat);
  }
  if (family != 8u) {
    p += fanVelocity(p) * (.045 + .037 * r.y);
  }
  let world = warp(p);
  let eye = select(g.eye.xyz, scenePoint(g.eye.xyz), g.cinemaSurface.y > 0.);
  let d = distance(world, eye);
  if (family == 3u && g.cinemaSurface.y > 0.) {
    // A bright grain can be smaller than one pixel. Spread its light
    // over the pixel filter and preserve its projected area as it drifts.
    let scale = length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y));
    let height = select(g.screen.y, g.cinemaSurface.z, g.detail.z > 0.);
    let pixel = 2. * max(.0001, clip(world).w) / (max(1., height) * scale);
    let area = size.x * size.x;
    let filtered = area + 2.8 * pixel * pixel * sat(g.cinemaSurface.y);
    alpha *= area / filtered;
    size = vec2f(sqrt(filtered));
  }
  alpha *= smoothstep(.38, 1.46, d) * (1. - smoothstep(25., 62., d));
  if (alpha < .0001) {
    size = vec2f(0.);
  }
  var out = billboard(id, world, size, f32(family), alpha, spin);
  out.attrs.z = detail;
  // Puffs carry their half depth in the fraction of their family.
  if (family <= 1u || family >= 8u) {
    out.attrs.x += min(.4, .1 * min(size.x, size.y));
  }
  out.speed = motion;
  return out;
}

@fragment
fn moteFS(v: Particle) -> ZonePixel {
  let uv = v.uv;
  let r = dot(uv, uv);
  if (r >= 1. || v.attrs.y < .0001) {
    discard;
  }
  let family = u32(v.attrs.x + .5);
  let eye = select(g.eye.xyz, scenePoint(g.eye.xyz), g.cinemaSurface.y > 0.);
  let detail = v.attrs.z;
  var alpha = v.attrs.y;
  var color = vec3f(0.);
  if (family <= 1u || family == 8u || family == 9u) {
    let fog = family == 0u;
    let q = uv * 2.7 + v.world.xz * 1.32;
    let clock = detail * select(.72, .22, fog);
    let fold = vec2f(noise(q + clock), noise(q.yx - clock + 17.1)) - .5;
    let field = fbm(q * 1.86 + g.moteAir.y * fold + vec2f(.33, -1.) * clock);
    let feather = .25 * select(g.mistShape.z, 1.25, fog);
    let edge = smoothstep(-feather, feather, field - .42 - .37 * r);
    let tau = alpha * (1. - r) * (1. - r) * edge;
    let phase = pow(sat(dot(normalize(v.world - eye), g.sun.xyz)), 7.);
    let rim = g.fire.x * glowColor(g.fire.z) * exp(-.97 * distance(v.world, g.pit.xyz));
    // Where the falls are the lamp, mist is lit no better than the stone beside it.
    let shade = mix(1., min(1., g.ambient.x), sat(g.neon.z));
    color =
      (skyTint() * .51 + vec3f(.29, .34, .38)) * shade
        + lightColor() * (.032 + .125 * phase)
        + rim
        + neonAir(v.world);
    if (family == 9u) {
      let hue = select(g.cityGlow.x, g.cityGlow.y, v.world.x > -.72);
      let light = exp(-max(.0, v.world.y - 8.64 - g.cityBuild.w) * .85);
      color = .31 * color + .16 * cityColor(hue) * g.cityGlow.z * light + .023 * lightColor();
    }
    if (family == 8u) {
      let tint = pigment(g.jetTint.x * 2. * PI);
      color = (color + g.jetTint.z * (.27 + .66 * field)) * mix(vec3f(1.), tint, g.jetTint.y);
    }
    alpha = (1. - exp(-tau)) * airRoom(v.pos, 10. * (v.attrs.x - f32(family)) * sqrt(1. - r) * AIR_DEEP);
  } else if (family == 2u || family == 4u) {
    let fray = noise(uv * 5. + detail * 14.);
    let edge = abs(uv.x) + .28 * uv.y + .26 * sin(5. * uv.y + detail * 7.);
    alpha *= 1. - smoothstep(.42, .87, max(r, edge) + .23 * fray);
    let ash = g.ashFlow.w * (.24 + .76 * detail) * (.54 + .46 * fray);
    color = vec3f(.027) + ash * (skyTint() * .62 + lightColor() * .106);
    color += glowColor(g.fire.z) * g.fire.x * .89 * exp(-1.12 * distance(v.world, g.pit.xyz));
  } else if (family == 3u) {
    let tint = .55 + .45 * cos(2. * PI * (g.pollenFlow.w + vec3f(0., -.333, .333)));
    let phase = pow(sat(dot(normalize(v.world - eye), g.sun.xyz)), 6.);
    let glint = .61 + .39 * cos(g.eye.w * 1.31 + detail * 16.);
    color = tint * (.42 + g.pollenFlow.z * glint * (1.4 + phase * 2.));
    if (g.cinemaSurface.y > 0.) {
      let beam = columnWeight(v.world) * sprayLight(v.world);
      // Let grains fall almost out of sight between shafts. A compact
      // white-hot core sits inside the wider, tinted diffraction halo.
      let core = exp(-12. * r);
      let catchLight = beam * g.pollenFlow.z * (.35 + glint) * (.52 + phase);
      color =
        color * mix(1., .085, sat(g.cinemaSurface.y)) + solarColor()
          * mix(tint, vec3f(1.), core)
          * catchLight;
    }
    alpha *= .92 * exp(-6. * r) + .16 * (1. - r);
  } else if (family == 5u) {
    let core = exp(-9. * r);
    let kelvin = mix(820., 1.28 * g.fire.z, detail);
    color = gradeTarget(glowColor(kelvin) * g.emberLight.z * (1.4 + 6.1 * core), g.fireGrade);
    alpha *= (.24 + .76 * detail) * (.82 * core + .43 * (1. - r) * (1. - r));
  } else if (family == 7u) {
    let hue = g.foil.w + g.sparkle.x * (detail - .5);
    let tint = .56 + .44 * cos(2. * PI * (hue + vec3f(0., -.333, .333)));
    let cycle = 2. * PI * (detail + moteCome(g.foil.z, MOTE_TUMBLE) * (.41 + .86 * detail));
    let view = normalize(eye - v.world);
    let glitterNormal = normalize(vec3f(cos(cycle), sin(cycle * 1.36), sin(cycle)));
    let flash = pow(abs(dot(glitterNormal, normalize(view + g.sun.xyz))), 14.);
    let glow = pow(sat(.5 + .5 * sin(cycle + 9. * detail)), 16.);
    let energy = (.24 + flash * 4. + glow * .49) * g.sparkle.y;
    let shape = 1. - smoothstep(.042, .11, r);
    let spikes = exp(-abs(uv.x * uv.y) * 120.) * (1. - r) * g.glitter.x;
    alpha *= sat(shape + .45 * exp(-6. * r) + spikes * glow);
    color = tint * energy * (.41 + skyTint() * .51 + lightColor() * .45) + vec3f(flash + .18 * glow) * energy;
  } else {
    let pulse = detail * g.flyFlow.z;
    let body = 1. - smoothstep(.007, .031, dot(uv, uv * vec2f(1.55, .46)));
    let wing = vec2f(abs(uv.x) - .2, uv.y - .062 * sin(g.eye.w * 54. + v.world.x));
    let wings = .59 * exp(-dot(wing, wing * vec2f(42., 260.)));
    let halo = pulse * (.74 * exp(-4.7 * r) + .24 * (1. - r));
    color = vec3f(.036, .031, .019) + wings * .48 + vec3f(.66, 1., .072) * (halo + body * pulse * 3.);
    alpha *= body + wings + halo;
  }
  if (g.cinemaSurface.y > 0. && (family == 2u || family == 4u || family == 7u)) {
    color += solarColor() * .41 * columnWeight(v.world) * sprayLight(v.world);
  }
  let mist = family == 1u || family == 8u;
  let zone = select(select(Z_PROPS, Z_SKY, family == 0u || family == 9u), Z_SPRAY, mist);
  return gradeSample(vec4f(color, sat(alpha)), zone, v.world.y, select(0., 1., mist), v.speed, v.pos.xy);
}
