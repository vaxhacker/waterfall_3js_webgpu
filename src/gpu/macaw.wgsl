// Macaws. The flock's path, a jointed wing and feathers with two faces. The
// mesh in macaw.ts stores each vane flat, this file hangs it on the bones.
struct Bird {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) local: vec3f,
  @location(3) feather: vec3f, // along the shaft, leading to trailing edge, place on the wing
  @location(4) @interpolate(flat) pigment: vec3f, // ink, layer, seed
  @location(5) @interpolate(flat) flight: f32,
}

struct BirdPoint {
  p: vec3f,
  n: vec3f,
}

// One wingbeat, in radians. The arm leads and the hand trails behind it.
struct BirdBeat {
  arm: f32,
  hand: f32, // elevation of the forearm and of the primaries
  bend: f32, // curve of the primaries under load
  fold: f32, // flexion of elbow and wrist
  sweep: f32, // forward on the way down, back on the way up
  pitch: f32, // twist, leading edge down on the power stroke
  open: f32, // primaries turning like slats on the way up
}

fn birdTurn(angle: f32) -> mat2x2f {
  let c = cos(angle);
  let s = sin(angle);
  return mat2x2f(c, s, -s, c);
}

fn birdAim(angle: f32) -> vec2f {
  return vec2f(cos(angle), sin(angle));
}

fn birdBeat(phase: f32, effort: f32) -> BirdBeat {
  // Phase 0 is halfway up, PI halfway down. The wing folds on the way up
  // and is back at full reach before the next power stroke.
  let rise = pow(.5 + .5 * cos(phase + .14), 2.);
  let press = pow(.5 - .5 * cos(phase), 1.4);
  let arm = .12 + effort * (.8 * sin(phase) - .03);
  return
    BirdBeat(
      arm,
      arm - .13 * (1. - effort) + effort * (.1 * press - .66 * rise),
      .05 + effort * (.42 * press - .34 * rise),
      mix(.18, .04 + .58 * rise, effort),
      .02 - .15 * effort * sin(phase - .35),
      effort * cos(phase),
      effort * rise,
    );
}

const wingRoot = vec3f(.137, .038, .052);
const wingBones = vec3f(.108, .137, .121); // humerus, forearm, hand

fn birdWing(q: vec3f, m: vec3f, station: f32, layer: u32, beat: BirdBeat) -> BirdPoint {
  // Joints in the plane of the wing: outward and forward of the shoulder.
  let bend = vec3f(-.36, .5, .03) + beat.fold * vec3f(-.75, .55, -1.1) + beat.sweep;
  let c = wingBones * cos(bend);
  let s = wingBones * sin(bend);
  let elbow = vec2f(c.x, s.x);
  let wrist = elbow + vec2f(c.y, s.y);
  let finger = wrist + vec2f(c.z, s.z);
  let r = sat(2. * station);
  let t = sat(2. * station - 1.);
  var at: vec2f;
  var shaft = vec2f(1., 0.);
  var web = vec2f(0., -1.);
  var h = q.y;
  var n = m;
  if (layer == 4u) {
    // Skin stretched from inside the shoulder to the wrist and fingertip.
    let front = mix(mix(vec2f(-.03, .045), wrist + vec2f(.006, .036), r), finger + vec2f(.004, .01), t);
    let bow = elbow - vec2f(0., .05);
    let rear =
      mix(
        mix(mix(vec2f(-.03, -.11), bow, r), mix(bow, wrist - vec2f(.006, .046), r), r),
        finger - vec2f(.002, .016),
        t,
      );
    at = mix(front, rear, q.x);
  } else {
    // The fan runs from the outermost primary, in line with the hand, to
    // the last secondary, in line with the body. Folding closes it.
    let inner = 1.15 + .25 * beat.fold - beat.sweep;
    let hand = t > 0.;
    let root =
      select(mix(mix(vec2f(0., -.046), elbow, r), mix(elbow, wrist, r), r), mix(wrist, finger, t), hand);
    let turn = select(mix(1.66, inner, r * r), mix(inner, .06 - bend.z, t * (1.08 - .08 * t)), hand);
    shaft = vec2f(cos(turn), -sin(turn));
    web = vec2f(shaft.y, -shaft.x);
    let slat = .5 * beat.open * t;
    let k = birdAim(slat);
    h -= q.z * k.y;
    at = root + shaft * q.x + web * q.z * k.x;
    n = vec3f(m.x, m.y * k.x - m.z * k.y, m.y * k.y + m.z * k.x);
  }
  let plane = shaft * n.x + web * n.z;
  let reach = max(0., at.x);
  let twist = birdTurn(.07 + beat.pitch * (.05 + .27 * smoothstep(.1, .6, reach)));
  let chord = twist * vec2f(at.y, h);
  let lie = twist * vec2f(plane.y, n.y);
  // Curve the plane up along its reach: out of the back, straight along the
  // arm, over the wrist, then the primaries bending under their own load.
  let near = max(.07, wrist.x - .045);
  let d = clamp(vec4f(reach) - vec4f(0., .07, near, near + .09), vec4f(0.), vec4f(.07, near - .07, .09, 1.));
  let hinge = (beat.hand - beat.arm) * d.z / .09;
  let curl = beat.bend * d.w / .42;
  let along =
    vec2f(min(0., at.x), 0.)
      + d.x * birdAim(beat.arm * d.x / .14)
      + d.y * birdAim(beat.arm)
      + d.z * birdAim(beat.arm + .5 * hinge)
      + d.w * birdAim(beat.hand + .5 * curl);
  let k = birdAim(beat.arm * d.x / .07 + hinge + curl);
  return
    BirdPoint(
      wingRoot + vec3f(chord.x, along.y + k.x * chord.y, along.x - k.y * chord.y),
      vec3f(lie.x, plane.x * k.y + lie.y * k.x, plane.x * k.x - lie.y * k.y),
    );
}

// The tail streams from the rump. It answers the wingbeat late and the tip
// last, and fans out a little in a glide or a turn.
fn birdTail(q: vec3f, m: vec3f, station: f32, phase: f32, effort: f32, fan: f32) -> BirdPoint {
  let rank = abs(2. * station - 1.);
  let yaw = birdAim(rank * (.075 + fan));
  let shaft = vec2f(-yaw.x, yaw.y);
  let web = vec2f(-yaw.y, -yaw.x);
  let at = vec2f(-.135, .004 + .02 * rank) + shaft * q.x + web * q.z;
  let plane = shaft * m.x + web * m.z;
  let run = max(0., -.135 - at.x);
  let pitch = -.03 + .055 * effort * sin(phase - 1.1);
  let curl = (-.1 + .24 * effort * sin(phase - 2.1)) * run / .6;
  let mid = birdAim(pitch + .5 * curl);
  let end = birdAim(pitch + curl);
  return
    BirdPoint(
      vec3f(max(at.x, -.135) - run * mid.x + q.y * end.y, -.012 + run * mid.y + q.y * end.x, at.y),
      vec3f(plane.x * end.x + m.y * end.y, m.y * end.x - plane.x * end.y, plane.y),
    );
}

// Effort is the strength of the stroke, 0 in a glide.
fn birdPose(v: Geometry, phase: f32, effort: f32, bank: f32, pitch: f32, heave: f32) -> BirdPoint {
  let code = u32(abs(v.kind.y));
  let layer = code >> 16u;
  let side = select(-1., 1., v.kind.y >= 0.);
  let station = f32(u32(v.kind.x) >> 3u) / 1023.;
  // The outer wing of a turn takes the longer stroke.
  let beat = birdBeat(phase, effort * (1. - .35 * side * bank));
  var pose = BirdPoint(v.p, v.n);
  var roll = bank;
  if (layer > 0u && layer < 6u) {
    if (layer == 5u) {
      pose = birdTail(v.p, v.n, station, phase, effort, .09 * (1. - min(1., effort)) + .2 * abs(bank));
    } else {
      pose = birdWing(v.p, v.n, station, layer, beat);
    }
    pose.p.z *= side;
    pose.n.z *= side;
    // The tail steers: it swings towards the inside of the turn.
    pose.p.z += bank * .2 * smoothstep(.13, .73, -pose.p.x);
  } else {
    // The head stays nearly level and still while the body works.
    let head = smoothstep(.16, .3, v.p.x);
    roll *= 1. - head * .79;
    let trim = birdTurn(-head * pitch * .68);
    pose.p = vec3f(trim * (v.p.xy - vec2f(.16, .02)) + vec2f(.16, .02), v.p.z);
    pose.p.y -= head * heave * .6;
    pose.n = vec3f(trim * v.n.xy, v.n.z);
    if (layer == 6u && station > .5) {
      // Scapulars bridge the back and the lifting arm.
      let lift = birdTurn(-side * beat.arm * .55 * f32((code >> 8u) & 255u) / 255.);
      let hinge = vec2f(.048, side * .03);
      pose =
        BirdPoint(vec3f(pose.p.x, lift * (pose.p.yz - hinge) + hinge), vec3f(pose.n.x, lift * pose.n.yz));
    }
  }
  let turn = birdTurn(roll);
  return BirdPoint(vec3f(pose.p.x, turn * pose.p.yz), vec3f(pose.n.x, turn * pose.n.yz));
}

@vertex
fn birdVS(v: Geometry, @builtin(instance_index) instance: u32) -> Bird {
  let id = f32(instance);
  let t = g.eye.w;
  let seed = hash(id * 17.42 + 1.);
  let size = 1.08 * g.birds.z * (.96 + .1 * hash(id + 27.));
  let spread = g.birds.y;
  let span = 24. + g.flock.x * g.birds.x;
  let x = fract((t * 4. * g.flock.y + 9.2 - id * 1.27 * g.birds.x) / span) * span - 11.;
  // Consecutive birds take different depth lanes. Follow the analytic
  // tangent rather than yawing the mesh independently of its direction.
  let arc = .31 * x + 1.57 * id;
  let climb = .38 * x + 2.24 * id;
  let lane = fract(.618034 * id + .18) - .5;
  let spreadZ = min(2.3, spread);
  let z = 3.74 + lane * 3.34 * spreadZ + .94 * sin(arc);
  let y = g.flock.z + (.51 * sin(climb) + (seed - .5) * 1.85) * spread;
  // Each bird rests its wings in turn, mostly on the way down, and beats
  // harder on the way up.
  let rise = cos(climb) * min(1., spread);
  let glide = smoothstep(.5, .9, sin(.93 * t + seed * 23.) - .36 * rise);
  let effort =
    smoothstep(0., .26, g.flock.w)
      * (1. - .97 * glide)
      * (.93 + .13 * rise + .16 * (hash(id * 3.71 + 5.) - .5));
  let phase = 2. * PI * t * g.flock.w * (2.61 + .71 * seed) + id * 6.87;
  // Lift comes with the power stroke, so the body is lowest halfway down.
  let heave = .036 * cos(phase + .2) * effort;
  let low = .12 + size * .6;
  let origin = vec3f(x, max(low, y + heave * size), z);
  let pitch = .194 * spread * cos(climb) + .036 * effort * sin(phase - .5);
  let forward = normalize(vec3f(1., pitch, .2914 * cos(arc)));
  let flank = normalize(cross(forward, vec3f(0., 1., 0.)));
  let frame = mat3x3f(forward, cross(flank, forward), flank);
  let bank = -.36 * sin(arc) * min(1., g.flock.y);
  let pose = birdPose(v, phase, effort, bank, pitch, heave);
  let point = warp(origin + frame * pose.p * size);
  // Follow the flock trajectory through a wrap, excluding wing flutter.
  let flight =
    abs(4. * g.flock.y) * length(
      vec3f(1., select(0., .1938 * spread * cos(climb), y + heave * size > low), .2914 * cos(arc)),
    );
  let ink = u32(v.kind.x);
  let code = u32(abs(v.kind.y));
  let feather = vec3f(vec2f(f32((code >> 8u) & 255u), f32(code & 255u)) / 255., f32(ink >> 3u) / 1023.);
  return
    Bird(
      clip(point),
      point,
      frame * pose.n,
      v.p,
      feather,
      vec3f(f32(ink & 7u), f32(code >> 16u), seed),
      flight,
    );
}

// Colours painted on the skin: the bare white cheek with its rows of tiny red
// feathers, the eye, the orange nape, and the pale blue rump and vent.
fn birdSkin(p: vec3f, pixel: f32, fine: bool) -> vec3f {
  let nape = exp(-pow((p.x - .24) / .06, 2.)) * (.3 + .7 * smoothstep(-.05, .05, p.y));
  var c = mix(vec3f(.72, .024, .012), vec3f(.9, .13, .011), .5 * nape);
  let rump = smoothstep(.05, .1, -p.x) * smoothstep(-.035, .012, p.y);
  c = mix(c, vec3f(.045, .21, .56), max(rump, smoothstep(.085, .125, -p.x)));
  let edge = length((p.xy - vec2f(.3366, .0112)) / vec2f(.049, .055));
  let soft = .05 + pixel * 18.;
  let cheek =
    (1. - smoothstep(1. - soft, 1. + soft, edge)) * (1. - smoothstep(.06 - pixel, .067 + pixel, p.y));
  var bare = vec3f(.82, .69, .6);
  if (fine) {
    let row = (p.y + .037) * 75. + 3.2 * pow((p.x - .3366) / .049, 2.);
    let line = smoothstep(.36, .5, abs(fract(row) - .5)) * step(row, 4.3) * smoothstep(.288, .312, p.x);
    bare = mix(bare, vec3f(.5, .06, .045), .55 * line * (1. - smoothstep(.15, .5, pixel * 75.)));
  }
  let eye = vec3f(length(p.xy - vec2f(.34, .0448))) - vec3f(.0145, .011, .0065);
  let ring = 1. - smoothstep(vec3f(-pixel), vec3f(pixel), eye);
  bare = mix(mix(mix(bare, vec3f(.013), ring.x), vec3f(.62, .42, .12), ring.y), vec3f(.013), ring.z);
  return mix(c, bare, cheek);
}

@fragment
fn birdFS(v: Bird) -> ZonePixel {
  let quality = g.lensKit.w;
  let p = v.local;
  let ink = u32(v.pigment.x);
  let layer = u32(v.pigment.y);
  let u = v.feather.x;
  let w = v.feather.y;
  let station = v.feather.z;
  let eye = scenePoint(g.eye.xyz);
  let view = normalize(eye - v.world);
  let face = normalize(v.normal);
  let turned = dot(face, view) < 0.;
  let n = select(face, -face, turned);
  // One vane carries the upper and the lower face of the feather.
  let under = select(turned, p.y < .0005, layer == 4u);
  let hand = smoothstep(.46, .56, station);
  // Measure every pattern in pixels before branching on the material.
  let web = (w - .38) * (1. - .35 * u);
  let barbs = u * 54. - abs(web) * 46.;
  let cell = vec2f(p.x * 31. + .5 * abs(sin(p.y * 34.)), p.y * 48. + abs(p.z) * 32.);
  let footprint = vec3f(length(fwidth(p)), fwidth(barbs), length(fwidth(cell))) * g.sampling.x;
  let bill = layer == 0u && ink > 0u;
  let blue = vec3f(.012, .115, .62);
  var albedo =
    array<vec3f, 6>(
      vec3f(.72, .024, .012),
      vec3f(1., .52, .012),
      blue,
      vec3f(.88, .77, .6),
      vec3f(.013, .012, .015),
      vec3f(.045, .21, .56),
    )[ink];
  var rough = .6;
  var thin = 0.; // light through the vane
  var relief = 1.;
  if (bill) {
    rough = .34;
    if (ink == 3u) {
      let tip = smoothstep(.39, .413, p.x) * (1. - smoothstep(-.027, .008, p.y));
      let gape = 1. - max(smoothstep(.001, .013, p.y), smoothstep(.371, .387, p.x));
      albedo *= 1. - .9 * max(tip, gape);
    }
  } else if (layer == 0u) {
    albedo = birdSkin(p, footprint.x, quality > .5);
    rough = select(.6, .14, length(p.xy - vec2f(.34, .0448)) < .0145);
  } else if (layer == 1u || layer == 5u) {
    thin = .3 + .7 * u;
    if (under) {
      // Olive gold near the body, dusky red towards the wing tip and on
      // the whole tail, with a dark margin.
      let olive = mix(vec3f(.26, .2, .025), vec3f(.42, .16, .02), hand);
      albedo =
        mix(olive, vec3f(.48, .032, .012), select(smoothstep(.16, .8, u + .5 * hand - .32), 1., layer == 5u));
      albedo *= 1. - .72 * smoothstep(.84, 1., u);
    } else if (ink == 2u) {
      albedo = mix(albedo, vec3f(.03, .3, .9), .5 * (1. - smoothstep(.02, .32, w)));
      albedo = mix(albedo, vec3f(.004, .03, .2), smoothstep(.4, .9, u) * mix(.35, .75, hand));
    }
  } else if (layer == 3u) {
    thin = .25;
    albedo = mix(albedo, vec3f(.42, .16, .02), .75 * smoothstep(.35, .95, u));
  } else if (layer == 4u) {
    albedo = select(albedo, blue, station > .52 && (!under || w < .06));
  } else {
    thin = .2;
    if (ink == 0u) {
      albedo = mix(albedo, vec3f(.9, .18, .012), .6 * smoothstep(.3, 1., u));
    }
    if (ink == 1u) {
      albedo =
        mix(albedo, vec3f(.05, .3, .05), smoothstep(.62, 1., u) * (.3 + .6 * smoothstep(.12, .42, station)));
    }
    if (ink == 2u) {
      albedo = mix(albedo, vec3f(.04, .3, .9), .45 * u);
    }
  }
  if (!bill) {
    albedo.g *= .8 + .42 * v.pigment.z;
    if (quality > .5 && layer > 0u && layer != 4u) {
      // The neighbour nearer the body lies over the trailing web, seen from
      // above. From below, the neighbour nearer the tip covers the other.
      let shaded = select(smoothstep(.45, 1., w), 1. - smoothstep(.02, .45, w), under);
      let quill = (1. - smoothstep(.01, .028 + footprint.x * 8., abs(web))) * .03 / (.03 + footprint.x * 4.);
      relief =
        (.84 + .22 * u)
          * (1. - .4 * shaded * (1. - .6 * u * hand))
          * (1. - .4 * quill * select(.4, 1., under));
      if (quality > 1.5) {
        relief += .08 * cos(2. * PI * barbs) * (1. - smoothstep(.2, .66, footprint.y));
      }
    } else if (quality > .5) {
      // Offset rows of small contour feathers on the skin.
      let row = fract(cell.y + .5 * floor(cell.x)) - .5;
      relief =
        1. - .24
          * (smoothstep(.5, 1., fract(cell.x + 1.8 * row * row)) - .25)
          * (1. - smoothstep(.22, .85, footprint.z));
    }
    albedo = max(vec3f(.003), mix(vec3f(dot(albedo, vec3f(.28, .6, .12))), albedo, g.birds.w));
  }
  // Light a feather like the leaves and rock around it, so the flock dims
  // with the day. Sun behind a vane glows through its web.
  let glow = g.spray.x;
  let facing = sat(dot(n, view));
  let sun = dot(n, g.sun.xyz);
  let shade = shadow(v.world + n * .014);
  let sky = g.ambient.x * skyTint() * (.5 + .16 * n.y) * (.42 + .58 * g.droplet.w);
  var result =
    albedo
      * relief
      * (sky + lightColor() * shade * (.38 * sat(sun) + .23 * thin * sat(-sun) + .03) + .15 * glow);
  result +=
    lightColor() * shade * (.34 + .18 * glow) * select(1., .25, layer > 0u) * ggx(n, view, rough, .042);
  result += mix(albedo, vec3f(1.), .13) * glow * select(.26, .09, layer > 0u) * pow(1. - facing, 3.);
  result += rig(v.world, n, view, albedo, rough) + fireLight(v.world, n, view, albedo, rough);
  return gradeSample(vec4f(atmospheric(v.world, result), 41.), Z_PROPS, v.world.y, 0., v.flight, v.pos.xy);
}
