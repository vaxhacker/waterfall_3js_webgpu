// What the forest floor is made of. Leaves have their stalk at the bottom:
// red holds the tone, green how thin the leaf is, 0 for its stalk, blue
// which way it is folded, alpha the leaf itself.
//   0 a frond of sword fern       1 a branch of young hemlock
//   2 small things, two in a row  3 a tile of litter: root of the colour, height
//   4 a tile of rotten wood: height, two slopes, 0 gray to 1 red
const BAKE_LITTER = vec2f(1., 2.); // metres in one tile, as RED_LITTER
const BAKE_WOOD = vec2f(.8, 1.6); // as RED_ROTTEN
const BAKE_WOOD_DEEP = .06; // metres from its highest to its lowest

fn bakeSpan(p: vec2f, a: vec2f, b: vec2f) -> vec3f {
  // metres off the line, share along it, side
  let d = b - a;
  let t = clamp(dot(p - a, d) / dot(d, d), 0., 1.);
  let off = p - a - d * t;
  return vec3f(length(off), t, sign(off.x * d.y - off.y * d.x));
}

// A twig along y with two rows of needles that lean toward its tip, no two of
// the same length. x is the distance, y a random number of the needle, z the
// share along it, w 1 on the twig.
fn bakeComb(
  p: vec2f,
  long: f32,
  pitch: f32,
  needle: f32,
  half: f32,
  lean: f32,
  bare: f32,
  salt: u32,
) -> vec4f {
  let twig = max(abs(p.x) - half * mix(1.15, .5, saturate(p.y / long)), max(-p.y, p.y - long));
  let hand = select(0., 1., p.x > 0.);
  let away = abs(p.x);
  let at = p.y - lean * away + .5 * hand * pitch;
  let i = floor(at / pitch);
  let c = bakeDice(vec3u(u32(i + 40.), salt, u32(hand)));
  let share = (i + .5) * pitch / long;
  if (share < .03 || share > 1.02 || c.y < bare) {
    return vec4f(twig, .5, 0., 1.);
  }
  let reach = needle * (.62 + .38 * c.x) * smoothstep(-.12, .16, share) * sqrt(saturate(1.12 - share));
  let t = away / max(.0001, reach);
  let near =
    max(
      (abs(at - (i + .5) * pitch) - half * (.8 + .4 * c.z) * sqrt(max(0., 1. - t * t))) / sqrt(
        1. + lean * lean,
      ),
      away - reach,
    );
  if (twig < near) {
    return vec4f(twig, .5, 0., 1.);
  }
  return vec4f(near, c.z, t, 0.);
}

// A sword fern frond, 17 cm wide and 96 cm long.
fn bakeFern(p: vec2f) -> BakeLeaf {
  let stalk = max(abs(p.x) - mix(.0040, .0009, p.y / .94), max(-p.y, p.y - .94));
  var best = BakeLeaf(stalk, .55, 0., .5);
  let hand = select(-1., 1., p.x > 0.);
  let pitch = .0188;
  for (var k = -2; k <= 1; k++) {
    let i = floor(p.y / pitch) + f32(k);
    let foot = (i + .5 + .25 * hand) * pitch;
    if (foot < .035 || foot > .935) {
      continue;
    }
    let c = bakeDice(vec3u(u32(i + 9.), 71u, u32(hand + 2.)));
    let share = foot / .94;
    let reach =
      .081
        * smoothstep(-.06, .25, share)
        * pow(1. - share, .60)
        * 1.24
        * (.90 + .16 * c.x)
        * select(1., .45, c.z < .03);
    let a = vec2f(hand * .002, foot);
    let b = a + vec2f(hand * reach * .96, reach * (.14 + .42 * share + .16 * (c.y - .5)));
    let s = bakeSpan(p, a, b);
    let t = s.y;
    let upper = step(0., -s.z * hand);
    // One ear at the base points to the tip of the frond, and the edge is toothed.
    let ear = .0046 * exp(-pow((t - .07) / .06, 2.)) * upper;
    let teeth = .0005 * (abs(fract(t * reach / .0042) * 2. - 1.) - .5);
    let wide =
      (.0067 * pow(1. - t, .50) * smoothstep(-.04, .07, t) + ear) * min(
        1.,
        .25 + reach / .036,
      ) + teeth * step(t, .92);
    let near = s.x - wide;
    let vein = exp(-pow(s.x / .0009, 2.));
    let edge = saturate(s.x / max(.0005, wide));
    best =
      bakeJoin(
        best,
        BakeLeaf(
          near,
          .38 + .30 * c.y + .16 * vein - .10 * t + .10 * edge,
          .85 - .25 * vein,
          .5 - .5 * s.z * hand * edge,
        ),
      );
  }
  return best;
}

// A flat branch of young hemlock, 24 cm wide and 48 cm long, its needles of every length.
fn bakeHemlock(at: vec2f) -> BakeLeaf {
  let p = vec2f(at.x - .010 * sin(at.y * 11.), at.y);
  var best = BakeLeaf(9., .5, .5, .5);
  let main = bakeComb(p, .465, .0052, .0140, .0017, .35, .06, 301u);
  best = BakeLeaf(main.x, .42 + .40 * main.y + .18 * smoothstep(.6, 1., p.y / .46), mix(.8, 0., main.w), .5);
  let hand = select(-1., 1., p.x > 0.);
  let pitch = .030;
  for (var k = -4; k <= 0; k++) {
    let i = floor(p.y / pitch) + f32(k);
    let foot = (i + .5 + .25 * hand) * pitch;
    if (foot < .02 || foot > .43) {
      continue;
    }
    let c = bakeDice(vec3u(u32(i + 9.), 311u, u32(hand + 2.)));
    let share = foot / .465;
    let long = .122 * pow(1. - share, .62) * (.72 + .36 * c.x) * smoothstep(-.10, .12, share);
    let turn = (.86 + .20 * (c.y - .5)) * hand;
    let d = p - vec2f(0., foot);
    var q = vec2f(d.x * cos(turn) - d.y * sin(turn), d.x * sin(turn) + d.y * cos(turn));
    q.x += hand * .9 * q.y * q.y; // it bends toward the tip
    let twig = bakeComb(q, long, .0049, .0138, .0017, .40, .05, 313u + u32(i + 20.) * 2u + u32(hand + 1.));
    // Growth of this year at the ends is paler.
    let fresh = smoothstep(.55, 1., q.y / max(.01, long));
    best =
      bakeJoin(
        best,
        BakeLeaf(
          twig.x,
          .34 + .34 * twig.y + .32 * fresh,
          mix(.8, .0, twig.w),
          .5 + .5 * hand * (share - .5),
        ),
      );
  }
  return best;
}

// One folded heart of redwood sorrel, its joint below. q runs from -.5 to .5.
fn bakeHeart(q: vec2f) -> BakeLeaf {
  let p = vec2f(abs(q.x), q.y + .47);
  // From a point at the joint to a round lobe.
  let a = vec2f(.0, .015);
  let b = vec2f(.205, .665);
  let s = bakeSpan(p, a, b);
  let near = s.x - mix(.015, .235, s.y);
  let vein = exp(-pow(p.x / .016, 2.));
  let ribs = .5 + .5 * cos(62. * (p.x * .9 - .35 * p.y));
  let pale =
    exp(-pow((p.x - .42 * p.y + .05) / .055, 2.)) * smoothstep(.12, .40, p.y) * smoothstep(.85, .6, p.y);
  return
    BakeLeaf(
      near,
      .44 + .30 * pale + .22 * vein - .06 * ribs + .10 * smoothstep(-.05, 0., near),
      .9 - .35 * vein,
      .5 + .5 * sign(q.x) * saturate(p.x * 3.),
    );
}

fn bakeTurned(q: vec2f, a: f32) -> vec2f {
  return vec2f(cos(a) * q.x + sin(a) * q.y, cos(a) * q.y - sin(a) * q.x);
}

// The small things. Column and row of the cell, q from -.5 to .5 across it.
fn bakeSmall(cell: vec2u, q: vec2f) -> BakeLeaf {
  var best = BakeLeaf(9., .5, .5, .5);
  let id = cell.x + 2u * cell.y;
  switch id {
    case 0u: {
      return bakeHeart(q);
    }
    case 1u: {
      // a whole leaf from above
      for (var k = 0u; k < 3u; k++) {
        var leaf = bakeHeart((bakeTurned(q, f32(k) * 2.0944 + .35) - vec2f(0., .235)) / .47);
        leaf.near *= .47;
        best = bakeJoin(best, leaf);
      }
      return best;
    }
    case 2u, 3u: {
      // twigs of redwood that have come down with all their needles
      let p = vec2f(q.x - .05 * sin(5. * q.y + f32(id)), q.y + .47);
      let c = bakeComb(p, .93, .047, .150, .0105, .55, .14, 401u + id);
      best = BakeLeaf(c.x, .25 + .60 * c.y, mix(.5, 0., c.w), .5);
      if (id == 3u) {
        for (var k = 0u; k < 3u; k++) {
          let hand = select(-1., 1., k == 1u);
          let foot = .16 + .19 * f32(k);
          let r = bakeTurned(p - vec2f(0., foot), .78 * hand);
          let side = bakeComb(r, .50 - .10 * f32(k), .045, .120, .0095, .55, .16, 411u + k);
          best = bakeJoin(best, BakeLeaf(side.x, .22 + .62 * side.y, mix(.5, 0., side.w), .5));
        }
      }
      return best;
    }
    case 4u: {
      // a cone: shields that grew in two spirals
      let p = q / vec2f(.40, .44);
      let r = length(p);
      let up = sqrt(max(0., 1. - r * r));
      let round = atan2(p.x, up) / (2. * PI);
      let high = asin(clamp(p.y, -1., 1.)) / PI;
      let w = vec2f(round * 9. + high * 4.5, high * 7.);
      let shift = vec2f(.5 * (floor(w.y) - 2. * floor(.5 * floor(w.y))), 0.);
      let f = fract(w + shift) - .5;
      let c = bakeDice(vec3u(vec2u(floor(w + shift) + 20.), 421u));
      let shield = max(abs(f.x) * 1.05 + .25 * abs(f.y), abs(f.y) * 1.25);
      let gap = smoothstep(.40, .50, shield);
      let fold = exp(-pow(f.y / .07, 2.)) * step(abs(f.x), .33);
      let lit = .30 + .70 * saturate(.55 * up + .45 * p.y + .25 * p.x);
      return
        BakeLeaf(
          (r - 1. + .05 * gap) * .4,
          lit * mix(.62 + .30 * c.x - .28 * fold, .10, gap),
          0.,
          .5 + .4 * p.x,
        );
    }
    case 5u: {
      // a leaf of tanoak, brown
      let p = vec2f(q.x - .03 * sin(6. * q.y), (q.y + .47) / .94);
      let wide =
        .235 * pow(sin(PI * pow(saturate(p.y), .82)), .8) + .010 * (abs(fract(p.y * 13.) * 2. - 1.) - .5);
      let stalk = max(abs(p.x) - .012, max(-p.y, p.y - .16));
      let vein =
        exp(-pow(p.x / .012, 2.)) + .7 * exp(-pow((fract((p.y - .55 * abs(p.x)) * 13.) - .5) / .10, 2.));
      best =
        BakeLeaf(
          max(abs(p.x) - wide, max(.06 - p.y, p.y - 1.)),
          .50 - .20 * min(1., vein) + .18 * bakeNoise(q + .5, vec2i(9), 431u),
          .3,
          .5 + .5 * clamp(p.x * 5., -1., 1.),
        );
      return bakeJoin(best, BakeLeaf(stalk, .35, 0., .5));
    }
    case 6u: {
      // a flake of bark, torn at both ends
      let edge =
        .30
          + .05 * bakeNoise(vec2f(.5, q.y + .5), vec2i(3, 9), 441u)
          + .03 * bakeNoise(vec2f(.5, q.y + .5), vec2i(3, 40), 442u);
      let end = .36 + .11 * bakeNoise(vec2f(q.x + .5, .5), vec2i(34, 2), 443u);
      let strand = bakeNoise(q + .5, vec2i(52, 5), 444u);
      return BakeLeaf(max(abs(q.x) - edge, abs(q.y) - end), .22 + .70 * strand, 0., .5 + .5 * (strand - .5));
    }
    default: {
      // moss from the side: shoots that rise from the edge below
      for (var k = 0u; k < 7u; k++) {
        let c = bakeDice(vec3u(k, 451u, 3u));
        let foot = -.40 + .80 * (f32(k) + .6 * (c.x - .5)) / 6.;
        let long = .42 + .50 * c.y;
        let p = vec2f(q.x - foot - .55 * (c.z - .5) * pow(max(0., q.y + .5), 2.), q.y + .5);
        let shoot = bakeComb(p, long, .030, .055, .010, .9, .0, 461u + k);
        best =
          bakeJoin(
            best,
            BakeLeaf(shoot.x, .16 + .30 * shoot.y + .50 * smoothstep(.1, 1., p.y / long), .7, .5),
          );
      }
      return best;
    }
  }
}

// Litter: what the trees drop, lying on what they dropped before.
struct BakeLitter {
  paint: vec3f,
  high: f32,
}

fn bakeLay(under: BakeLitter, paint: vec3f, high: f32, near: f32, soft: f32) -> BakeLitter {
  // Whatever lies on top keeps the light off what is beside it.
  let shade = mix(.42, 1., smoothstep(0., 4.5 * soft, near));
  var c = BakeLitter(under.paint * mix(shade, 1., step(near, 0.)), under.high);
  let on = 1. - smoothstep(-.5 * soft, .5 * soft, near);
  return BakeLitter(mix(c.paint, paint, on), mix(c.high, high, on));
}

fn bakeBrown(age: f32, own: f32) -> vec3f {
  // Fallen this summer, last year, long ago.
  let fresh = mix(vec3f(.225, .118, .056), vec3f(.215, .138, .080), own);
  let old = mix(vec3f(.090, .050, .030), vec3f(.138, .092, .060), own);
  return mix(fresh, old, smoothstep(.15, .75, age));
}

fn bakeLitterTile(uv: vec2f) -> BakeLitter {
  let q = uv * BAKE_LITTER;
  let crumb = .55 * bakeNoise(uv, vec2i(60, 120), 501u) + .45 * bakeNoise(uv, vec2i(170, 340), 502u);
  var top = BakeLitter(vec3f(.044, .028, .019) * (.35 + 1.3 * crumb), .10 + .16 * crumb);
  for (var layer = 0u; layer < 7u; layer++) {
    let deep = f32(layer) / 6.;
    // Single needles between the twigs.
    let few = vec2i(24, 48);
    let g = uv * vec2f(few);
    let c0 = vec2i(floor(g));
    for (var y = -1; y <= 1; y++) {
      for (var x = -1; x <= 1; x++) {
        let at = c0 + vec2i(x, y);
        let a = bakeCell(at, few, 510u + 3u * layer);
        let b = bakeCell(at, few, 511u + 3u * layer);
        let d = (g - vec2f(at) - a.xy) / vec2f(few) * BAKE_LITTER;
        let r = bakeTurned(d, 6.2832 * a.z);
        let long = .0045 + .0055 * b.x;
        let near =
          max(
            abs(r.x - 14. * r.y * r.y * (b.y - .5)) - .00085 * sqrt(max(0., 1. - pow(r.y / long, 2.))),
            abs(r.y) - long,
          );
        top =
          bakeLay(
            top,
            bakeBrown(1. - deep * b.z, b.y) * (.80 + .55 * deep),
            .16 + .62 * deep + .04 * b.x,
            near,
            .0011,
          );
      }
    }
    // Twigs with their needles.
    let many = vec2i(8, 16);
    let h = uv * vec2f(many);
    let c1 = vec2i(floor(h));
    for (var y = -1; y <= 1; y++) {
      for (var x = -1; x <= 1; x++) {
        let at = c1 + vec2i(x, y);
        let a = bakeCell(at, many, 540u + 3u * layer);
        let b = bakeCell(at, many, 541u + 3u * layer);
        if (b.z < .22) {
          continue;
        }
        let d = (h - vec2f(at) - a.xy) / vec2f(many) * BAKE_LITTER;
        let long = mix(.055, .135, b.x);
        var r = bakeTurned(d, 6.2832 * a.z) + vec2f(0., .5 * long);
        r.x += 5. * (b.y - .5) * r.y * r.y;
        if (abs(r.x) > .020 || r.y < -.004 || r.y > long + .012) {
          continue;
        }
        let comb =
          bakeComb(
            r,
            long,
            .0056,
            .0165,
            .00080,
            .55,
            .10 + .45 * (1. - deep) * b.y,
            560u + u32(at.x + 9) * 3u + layer,
          );
        let paint =
          mix(bakeBrown(1.15 - 1.0 * deep * b.z, comb.y), vec3f(.085, .040, .022), comb.w)
            * (.75 + .60 * deep)
            * (.80 + .40 * comb.y);
        top = bakeLay(top, paint, .20 + .64 * deep + .10 * comb.w - .05 * comb.z, comb.x, .0012);
      }
    }
  }
  // Bare sticks, few and long.
  let wide = vec2i(3, 6);
  let s = uv * vec2f(wide);
  let c2 = vec2i(floor(s));
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let at = c2 + vec2i(x, y);
      let a = bakeCell(at, wide, 590u);
      let b = bakeCell(at, wide, 591u);
      if (b.z < .45) {
        continue;
      }
      let d = (s - vec2f(at) - a.xy) / vec2f(wide) * BAKE_LITTER;
      var r = bakeTurned(d, 6.2832 * a.z);
      r.x += .006 * sin(38. * r.y + 9. * b.x) + .9 * (b.y - .5) * r.y * r.y;
      let long = mix(.05, .15, b.x);
      let thick = mix(.0016, .0038, b.y) * (1. - .4 * r.y / long);
      let round = sqrt(max(0., 1. - pow(r.x / thick, 2.)));
      top =
        bakeLay(
          top,
          mix(vec3f(.130, .092, .068), vec3f(.215, .170, .135), b.y) * (.35 + .65 * round),
          .72 + .28 * round,
          max(abs(r.x) - thick, abs(r.y) - long),
          .0014,
        );
    }
  }
  return top;
}

// Rotten wood, its grain along v. Long slabs come away, checks open along the
// grain, and brown rot breaks what is left into blocks.
fn bakeRotten(at: vec2f) -> vec2f {
  let uv =
    vec2f(
      at.x + .020 * (bakeNoise(at, vec2i(3, 4), 601u) - .5) + .006 * (bakeNoise(at, vec2i(9, 11), 602u) - .5),
      at.y,
    );
  let slab = bakeStripes(uv, 7., vec2i(5, 3), 1., 610u);
  let flake = bakeStripes(uv, 19., vec2i(12, 6), 1.2, 620u);
  let fibre =
    .5 * bakeNoise(uv, vec2i(120, 9), 603u)
      + .3 * bakeNoise(uv, vec2i(260, 18), 604u)
      + .2 * bakeNoise(uv, vec2i(410, 44), 605u);
  let rot =
    smoothstep(.46, .64, .62 * bakeNoise(uv, vec2i(4, 3), 606u) + .38 * bakeNoise(uv, vec2i(11, 8), 607u));
  // Where a slab has gone, the wood lies a finger lower.
  let gone =
    smoothstep(
      .42,
      .50,
      bakeNoise(uv + vec2f(0., .31 * floor(slab.x * 2.)), vec2i(7, 3), 608u) + .10 * (fibre - .5),
    );
  var h =
    .70
      - .20 * gone
      + .12 * smoothstep(0., .5, bakeRidge(flake)) * smoothstep(.02, .2, flake.y)
      + .42 * (fibre - .5);
  // Checks: narrow, deep, and as long as a hand or an arm.
  let line = bakeStripes(uv + vec2f(.013, 0.), 11., vec2i(8, 3), 1.1, 630u);
  let open = smoothstep(.44, .72, bakeNoise(uv, vec2i(9, 4), 609u)) * smoothstep(.05, .25, line.y);
  h -= .58 * open * (1. - smoothstep(.02, .17, bakeRidge(line)));
  // Blocks: each column cracks across at heights and distances of its own, and some cracks never opened.
  let column = uv.x * 13. + .6 * bakeNoise(uv, vec2i(6, 9), 641u);
  let own = bakeCell(vec2i(i32(floor(column)), 0), vec2i(13, 1), 643u);
  let rows = round(mix(9., 21., own.x));
  let across =
    uv.y * rows + own.y + 1.9 * bakeNoise(uv, vec2i(14, 6), 640u) + .5 * bakeNoise(uv, vec2i(31, 17), 644u);
  let rung = bakeCell(vec2i(i32(floor(column)), i32(floor(across + .5))), vec2i(13, i32(rows)), 645u);
  let cut = abs(fract(across + .5) - .5) * 2.;
  let beside = 1. - abs(2. * fract(column) - 1.);
  let joint =
    max(
      (1. - smoothstep(.03, .20, cut)) * smoothstep(.30, .55, rung.x),
      .8 * (1. - smoothstep(.04, .22, beside)),
    );
  h -= rot * (.07 + .24 * joint);
  let tone =
    .34 + .32 * rot + .07 * gone + .40 * (fibre - .5) + .20 * (bakeNoise(uv, vec2i(5, 2), 642u) - .5);
  return vec2f(saturate(h), saturate(tone));
}

@compute @workgroup_size(8, 8)
fn bakeFloor(@builtin(global_invocation_id) id: vec3u) {
  let dims = textureDimensions(bakeTo);
  if (any(id.xy >= dims)) {
    return;
  }
  let size = vec2f(dims);
  if (id.z == 3u) {
    var paint = vec3f(0.);
    var high = 0.;
    for (var i = 0u; i < 2u; i++) {
      let c = bakeLitterTile((vec2f(id.xy) + .25 + .5 * vec2f(f32(i), f32(i))) / size);
      paint += .5 * c.paint;
      high += .5 * c.high;
    }
    textureStore(bakeTo, id.xy, id.z, vec4f(sqrt(paint), high));
    return;
  }
  if (id.z == 4u) {
    let uv = (vec2f(id.xy) + .5) / size;
    let here = bakeRotten(uv);
    let step = 1. / size;
    let slope =
      vec2f(bakeRotten(uv + vec2f(step.x, 0.)).x - here.x, bakeRotten(uv + vec2f(0., step.y)).x - here.x)
        * BAKE_WOOD_DEEP
        * size
        / BAKE_WOOD;
    textureStore(bakeTo, id.xy, id.z, vec4f(here.x, saturate(.5 + slope / 6.), here.y));
    return;
  }
  // Leaves. Bare places take the colour of the nearest leaf, so that no edge turns dark.
  var sum = vec4f(0.);
  var beside = vec3f(.5);
  for (var i = 0u; i < 16u; i++) {
    let uv = (vec2f(id.xy) + bakeSub(i)) / size;
    let q = vec2f(uv.x - .5, 1. - uv.y);
    var leaf: BakeLeaf;
    if (id.z == 0u) {
      leaf = bakeFern(q * vec2f(.17, .96) - vec2f(0., .012));
    } else if (id.z == 1u) {
      leaf = bakeHemlock(q * vec2f(.24, .48) - vec2f(0., .006));
    } else {
      let cell = uv * vec2f(2., 4.);
      leaf = bakeSmall(vec2u(cell), (fract(cell) - .5) * vec2f(1.04, -1.04));
    }
    beside = vec3f(leaf.tone, leaf.thin, leaf.wood);
    if (leaf.near < 0.) {
      sum += vec4f(beside, 1.);
    }
  }
  textureStore(bakeTo, id.xy, id.z, select(vec4f(beside, 0.), bakeMean(sum), sum.a > 0.));
}
