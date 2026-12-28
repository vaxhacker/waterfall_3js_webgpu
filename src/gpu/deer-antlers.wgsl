/** The stalk under the burr is a part of the skull, in the fur of the forehead. */
fn deerStalk(s: DeerSpot) -> DeerPaint {
  let look = herd.looks[s.id];
  let kind = u32(look.who.x);
  let summer =
    array<vec3f, 3>(vec3f(.190, .088, .046), vec3f(.126, .056, .028), vec3f(.124, .060, .031))[kind];
  let winter =
    array<vec3f, 3>(vec3f(.108, .079, .055), vec3f(.078, .056, .042), vec3f(.078, .058, .044))[kind];
  let brow = mix(summer, winter, look.coat.x);
  return DeerPaint(deerDye(s.id, brow), s.n, .72, s.skin.x, .28, vec3f(0.), .3, 0.);
}

/** Beads of bone, one to a cell, each with its own place and size. */
fn deerBeads(turn: f32, along: f32) -> f32 {
  let row = floor(along * 1.35);
  let q = vec2f(turn * 22. + .5 * (row % 2.), along * 1.35);
  let id = dot(vec2f(floor(q.x) % 22., row), vec2f(1., 37.)) + 3.;
  let middle = .5 + .3 * (vec2f(hash(id), hash(id + .37)) - .5);
  let size = .36 * hash(id + .71);
  return 1. - smoothstep(.3 * size, size + .02, distance(fract(q), middle));
}

/** The surface of the bone: long furrows that run together and part again, and
 * between them, near the burr, beads. `turn` goes once around from 0 to 1,
 * `along` is in centimetres. */
fn deerBone(turn: f32, along: f32) -> vec2f {
  let drift = noise(vec2f(along * .15, turn * 3.));
  let wide = noise(vec2f(turn * 10. + drift, along * .065));
  let fine = noise(vec2f(turn * 26. + 1.7 * drift + 7., along * .15));
  let furrow =
    .8 * smoothstep(.62, 1., 1. - abs(2. * wide - 1.)) + .45 * smoothstep(.6, 1., 1. - abs(2. * fine - 1.));
  let bead = deerBeads(turn, along) * (1. - smoothstep(3., 22., along));
  return vec2f(min(furrow, 1.), bead);
}

fn deerBoneAround(turn: f32, along: f32) -> vec2f {
  let seam = smoothstep(.86, 1., turn);
  let bone = deerBone(turn, along);
  if (seam <= 0.) {
    return bone;
  }
  return mix(bone, deerBone(turn - 1., along), seam);
}

// Antlers: dark, furrowed bone below, polished pale points. While they grow
// they wear velvet, a short soft fur.
fn deerAntler(s: DeerSpot) -> DeerPaint {
  let look = herd.looks[s.id];
  if (s.skin.w < 0.) {
    return deerStalk(s);
  }
  let tip = s.skin.z;
  let along = s.skin.w * 100.; // centimetres from the burr
  let turn = s.skin.y;
  let pixel = s.pixel * 100.;
  let velvet = smoothstep(.05, .95, look.state.y);
  let bone = (1. - smoothstep(.25, .8, tip)) * (1. - velvet);
  let near = bone * (1. - smoothstep(.07, .3, pixel));
  let surface = deerBoneAround(turn, along);
  var n = s.n;
  if (near > 0.) {
    let height = vec2f(-.85, .7);
    let here = dot(surface, height);
    let beside = (dot(deerBoneAround(fract(turn + .005), along), height) - here) / .045;
    let beyond = (dot(deerBoneAround(turn, along + .07), height) - here) / .07;
    let grain = normalize(s.lay.xyz);
    let across = cross(grain, s.n) * sign(s.rest.x);
    n = normalize(s.n - .075 * near * (across * clamp(beside, -9., 9.) + grain * clamp(beyond, -9., 9.)));
  }
  // Bark and earth stay in the furrows and darken the foot. Rubbing whitens what stands out.
  let cloud = noise(vec2f(turn * 4., along * .13));
  let foot = smoothstep(-3., 30., along + 12. * (cloud - .5));
  var color = mix(vec3f(.058, .034, .020), vec3f(.225, .158, .098), foot) * (.78 + .44 * cloud);
  color *= mix(1. - .28 * bone, 1. + .12 * bone - .8 * surface.x + .3 * surface.y, near);
  color = mix(color, vec3f(.60, .52, .395), pow(tip, 1.25));
  let rim = velvet * pow(1. - sat(dot(s.n, s.view)), 2.);
  color = mix(color, vec3f(.098, .072, .056) * (.85 + .3 * cloud), velvet) + rim * vec3f(.15, .12, .095);
  return
    DeerPaint(
      color * (1. - .35 * deerWet(s.id) * bone),
      n,
      mix(mix(.68, .32, tip), .9, velvet),
      s.skin.x * (1. - .35 * near * surface.x),
      .1 + .5 * velvet,
      rim * vec3f(.22, .10, .05),
      0.,
      mix(mix(.35, .8, tip), .05, velvet),
    );
}
