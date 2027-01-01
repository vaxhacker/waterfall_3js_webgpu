// Leaves of the crown, their stalk at the bottom. Layers 0 to 2 are sprays for
// the near, 3 and 4 a branch with several of them, 5 a longer one for the far.
// Layer 6 is a dead branch. Coast redwoods have flat rows of needles, giant
// sequoias cords of scales (SEQUOIA).
struct BakeStem {
  q: vec2f,
  share: f32,
  near: f32,
} // place beside a stem and along it, 0 to 1

fn bakeStem(p: vec2f, a: vec2f, dir: vec2f, long: f32, thick: f32) -> BakeStem {
  let q = vec2f(dot(p - a, vec2f(-dir.y, dir.x)), dot(p - a, dir));
  let share = q.y / long;
  return BakeStem(q, share, max(abs(q.x) - thick * (1. - .65 * saturate(share)), max(-q.y, q.y - long)));
}

fn bakeWay(a: f32) -> vec2f {
  return vec2f(sin(a), cos(a));
}

// Young growth at the tip is lighter than the leaves behind it.
fn bakeFresh(tone: f32, share: f32, fresh: f32) -> f32 {
  return tone + fresh * smoothstep(.55, 1., share);
}

// A twig with two flat rows of needles. Sizes are in metres. Brown is how much
// of it has died.
fn bakeTwig(p: vec2f, a: vec2f, dir: vec2f, long: f32, needle: f32, salt: u32, brown: f32) -> BakeLeaf {
  let stem = bakeStem(p, a, dir, long, .0014);
  let q = stem.q;
  if (q.y < -.02 || q.y > long + needle || abs(q.x) > 1.2 * needle) {
    return BakeLeaf(9., 0., 0., 0.);
  }
  let own = bakeDice(vec3u(salt, 31u, 7u));
  let hue = .30 + .22 * own.x;
  let fresh = .42 * smoothstep(.35, .9, own.y) * (1. - brown);
  var best = BakeLeaf(stem.near, .46, .1, max(brown, .8 * (1. - smoothstep(.35, .8, stem.share))));
  let pitch = .0047;
  let hand = select(-1., 1., q.x > 0.);
  let row = floor(q.y / pitch);
  for (var k = -4; k <= 1; k++) {
    let i = row + f32(k);
    let foot = (i + .5 + .25 * hand) * pitch;
    if (foot < 0. || foot > long) {
      continue;
    }
    let dice = bakeDice(vec3u(u32(i + 40.), salt, u32(hand + 2.)));
    let share = foot / long;
    // Needles are longest in the middle of a twig and lie forward at its tip.
    let reach = needle * (.50 + .50 * sin(PI * saturate(.14 + .80 * share))) * (.90 + .20 * dice.x);
    let lean = mix(1.10, .55, smoothstep(.55, 1., share)) + .16 * (dice.y - .5);
    let base = vec2f(0., foot);
    let leaf = bakeBlade(q, base, base + vec2f(hand * sin(lean), cos(lean)) * reach, .00150, .62);
    let rib = exp(-pow((leaf.x + .0015) / .00045, 2.));
    best =
      bakeJoin(
        best,
        BakeLeaf(
          leaf.x,
          bakeFresh(hue + .20 * dice.z, share, fresh),
          .95 - .45 * rib,
          brown * (.75 + .25 * dice.x),
        ),
      );
  }
  return best;
}

// A cord of scale leaves whose tips stand off a little.
fn bakeCord(
  p: vec2f,
  a: vec2f,
  dir: vec2f,
  long: f32,
  half: f32,
  tone: f32,
  fresh: f32,
  brown: f32,
) -> BakeLeaf {
  let stem = bakeStem(p, a, dir, long, half);
  let q = stem.q;
  if (q.y < -.01 || q.y > long || abs(q.x) > 3. * half) {
    return BakeLeaf(9., 0., 0., 0.);
  }
  let hand = select(0., .5, q.x > 0.);
  let scale = fract(q.y / (2.6 * half) + hand);
  let wide = half * (.62 + .75 * scale) * (1. - smoothstep(.86, 1.02, stem.share));
  return BakeLeaf(abs(q.x) - wide, bakeFresh(tone + .22 * (scale - .5), stem.share, fresh), .55, brown);
}

// A twig seen from far away: the outline of its two rows of needles.
fn bakeFeather(
  p: vec2f,
  a: vec2f,
  dir: vec2f,
  long: f32,
  half: f32,
  tone: f32,
  fresh: f32,
  brown: f32,
) -> BakeLeaf {
  let q = vec2f(dot(p - a, vec2f(-dir.y, dir.x)), dot(p - a, dir));
  let share = q.y / long;
  if (share < -.05 || share > 1.05 || abs(q.x) > half) {
    return BakeLeaf(9., 0., 0., 0.);
  }
  let comb = abs(2. * fract((q.y - .55 * abs(q.x)) / .0125) - 1.);
  let wide =
    half
      * smoothstep(-.05, .12, share)
      * pow(max(0., 1.03 - share), .42)
      * mix(.58, 1., smoothstep(.10, .55, comb));
  return BakeLeaf(max(abs(q.x) - wide, -q.y), bakeFresh(tone + .12 * (comb - .5), share, fresh), .85, brown);
}

// How a stem carries its side shoots.
struct BakeShoots {
  pitch: f32, // metres between two on one side
  reach: f32, // length of the longest
  lean: vec2f, // angle from the stem at its foot and at its tip
  start: f32, // bare part of the stem, 0 to 1
  gap: f32, // share that is missing
}

struct BakeShoot {
  at: vec2f,
  dir: vec2f,
  long: f32,
  share: f32,
  dice: vec3f,
  salt: u32,
} // long is 0 for a missing one

fn bakeShoot(s: BakeShoots, q: vec2f, long: f32, k: i32, salt: u32) -> BakeShoot {
  let hand = select(-1., 1., q.x > 0.);
  let i = floor(q.y / s.pitch) + f32(k);
  let foot = (i + .5 + .25 * hand) * s.pitch;
  let share = foot / long;
  let own = salt * 8u + u32(i + 20.) * 2u + u32(hand + 1.) / 2u;
  let dice = bakeDice(vec3u(own, salt + 5u, 3u));
  let angle = mix(s.lean.x, s.lean.y, saturate(share)) + .26 * (dice.z - .5);
  // Long in the lower half, shorter to the tip, and no two alike.
  let shape =
    smoothstep(s.start - .10, s.start + .24, share)
      * mix(1., .20, pow(saturate(share), 1.5))
      * (.70 + .44 * dice.y);
  let none = foot < s.start * long || foot > long * .985 || dice.x < s.gap;
  return
    BakeShoot(
      vec2f(0., foot),
      vec2f(hand * sin(angle), cos(angle)),
      select(s.reach * shape, 0., none),
      share,
      fract(dice * 7.31 + .17),
      own,
    );
}

// A flat spray of the coast redwood, 40 cm wide and 80 cm long. No two twigs
// are alike, and some have fallen, so that light comes through everywhere.
fn bakeSpray(p: vec2f, old: f32, salt: u32) -> BakeLeaf {
  let long = .75;
  let wave = .030 * sin(7. * p.y + f32(salt)) + .012 * sin(17. * p.y + 2. * f32(salt));
  let q = vec2f(p.x - wave * smoothstep(0., .3, p.y), p.y);
  var best = BakeLeaf(bakeStem(q, vec2f(0.), vec2f(0., 1.), long, .0030).near, .40, .05, 1.);
  best = bakeJoin(best, bakeTwig(q, vec2f(0., .60), vec2f(0., 1.), .155, .0130, salt, 0.));
  let shoots = BakeShoots(.037, .165, vec2f(1.10, .58), .03, .10 + .16 * old);
  for (var k = -6; k <= 1; k++) {
    let s = bakeShoot(shoots, q, long, k, salt);
    if (s.long <= .012) {
      continue;
    }
    let brown = step(.95 - .16 * old, s.dice.x + .2 * (.5 - s.share));
    // Every twig bends its own way.
    let side = vec2f(-s.dir.y, s.dir.x);
    let y = dot(q - s.at, s.dir);
    let u = q - side * (s.dice.z - .5) * 3.2 * y * max(0., y);
    best = bakeJoin(best, bakeTwig(u, s.at, s.dir, s.long, mix(.0150, .0115, s.share), s.salt, brown));
    if (s.long > .075) {
      let turn = select(-.75, .75, s.dice.y > .5);
      for (var j = 0u; j < 2u; j++) {
        if (fract(s.dice.x * (5.3 + f32(j))) < .35) {
          continue;
        }
        let a = select(turn, -turn, j == 1u);
        let fork = s.at + s.dir * s.long * select(.34, .60, j == 1u);
        let way = vec2f(s.dir.x * cos(a) + s.dir.y * sin(a), s.dir.y * cos(a) - s.dir.x * sin(a));
        best =
          bakeJoin(
            best,
            bakeTwig(u, fork, way, s.long * select(.50, .36, j == 1u), .0120, s.salt + 900u + j, brown),
          );
      }
    }
  }
  return best;
}

// A brush of cords, as the giant sequoia grows them, with a cone or two.
fn bakeBrush(p: vec2f, old: f32, salt: u32) -> BakeLeaf {
  let long = .62;
  let q = vec2f(p.x - .07 * sin(2.6 * p.y + f32(salt)) * p.y, p.y);
  let stem0 = bakeStem(q, vec2f(0.), vec2f(0., 1.), long, .0042);
  var best = BakeLeaf(stem0.near, .36, .1, .9 * (1. - smoothstep(.15, .7, stem0.share)));
  // Every shoot leans forward, so that their tips end in one rounded front.
  let shoots = BakeShoots(.050, .56, vec2f(.66, .08), .02, mix(.10, .20, old));
  let cords = BakeShoots(.0230, .125, vec2f(.40, .20), .05, .14);
  for (var k = -12; k <= 0; k++) {
    let s = bakeShoot(shoots, q, long, k, salt);
    if (s.long <= .02) {
      continue;
    }
    let brown = old * step(.86, s.dice.x);
    let stem = bakeStem(q, s.at, s.dir, s.long, .0022);
    var u = stem.q;
    if (abs(u.x) > .13 || u.y < -.02 || u.y > s.long + .05) {
      continue;
    }
    u.x -= (s.dice.z - .5) * 1.1 * u.y * max(0., u.y) + .006 * sin(31. * u.y + 9. * s.dice.x);
    let tone = .24 + .30 * s.dice.y;
    let fresh = .55 * s.dice.z * (1. - brown);
    best =
      bakeJoin(
        best,
        bakeCord(
          u,
          vec2f(0.),
          vec2f(0., 1.),
          s.long + .012,
          .0027,
          tone,
          fresh,
          max(brown, .6 * (1. - s.share) * (1. - smoothstep(.1, .5, stem.share))),
        ),
      );
    for (var j = -7; j <= 0; j++) {
      let c = bakeShoot(cords, u, s.long, j, s.salt);
      if (c.long <= .005) {
        continue;
      }
      best =
        bakeJoin(best, bakeCord(u, c.at, c.dir, c.long, .0023, tone + .30 * (c.dice.x - .5), fresh, brown));
    }
  }
  if (old > 0.) {
    for (var i = 0u; i < 2u; i++) {
      let egg = (p - vec2f(select(-.055, .06, i == 1u), .24 + .20 * f32(i))) / vec2f(.021, .028);
      let plate = .5 + .5 * sin(egg.x * 8. + egg.y * 9.) * sin(egg.x * 8. - egg.y * 9.);
      best = bakeJoin(best, BakeLeaf((length(egg) - 1.) * .02 - .004, .25 + .5 * plate, 0., .85));
    }
  }
  return best;
}

// Several sprays of the coast redwood on one branch, as they look from farther
// away: few narrow strips with sky between them. A whole branch is some twenty
// pixels long there, so more strips than these would run together into one leaf.
// `long` is the length of the branch, `spray` that of its longest spray, `pitch`
// the space between two. `teeth` are the twigs on a spray: the space between two,
// their length and half their width.
fn bakeBough(p: vec2f, long: f32, spray: f32, pitch: f32, teeth: vec3f, salt: u32) -> BakeLeaf {
  let own = f32(salt);
  let wave =
    .06 * long * sin(2.4 * p.y / long + own) * p.y / long + .012 * long * sin(9. * p.y / long + 2. * own);
  let q = vec2f(p.x - wave, p.y);
  var best = BakeLeaf(bakeStem(q, vec2f(0.), vec2f(0., 1.), long, .0045 * long).near, .42, .05, 1.);
  let sprays = BakeShoots(pitch, spray, vec2f(1.06, .46), .03, .04);
  let twigs = BakeShoots(teeth.x, teeth.y, vec2f(1.05, .62), .02, .04);
  let half = teeth.z;
  for (var k = -6; k <= 1; k++) {
    let s = bakeShoot(sprays, q, long, k, salt);
    if (s.long <= .04) {
      continue;
    }
    let stem = bakeStem(q, s.at, s.dir, s.long, .0040);
    var u = stem.q;
    if (abs(u.x) > .30 * spray || u.y < -.02 || u.y > s.long + .1) {
      continue;
    }
    u.x -= (s.dice.z - .5) * .55 * u.y * max(0., u.y) / spray;
    let brown = step(.955, s.dice.x);
    let tone = .20 + .34 * s.dice.y;
    best =
      bakeJoin(
        best,
        BakeLeaf(
          max(abs(u.x) - .0036 * (1. - .6 * saturate(u.y / s.long)), max(-u.y, u.y - s.long)),
          .36,
          .05,
          1.,
        ),
      );
    best =
      bakeJoin(best, bakeFeather(u, vec2f(0.), vec2f(0., 1.), s.long + .03, 1.15 * half, tone, .3, brown));
    for (var j = -3; j <= 1; j++) {
      let t = bakeShoot(twigs, u, s.long, j, s.salt);
      if (t.long <= .012) {
        continue;
      }
      let side = vec2f(-t.dir.y, t.dir.x);
      let y = dot(u - t.at, t.dir);
      let v = u - side * (t.dice.z - .5) * 4. * y * max(0., y);
      best =
        bakeJoin(
          best,
          bakeFeather(
            v,
            t.at,
            t.dir,
            t.long,
            half,
            tone + .22 * (t.dice.x - .5),
            .45 * smoothstep(.45, .95, t.dice.y),
            max(brown, step(.97, t.dice.z)),
          ),
        );
    }
  }
  return best;
}

// Half a tuft of the giant sequoia, 1.3 m wide and high: bare stems that fan
// A puff of the giant sequoia from farther away: small brushes on forked twigs,
// 1.3 m wide and high, with a rounded, ragged outline and sky between them.
fn bakeTuft(p: vec2f, salt: u32) -> BakeLeaf {
  var best = BakeLeaf(9., 0., 0., 0.);
  let cords = BakeShoots(.030, .175, vec2f(.62, .28), .05, .08);
  for (var i = 0u; i < 27u; i++) {
    let dice = bakeDice(vec3u(i, 77u + salt, 5u));
    let ring = sqrt((f32(i) + .3 + .6 * dice.x) / 27.);
    let turn = 2.39996 * f32(i) + f32(salt) + .5 * dice.y;
    let foot = vec2f(.44 * ring * cos(turn), .44 + .36 * ring * sin(turn));
    let away = bakeWay(.85 * atan2(foot.x, foot.y + .05) + .9 * (dice.z - .5));
    let long = .24 + .15 * dice.y;
    // The twig that carries it.
    let reach = length(foot);
    best = bakeJoin(best, BakeLeaf(bakeStem(p, vec2f(0.), foot / reach, reach, .0050).near, .34, .05, 1.));
    let q = vec2f(dot(p - foot, vec2f(-away.y, away.x)), dot(p - foot, away));
    if (abs(q.x) > .19 || q.y < -.03 || q.y > long + .06) {
      continue;
    }
    let tone = .20 + .36 * dice.y;
    best = bakeJoin(best, bakeCord(q, vec2f(0.), vec2f(0., 1.), long + .03, .0085, tone, .35, 0.));
    for (var k = -6; k <= 0; k++) {
      let c = bakeShoot(cords, q, long, k, 200u + 20u * salt + i);
      if (c.long <= .01) {
        continue;
      }
      best =
        bakeJoin(
          best,
          bakeCord(
            q,
            c.at,
            c.dir,
            c.long,
            .0085,
            tone + .26 * (c.dice.x - .5),
            .5 * c.dice.y,
            step(.96, c.dice.z),
          ),
        );
    }
  }
  return best;
}

// A dead branch, .9 m wide and 1.8 m long. Few of its needles still hang on.
fn bakeDead(p: vec2f) -> BakeLeaf {
  let long = 1.7;
  let q = vec2f(p.x - .10 * sin(3.1 * p.y + 1.) * p.y, p.y);
  var best = BakeLeaf(bakeStem(q, vec2f(0.), vec2f(0., 1.), long, .0125).near, .45, 0., .8);
  let shoots = BakeShoots(.17, .50, vec2f(1.15, .75), .06, .24);
  let twigs = BakeShoots(.085, .17, vec2f(1.05, .7), .18, .36);
  for (var k = -4; k <= 1; k++) {
    let s = bakeShoot(shoots, q, long, k, 411u);
    if (s.long <= .03) {
      continue;
    }
    let stem = bakeStem(q, s.at, s.dir, s.long, .0062);
    best = bakeJoin(best, BakeLeaf(stem.near, .35 + .3 * s.dice.x, 0., .8));
    for (var j = -3; j <= 1; j++) {
      let t = bakeShoot(twigs, stem.q, s.long, j, s.salt);
      if (t.long <= .01) {
        continue;
      }
      best =
        bakeJoin(
          best,
          BakeLeaf(bakeStem(stem.q, t.at, t.dir, t.long, .0040).near, .35 + .3 * t.dice.x, 0., .8),
        );
      if (t.dice.y > .86) {
        best = bakeJoin(best, bakeFeather(stem.q, t.at, t.dir, t.long, .014, .35, 0., .8));
      }
    }
  }
  return best;
}

@compute @workgroup_size(8, 8)
fn bakeSprays(@builtin(global_invocation_id) id: vec3u) {
  let size = textureDimensions(bakeTo);
  if (any(id.xy >= size)) {
    return;
  }
  var sum = vec4f(0.);
  for (var i = 0u; i < 16u; i++) {
    let uv = (vec2f(id.xy) + bakeSub(i)) / vec2f(size);
    let q = vec2f(uv.x - .5, 1. - uv.y);
    let k = id.z;
    let old = f32(k == 2u);
    var leaf: BakeLeaf;
    if (k == 6u) {
      leaf = bakeDead(q * vec2f(.9, 1.8) - vec2f(0., .02));
    } else if (SEQUOIA > 0.) {
      if (k < 3u) {
        leaf = bakeBrush(q * vec2f(.45, .90) - vec2f(0., .012), old, 57u + k * 13u);
      } else {
        leaf = bakeTuft(q * 1.3 - vec2f(0., .02), k);
      }
    } else if (k < 3u) {
      leaf = bakeSpray(q * vec2f(.40, .80) - vec2f(0., .012), old, 3u + k * 13u);
    } else if (k < 5u) {
      leaf =
        bakeBough(
          q * vec2f(.8, 1.6) - vec2f(0., .015),
          1.50,
          .42,
          .170,
          vec3f(.034, .066, .0190),
          5u + k * 17u,
        );
    } else {
      // Low draws no soft edges. Its needles are larger, or each would be a lone
      // pixel that sparkles when the camera turns.
      let teeth = select(vec3f(.060, .100, .0300), vec3f(.110, .130, .0420), size.x <= 256u);
      leaf = bakeBough(q * vec2f(1.1, 2.6) - vec2f(0., .02), 2.46, .74, .270, teeth, 11u);
    }
    if (leaf.near < 0.) {
      sum += vec4f(leaf.tone, leaf.thin, leaf.wood, 1.);
    }
  }
  textureStore(bakeTo, id.xy, id.z, bakeMean(sum));
}
