// The exposed zinc edge between the upper monitor and the arched gallery.
// stationHalls holds the inset window crown, .26 m below the cornice.
fn shiftDeck() -> vec3f {
  return vec3f(g.stationSite.x, g.stationHalls[0].z + .48, g.stationHalls[0].w - .8);
}

struct Crossing {
  x: f32,
  z: f32,
  phase: f32,
  speed: f32,
  direction: f32,
}

fn crossing(id: f32) -> Crossing {
  let seed = hash(34.7 * g.roofShift.w + 1.);
  let speed = 1.13 + .136 * seed + .019 * id;
  let t = g.roofShift.z - id * (1.55 + .27 * seed);
  let direction = select(1., -1., fract(g.roofShift.w * .5) > .25);
  let travel = speed * t;
  let phase = fract(travel / ((1.282 - .062 * id) * (1. - .04 * id)) + .57 * id);
  // Shift weight over the loaded leg, without moving its boot.
  let z = (id - .5) * .139 + .029 * sin(2. * PI * phase);
  return Crossing(travel - 5.52, z, phase, speed, direction);
}

fn shiftTurn(a: f32) -> mat2x2f {
  let c = cos(a);
  let s = sin(a);
  return mat2x2f(c, s, -s, c);
}

fn joint(d: vec2f) -> mat2x2f {
  let axis = normalize(d);
  return mat2x2f(-axis.y, axis.x, -axis.x, -axis.y);
}

struct Step {
  ankle: vec2f,
  pitch: f32,
}

fn bootStep(u: f32, stride: f32) -> Step {
  // The horizontal velocity cancels walking speed for the stance phase.
  // During double support the heel and toe are the two rotation centres.
  let swing = sat((u - .594) / .406);
  let dx = stride * (.297 - u + smoothstep(0., 1., swing));
  let pitch =
    .164 * (1. - smoothstep(0., .096, u))
      - .576 * smoothstep(.452, .594, u)
      + .74 * smoothstep(.133, .933, swing);
  let pivot = vec2f(select(.195, -.093, pitch > 0.), -.105);
  let lift = sin(PI * swing);
  let p = vec2f(dx, .105 + lift * lift * (.121 - .051 * swing));
  return Step(p + pivot - shiftTurn(pitch) * pivot, pitch);
}

struct ShiftPoint {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) bindPos: vec3f,
  @location(3) @interpolate(flat) info: vec4f,
}

@vertex
fn shiftVS(v: Geometry, @builtin(instance_index) instance: u32) -> ShiftPoint {
  let id = f32(instance);
  let part = i32(abs(v.kind.y));
  var n = v.n;
  var p = v.p;
  var speed = 0.;
  var span = 0.;
  if (part > 0) {
    let walk = crossing(id);
    if (abs(walk.x) > 5.53) {
      return ShiftPoint(vec4f(0., 0., -1., 1.), vec3f(0.), n, p, vec4f(0.));
    }
    speed = walk.speed;
    span = walk.x;
    let side = sign(v.kind.y);
    let u = fract(walk.phase + select(0., .5, side < 0.));
    let a = 2. * PI * u;
    let cycle = 2. * PI * walk.phase;
    let step = bootStep(u, 1.282 - .062 * id);
    let hip = vec2f(.024 * cos(a), .929 - .022 * cos(cycle * 2. - .24));
    let torso = vec2f(0., hip.y);
    let lean = -.077 + .012 * cos(cycle * 2.);
    var center = torso;
    var turn = shiftTurn(lean);
    var lateral = 0.;
    if (part == 1) {
      // Counter-rotate the shoulder line against the advancing hip.
      let shoulders = shiftTurn(.156 * cos(a - .16));
      let seam = shoulders * p.xz;
      let outward = shoulders * n.xz;
      p = vec3f(seam.x, p.y, seam.y);
      n = vec3f(outward.x, n.y, outward.y);
    } else if (part == 2) {
      center += turn * vec2f(.031, .496);
      // A brief glance over the rail as the worker reaches midspan.
      let head =
        shiftTurn(
          .035
            + .016 * sin(cycle * 2.)
            + .47 * walk.direction * (1. - smoothstep(.28, 1.76, abs(walk.x - .43 - .94 * id))),
        );
      let gaze = head * p.xz;
      let normal = head * n.xz;
      p = vec3f(gaze.x, p.y, gaze.y);
      n = vec3f(normal.x, n.y, normal.y);
      turn = shiftTurn(-.083 + .045 * sin(.8 * walk.x + id) - .048 * id);
    } else if (part >= 3 && part <= 5) {
      // Two-link inverse kinematics. Solve the knee from fixed thigh and
      // shin lengths. The ankle remains attached to the planted sole.
      let reach = step.ankle - hip;
      let d = length(reach);
      let near = (.44 * .44 - .427 * .427 + d * d) / (2. * d);
      let bend = sqrt(max(0., .44 * .44 - near * near));
      let knee = hip + (reach * near + vec2f(-reach.y, reach.x) * bend) / d;
      center = hip;
      turn = joint(knee - hip);
      if (part == 4) {
        center = knee;
        turn = joint(step.ankle - knee);
      } else if (part == 5) {
        center = step.ankle;
        turn = shiftTurn(step.pitch);
      }
      lateral = .099 * side - .029 * sin(cycle) / (1. - .04 * id);
    } else if (part > 5) {
      // Arms swing opposite the advancing thigh. The forearm trails
      // the shoulder and retains flex through the rear of the stroke.
      let arm = -.133 - (.337 - .054 * id) * cos(a - .16 - .091 * id);
      center += vec2f(.034 - .039 * cos(a), .442 - .012 * cos(a));
      turn = shiftTurn(arm);
      lateral = .209 * side;
      if (part == 7) {
        center += turn * vec2f(0., -.294);
        turn = shiftTurn(arm + .407 - .132 * cos(a - .45) + .036 * sin(2. * a) + .064 * id);
        lateral = .231 * side;
      }
    }
    let xy = center + turn * p.xy;
    let scaled = 1. - .04 * id;
    let signX = walk.direction;
    p = vec3f(signX * (walk.x + xy.x * scaled), xy.y * scaled, signX * (walk.z + (p.z + lateral) * scaled));
    let rotated = turn * n.xy;
    n = vec3f(signX * rotated.x, rotated.y, signX * n.z);
  }
  let point = warp(shiftDeck() + p);
  return ShiftPoint(clip(point), point, n, v.p, vec4f(v.kind.x, id, speed, span));
}

// Restrict the moving contact and soft directional shadow to this landing.
// This does not invalidate the much larger static bank shadow map.
fn roofContact(point: vec3f) -> f32 {
  let p = point - shiftDeck();
  if (abs(p.y) > .004 || abs(p.z) > .98 || abs(p.x) > 6.2 || g.roofShift.z > 13.) {
    return 1.;
  }
  var shade = 1.;
  for (var i = 0.; i < min(2., g.roofShift.x); i += 1.) {
    let walk = crossing(i);
    if (abs(walk.x) > 5.53) {
      continue;
    }
    let delta = (p.xz * walk.direction - vec2f(walk.x, walk.z)) / (1. - .04 * i);
    if (abs(delta.x) > 3.2) {
      continue;
    }
    var occlusion = .23 * exp(-dot(delta, delta) * 6.);
    for (var side = 0.; side < 2.; side += 1.) {
      let boot = bootStep(fract(walk.phase + .5 * side), 1.282 - .062 * i);
      let q =
        (delta - vec2f(
          boot.ankle.x + .044,
          .099 - .198 * side - .029 * sin(walk.phase * 2. * PI) / (1. - .04 * i),
        )) * vec2f(6., 10.);
      occlusion += .72 * exp(-dot(q, q) - 8. * max(0., boot.ankle.y - .105));
    }
    let light = -walk.direction * g.sun.xz / max(.38, g.sun.y);
    let t = clamp(dot(delta, light) / max(.001, dot(light, light)), .0, 1.56);
    let dist = delta - light * t;
    let silhouette = exp(-dot(dist, dist) / (.029 + .025 * t));
    let cover = .49 * g.detail.w * sat(g.droplet.w) * silhouette;
    shade *= 1. - min(.91, occlusion + cover);
  }
  return shade;
}

@fragment
fn shiftFS(v: ShiftPoint) -> ZonePixel {
  let p = v.world;
  let eye = scenePoint(g.eye.xyz);
  let view = normalize(eye - p);
  let n = normalize(v.normal);
  let id = u32(v.info.x);
  let pair = v.info.y;
  let fabric =
    array<vec3f, 13>(
      vec3f(.037, .062, .084),
      vec3f(.88, .183, .024),
      vec3f(.78, .83, .72),
      vec3f(.043, .029, .018),
      vec3f(.309, .142, .077),
      vec3f(.94, .635, .089),
      vec3f(.014, .019, .024),
      vec3f(.018, .041, .048),
      vec3f(.048, .085, .091),
      vec3f(.224, .233, .226),
      vec3f(.71, .61, .463),
      vec3f(.217, .081, .039),
      vec3f(.114, .122, .117),
    );
  var base = fabric[id];
  let local = v.bindPos;
  let grain = noise(local.xy * vec2f(76., 135.) + local.z * 73.);
  if (id < 2u) {
    if (id == 1u) {
      base = mix(base, vec3f(.84, .532, .059), pair);
    }
    base *= .86 + .18 * grain + .088 * sin(97. * local.y + 31. * local.z + 4. * grain);
  }
  if (id == 5u) {
    base = mix(base, vec3f(.84, .846, .795), pair);
  }
  let rough = select(select(.76, .43, id > 4u), .19, id == 7u);
  let sky = skyTint() * (.28 + .17 * n.y) * g.ambient.x + vec3f(.067, .081, .095);
  let l = shadow(p + n * .012);
  let sun = lightColor() * l;
  let ndl = sat(dot(n, g.sun.xyz));
  let fresnel = pow(1. - sat(dot(n, view)), 3.);
  var c = base * (sky + sun * (.29 * ndl)) + sun * ggx(n, view, rough, .037) * .36;
  let bay = stationBay(p);
  c += stationSpill(bay, n, base);
  c += rig(p, n, view, base, rough);
  if (v.info.z > 0.) {
    let wall = bayPower(bay.id) * g.stationLight.w;
    c += base * (.109 + wall * (.16 + .33 * sat(-n.z)));
    c += (vec3f(.064, .088, .119) + .159 * wall) * fresnel;
    if (id == 2u) {
      c += base * (.31 + .43 * l * ndl + .32 * wall);
    }
    if (id == 4u) {
      c *= .87 - .34 * smoothstep(.057, .19, local.y);
    }
    if (id == 5u) {
      c += base * .083;
    }
    if (id == 7u) {
      c += .51 * environment(reflect(-view, n), .21);
    }
    c *= .39 + .61 * smoothstep(0., .251, p.y - shiftDeck().y);
    c *= 1. - .976 * smoothstep(4.65, 5.49, abs(v.info.w));
  } else if (id == 10u) {
    c += stationColor(g.stationYard.y) * g.stationYard.x * .91;
  }
  return gradeSample(vec4f(atmospheric(p, c), 116.), Z_PROPS, p.y, 0., v.info.z, v.pos.xy);
}

// A conductor is often less than a pixel across. Keep a narrow fringe
// around each edge for coverage against the sky and the distant ridge.
struct ConductorPoint {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) side: vec3f,
  @location(2) size: vec2f,
}

@vertex
fn conductorVS(v: Geometry) -> ConductorPoint {
  let p = warp(v.p);
  let view = normalize(scenePoint(g.eye.xyz) - p);
  let axis = cross(view, v.n);
  let side = axis / max(length(axis), .00001);
  let pixel = max(.0001, stationPixel(scenePoint(p)));
  let distance = v.kind.y * (v.kind.x + 1.4 * pixel);
  return ConductorPoint(clip(p + side * distance), p, side, vec2f(distance, v.kind.x));
}

@fragment
fn conductorFS(v: ConductorPoint) -> ZonePixel {
  let p = v.world;
  let d = v.size.x;
  let pixel = max(.0001, length(vec2f(dpdx(d), dpdy(d))) * g.sampling.x);
  let coverage = stationWire(d, 2. * v.size.y, pixel * 1.12);
  let view = normalize(scenePoint(g.eye.xyz) - p);
  let edge = clamp(d / max(v.size.y, pixel), -.96, .96);
  let n = normalize(v.side * edge + view * sqrt(1. - edge * edge));
  let steel = vec3f(.052, .075, .086);
  let sun = lightColor() * shadow(p);
  let light = skyTint() * g.ambient.x * (.2 + .16 * n.y) + sun * .31 * sat(dot(n, g.sun.xyz));
  let c = steel * light + sun * .21 * ggx(n, view, .56, .044) + rig(p, n, view, steel, .56);
  let color = atmospheric(p, gradeTarget(c, g.stoneGrade));
  return gradeSample(vec4f(color, coverage), Z_STONE, p.y, 0., 0., v.pos.xy);
}
