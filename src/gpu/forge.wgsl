// Optional water forge module. The tap and the flume are separate, closed
// moving sheets. Write their actual depth before the scenery is refracted.
// Spray, embers and scale use the depth-tested heat pass in both views.
fn furnaceVector(p: vec3f) -> vec3f {
  let bearing = g.forgeFrame.zw;
  let xz = p.xz * bearing.y + vec2f(p.z, -p.x) * bearing.x;
  return vec3f(xz.x, p.y, xz.y);
}

fn furnaceWorld(p: vec3f) -> vec3f {
  return g.forgeBase.xyz + g.forgeBase.w * furnaceVector(p);
}

fn flumeWorld(p: vec3f) -> vec3f {
  let xz = p.xz * cos(g.isleTurn.x) + vec2f(p.z, -p.x) * sin(g.isleTurn.x);
  return g.wheelHub.xyz + g.wheelHub.w * vec3f(xz.x, p.y, xz.y);
}

fn forgeCorner(id: u32) -> vec2f {
  return
    array<vec2f, 6>(
      vec2f(0., 0.),
      vec2f(1., 0.),
      vec2f(1., 1.),
      vec2f(0., 0.),
      vec2f(1., 1.),
      vec2f(0., 1.),
    )[id % 6u];
}

struct PourVertex {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) flow: vec3f,
}

@vertex
fn forgePourVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> PourVertex {
  let cell = id / 6u;
  let uv = (forgeCorner(id) + vec2f(f32(cell % 16u), f32(cell / 16u))) / vec2f(16., 36.);
  let angle = uv.x * 2. * PI;
  let across = sin(angle);
  let outside = cos(angle);
  let run = sat(uv.y * 1.5);
  let t = max(0., 3. * uv.y - 2.);
  var world = vec3f(0.);
  if (i == 0u) {
    // Molten iron slows in the refractory channel, then contracts under
    // gravity as it leaves the lip and falls into the casting ladle.
    let rate = g.forgeHeat.z;
    let r = .091 * sqrt(rate) * mix(1., .55, t) * (1. + .044 * sin(47. * uv.y - 22. * weightTime() + across));
    let z = 1.277 + .671 * run + .218 * t;
    let section = vec2f(-outside * .038, sat(t * 6.) * outside * r);
    let y = 1.481 - .011 * run - .371 * t * t;
    world = furnaceWorld(vec3f(r * across, y + section.x, z + section.y));
  } else {
    // Broad box section in the trough. Past the headgate the underside
    // peels away on a parabola and lands inside the rotating buckets.
    let rate = g.forgeFeed.x;
    let reach = .68 + .152 * rate;
    let x = 2.31 - 2.528 * run - reach * t;
    let spread = .349 * sat(4. * rate) * across * (1. + .09 * t);
    let phase = 11. * x + 18. * weightTime();
    let wave = .016 * sin(phase + 7. * spread) + .011 * sin(.38 * phase + 19. * spread);
    // End inside the drum wall (r=1.331..1.387) at every aperture.
    // Even the unscooped part of the jet has a solid place to land.
    let level = 2.423 + .075 * rate;
    let end = .218 + reach;
    let drop = level - sqrt(1.36 * 1.36 - end * end);
    let y = level - drop * t * t;
    let squeeze = 1. - .94 * smoothstep(.83, 1., t);
    let h = .083 * rate * (1. - .51 * t) * outside * squeeze;
    let slope = atan(2. * drop * t / reach);
    world =
      flumeWorld(vec3f(x - h * sin(slope), y + h * cos(slope) + wave * squeeze * sat(4. * rate), spread));
  }
  let p = warp(world);
  return PourVertex(clip(p), p, vec3f(across, uv.y, f32(i)));
}

@fragment
fn forgePourFS(v: PourVertex) -> ZonePixel {
  let p = v.world;
  let uv = v.flow.xy;
  let n = normalize(cross(dpdx(p), dpdy(p)));
  let eye = scenePoint(g.eye.xyz);
  let view = normalize(eye - p);
  let x = uv.y - weightTime() * .811;
  let f = fbm(vec2f(uv.x * 4.1, x * 8.3));
  if (v.flow.z < .5) {
    let core = max(.02, 1. - uv.x * uv.x);
    let iron = mix(vec3f(5.14, .425, .018), vec3f(18.2, 5.6, .91), sat(core * .76 + f * .69 - .23));
    return gradeSample(vec4f(atmospheric(p, iron * g.forgeHeat.x), 1.), Z_PROPS, p.y, 0., 0., v.pos.xy);
  }
  let thread = fbm(vec2f(uv.x * 17., 8. * x + f * 4.3));
  let air = smoothstep(.57, .88, thread + .31 * f + .23 * smoothstep(.67, .95, uv.y));
  let sheen = pow(sat(1. - abs(dot(n, view))), 3.);
  let tint = skyTint() * (.19 + .16 * thread) + finishTint() * .27;
  let scatter = mix(tint, vec3f(.61, 1.19, 1.46), sat(.77 * air + .32 * sheen));
  let wave = normalize(n * sign(dot(n, view)) + vec3f(f - .5, .37 - thread, thread - .47) * .24);
  let light = rig(p, wave, view, scatter, .22);
  return
    gradeSample(
      vec4f(atmospheric(p, waterPaint(scatter + .38 * light)), .76),
      Z_SHEET,
      p.y,
      1.,
      0.,
      v.pos.xy,
    );
}

struct ForgeSpark {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) rgb: vec3f,
  @location(2) alpha: f32,
  @location(3) height: f32,
}

@vertex
fn forgeSparkVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> ForgeSpark {
  let group = i / 512u;
  let j = f32(i % 512u);
  let strike = g.forgeGear.w;
  let k = 13.87 * j + 51.87 * f32(group) + select(0., strike * 72.719, group == 0u);
  let r = vec4f(hash(k + 4.1), hash(k + 7.41), hash(k + 1.7), hash(k + 13.3));
  let t = g.eye.w;
  let time = g.forgeGear.z;
  let gravity = g.physics.x;
  let theta = 2. * PI * r.x;
  var p = vec3f(0.);
  var v = vec3f(0.);
  var radius = .008;
  var trail = .014;
  var alpha = 1.;
  var rgb = vec3f(0.);
  if (group == 0u) {
    // Hot scale jets from both sides of the die. The visible tail is
    // the latest fraction of a real ballistic trajectory, projected
    // independently for the main camera and the mirror.
    let age = max(.0, time - .079 * r.w * r.w);
    let size = g.forgeDie.w;
    let speed = (1.08 + 3.41 * r.z) * g.forgeFeed.z * sqrt(size);
    let aim = vec2f(cos(theta), sin(theta));
    let eject = vec3f(aim.x, -.29 + 1.54 * r.y, aim.y) * speed;
    let lip = vec3f(aim.x, -.039, aim.y * .94) * size * .291;
    let drag = (1. - exp(-1.18 * age)) / 1.18;
    p = g.forgeDie.xyz + lip + eject * drag;
    p.y -= .5 * gravity * age * age;
    v = eject * (1. - 1.18 * drag) - vec3f(0., gravity * age, 0.);
    let cooling = age / (.42 + .48 * r.w);
    alpha = smoothstep(0., .026, age) * (1. - smoothstep(.31, 1., cooling)) * smoothstep(.0, .12, p.y);
    radius = size * (.003 + .008 * r.w);
    trail = .011 + .023 * r.z;
    rgb = g.forgeHeat.x * mix(vec3f(29., 7.2, .42), vec3f(2., .075, .003), sat(cooling * 1.54));
  } else if (group == 1u) {
    // A slower, continuous shower rises with the draft at the grate.
    let life = .48 + 1.01 * r.w;
    let age = fract(t / life + r.z);
    let sway = t * 3.8 + j;
    let lift = (.76 + 1.41 * r.y) * g.forgeHeat.y;
    let outward = .38 + .731 * r.w;
    let x = (r.x - .5) * 1.54 + .33 * age * sin(sway);
    let y = 1.65 + age * lift;
    let z = 1.196 + age * outward;
    p = furnaceWorld(vec3f(x, y, z));
    let drift = .33 * (sin(sway) + 3.8 * life * age * cos(sway));
    v = furnaceVector(vec3f(drift, lift, outward)) * (g.forgeBase.w / life);
    radius = g.forgeBase.w * (.006 + .017 * r.z);
    alpha = sin(PI * age) * sat(g.forgeHeat.y * 2.);
    rgb = g.forgeHeat.x * mix(vec3f(19., 4.7, .61), vec3f(4.7, .12, .01), age);
  } else if (group == 2u) {
    // Droplets thrown from the open buckets behind the falling sheet.
    let size = g.wheelHub.w;
    let age = fract(r.z + weightTime() / (.32 + .51 * r.w));
    let dt = age * (.32 + .51 * r.w);
    let release = .49 + .49 * r.x;
    let d = vec2f(-sin(release), cos(release));
    let lip = vec3f(d * 1.77, .81 * (r.y - .5));
    let tangent = vec3f(-d.y, d.x, (r.y - .5) * 1.57);
    let eject = size * (.71 + 1.28 * r.w) * tangent;
    p = flumeWorld(lip + dt * eject / max(.01, size));
    p.y -= .5 * 9.81 * dt * dt;
    v =
      weightPace() * vec3f(
        eject.x * cos(g.isleTurn.x) + eject.z * sin(g.isleTurn.x),
        eject.y - 9.81 * dt,
        eject.z * cos(g.isleTurn.x) - eject.x * sin(g.isleTurn.x),
      );
    alpha = .77 * sat(5. * g.forgeFeed.x) * sin(PI * age) * smoothstep(.0, .14, p.y);
    radius = size * (.007 + .017 * r.z);
    trail = .009 + .019 * r.x;
    rgb = vec3f(.55, 1.14, 1.51) * (.62 + 1.28 * r.w);
  } else {
    // Fine spray scatters where the molten stream enters the mould.
    let age = fract(weightTime() * 2.1 + r.z);
    let dt = .46 * age;
    let size = g.forgeBase.w;
    let eject = sqrt(size) * furnaceVector(vec3f(1.65 * cos(theta), .327 + 1.91 * r.y, 1.62 * sin(theta)));
    p = furnaceWorld(vec3f(0., 1.136, 2.169)) + dt * eject;
    p.y -= .5 * 9.81 * dt * dt;
    v = weightPace() * (eject - vec3f(0., 9.81 * dt, 0.));
    radius = (.006 + .013 * r.y) * g.forgeBase.w;
    alpha = sat(g.forgeHeat.z * 4.) * sin(PI * age) * smoothstep(1.1, 1.19, p.y / size);
    rgb = g.forgeHeat.x * vec3f(19., 2.31, .24);
  }
  let uv = forgeCorner(id) * 2. - 1.;
  let front = clip(warp(p));
  let back = clip(warp(p - v * trail));
  let aspect = vec2f(g.screen.x / g.screen.y, 1.);
  let delta = (front.xy - back.xy * (front.w / max(.01, back.w))) * aspect;
  let speed = length(delta);
  let direction = select(vec2f(1., 0.), delta / max(.00001, speed), speed > .00001);
  let perp = vec2f(direction.y, -direction.x);
  let real = radius * length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y));
  let width = max(real, 1.51 * front.w * g.sampling.x / g.screen.y);
  let shift = perp * width * uv.x + direction * ((uv.y - 1.) * .5 * speed + width * uv.y);
  let pos = vec4f(front.xy + shift / aspect, front.zw);
  return ForgeSpark(pos, uv, rgb, alpha * real / width, p.y);
}

@fragment
fn forgeSparkFS(v: ForgeSpark) -> ZonePixel {
  let falloff = sat(1. - dot(v.uv, v.uv));
  let coverage = falloff * (.57 + .43 * v.uv.y) * v.alpha;
  return zonePixel(vec4f(gradeLayer(v.rgb, Z_PROPS, v.height, 0., 0., v.pos.xy) * coverage, 0.), Z_PROPS);
}
