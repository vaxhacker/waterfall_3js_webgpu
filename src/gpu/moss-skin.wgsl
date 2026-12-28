// Moss and lichen for any surface, rock or bark. Nothing here needs a bind
// group of its own: only common.wgsl and shore.wgsl.
const CUSHION = 0u;
const FEATHER = 1u;
const PEAT = 2u;
const CURTAIN = 3u;
const STAR = 4u;
const MIXED = 5u;

// How each kind is built. Lengths in metres.
struct Moss {
  cell: f32, // distance between the large cushions
  tall: f32, // their height
  lump: f32, // height of the small lumps on top of them
  sheet: f32, // thickness of the mat that joins them
  shoot: f32, // depth of the open layer of shoots
  tile: f32, // width of one tile of shoots
  wide: f32, // width of one shoot
  deep: vec3f,
  body: vec3f,
  tip: vec3f,
}

fn mossBuild(kind: u32) -> Moss {
  switch kind {
    case CUSHION: {
      return
        Moss(
          .27,
          .042,
          .0075,
          .008,
          .006,
          .13,
          .0033,
          vec3f(.016, .023, .006),
          vec3f(.066, .112, .017),
          vec3f(.185, .27, .07),
        );
    }
    case FEATHER: {
      return
        Moss(
          .31,
          .02,
          .009,
          .016,
          .014,
          .29,
          .013,
          vec3f(.022, .022, .006),
          vec3f(.043, .077, .016),
          vec3f(.122, .192, .043),
        );
    }
    case PEAT: {
      return
        Moss(
          .3,
          .034,
          .014,
          .014,
          .013,
          .19,
          .014,
          vec3f(.026, .021, .008),
          vec3f(.1, .118, .028),
          vec3f(.31, .32, .1),
        );
    }
    case CURTAIN: {
      return
        Moss(
          .19,
          .03,
          .018,
          .01,
          .014,
          .19,
          .008,
          vec3f(.015, .02, .006),
          vec3f(.05, .077, .011),
          vec3f(.155, .215, .04),
        );
    }
    default: {
      return
        Moss(
          .24,
          .02,
          .012,
          .014,
          .018,
          .17,
          .012,
          vec3f(.011, .018, .006),
          vec3f(.028, .075, .019),
          vec3f(.12, .23, .045),
        );
    }
  }
}

// The pile: cushions that lean on each other, with lumps on them.

struct Dome {
  high: f32,
  seed: f32,
  slope: vec3f, // how the height climbs along the stone
  home: vec3f,
}

// Three chances from one seed.
fn mossChance(x: f32) -> vec3f {
  var p = fract(vec3f(x) * vec3f(.1031, .1030, .0973));
  p += dot(p, p.yzx + 33.33);
  return fract((p.xxy + p.yzz) * p.zyx);
}

// smoothstep over the next third
fn mossRise(start: f32, x: f32) -> f32 {
  let t = sat((x - start) * 2.94);
  return t * t * (3. - 2. * t);
}

fn mossUp(n: vec3f) -> vec3f {
  let up = vec3f(.02, 1., .013);
  return normalize(up - n * dot(up, n) + n.zxy * .02);
}

// Domes seated on the stone, one for each cell of a turned lattice. Each
// comes up as a dot when its own chance arrives, and swells. No dome is cut
// off by the border of the region where moss holds.
fn mossDomes(at: vec3f, n: vec3f, cell: f32, hang: f32, hold: f32, salt: f32, bulge: f32) -> Dome {
  let size = vec3f(cell, cell * (1. + 1.4 * hang), cell);
  let q = shellTurn * (at / size);
  let corner = floor(q - .5);
  var top = Dome(0., .4, vec3f(0.), vec3f(0.));
  for (var i = 0u; i < 8u; i++) {
    let c = corner + vec3f(f32(i & 1u), f32((i >> 1u) & 1u), f32(i >> 2u));
    let seed = mossChance(dot(c, vec3f(17.31, 59.73, 31.17)) + salt);
    let young = mossRise(.66 * seed.y, hold);
    if (young < .08) {
      continue;
    }
    let d = (q - (c + .2 + .6 * seed)) * shellTurn;
    let out = dot(d, n);
    let grown = young * sqrt(max(0., 1. - 2.2 * out * out));
    if (grown < .08) {
      continue;
    }
    let reach = .7 * (.5 + .5 * seed.z) * (.4 + .6 * grown);
    let narrow = 1. / (reach * reach);
    let aside = d - n * out;
    let bow = 1. - dot(aside, aside) * narrow;
    if (bow <= 0.) {
      continue;
    }
    let h = grown * (.55 + .45 * seed.y) * pow(bow, bulge);
    let climb = aside * (-2. * bulge * narrow * h / max(bow, .06));
    // Neighbours press into each other, and only the crease stays between them.
    let k = .45 * min(h, top.high) + 1e-4;
    let lead = .5 * (h - top.high) / k;
    let w = sat(.5 + lead);
    if (h > top.high) {
      top.seed = seed.x;
      top.home = at - aside * size;
    }
    top.slope = mix(top.slope, climb, sat(.5 + 1.5 * lead));
    top.high = mix(top.high, h, w) + k * w * (1. - w) * .5;
  }
  top.slope /= size;
  return top;
}

struct Pile {
  high: f32,
  round: f32,
  seed: f32,
  own: f32,
  slope: vec3f,
  home: vec3f,
}

// `hang` draws the cushions out downward, all of a kind alike: a lattice that
// changed from place to place would tear.
struct Lay {
  m: Moss,
  n: vec3f,
  hang: f32,
  hold: f32,
  coarse: f32,
  fine: f32,
  depth: f32,
}

// Height of the tips above the stone. Below zero nothing stands there.
fn mossPile(at: vec3f, lay: Lay) -> Pile {
  return mossHeap(at, lay, true);
}

// Without `lumps` the cushions are smooth, as a ray first looks for them.
fn mossHeap(at: vec3f, lay: Lay, lumps: bool) -> Pile {
  let m = lay.m;
  let big = mossDomes(at, lay.n, m.cell, lay.hang, lay.hold, 3., .75);
  var small = Dome(.4 * lay.hold, .5, vec3f(0.), at);
  if (lumps && lay.fine > 0.) {
    small = mossDomes(at, lay.n, m.cell * .37, lay.hang, lay.hold, 41., 1.05);
  }
  let bh = mix(.42 * lay.hold, big.high, lay.coarse);
  let sh = mix(.4 * lay.hold, small.high, lay.fine);
  let mat = mix(-m.shoot, m.sheet, smoothstep(.12, .7, lay.hold));
  return
    Pile(
      (mat + m.tall * bh + m.lump * sh) * lay.depth,
      sat(.6 + 1.1 * (bh - .42 * lay.hold) + .7 * (sh - .4 * lay.hold)),
      big.seed,
      small.seed,
      (m.tall * lay.coarse * big.slope + m.lump * lay.fine * small.slope) * lay.depth,
      big.home,
    );
}

// How firmly growth holds a spot, from 0 at its margin to 1 well inside.
// `reach` is how much there is in all, 0 none, 1 most and 2 all of the ground.
fn patchHold(p: vec3f, n: vec3f, ground: f32, reach: f32, wide: f32, salt: f32) -> f32 {
  let scale = 1. / max(.05, wide);
  let patchy =
    .46 * faceNoise(p, n, 1.9 * scale, salt)
      + .27 * faceNoise(p, n, 5.3 * scale, salt * 1.7)
      + .17 * faceNoise(p, n, 17. * scale, salt * 2.3)
      + .1 * faceNoise(p, n, 53. * scale, salt * 3.1);
  let score = 1.15 * (patchy - .5) + .95 * ground;
  return smoothstep(0., .34, score - mix(1.55, -.12, sqrt(sat(.5 * reach)))) * step(.001, reach);
}

// `high` is the height within the shoots, `young` how near a tip, `round` the
// height on the cushion. The rest are chances of the cushion and the place.
fn mossPigment(
  m: Moss,
  high: f32,
  young: f32,
  round: f32,
  own: f32,
  other: f32,
  broad: f32,
  red: f32,
  dry: f32,
) -> vec3f {
  let body = mix(m.body, vec3f(.07, .017, .013), red);
  let tip = mix(m.tip, mix(vec3f(.13, .013, .018), vec3f(.2, .05, .036), other), red);
  var color = mix(m.deep, body, smoothstep(.0, .62, high));
  color =
    mix(color, tip, sat(young * 1.1 - .08) * mix(.55, 1., high) * (.68 + .32 * smoothstep(.1, .75, round)));
  // Patches differ in age: fresh yellow, deep green, and olive where it is old.
  color *= mix(vec3f(.76, .89, .86), vec3f(1.1, 1.05, .87), smoothstep(.25, .75, .6 * broad + .4 * own));
  color *= .78 + .44 * other;
  color = mix(color * vec3f(.84, .76, .62), color, smoothstep(.02, .35, round));
  let straw = mix(vec3f(.16, .13, .065), vec3f(.43, .39, .23), young);
  return mix(color, straw * (.7 + .5 * own), sat(1.25 * dry - .35 * own + .1 * young));
}

// Lichen: colonies that spread as rings and stop where they meet.

const MAPPED = 0u;
const ROSETTE = 1u;
const BEARD = 2u;
const REDCUP = 3u;
const SUNBURST = 4u;

struct Colony {
  inside: f32, // metres from the rim inward, negative outside
  seam: f32, // metres to the border with the next colony
  seed: f32,
  off: vec3f, // from its middle, on wandering lines
  straight: vec3f, // the same on the stone itself
  reach: f32, // its radius
}

fn faceNoise3(p: vec3f, face: vec3f, scale: f32, at: f32) -> vec3f {
  var w = face * face;
  w *= w;
  w /= w.x + w.y + w.z;
  let q = (p * scale + at) / 512.;
  return
    textureSampleLevel(grain, linear, q.zy, 0.).rgb * w.x
      + textureSampleLevel(grain, linear, q.xz + .062, 0.).rgb * w.y
      + textureSampleLevel(grain, linear, q.xy + .131, 0.).rgb * w.z;
}

// `least` is the size of the smallest colony beside the largest.
fn lichenColony(p: vec3f, n: vec3f, cell: f32, least: f32, hold: f32, salt: f32) -> Colony {
  // Rims wander, more so on a large colony.
  let sway =
    (faceNoise3(p, n, 2.6 / cell, salt) - .5) * cell * .22
      + (faceNoise3(p, n, 9.4 / cell, salt + 5.) - .5) * cell * .1
      + (faceNoise3(p, n, 31. / cell, salt + 9.) - .5) * cell * .036;
  let at = p + sway - n * dot(sway, n);
  var top = Colony(-1., 0., 0., vec3f(0.), vec3f(0.), 0.);
  var next = -1.;
  for (var layer = 0; layer < 2; layer++) {
    let size = cell * select(1., .43, layer == 1);
    let q = shellTurn * (at / size);
    let corner = floor(q - .5);
    for (var i = 0u; i < 8u; i++) {
      let c = corner + vec3f(f32(i & 1u), f32((i >> 1u) & 1u), f32(i >> 2u));
      let seed = mossChance(dot(c, vec3f(23.17, 47.9, 71.3)) + salt + f32(layer) * 19.);
      let d = (q - (c + .2 + .6 * seed)) * shellTurn * size;
      let out = dot(d, n);
      // It starts as a dot when its own chance comes up, and widens for good.
      let reach =
        size
          * .7
          * mix(least, 1., seed.z * seed.z)
          * smoothstep(.72 * seed.y, .72 * seed.y + .4, hold)
          * sqrt(max(0., 1. - 3. * out * out / (size * size)));
      if (reach < size * .03) {
        continue;
      }
      let side = d - n * out;
      let inside = reach - length(side);
      if (inside > top.inside) {
        next = top.inside;
        top = Colony(inside, 0., seed.x, side, side - (at - p), reach);
      } else {
        next = max(next, inside);
      }
    }
  }
  top.seam = .5 * (top.inside - next);
  return top;
}

// One leafy colony, from above. Its lobes fork each time the ring has grown
// twice as long. x: height, y: metres inside the ragged rim, z: depth of the
// grooves between lobes, w: how close to the tips.
fn lichenLobes(d: vec2f, reach: f32, seed: f32, wide: f32) -> vec4f {
  let r = length(d);
  let bend = .035 * sin(r / wide * .9 + seed * 31.) + .02 * sin(r / wide * 2.3 + seed * 17.);
  let turn = atan2(d.y, d.x) / 6.2831853 + .5 + bend * min(1., wide * 3. / max(r, 1e-4));
  let ring = log2(max(1., r * 6.2831853 / (wide * 3.)));
  let fork = floor(ring);
  let wave = turn * 3. * exp2(fork) + seed;
  let x = 2. * fract(wave) - 1.;
  let split = smoothstep(.25, .95, ring - fork);
  let one = 1. - x * x * x * x;
  let two = 2. * abs(x) - 1.;
  let ridge = mix(one, 1. - two * two * two * two, split);
  // Tips end at their own length, rounded.
  let last = floor(log2(max(1., reach * 6.2831853 / (wide * 3.))));
  let tip = turn * 3. * exp2(last) + seed;
  let tx = 2. * fract(tip) - 1.;
  let long = hash(floor(tip) + floor(seed * 977.));
  let inside = reach * (.8 + .2 * long) - r - wide * .55 * tx * tx;
  let tips = 1. - smoothstep(0., wide * 2.4, inside);
  let edge = smoothstep(0., wide * .3, inside);
  // Edges and tips curl up from the stone.
  let height = edge * (.42 + .58 * smoothstep(0., .75, ridge)) * (.62 + .38 * tips);
  return vec4f(height, inside, 1. - smoothstep(.05, .6, ridge), tips);
}

struct Skin {
  color: vec3f,
  height: f32, // metres above the surface
  normal: vec3f,
  rough: f32,
  glow: vec3f, // light that comes through from behind, for a full sun
  cover: f32, // 0 where the surface shows
  place: vec2f, // metres from the middle of the cushion or colony
  seed: f32,
}

// Moss as a skin for a shader that draws its own surface: no thickness at the
// outline, but cushions with their slopes, colour and light through the tips.
// `wet`, `shade` and `amount` go from 0 to 1, `scale` is 1 for life size, and
// `pixel` is metres per pixel. Add `glow` times the sun that shines from behind.
fn mossSkin(
  kind: u32,
  p: vec3f,
  n: vec3f,
  wet: f32,
  shade: f32,
  amount: f32,
  scale: f32,
  seed: f32,
  pixel: f32,
) -> Skin {
  var m = mossBuild(kind);
  m.cell *= scale;
  let ground = sat(.12 + .55 * wet + .35 * shade + .25 * smoothstep(-.35, .75, n.y));
  let hold = patchHold(p, n, ground, 2. * amount, scale, seed);
  var s = Skin(vec3f(0.), 0., n, .92, vec3f(0.), 0., vec2f(0.), 0.);
  if (hold <= 0.) {
    return s;
  }
  let lay =
    Lay(
      m,
      n,
      f32(kind == CURTAIN),
      hold,
      1. - smoothstep(.12, .5, pixel / m.cell),
      1. - smoothstep(.12, .45, pixel / (.37 * m.cell)),
      scale,
    );
  let up = mossUp(n);
  let side = cross(n, up);
  let pile = mossPile(p, lay);
  s.cover =
    smoothstep(-m.shoot * scale * .8, m.shoot * scale * .2, pile.high) * mix(
      .6,
      1.,
      smoothstep(0., .3, pile.round),
    );
  if (s.cover <= 0.) {
    return s;
  }
  let grain = faceNoise3(p, n, 1. / max(.0022 * scale, pixel * 2.6), seed) - .5;
  let own = hash(pile.seed * 91.7 + .3);
  let other = hash(pile.own * 53.1 + 7.);
  let broad = faceNoise(p, n, 2.3, 71.);
  let young = sat(.45 + 1.3 * grain.x);
  s.color =
    mossPigment(m, sat(.6 + .9 * grain.y), young, pile.round, own, other, broad, 0., 0.) * mix(1., .66, wet);
  s.color *= mix(.85, 1., smoothstep(0., .55, pile.round)) * (1. + .6 * grain.z);
  s.height = max(0., pile.high);
  s.normal = normalize(n - pile.slope - .5 * (up * grain.x + side * grain.y));
  s.rough = mix(.92, .42, wet);
  s.glow = m.tip * vec3f(1.25, 1.3, .5) * (.25 + .75 * young) * smoothstep(.2, .7, pile.round) * .5;
  s.place = vec2f(dot(p - pile.home, side), dot(p - pile.home, up));
  s.seed = pile.seed;
  return s;
}

// `wide` is the distance between large colonies, `wet` and `dry` from 0 to 1.
fn lichenSkin(
  kind: u32,
  p: vec3f,
  n: vec3f,
  wet: f32,
  dry: f32,
  hold: f32,
  wide: f32,
  relief: f32,
  pixel: f32,
) -> Skin {
  let up = mossUp(n);
  let side = cross(n, up);
  let small = kind == REDCUP || kind == BEARD;
  let cell = wide * select(select(1., .55, kind == SUNBURST), .3, small);
  let c = lichenColony(p, n, cell, select(.16, .5, kind == MAPPED), hold, f32(kind) * 13. + 7.);
  let d = vec2f(dot(c.off, side), dot(c.off, up));
  let soft = max(pixel * .75, .00035);
  var s =
    Skin(
      vec3f(0.),
      0.,
      n,
      .92,
      vec3f(0.),
      smoothstep(-soft, soft, c.inside),
      vec2f(dot(c.straight, side), dot(c.straight, up)),
      c.seed,
    );
  if (s.cover <= 0.) {
    return s;
  }
  let own = hash(c.seed * 61.7 + 1.3);
  let grit = faceNoise3(p, n, 420., 3.) - .5;
  let broad = faceNoise3(p, n, 60., 9.) - .5;
  let clear = 1. - smoothstep(.0005, .0022, pixel);
  let mid = 1. - smoothstep(.002, .009, pixel);
  if (kind == MAPPED) {
    // A thin black rim runs round each colony, wider where two meet and share it.
    let line =
      (.0004 + .0009 * (.5 + broad.x) + .0003 * own) * mix(1.7, 1., smoothstep(0., .004, c.inside - c.seam));
    let edge = min(c.inside, c.seam);
    let ink = (1. - smoothstep(line - soft, line + soft, edge)) * min(1., 2. * line / max(pixel, 1e-5));
    var crust = mix(vec3f(.31, .325, .12), vec3f(.235, .26, .12), fract(own * 5.));
    if (own > .6) {
      crust = mix(vec3f(.33, .345, .3), vec3f(.225, .24, .215), fract(own * 7.));
    }
    if (own > .86) {
      crust = vec3f(.17, .125, .085);
    }
    let rings = .5 + .5 * sin(c.inside * 760. + 4. * broad.y + own * 9.);
    crust *= .86 + .12 * rings * mid + .4 * broad.z * mid + .12 * grit.x * clear;
    // The oldest part, in the middle, is thick with black fruit.
    let old = smoothstep(.3, .95, c.inside / max(c.reach, .01));
    crust *= 1. - .34 * old;
    s.color = mix(crust, vec3f(.024, .023, .02), .88 * ink);
    s.height = relief * .0009 * (1. - ink);
    s.normal =
      normalize(
        n - (side * (.3 * grit.x + .6 * broad.x) + up * (.3 * grit.y + .6 * broad.y)) * relief * .8 * clear,
      );
  } else {
    let lobe = select(.0068, .0034, kind == SUNBURST || small) * (1. + .5 * (own - .5));
    let here = lichenLobes(d, c.reach, c.seed, lobe);
    let e = max(pixel, lobe * .09);
    let crisp = 1. - smoothstep(lobe * .25, lobe * .9, pixel);
    let tall = lobe * .42 * relief;
    let slope =
      vec2f(
        lichenLobes(d + vec2f(e, 0.), c.reach, c.seed, lobe).x,
        lichenLobes(d + vec2f(0., e), c.reach, c.seed, lobe).x,
      ) - here.x;
    s.cover *= smoothstep(-soft, soft, here.y) * smoothstep(-soft, soft, c.seam - .0002);
    s.height = tall * here.x;
    s.normal =
      normalize(
        n
          - (side * slope.x + up * slope.y) * min(tall / e, 2.2) * crisp
          - (side * grit.x + up * grit.y) * .2 * clear * relief,
      );
    let within = sat(here.y / max(c.reach, .01));
    if (kind == SUNBURST) {
      s.color = mix(vec3f(.74, .23, .006), vec3f(.82, .42, .02), here.w * .8 + .35 * (own - .5));
      s.color = mix(s.color, vec3f(.3, .33, .09), .34 * smoothstep(.55, .9, own) * (1. - here.w));
      s.color *= 1. - .3 * smoothstep(.2, .8, within) * (.5 + broad.x);
    } else {
      let tone = mix(vec3f(.36, .41, .34), vec3f(.29, .35, .31), own);
      s.color = mix(tone * vec3f(.72, .74, .62), tone * 1.12, smoothstep(.62, .0, within));
      s.color =
        mix(
          s.color,
          vec3f(.15, .115, .075),
          .45 * smoothstep(.45, .95, within) * smoothstep(-.1, .25, broad.y),
        );
      if (small) {
        s.color = mix(vec3f(.25, .33, .2), vec3f(.4, .45, .34), own);
      }
    }
    // Pale turned-up rims, dark clefts between the lobes.
    s.color *=
      1. + .32 * here.w * crisp * smoothstep(0., .0016, here.y) + .4 * broad.z * mid + .14 * grit.x * clear;
    s.color *= 1. - (.78 * here.z * crisp + .2 * (1. - crisp));
    s.glow = s.color * .16 * here.w;
  }
  // Wet lichen shows the green of its algae, and dry lichen turns to chalk.
  s.color = mix(s.color, s.color * vec3f(.5, .68, .42), .75 * wet);
  s.color = mix(s.color, mix(vec3f(dot(s.color, vec3f(.3, .6, .1))), s.color, .72) * 1.1, dry * (1. - wet));
  s.rough = mix(.94, .6, wet);
  return s;
}
