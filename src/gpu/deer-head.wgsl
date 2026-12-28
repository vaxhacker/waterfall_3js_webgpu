// The head of a deer. deer-head.ts builds the skin, the eyes and the hairs in
// metres around the joint of skull and neck. This file moves the parts and
// lights them.
struct DeerPose {
  frame: mat4x4f, // head to world, one scale for all axes
  gaze: vec4f, // left eye forward and up, right eye forward and up, in radians
  ears: vec4f, // left ear turn and lean, right ear turn and lean
  face: vec4f, // left lid, right lid, jaw, breath from 0 to 1
  life: vec4f, // winter coat from 0 to 1, chance, turn of the pupil, night shine
  eye: vec4f, // center of the left eye and its radius
  eyeOut: vec4f, // where it points, tilt of the slit
  ear: vec4f, // foot of the left ear, how pale the iris is
  earOut: vec4f, // along the ear, and in the three w a nick in its edge
  earFace: vec4f, // out of its opening
  jaw: vec4f, // sideways turn, height and depth of the hinge, ear nick
}

// Alone in a studio there is one head and no neck. In a herd, deer.wgsl
// replaces by name the pose and the functions whose arguments begin with _:
// the choice of the deer, and all that the face shares with the neck.
@group(1) @binding(0) var<uniform> deer: DeerPose;

fn deerChoose(_id: u32) {}

/** Color and length of the fur at a point of the head, in metres from the atlas. */
fn deerNeck(_id: u32, _p: vec3f, _n: vec3f, paint: vec3f, long: f32) -> vec4f {
  return vec4f(paint, long);
}

/** How wet the fur is, from 0 to 1. */
fn deerWet(_id: u32) -> f32 {
  return 0.;
}

struct DeerSkin {
  @location(0) p: vec3f,
  @location(1) normal: vec4f, // open sky in w
  @location(2) flow: vec4f, // how much fur in w
  @location(3) kind: vec4u, // part, stuff, share of the joint, left or right
  @location(4) uv: vec2f,
  @location(5) summer: vec4f,
  @location(6) winter: vec4f,
}

struct DeerHair {
  @location(0) p: vec3f,
  @location(1) normal: vec4f, // curl in w
  @location(2) flow: vec4f, // lift in w
  @location(3) kind: vec4u, // part, share of the joint, open sky, turn of a whisker to go
  @location(4) summer: vec4f, // root of the length in w
  @location(5) winter: vec4f, // width in w
}

struct DeerPoint {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) normal: vec3f,
  @location(2) flow: vec3f,
  @location(3) local: vec3f,
  @location(4) uv: vec2f,
  @location(5) paint: vec3f,
  @location(6) sky: vec2f, // open sky, fur
  @location(7) @interpolate(flat) kind: vec3u, // part, stuff, which deer
}

/** Where the head meets the neck, its lit color turns into the neck's. */
fn deerCollar(_v: DeerPoint, _view: vec3f, _pixel: f32, color: vec3f) -> vec3f {
  return color;
}

/** The way the skin under a hair faces the light. */
fn deerFacing(_id: u32, _p: vec3f, n: vec3f) -> vec3f {
  return n;
}

struct DeerStrand {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) normal: vec3f,
  @location(2) flow: vec3f,
  @location(3) paint: vec3f,
  @location(4) along: vec2f, // from root to tip, open sky and 2 more for each eighth of the light that an ear lets through
}

fn deerSpin(v: vec3f, axis: vec3f, angle: f32) -> vec3f {
  let c = cos(angle);
  let s = sin(angle);
  return v * c + cross(axis, v) * s + axis * dot(axis, v) * (1. - c);
}

/** The frame of the left eye: towards the nose, up, out. It is left-handed. */
fn deerSocket() -> mat3x3f {
  let out = deer.eyeOut.xyz;
  let level = normalize(vec3f(0., 0., 1.) - out * out.z);
  let rise = cross(out, level);
  let fore = level * cos(deer.eyeOut.w) - rise * sign(rise.y) * sin(deer.eyeOut.w);
  let up = cross(out, fore);
  return mat3x3f(fore, up * sign(up.y), out);
}

/** Whether a place on an ear is where a piece of its edge is missing. */
fn deerNick(p: vec3f) -> bool {
  let away = p - vec3f(deer.earOut.w, deer.earFace.w, deer.jaw.w);
  return dot(away, away) < .0000014 * (20. + 60. * fract(deer.life.y * 7.3));
}

struct DeerJoint {
  p: vec3f,
  n: vec3f,
  t: vec3f,
}

/** Move a point of the left half. The right half is mirrored before and after. */
fn deerMove(point: vec3f, normal: vec3f, flow: vec3f, part: u32, share: f32, left: bool) -> DeerJoint {
  let side = vec3f(select(-1., 1., left), 1., 1.);
  var j = DeerJoint(point * side, normal * side, flow * side);
  var hub = vec3f(0.);
  var axis = vec3f(0.);
  var angle = 0.;
  if (part == 1u) {
    let turn = select(deer.ears.zw, deer.ears.xy, left);
    hub = deer.ear.xyz;
    let across = cross(deer.earFace.xyz, deer.earOut.xyz);
    j.p = hub + deerSpin(j.p - hub, deer.earOut.xyz, turn.x * share);
    j.n = deerSpin(j.n, deer.earOut.xyz, turn.x * share);
    j.t = deerSpin(j.t, deer.earOut.xyz, turn.x * share);
    axis = across;
    angle = turn.y * share;
  } else if (part == 2u || part == 3u) {
    let lid = select(deer.face.y, deer.face.x, left);
    let socket = deerSocket();
    hub = deer.eye.xyz;
    axis = -socket[0];
    angle = lid * share * .5 * PI * select(-1., 1., part == 2u);
  } else if (part == 4u) {
    hub = vec3f(0., deer.jaw.yz);
    // Both halves of the lower lip travel in the same direction.
    let lateral = side.x * deer.jaw.x * share;
    let up = vec3f(0., 1., 0.);
    j.p = hub + deerSpin(j.p - hub, up, lateral);
    j.n = deerSpin(j.n, up, lateral);
    j.t = deerSpin(j.t, up, lateral);
    axis = vec3f(1., 0., 0.);
    angle = deer.face.z * share;
  } else if (part == 5u) {
    j.p += j.t * share * .0011 * deer.face.w * step(length(j.t), 1.01);
  } else if (part == 6u) {
    let look = select(deer.gaze.zw, deer.gaze.xy, left);
    let socket = deerSocket();
    hub = deer.eye.xyz;
    j.p = hub + deerSpin(j.p - hub, socket[0], look.y);
    j.n = deerSpin(j.n, socket[0], look.y);
    axis = socket[1];
    angle = -look.x;
  }
  if (angle != 0.) {
    j.p = hub + deerSpin(j.p - hub, axis, angle);
    j.n = deerSpin(j.n, axis, angle);
    j.t = deerSpin(j.t, axis, angle);
  }
  return DeerJoint(j.p * side, j.n * side, j.t * side);
}

fn deerWorld(v: vec3f) -> vec3f {
  return (deer.frame * vec4f(v, 1.)).xyz;
}

fn deerTurn(v: vec3f) -> vec3f {
  return normalize((deer.frame * vec4f(v, 0.)).xyz);
}

/** The head's own right, up and forward in the world. */
fn deerAxes() -> mat3x3f {
  return mat3x3f(deerTurn(vec3f(1., 0., 0.)), deerTurn(vec3f(0., 1., 0.)), deerTurn(vec3f(0., 0., 1.)));
}

@vertex
fn deerHeadVS(v: DeerSkin, @builtin(instance_index) id: u32) -> DeerPoint {
  deerChoose(id);
  let joint = deerMove(v.p, v.normal.xyz, v.flow.xyz, v.kind.x, f32(v.kind.z) / 255., v.kind.w == 0u);
  let p = deerRide(id, deerWorld(joint.p));
  let own = mix(v.summer.rgb, v.winter.rgb, deer.life.x);
  return
    DeerPoint(
      clip(p),
      p,
      deerTurn(joint.n),
      deerTurn(joint.t),
      v.p,
      v.uv,
      own * own,
      vec2f(v.normal.w, v.flow.w),
      vec3u(v.kind.xy, id),
    );
}

@vertex
fn deerHeadSun(v: DeerSkin, @builtin(instance_index) id: u32) -> @builtin(position) vec4f {
  deerChoose(id);
  let joint = deerMove(v.p, v.normal.xyz, v.flow.xyz, v.kind.x, f32(v.kind.z) / 255., v.kind.w == 0u);
  return g.light * vec4f(deerRide(id, deerWorld(joint.p)), 1.);
}

/** The sun that reaches this spot. Every fragment asks once, before any light. */
var<private> deerDay: vec3f;

fn deerSunny(p: vec3f) {
  deerDay = lightColor() * shadow(p + g.sun.xyz * .03);
}

/** Skin and fur under the sky, the sun and every lamp of the scene. Light
 * wraps around soft fur and comes through a thin ear. */
fn deerLight(
  p: vec3f,
  n: vec3f,
  v: vec3f,
  paint: vec3f,
  rough: f32,
  open: f32,
  wrap: f32,
  thin: vec3f,
) -> vec3f {
  let facing = dot(n, g.sun.xyz);
  let day = deerDay * smoothstep(.1, .75, open);
  // Snow on the ground throws light up at the belly and the legs.
  let hemi =
    skyTint() * ((.38 + .20 * n.y) * (.33 + .67 * g.ambient.x) + .26 * g.ice.z * (.55 - .45 * n.y)) + vec3f(
      .18,
      .187,
      .155,
    ) * (.76 + .24 * n.y);
  // The outside of a hair takes no color from its pigment, so in the shade a
  // coat shows some plain sky, most of all along the back.
  let sheen = .022 + .022 * sat(n.y);
  let sun = .34 * max(0., (facing + wrap) / (1. + wrap));
  let through = thin * max(0., .25 - facing) * .8;
  var near = rig(p, n, v, paint, rough) + fireLight(p, n, v, paint, rough);
  if (finishShare(5.) > 0.) {
    near += lavaBounce(p, n, v, paint, rough) * finishShare(5.);
  }
  return (paint + sheen) * hemi * open + paint * day * sun + day * through + near * open;
}

fn deerShine(n: vec3f, v: vec3f, rough: f32, f0: f32, open: f32) -> vec3f {
  return deerShineOf(environment(reflect(-v, n), rough), n, v, rough, f0, open);
}

/** The same for a sky that is known. */
fn deerShineOf(sky: vec3f, n: vec3f, v: vec3f, rough: f32, f0: f32, open: f32) -> vec3f {
  // Only what is smooth becomes a mirror at its edge. Rough horn would be cut out by a pale line.
  let polish = (1. - rough) * (1. - rough);
  let edge = f0 + max(0., polish - f0) * pow(1. - sat(dot(n, v)), 5.);
  return sky * edge * open + deerDay * ggx(n, v, rough, f0) * .57 * smoothstep(.2, .8, open);
}

/** Two bands of light across a hair: a white one near the tip and one
 * colored by the hair, nearer the root. */
fn deerGloss(t: vec3f, n: vec3f, v: vec3f, paint: vec3f) -> vec3f {
  let h = normalize(v + g.sun.xyz);
  let first = dot(normalize(t + n * .12), h);
  let second = dot(normalize(t - n * .18), h);
  let lit = smoothstep(-.1, .5, dot(n, g.sun.xyz));
  return
    deerDay
      * lit
      * (.032 * pow(sat(1. - first * first), 42.) + .3 * paint * pow(sat(1. - second * second), 11.));
}

// Streaks along the fur, at a size the picture can hold.
fn deerStreak(uv: vec2f, pixel: f32) -> f32 {
  let fine = 1. - smoothstep(.12, .5, pixel);
  let broad = 1. - smoothstep(.5, 2., pixel);
  let a = noise(vec2f(uv.x * .55, uv.y * 6.1));
  let b = noise(vec2f(uv.x * .16 + 7., uv.y * 1.7));
  // Tufts that lie together still show from a few metres away.
  let tuft = 1. - smoothstep(1.5, 5., pixel);
  let c = noise(vec2f(uv.x * .075 + 3., uv.y * .24));
  return (a - .5) * fine * 1.1 + (b - .5) * broad * .7 + (c - .5) * tuft * .5;
}

/** Wet leather: small round cells with grooves between them, in millimetres.
 * Gives the way to the middle of the cell and, in w, the depth of the groove. */
fn deerPebble(q: vec3f) -> vec4f {
  let cell = floor(q);
  var near = vec4f(9.);
  var next = 9.;
  for (var i = 0; i < 27; i++) {
    let c = cell + vec3f(f32(i % 3) - 1., f32((i / 3) % 3) - 1., f32(i / 9) - 1.);
    let k = c.x * 17.31 + c.y * 43.7 + c.z * 71.9;
    let d = c + .5 + .38 * (vec3f(hash(k), hash(k + 11.7), hash(k + 23.1)) * 2. - 1.) - q;
    let r = dot(d, d);
    if (r < near.w) {
      next = near.w;
      near = vec4f(d, r);
    } else if (r < next) {
      next = r;
    }
  }
  return vec4f(near.xyz, 1. - smoothstep(.02, .3, sqrt(next) - sqrt(near.w)));
}

/** One layer of the head and what its light needs. `gleam` is how rough its
 * shine is, how much it mirrors straight on, and how open it lies. */
struct DeerLayer {
  n: vec3f,
  paint: vec3f,
  rough: f32,
  open: f32,
  wrap: f32,
  thin: vec3f,
  gleam: vec3f,
  shine: f32,
}

var<private> deerPupil: f32;

/** The eye is a clear dome over a dark ring. Follow the ray through the
 * dome to the iris and paint what it meets there. */
fn deerEye(v: DeerPoint, view: vec3f, pixel: f32) -> DeerLayer {
  let left = v.local.x > 0.;
  let side = vec3f(select(-1., 1., left), 1., 1.);
  let socket = deerSocket();
  let look = select(deer.gaze.zw, deer.gaze.xy, left);
  let toHead = transpose(deerAxes());
  // Undo the turn of the eye, so that the iris stays round the pupil.
  var ray = (toHead * -view) * side;
  ray = deerSpin(deerSpin(ray, socket[1], look.x), socket[0], -look.y);
  let at = transpose(socket) * (v.local * side - deer.eye.xyz) / deer.eye.w;
  let d = transpose(socket) * ray;
  let n = normalize(v.normal);
  let outward = normalize(at);
  let bent = refract(normalize(d), outward, 1. / 1.336);
  // The iris lies a little behind the dome.
  let plane = .86;
  let q = at + bent * max(0., (at.z - plane) / max(.08, -bent.z));
  // Level with the ground, whatever the head and the slit of the lids do.
  let roll = deer.eyeOut.w - deer.life.z;
  let c = cos(roll);
  let s = sin(roll);
  let iris = vec2f(c * q.x + s * q.y, c * q.y - s * q.x);
  let r = length(iris);
  let soft = max(.03, pixel / deer.eye.w * 2.);
  let dark = 1. - smoothstep(.1, 1.6, lightColor().g);
  // A wide pupil with blunt ends, almost round at dusk.
  let reach = iris / vec2f(.5 + .08 * dark, mix(.27, .5, dark));
  let hole =
    1. - smoothstep(
      1. - 2.2 * soft,
      1. + 2.2 * soft,
      pow(pow(abs(reach.x), 2.6) + pow(abs(reach.y), 2.6), 1. / 2.6),
    );
  let spoke = noise(vec2f(atan2(iris.y, iris.x) * 22., r * 5.));
  let brown =
    mix(vec3f(.016, .0072, .0035), vec3f(.040, .018, .0082), spoke)
      * (1. - .45 * smoothstep(.42, .72, r))
      * mix(vec3f(1.), vec3f(5., 5.6, 6.4), deer.ear.w * (1. - .6 * dark));
  var paint = mix(brown, vec3f(.002, .0024, .004), hole);
  // Beyond the iris a dark ring, then the white that shows when it looks aside.
  let edge = smoothstep(.66 - soft, .74 + soft, length(at.xy));
  let vein = smoothstep(.62, .8, noise(at.xy * 61.));
  paint =
    mix(
      paint,
      mix(vec3f(.33, .24, .19), vec3f(.3, .09, .06), .5 * vein),
      smoothstep(.78, .92, length(at.xy)),
    );
  paint = mix(paint, vec3f(.006, .004, .004), edge * (1. - smoothstep(.76, .9, length(at.xy))));
  // The upper lid and its lashes shade the ball.
  let lid = v.sky.x * smoothstep(.62, .1, at.y + .1 * at.x * at.x);
  let depth = .3 + .7 * lid;
  deerPupil = hole;
  return DeerLayer(n, paint, .5, depth, .4, vec3f(0.), vec3f(.04, 0., 0.), 1.);
}

/** Its ball in this light, with the sky of its mirror over it. */
fn deerBall(v: DeerPoint, view: vec3f, n: vec3f, inside: vec3f, sky: vec3f) -> vec3f {
  let side = vec3f(select(-1., 1., v.local.x > 0.), 1., 1.);
  let at = transpose(deerSocket()) * (v.local * side - deer.eye.xyz) / deer.eye.w;
  let mirror = reflect(-view, n);
  // Sky above, bank and water below, the falls as a pale streak.
  let ground = smoothstep(-.08, .1, mirror.y);
  let toFalls = normalize(vec3f(-.7, 1.6, -3.) - v.p);
  let level = normalize(mirror.xz + vec2f(1e-5));
  let falls =
    smoothstep(.985, .997, dot(level, normalize(toFalls.xz)))
      * smoothstep(-.14, .0, mirror.y)
      * (1. - smoothstep(.45, .62, mirror.y));
  var room = sky * mix(vec3f(.12, .13, .1), vec3f(1.), ground);
  room = mix(room, skyTint() * (.5 + .5 * g.droplet.w), .7 * falls);
  let mask = smoothstep(.75, .38, at.y + .16 * at.x * at.x);
  var color =
    inside + room * schlick(.066, dot(n, view)) * mask + deerDay * ggx(n, view, .085, .028) * .8 * mask;
  // At night the layer behind the pupil throws light back the way it came.
  let back = pow(sat(dot(n, view)), 6.) * deerPupil * deer.life.w;
  color += mix(vec3f(.42, .78, .95), vec3f(.75, .95, .8), deer.life.y) * back;
  return color;
}

@fragment
fn deerHeadFS(v: DeerPoint) -> ZonePixel {
  deerChoose(v.kind.z);
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  var n = normalize(v.normal);
  if (v.kind.y == 3u && deerNick(v.local)) {
    discard;
  }
  let pixel = length(fwidth(v.local)) * 1000. * g.sampling.x; // millimetres
  let grain = fwidth(v.uv);
  // The same in metres, measured as on the body.
  let texel = max(length(dpdx(v.local)), length(dpdy(v.local))) * g.sampling.x;
  deerSunny(v.p);
  let open = v.sky.x;
  let fur = smoothstep(.25, .75, v.sky.y);
  let wet = deerWet(v.kind.z) * fur;
  var color: vec3f;
  // Bare skin and fur meet at the nose. The light is written once for both, as
  // a graphics card compiles every place that calls it.
  var layers: array<DeerLayer, 2>;
  var many = 1u;
  var gloss = vec3f(0.);
  if (v.kind.y == 4u) {
    layers[0] = deerEye(v, view, pixel * .001);
  } else if (v.kind.y == 6u) {
    layers[0] = DeerLayer(n, v.paint, .35, open, .25, vec3f(0.), vec3f(.24, .045, open), 1.);
  } else {
    var paint = v.paint;
    var rough = .62;
    var thin = vec3f(0.);
    if (v.kind.y == 0u || v.kind.y == 3u) {
      paint = deerNeck(v.kind.z, v.local, normalize(transpose(deerAxes()) * n), paint, 0.).rgb;
    }
    if (v.kind.y == 3u) {
      // An ear is thin: blood and veins show against the sun.
      let s = v.uv.x;
      let a = v.uv.y;
      let branch = abs(a) * 4.2 - s * 1.3 + .35 * (noise(vec2f(s * 13., a * 9.)) - .5);
      let vein =
        (1. - smoothstep(.0, .14, abs(fract(branch) - .5)))
          * smoothstep(.1, .25, s)
          * (1. - smoothstep(.75, .95, s));
      let rib = 1. - smoothstep(.02, .09, abs(a));
      thin = vec3f(.24, .115, .075) * (1. - .5 * vein) * (1. - .6 * rib) * smoothstep(.12, .5, s);
      thin *= mix(1., .35, smoothstep(.8, 1., abs(a)));
      if (v.sky.y < .9999) {
        paint = mix(paint, vec3f(.30, .185, .165), .7 * (1. - smoothstep(.45, .9, abs(a))));
      }
    }
    let strand = v.uv * select(vec2f(1.), vec2f(150., 45.), v.kind.y == 3u);
    var streak = deerStreak(strand, pixel) * fur;
    // Wet hairs stick together in points, with dark gaps between them.
    if (wet > 0.) {
      streak +=
        .6
          * wet
          * (noise(vec2f(strand.x * .08 + 5., strand.y * .36)) - .55)
          * (1. - smoothstep(2., 7., pixel));
    }
    paint *= 1. + streak;
    n = normalize(n + cross(n, normalize(v.flow)) * streak * .35);
    rough = mix(rough, .4, wet);
    layers[0] =
      DeerLayer(
        n,
        paint * mix(1., .82, fur),
        rough,
        open,
        .35 * fur,
        thin,
        vec3f(rough, .04, open),
        .05 * wet,
      );
    gloss = deerGloss(normalize(v.flow), n, view, paint) * mix(.3, .45, wet) * fur * open;
    if (fur < 1.) {
      // Bare skin: the pebbled, wet nose, the lips and the rims of the lids.
      let nose = select(0., 1., v.kind.y == 1u);
      let fine = nose * (1. - smoothstep(.18, .7, pixel));
      var pebble = vec4f(0.);
      if (fine > 0.) {
        pebble = deerPebble(v.local * 820.);
      }
      let groove = pebble.w * fine;
      let skin = mix(vec3f(.026, .023, .0235), vec3f(.014, .014, .016), nose) * (1. - .5 * groove);
      let bump = deerAxes() * pebble.xyz;
      let wet = normalize(n - (bump - n * dot(n, bump)) * fine * .42);
      layers[1] =
        DeerLayer(
          wet,
          skin,
          .4,
          open,
          .1,
          vec3f(0.),
          vec3f(
            mix(.42, mix(.34, .2, fine), nose),
            .055,
            open * (1. - .6 * groove) * (1. - .75 * pow(1. - sat(dot(wet, view)), 3.)),
          ),
          1.,
        );
      many = 2u;
    }
  }
  for (var i = 0u; i < many; i++) {
    let one = layers[i];
    var lit = deerLight(v.p, one.n, view, one.paint, one.rough, one.open, one.wrap, one.thin);
    var sky = vec3f(0.);
    if (one.shine > 0.) {
      sky = environment(reflect(-view, one.n), one.gleam.x);
    }
    if (v.kind.y == 4u) {
      lit = deerBall(v, view, one.n, lit, sky);
    } else {
      if (one.shine > 0.) {
        lit += deerShineOf(sky, one.n, view, one.gleam.x, one.gleam.y, one.gleam.z) * one.shine;
      }
      if (i == 0u) {
        lit += gloss;
        if (v.kind.y == 0u) {
          lit = deerCollar(v, view, texel, lit);
        }
      }
    }
    if (i == 0u) {
      color = lit;
    } else {
      color = mix(lit, color, fur);
    }
  }
  return gradeSample(vec4f(atmospheric(v.p, color), 118.), Z_PROPS, v.p.y, 0., 0., v.pos.xy);
}

/** A hair is a bent blade that faces the camera. It is never narrower than
 * a pixel. Far away fewer are drawn, and each is wider. The first vertex of a
 * draw is eight times the number of the deer. */
@vertex
fn deerHairVS(v: DeerHair, @builtin(vertex_index) index: u32) -> DeerStrand {
  let id = index & 7u;
  deerChoose(index >> 3u);
  let t = array<f32, 3>(0., .55, 1.)[id / 2u];
  let edge = select(-1., 1., (id & 1u) == 1u) * select(1., 0., id == 4u);
  let joint = deerMove(v.p, v.normal.xyz, v.flow.xyz, v.kind.x, f32(v.kind.y) / 255., v.p.x > 0.);
  let side = normalize(cross(joint.n, joint.t));
  let own = mix(v.summer.rgb, v.winter.rgb, deer.life.x);
  let look = deerNeck(index >> 3u, v.p, v.normal.xyz, own * own, v.summer.w * v.summer.w * .1);
  // Wet hair lies flat. Whiskers stay as they are.
  let lift = v.flow.w * select(mix(1., .2, deerWet(index >> 3u)), 1., v.kind.w > 0u);
  let rise = lift * (t - .62 * t * t);
  let reach = joint.t * t + joint.n * rise + side * v.normal.w * .5 * t * t;
  let scale = length(deer.frame[0].xyz);
  let root = length(scenePoint(g.eye.xyz) - deerWorld(joint.p));
  let grain = 2. * root / (g.screen.y * length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y))) * g.sampling.x;
  // Whiskers finer than a pixel would be too dark together, so they go one by
  // one. Fur sinks into the skin before it is too short to hold still.
  let stay =
    select(
      1. - smoothstep(.0006, .001, grain),
      smoothstep(0., .12, .7 * v.winter.w * .001 * scale / grain - f32(v.kind.w) / 255.),
      v.kind.w > 0u,
    ) * select(1., 0., v.kind.x == 1u && deerNick(v.p));
  let p = deerWorld(joint.p + look.w * stay * reach - joint.n * .0002);
  let tangent = deerTurn(joint.t + joint.n * lift * (1. - 1.24 * t) + side * v.normal.w * t);
  let toEye = scenePoint(g.eye.xyz) - p;
  let width = max(.5 * v.winter.w * .001 * scale * (1. - .35 * t), .55 * grain);
  let blade = normalize(cross(tangent, toEye));
  let at = deerRide(index >> 3u, p + blade * edge * width);
  // An ear is thick at its foot, as in deerHeadFS.
  let height = dot(vec3f(abs(v.p.x), v.p.yz) - deer.ear.xyz, deer.earOut.xyz);
  let clear = select(0., round(8. * smoothstep(.02, .08, height)), v.kind.x == 1u);
  // Dark roots and light tips would glitter once a hair is only a few pixels long.
  let crisp = 1. - .8 * smoothstep(.0003, .0009, grain);
  return
    DeerStrand(
      clip(at),
      at,
      deerFacing(index >> 3u, v.p, deerTurn(joint.n)),
      tangent,
      look.rgb * mix(1., mix(.62, 1.16, t), crisp),
      vec2f(t, f32(v.kind.z) / 255. + 2. * clear),
    );
}

@fragment
fn deerHairFS(v: DeerStrand) -> ZonePixel {
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let n = normalize(v.normal);
  let t = normalize(v.flow);
  deerSunny(v.p);
  let paint = v.paint;
  let clear = floor(.5 * v.along.y + .01);
  let open = v.along.y - 2. * clear;
  // Light from behind runs through the tips and draws a bright edge.
  let rim = pow(1. - sat(dot(n, view)), 3.) * v.along.x;
  let color =
    deerLight(
      v.p,
      n,
      view,
      paint,
      .6,
      open,
      .35,
      paint * .35 * rim + vec3f(.17, .085, .055) * clear / 8.,
    ) + deerGloss(t, n, view, paint) * mix(.25, .5, v.along.x) * open;
  return gradeSample(vec4f(atmospheric(v.p, color), 118.), Z_PROPS, v.p.y, 0., 0., v.pos.xy);
}
