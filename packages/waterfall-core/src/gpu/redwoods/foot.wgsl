// The foot of a redwood: buttresses with their folds, burl skirts, the cave
// that a fire left, roots that creep away over the ground, shoots in rings, and
// the needles and bark that pile up where the trunk stands in the ground.

// Fades with the height over a length, both as shares of the radius, and goes
// on growing a little under the ground.
fn redFade(x: f32, far: f32) -> f32 {
  return select(exp(-x / far), 1. - .35 * x, x < 0.);
}

// The folds: a crest at every odd quarter turn of this angle, a crease between.
// foot.ts finds the crests with the same line.
fn redFolds(t: RedTree, a: f32) -> f32 {
  let s = t.own.x;
  return .5 * t.own.y * (a + .20 * sin(2. * a + s * 17.) + .13 * sin(3. * a + s * 41.)) + s * 9.;
}

// How far each buttress stands out, as in foot.ts.
fn redStrong(t: RedTree, a: f32) -> f32 {
  return .76 + .28 * sin(a + t.own.x * 23.) + .2 * sin(2. * a + t.own.x * 31.);
}

// The mouth of the cave: 0 in its middle, 1 at its edge. A sill of wood closes
// it under the ground.
const RED_MOUTH = 1.35; // from a wedge at 1 to an oval at 2

fn redMouthTall(t: RedTree) -> f32 {
  return t.foot.w * mix(.62, 1.85, t.own.w);
}

// Half of its width in radians. Either side (-1 or 1) wanders for itself.
fn redMouthWide(t: RedTree, hand: f32, up: f32) -> f32 {
  let v = 1.15 * up / t.foot.w + t.own.x * 83.;
  return
    mix(.15, .43, t.own.w) * (1.
      + .62 * (noise(vec2f(v, 37.7 * hand + 90.)) - .5)
      + .30 * (noise(vec2f(2.7 * v, 51.3 * hand + 90.)) - .5));
}

fn redMouthLean(t: RedTree, up: f32) -> f32 {
  return .16 * (sin(2.6 * up / redMouthTall(t) + t.own.x * 9.) - sin(t.own.x * 9.)) * t.own.w;
}

fn redMouthRise(t: RedTree, up: f32) -> f32 {
  return pow(max(0., up / redMouthTall(t)), RED_MOUTH) + pow(max(0., -(up + .12) / .45), RED_MOUTH);
}

fn redArch(t: RedTree, a: f32, up: f32) -> f32 {
  let turn = redTurn(a - t.own.z - redMouthLean(t, up));
  let side = abs(turn) / redMouthWide(t, select(-1., 1., turn >= 0.), up);
  return pow(pow(side, RED_MOUTH) + redMouthRise(t, up), 1. / RED_MOUTH);
}

fn redBurnt(t: RedTree) -> bool {
  return t.own.w > 0. && t.wood.x < 2.;
}

// The edge of the wood tears along its fibres, in splinters of any width: a few
// hang far down, most are short, and some have broken off square. It never
// widens the mouth by more than .31, which trunk.ts counts on.
fn redRag(t: RedTree, a: f32, up: f32, pixel: f32) -> f32 {
  let x = redTurn(a - t.own.z - redMouthLean(t, up)) * t.foot.w;
  let s = t.own.x * 77.;
  let high = saturate(up / redMouthTall(t));
  let broad =
    .22 * (noise(vec2f(x * 3.1 + s, up * .8)) - .5) + .14 * (noise(vec2f(x * 9.7 + s, up * 1.3)) - .5);
  // They hang straight down from above and end well over the ground, or one
  // would cross the mouth like a bar.
  let u = x * 6.3 + 3.4 * noise(vec2f(x * 1.9 - s, s)) + .12 * noise(vec2f(x * 8.3 + s, up * 2.7));
  let c = floor(u);
  let long = hash(c * 7.13 + s);
  let snapped = hash(c * 3.71 - s);
  // One side of a splinter is steeper than the other.
  let tip = mix(.18, .82, hash(c * 5.39 + s));
  let f = u - c;
  let wedge = min(f / tip, (1. - f) / (1. - tip));
  let splinter =
    min(wedge, mix(.25, 1.2, snapped)) * (.05 + .42 * long * long * long) * saturate(1.8 * high - .80);
  var fine = 0.;
  if (pixel < .016) {
    fine =
      .10
        * (noise(vec2f(x * 43. - s, up * 3.)) - .5)
        * (1. - smoothstep(.005, .016, pixel))
        * smoothstep(.35, .85, high);
  }
  return (broad + splinter * (1. - smoothstep(.03, .09, pixel)) + fine) * (.7 + .6 * high);
}

// Lumps that press against each other, 0 to about 1. q counts lumps.
fn redLumps(q: vec2f, salt: f32) -> f32 {
  let c = floor(q);
  var top = 0.;
  for (var i = 0u; i < 9u; i++) {
    let at = c + vec2f(f32(i % 3u), f32(i / 3u)) - 1.;
    let k = dot(at, vec2f(17.31, 59.73)) + salt;
    let one = hash(k);
    let two = hash(k + 7.1);
    let d = q - at - .15 - .7 * vec2f(one, two);
    let size = .42 + .48 * fract(one * 7.7 + two * 3.3);
    let b = 1. - dot(d, d) / (size * size);
    if (b <= 0.) {
      continue;
    }
    let high = size * sqrt(b);
    let w = saturate(.5 + .5 * (high - top) / .10);
    top = mix(top, high, w) + .05 * w * (1. - w);
  }
  return top;
}

// Burls upon burls, 0 between them.
fn redBurlSkin(q: vec2f, seed: f32) -> f32 {
  let sway = vec2f(noise(q * .9 + seed * 90.), noise(q * .9 + seed * 90. + 7.7)) - .5;
  let at = q * vec2f(1., .86) + .8 * sway;
  return 1.15 * redLumps(at, seed * 431.) + .34 * redLumps(at * 2.7 + 3.3, seed * 211.) - .14;
}

// Where a skirt of burls hangs on the foot: 0 beside it, 1 within.
struct RedSkirt {
  near: f32,
  at: vec2f,
}

fn redSkirt(t: RedTree, a: f32, x: f32) -> RedSkirt {
  let s = t.own.x;
  if (redSequoia() == 1. || t.wood.x != 0. || t.foot.w < .7 || x > 2.4 || hash(s * 83.1) > .72) {
    return RedSkirt(0., vec2f(0.));
  }
  let side = select(-1., 1., hash(s * 37.7) > .5);
  let off = redTurn(a - t.own.z - side * (1.05 + .6 * hash(s * 59.3)));
  let wide = .42 + .45 * hash(s * 71.9);
  let top = .75 + 1.05 * hash(s * 29.3);
  let edge = length(vec2f(off / wide, (x - .42 * top) / (.62 * top)));
  return RedSkirt(1. - smoothstep(.35, 1.05, edge), vec2f(off * 1.35, x) * t.foot.w);
}

// Add the foot to a trunk of radius trunk.r.
fn redFootShape(t: RedTree, a: f32, h: f32, trunk: RedShape) -> RedShape {
  if (t.wood.x == 2.) {
    return trunk;
  }
  let R = t.foot.w;
  let x = redUp(t, a, h) / R;
  if (x > 13.) {
    return trunk;
  }
  var s = trunk;
  let seed = t.own.x;
  let big = redSequoia();
  let flare = red.form.x;
  // The folds lean as they rise, each tree its own way.
  let c = sin(redFolds(t, a) + .55 * sin(seed * 47.) * x * exp(-.45 * max(0., x)));
  let strong = redStrong(t, a);
  // Coast redwoods stand on fins with sharp creases. A sequoia has broad round
  // toes, and the creases between them run far up the trunk.
  let lobe = mix(sqrt(c * c + .008), pow(c * c + .012, .30), big);
  // Near the ground each crest narrows and sweeps out into its root.
  let fin =
    .24 * redFade(x, 2.3)
      + .29 * lobe * strong * redFade(x, .72 + .80 * strong)
      + .27 * lobe * lobe * lobe * strong * redFade(x, .21);
  let toe =
    .27 * redFade(x, 2.2)
      + .40 * lobe * (.62 + .38 * strong) * redFade(x, 1.0)
      + .10 * lobe * exp(-pow((x - .13) / .15, 2.));
  s.r += R * flare * mix(fin, toe, big);
  // Smaller ridges ride on them and split toward the ground.
  if (x < 5.) {
    let ring = vec2f(cos(a), sin(a));
    let one = abs(2. * noise(ring * R * 2.3 + vec2f(.21, .17) * h + seed * 170.) - 1.);
    let two = abs(2. * noise(ring * R * 5.9 - vec2f(.35, .29) * h + seed * 310.) - 1.);
    s.r +=
      R
        * flare
        * ((.15 * one - .05) * redFade(x, .95) + (.055 * two - .02) * redFade(x, .6))
        * mix(1., .55, big);
  }
  // The folds run on up the trunk as long shallow flutes.
  s.r +=
    trunk.r
      * mix(.085, .115, big)
      * (lobe - .62)
      * exp(-max(0., x) / mix(4.2, 7., big))
      * min(1.4, .4 + flare)
      * (1. - smoothstep(9., 13., x));
  s.fold = smoothstep(.06, .62, abs(c));
  var mouth = 9.;
  if (redBurnt(t)) {
    mouth = redArch(t, a, x * R);
  }
  let skirt = redSkirt(t, a, x);
  let near = skirt.near * smoothstep(1.2, 1.8, mouth);
  if (near > .003) {
    let size = .30 + .13 * R;
    s.r += near * size * redBurlSkin(skirt.at / size, seed);
    s.fold = max(s.fold, near);
    // The bark on burls is thin.
    s.burnt = .85 * near;
  }
  if (mouth < 2.2) {
    // Living wood has swollen around the mouth, thick here and thin there, and
    // rolls in over its edge. Within it the trunk gives way to the cave, which
    // has a surface of its own.
    let roll = noise(vec2f(redTurn(a - t.own.z) * 3.1, .9 * x) + seed * 63.);
    s.r += R * (.04 + .15 * roll) * exp(-pow((mouth - 1.42) / .30, 2.));
    let over = saturate((1.36 - mouth) / .36);
    s.r -= (.05 + .12 * R) * (1. - sqrt(1. - .94 * over * over));
    s.burnt = max(s.burnt, .8 * (1. - smoothstep(.96, 1.14, mouth)));
    s.r = mix(s.r, .16 * R, 1. - smoothstep(.55, .86, mouth));
  }
  return s;
}

// The litter of the forest floor where it lies on wood. dx and dy say how p
// changes from one pixel to the next.
struct RedLitter {
  paint: vec3f,
  tilt: vec2f,
  top: f32,
} // top: 1 on a needle, 0 on what lies under it

fn redLitter(p: vec2f, dx: vec2f, dy: vec2f) -> RedLitter {
  let one = redLitterAt(p, dx, dy);
  let e = max(.0030, .9 * max(length(dx), length(dy)));
  let lean = redLitterLean(p, one.a, e, dx, dy) * .026 / e;
  return
    RedLitter(
      one.rgb,
      -lean * min(1., .0045 / max(length(dx), length(dy)) + .25),
      smoothstep(.15, .75, one.a),
    );
}

// Moss that is cheap enough for every small thing: colour in rgb, cover in a.
fn redFuzz(p: vec3f, n: vec3f, damp: f32, pixel: f32) -> vec4f {
  let broad = faceNoise(p, n, 2.1, 0.);
  // What a pixel covers whole is even, so it costs nothing.
  var tuft = .5;
  if (pixel < .030) {
    tuft = mix(.5, faceNoise(p, n, 31., 5.), 1. - smoothstep(.010, .030, pixel));
  }
  var tip = .5;
  if (pixel < .007) {
    tip = mix(.5, faceNoise(p, n, 140., 9.), 1. - smoothstep(.0025, .007, pixel));
  }
  let cover =
    smoothstep(
      .42,
      .62,
      red.bark.z * mix(1., .45, redSequoia()) * damp * 1.35
        + .62 * (broad - .5)
        + .30 * (tuft - .5)
        + .12 * (tip - .5),
    );
  return
    vec4f(
      mix(vec3f(.018, .028, .005), vec3f(.125, .172, .028), saturate(.12 + .62 * tuft + .55 * (tip - .4))),
      cover,
    );
}

// Whether a place on the trunk lies in the mouth of its cave, where the bark is
// left out. It takes no derivatives; pixel is the metres that a pixel covers.
fn redFootGone(q: RedPoint, pixel: f32) -> bool {
  let t = q.t;
  if (!redBurnt(t) || q.above > 6. * t.foot.w) {
    return false;
  }
  return redArch(t, q.a, q.above) + redRag(t, q.a, q.above, pixel) < 1.;
}

// Change the bark where the foot, the fire and the ground have worked on it.
// Plain is for Low and the mirror, where the needles lie flat.
fn redFootMatter(q: RedPoint, bark: RedMatter, plain: bool) -> RedMatter {
  var m = bark;
  let t = q.t;
  let R = t.foot.w;
  let pixel = .7 * max(length(redDx(q.p)), length(redDy(q.p)));
  // The litter lies the way the ground does, on whichever face.
  let dx = redDx2(q.p.xz + q.p.y * vec2f(.6, .4));
  let dy = redDy2(q.p.xz + q.p.y * vec2f(.6, .4));
  if (t.wood.x == 2.) {
    m.open *= mix(.55, 1., smoothstep(-.15, .8, q.above));
    return m;
  }
  if (q.above > 6. * R) {
    return m;
  }
  let x = q.above / R;
  let salt = t.own.x * 91.;
  let patchy = redPatch(t, q.a, q.h, 2.1);
  let lay = select(vec2f(redTurn(q.a - t.own.z - 2.4) * q.shape.r, q.h), q.p.xz, q.n.y > .42);
  if (redBurnt(t)) {
    let side = redTurn(q.a - t.own.z - redMouthLean(t, q.above));
    let mouth = redArch(t, q.a, q.above) + redRag(t, q.a, q.above, pixel);
    // Soot runs up the trunk in tongues above the mouth and rims it.
    let v = q.above / (R * mix(1.6, 4.6, t.own.w));
    // A black fringe on the torn edge, ragged along the straps.
    let from_ = (mouth - 1.) * redMouthWide(t, 1., 1.) * R;
    let fringe =
      1. - smoothstep(
        .02,
        .10 + .34 * min(1.4, .5 * R) * noise(vec2f(side * R * 7.1 + salt, q.above * .9)),
        from_,
      );
    let flame =
      abs(side) / redMouthWide(t, 1., 1.) * (.42 + .55 * v)
        + v
        + .95 * (noise(vec2f(side * R * 4.3 + salt, q.above * .42)) - .5)
        + .35 * (noise(vec2f(side * R * 15. - salt, q.above * 1.5)) - .5);
    let soot = saturate(max(1. - smoothstep(.45, 1.02, flame), fringe));
    // Ridges of the bark are rubbed clean of it.
    m.paint =
      mix(
        m.paint,
        vec3f(.032, .029, .027) * (.6 + .8 * patchy),
        soot * mix(.96, mix(.58, .93, fringe), smoothstep(.55, .95, m.open)),
      );
    m.rough = mix(m.rough, .58, soot);
    m.gloss = mix(m.gloss, .55, soot);
    m.thin *= 1. - soot;
    // The torn rim shows the pale and red layers of the bark.
    let torn = (1. - smoothstep(1., 1.075, mouth)) * (1. - smoothstep(.02, .07, pixel));
    m.paint =
      mix(
        m.paint,
        mix(vec3f(.200, .082, .036), vec3f(.045, .028, .020), noise(vec2f(side * R * 46., q.above * 3.))),
        .30 * torn,
      );
  }
  let low = exp(-max(0., x) / 1.7);
  let crease = 1. - q.shape.fold;
  // Burls are smooth and gray, without straps.
  let skirt = redSkirt(t, q.a, x);
  let knob = skirt.near;
  if (knob > .02) {
    let lump = redBurlSkin(skirt.at / (.30 + .13 * R), t.own.x);
    m.open *= mix(1., mix(.22, 1., smoothstep(.0, .55, lump)), knob);
    // Fine bark that lies across the bulges in wrinkles.
    let wrinkle =
      noise(q.p.xz * 13. + q.p.y * vec2f(5., 31.) + 2. * lump) + .6
        * noise(vec2f(q.p.x + q.p.z, q.p.y) * vec2f(21., 64.) + 3. * lump)
        * (1. - smoothstep(.006, .02, pixel));
    m.paint *= mix(1., .55 + .62 * wrinkle, knob);
  }
  m.paint =
    mix(
      m.paint,
      mix(vec3f(.190, .160, .136), vec3f(.098, .076, .062), patchy) * (.45 + .55 * m.open),
      .7 * knob,
    );
  // Rain runs down the creases, and they stay dark.
  m.paint *= mix(vec3f(1.), vec3f(.50, .46, .43), crease * low);
  m.open *= mix(1., mix(.42, 1., q.shape.fold), low);
  m.sun *= mix(1., .55, crease * low);
  // Moss creeps up from the wet ground.
  let damp = redDamp(q.p, q.n, q.above, .55 * R);
  let fuzz = redFuzz(q.p, q.n, damp * mix(.35, 1.15, exp(-max(0., x) / .55)), pixel);
  let green = fuzz.a * (1. - .55 * crease) * (1. - m.thin);
  m.paint = mix(m.paint, fuzz.rgb, .92 * green);
  m.n = normalize(mix(m.n, q.n, .45 * green));
  m.open = mix(m.open, max(m.open, .62), green);
  m.gloss *= 1. - .7 * green;
  // Needles come to rest in the folds and on whatever lies flat enough.
  let needles =
    smoothstep(.72, .94, q.n.y + .48 * crease * low + .20 * (patchy - .5))
      * (1. - smoothstep(.6, 3.2, x))
      * (1. - .85 * knob);
  if (needles > .02) {
    var litter: RedLitter;
    if (plain) {
      let one = redLitterAt(lay, dx, dy);
      litter = RedLitter(one.rgb, vec2f(0.), smoothstep(.15, .75, one.a));
    } else {
      litter = redLitter(lay, dx, dy);
    }
    let on = smoothstep(.30, .55, needles + .45 * (litter.top - .5) * (1. - needles) + .25 * (patchy - .5));
    m.paint = mix(m.paint, litter.paint, on);
    m.n = normalize(mix(m.n, q.n + .7 * (q.around * litter.tilt.x + q.up * litter.tilt.y), .8 * on));
    m.rough = mix(m.rough, .85, on);
    m.gloss *= 1. - .7 * on;
    m.open = mix(m.open, max(m.open, .6), on);
    m.paint = mix(m.paint, RED_SNOW, redSnow(m.n, .5) * on);
  }
  // The ground keeps the sky off the lowest part.
  m.open *= mix(.62, 1., smoothstep(-.10, .45, q.above));
  return m;
}

// ---- The cave that a fire burnt into the foot.

struct RedCave {
  @location(0) span: vec4f, // tree, cells around and up, how deep the rock behind lets it be, 0 to 1
  @location(1) sides: vec4f, // how wide the rock on the left and on the right lets it be, 0, 0
}

// A place on its wall: s from one side of the mouth (-1) over the back (0) to
// the other (1), up in metres.
struct RedCaveWall {
  p: vec3f,
  deep: f32,
  x: f32,
} // metres in from the mouth, metres along the wall from the middle of its back

const RED_CAVE_TOP = 1.62; // where its roof closes, as a share of the height of the mouth

// Metres from the middle of the bark to below its deepest furrow, also between cords.
fn redCaveUnder(t: RedTree, h: f32) -> f32 {
  return (.70 + .75 * redCorded(t)) * redRelief(t, h) + .02;
}

fn redCaveWall(t: RedTree, cave: RedCave, s: f32, up: f32) -> RedCaveWall {
  let share = cave.span.w;
  let R = t.foot.w;
  let w = t.own.w;
  let seed = t.own.x * 57.;
  let hand = select(-1., 1., s >= 0.);
  let m = 1. - abs(s); // 0 at the rim, 1 at the back
  // The rim lies under the bark, wider than the mouth. It turns in, runs through
  // the thickness of the wood and opens into the chamber.
  let high = redMouthRise(t, up);
  let mouth = redMouthWide(t, hand, up);
  let outer = pow(max(0., 1.95 - high), 1. / RED_MOUTH) * mouth;
  let inner = pow(max(0., .92 - high), 1. / RED_MOUTH) * mouth;
  let turn = smoothstep(.02, .12, m);
  let half = mix(outer, inner, turn);
  let apart = half * redMouthWide(t, -hand, up) / mouth; // the same on the other side
  let axis = t.own.z + redMouthLean(t, up);
  let left = axis - select(half, apart, hand > 0.);
  let right = axis + select(apart, half, hand > 0.);
  let hl = up + redGround(t, left);
  let hr = up + redGround(t, right);
  let across = smoothstep(-.7, .7, s);
  let h = mix(hl, hr, across);
  // Its outer end lies close under the bark, or the sky would show through the
  // gap, but below the deepest furrow, where it would come out of the trunk.
  let shell =
    mix(redShape(t, left, hl).r, redShape(t, right, hr).r, across)
      - redCaveUnder(t, h)
      - .03 * smoothstep(.0, .07, m);
  let room = pow(max(0., 1. - pow(max(0., up / redMouthTall(t)) / RED_CAVE_TOP, 1.7)), .75);
  let thick = (.07 + .10 * R) * smoothstep(.10, .24, m);
  let q = .5 * PI * saturate((m - .24) / .76);
  let far = R * mix(.60, 1.55, w) * share;
  let back = max(thick, far * room);
  let wide = R * mix(.30, .66, w) * room;
  // Beside rock the wall draws in behind the mouth, so that none stands in the cave.
  let free = select(cave.sides.x, cave.sides.y, hand > 0.);
  let bulge = mix(-.5 * inner * shell, max(0., wide - inner * shell), free) * sin(min(PI, 2. * q));
  let frame = redFrame(t);
  let bearing = axis + hand * half * cos(q);
  let out = frame[0] * cos(bearing) + frame[2] * sin(bearing);
  let face = frame[0] * cos(axis) + frame[2] * sin(axis);
  let side = frame[2] * cos(axis) - frame[0] * sin(axis);
  // Fire eats along the grain and leaves ribs and pockets.
  let within = smoothstep(.12, .45, m);
  let ribs =
    (noise(vec2f(s * 5.3 + seed, .55 * up)) - .5) * .40
      + (.45 - abs(2. * noise(vec2f(s * 11. + seed + .3 * up, .5 * up + 7.)) - 1.)) * .20
      + (.45 - abs(2. * noise(vec2f(s * 29. - seed - .4 * up, 1.3 * up)) - 1.)) * .09
      + (noise(vec2f(s * 47., 6. * up + seed)) - .5) * .05;
  let deep = thick + (back - thick) * sin(q) + within * ribs * R * .62 * room;
  let lip =
    ((noise(vec2f(up * 2.3 + 3. * hand, seed)) - .5) * .12 + (noise(
      vec2f(up * 7.9 + 3. * hand, seed + 9. * m),
    ) - .5) * .07)
      * min(1.6, R)
      * (1. - within)
      * turn;
  var off =
    out * shell - face * (deep + .02 * turn + lip) + side * hand * (bulge + within * .5 * ribs * R * room);
  // Where the chamber is wider than the mouth, a crease in the trunk beside it
  // may reach in. The wall stays behind the deepest furrow there.
  if (m > .04) {
    let turned = atan2(dot(off, frame[2]), dot(off, frame[0]));
    let most = redShape(t, turned, up + redGround(t, turned)).r - redCaveUnder(t, h) - .03;
    let bark = smoothstep(1.05, 1.30, redArch(t, turned, up)) * smoothstep(.04, .10, m);
    off *= mix(1., min(1., max(.1 * R, most) / max(.01, length(off))), bark);
  }
  return
    RedCaveWall(
      redAxis(t, frame, h) + off,
      deep,
      hand * max(0., hand * dot(off, side) + far - thick - (back - thick) * sin(q)),
    );
}

struct RedCaveOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) at: vec4f, // metres around and up, metres from the mouth, share of the way in from the rim
  @location(3) @interpolate(flat) tree: u32,
}

@vertex
fn redCaveVS(cave: RedCave, @builtin(vertex_index) id: u32) -> RedCaveOut {
  let t = red.trees[u32(cave.span.x)];
  let columns = u32(cave.span.y);
  let uv = vec2f(f32(id % (columns + 1u)), f32(id / (columns + 1u))) / cave.span.yz;
  // More cells at the rims, where the wood turns.
  let c = 2. * uv.x - 1.;
  let s = clamp(sign(c) * (1. - pow(1. - abs(c), 1.35)), -1., 1.);
  let top = (RED_CAVE_TOP - .004) * redMouthTall(t);
  let up = mix(-.72, top, uv.y);
  let w = redCaveWall(t, cave, s, up);
  let ds = select(.012, -.012, s > 0.);
  let e1 = redCaveWall(t, cave, s + ds, up).p - w.p;
  let e2 = redCaveWall(t, cave, s, min(top, up + .04)).p - w.p;
  var n = cross(e2, e1) * sign(ds);
  n = select(vec3f(0., -1., 0.), normalize(n), dot(n, n) > 1e-14);
  let p = warp(w.p);
  return RedCaveOut(clip(p), p, n, vec4f(w.x, up, w.deep, 1. - abs(s)), u32(cave.span.x));
}

// Charred wood shrinks and cracks into scales that are longer along the grain.
// p in metres, around and up.
struct RedChar {
  block: f32,
  slope: vec2f,
  tone: f32,
} // 0 in a crack, 1 on a scale

fn redChar(p: vec2f, size: vec2f, salt: f32) -> RedChar {
  let sway = noise(p * vec2f(.55, .23) / size.x + salt) - .5;
  let q = p / size + vec2f(1.5 * sway, .6 * (noise(p * .4 / size.x - salt) - .5));
  let c = floor(q);
  var one = 9.;
  var two = 9.;
  var to = vec2f(0.);
  var tone = 0.;
  for (var i = 0u; i < 9u; i++) {
    let at = c + vec2f(f32(i % 3u), f32(i / 3u)) - 1.;
    let k = hash(dot(at, vec2f(17.31, 59.73)) + salt);
    let d = q - at - .5 - .86 * (vec2f(k, fract(k * 91.7)) - .5);
    let far = dot(d, d);
    if (far < one) {
      two = one;
      one = far;
      to = d;
      tone = fract(k * 37.1);
    } else if (far < two) {
      two = far;
    }
  }
  let edge = sqrt(two) - sqrt(one);
  // Some cracks gape, others are hairlines.
  let gap = .02 + .13 * noise(p * 1.3 / size.x + salt * 3.) * tone;
  let block = smoothstep(gap, gap + .22, edge);
  return RedChar(block, to * (.35 + 1.3 * (1. - block)), tone);
}

// Burnt wood: furrows along the grain, checks across it. left is the share of
// brown wood that the fire spared.
struct RedCoal {
  paint: vec3f,
  slope: vec2f,
  open: f32,
}

// checked says how much of it has broken into scales.
fn redCoal(at: vec2f, left: f32, checked: f32, pixel: f32, salt: f32) -> RedCoal {
  let sway = .05 * sin(2.1 * at.y + salt) + .10 * (noise(vec2f(at.x * 2.3, at.y * 1.1) + salt) - .5);
  let q = vec2f(at.x + sway, at.y);
  // Furrows a hand wide, a finger wide and as fine as fibres.
  let sa = 1. - smoothstep(.02, .07, pixel);
  let sb = 1. - smoothstep(.006, .020, pixel);
  let sc = 1. - smoothstep(.003, .010, pixel);
  let e = vec2f(.012, .0);
  let f1 = noise(q * vec2f(9., .8) + salt);
  let f2 = noise(q * vec2f(29., 1.7) - salt);
  let fine = textureSampleBias(redBark, redSampler, q * vec2f(1., .55) / RED_FIBER + salt, 2, redPass());
  let f3 = fine.x;
  let g1 = noise((q + e) * vec2f(9., .8) + salt) - f1;
  let g2 = noise((q + .4 * e) * vec2f(29., 1.7) - salt) - f2;
  let strand = textureSampleBias(redBark, redSampler, q / vec2f(.85, 1.9) + salt, 1, redPass());
  let checks = redChar(q, vec2f(.030, .058), salt + 5.);
  // It holds on longest in the ridges.
  let kept = left * smoothstep(.16, .60, strand.x + .30 * left);
  let burnt = 1. - kept;
  let deep = mix(.5, f1, sa) * .22 + mix(.5, f2, sb) * .18 + mix(.5, f3, sc) * .28 + strand.x * .32;
  let crack = mix(.82, checks.block, sb * .95 * checked * smoothstep(.55, .95, burnt));
  let coal =
    mix(
      vec3f(.0050, .0046, .0045),
      vec3f(.0340, .0316, .0306),
      saturate(1.7 * (deep - .26) + .55 * (checks.tone - .5) * sb),
    );
  // The fire has scorched it, least on the ridges.
  let wood =
    mix(vec3f(.030, .017, .012), vec3f(.170, .080, .041), saturate(1.9 * (deep - .27))) * mix(
      .45,
      1.1,
      smoothstep(.25, .75, noise(q * vec2f(5.3, .6) + salt + 31.)),
    );
  var o: RedCoal;
  o.paint = mix(coal, wood, kept) * mix(.20, 1., crack);
  o.slope =
    vec2f((g1 * sa * 1.6 + g2 * sb * 2.0) * 1.5, 0.)
      + (fine.yz - .5) * 2.4 * sc
      + (strand.yz - .5) * 2.2
      + checks.slope * vec2f(.45, .55) * sb * checked * smoothstep(.55, .95, burnt);
  o.open = mix(.45, 1., smoothstep(.22, .58, deep)) * mix(.72, 1., crack);
  return o;
}

// How much sky comes in through the mouth, at some metres from it and a height.
fn redCaveSky(t: RedTree, deep: f32, up: f32) -> f32 {
  let wide = .42 * (mix(.21, .60, t.own.w) * t.foot.w + .5 * redMouthTall(t));
  let reach = max(0., deep) / wide;
  return
    mix(mix(.55, .95, g.redwoods.x), 1., 1. / (1. + reach * reach)) * mix(
      1.,
      .22,
      smoothstep(.70, 1.4, up / redMouthTall(t)),
    );
}

@fragment
fn redCaveFS(v: RedCaveOut) -> ZonePixel {
  let t = red.trees[v.tree];
  let pixel = .7 * max(length(redDx(v.p)), length(redDy(v.p)));
  let salt = t.own.x * 41.;
  let view = redView(v.p);
  var face = normalize(v.n);
  if (dot(face, view) < 0.) {
    face = -face;
  }
  let axis = redFrame(t)[1];
  let up = normalize(axis - face * dot(axis, face) + vec3f(1e-4, 0., 0.));
  let around = cross(face, up);
  // Here and there near the mouth brown wood shows through the coal. The one
  // passes into the other over a hand or two.
  let spared = noise(v.at.xy * vec2f(1.9, .45) + salt) + .30 * (noise(v.at.xy * vec2f(7., 1.1) - salt) - .5);
  let left = .72 * smoothstep(.54, .90, spared) * (1. - smoothstep(.08, .48, v.at.z / t.foot.w));
  let c = redCoal(v.at.xy, left, smoothstep(.20, .42, v.at.w), pixel, salt);
  let n = normalize(face - around * c.slope.x - up * c.slope.y);
  // Coal has a dull sheen where it is seen along its face, but none on its very
  // outline, where it would be a dotted line.
  let facing = saturate(dot(n, view));
  let paint =
    c.paint + vec3f(.026, .028, .031)
      * pow(1. - facing, 3.)
      * smoothstep(.0, .35, dot(face, view))
      * (1. - left)
      * c.open;
  let open = redCaveSky(t, v.at.z, v.at.y) * mix(.45, 1., smoothstep(-.1, .5, v.at.y)) * c.open;
  return
    redPixel(
      RedMatter(paint, n, mix(.56, .8, left), mix(.45, .2, left) * c.open, open, mix(.4, 1., c.open), 0.),
      v.p,
      face,
      v.pos,
    );
}

// The floor of the cave, ash and needles over whatever rock stands in it. It
// ends in a sill of burnt wood that goes down to the ground, so that nothing
// looks out from under the trunk.
struct RedSill {
  @location(0) span: vec4f, // tree, cells across and out, floor above the ground at the mouth
  @location(1) room: vec4f, // how far the sill goes down, metres from the axis to the mouth, depth of the cave, half its width
  // The highest rock, metres above the foot: four across in each of four rows inward.
  @location(2) a: vec4f,
  @location(3) b: vec4f,
  @location(4) c: vec4f,
  @location(5) d: vec4f,
}

fn redSillRock(sill: RedSill, off: vec2f) -> f32 {
  let axis = red.trees[u32(sill.span.x)].own.z;
  let c = vec2f(cos(axis), sin(axis));
  var rows = array<vec4f, 4>(sill.a, sill.b, sill.c, sill.d);
  let x = saturate(.5 + .5 * dot(off, vec2f(-c.y, c.x)) / sill.room.w) * 3.;
  let y = saturate((sill.room.y - dot(off, c)) / sill.room.z) * 3.;
  let i = min(2u, u32(x));
  let j = min(2u, u32(y));
  let line = mix(rows[j], rows[j + 1u], smoothstep(0., 1., y - f32(j)));
  return mix(line[i], line[i + 1u], smoothstep(0., 1., x - f32(i)));
}

struct RedSillWall {
  p: vec3f,
  deep: f32,
  up: f32,
  front: f32,
} // metres in from the mouth, metres up, 1 on the sill

fn redSillWall(t: RedTree, sill: RedSill, x: f32, v: f32) -> RedSillWall {
  let floor_ = sill.span.w;
  let deep = 1.08 * sill.room.z;
  let R = t.foot.w;
  let w = t.own.w;
  let seed = t.own.x * 57.;
  let k = saturate(v / .6);
  let j = saturate((v - .6) / .4);
  let lip = floor_ + .13 * (noise(vec2f(2.3 * x + seed, seed)) - .45) * min(1., .4 + R) + .10 * x * x;
  let up = mix(lip, sill.room.x, j);
  let hand = select(-1., 1., x >= 0.);
  let high = redMouthRise(t, max(0., up));
  let half = pow(max(.05, 1.25 - high), 1. / RED_MOUTH) * redMouthWide(t, hand, max(0., up));
  let axis = t.own.z + redMouthLean(t, max(0., up));
  // The bark on both sides, as the walls of the cave measure it.
  let left = axis - 1.35 * redMouthWide(t, -1., up);
  let right = axis + 1.35 * redMouthWide(t, 1., up);
  let hl = up + redGround(t, left);
  let hr = up + redGround(t, right);
  let c = smoothstep(-.8, .8, x);
  let h = mix(hl, hr, c);
  let shell = mix(redShape(t, left, hl).r, redShape(t, right, hr).r, c) - redRelief(t, h);
  let frame = redFrame(t);
  let bearing = axis + x * half;
  let out = frame[0] * cos(bearing) + frame[2] * sin(bearing);
  let face = frame[0] * cos(axis) + frame[2] * sin(axis);
  let side = frame[2] * cos(axis) - frame[0] * sin(axis);
  let inset =
    (.05 + .07 * R) * (1. - .6 * j) + .05 * R * noise(vec2f(4.1 * x - seed, 1.3 * up)) * (1. - .5 * j);
  let front = out * (shell - inset);
  let back = face * (shell - deep) + side * x * 1.15 * max(half * shell, R * mix(.30, .66, w));
  let room = 1. - k;
  let rise =
    room * .12
      + .10 * (noise(vec2f(2.7 * x, 3.1 * k) + seed) - .5) * smoothstep(0., .3, room)
      + .10 * x * x * room;
  var p = redAxis(t, frame, h) + mix(back, front, k) + frame[1] * rise;
  let rock =
    min(t.foot.y + redSillRock(sill, p.xz - t.foot.xz) + .06 + .4 * rise, p.y + .55 * redMouthTall(t));
  p.y += max(0., rock - p.y) * smoothstep(.06, .34, room) * (1. - smoothstep(.92, 1.10, abs(x)));
  return RedSillWall(p, room * deep, up + rise, smoothstep(.96, 1., k) * smoothstep(0., .05, j));
}

struct RedSillOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) at: vec4f, // metres across, up, metres in from the mouth, 1 on the sill
  @location(3) @interpolate(flat) tree: u32,
}

@vertex
fn redSillVS(sill: RedSill, @builtin(vertex_index) id: u32) -> RedSillOut {
  let t = red.trees[u32(sill.span.x)];
  let columns = u32(sill.span.y);
  let uv = vec2f(f32(id % (columns + 1u)), f32(id / (columns + 1u))) / sill.span.yz;
  let x = 2.2 * uv.x - 1.1;
  let w = redSillWall(t, sill, x, uv.y);
  let dv = select(.03, -.03, uv.y > .5);
  let e1 = redSillWall(t, sill, x + .04, uv.y).p - w.p;
  let e2 = (redSillWall(t, sill, x, uv.y + dv).p - w.p) * sign(dv);
  var n = cross(e2, e1);
  n = select(vec3f(0., 1., 0.), normalize(n), dot(n, n) > 1e-14);
  let p = warp(w.p);
  return
    RedSillOut(
      clip(p),
      p,
      n,
      vec4f(x * (.6 + 1.8 * t.own.w) * t.foot.w * .5, w.up, w.deep, w.front),
      u32(sill.span.x),
    );
}

@fragment
fn redSillFS(v: RedSillOut) -> ZonePixel {
  let t = red.trees[v.tree];
  let pixel = .7 * max(length(redDx(v.p)), length(redDy(v.p)));
  let salt = t.own.x * 41.;
  var face = normalize(v.n);
  if (dot(face, redView(v.p)) < 0.) {
    face = -face;
  }
  let axis = redFrame(t)[1];
  let up = normalize(axis - face * dot(axis, face) + vec3f(1e-4, 0., 0.));
  let around = cross(face, up);
  let patchy = noise(v.p.xz * 4.3 + salt);
  let c = redCoal(v.at.xy, saturate(.25 + 1.2 * (patchy - .5)), .5, pixel, salt);
  let litter = redLitter(v.p.xz, redDx2(v.p.xz), redDy2(v.p.xz));
  // Needles blow in over the sill. Farther back lie ash and bits of coal.
  let flat_ = smoothstep(.45, .75, face.y + .25 * (patchy - .5));
  let ash = smoothstep(.15, .55, v.at.z / t.foot.w + .6 * (patchy - .5));
  var paint =
    mix(c.paint, mix(litter.paint, vec3f(.036, .032, .030) * (.5 + litter.paint.r * 7.), .8 * ash), flat_);
  var n =
    normalize(
      face
        - around * c.slope.x * (1. - flat_)
        - up * c.slope.y * (1. - flat_)
        + vec3f(litter.tilt.x, 0., litter.tilt.y) * .6 * flat_,
    );
  let fuzz =
    redFuzz(v.p, face, .72 * redDamp(v.p, face, v.at.y, .25) * (1. - smoothstep(0., .4, v.at.z)), pixel);
  paint = mix(paint, fuzz.rgb, .9 * fuzz.a);
  paint =
    mix(
      paint,
      RED_SNOW,
      redSnow(n, litter.top) * smoothstep(
        .35,
        .60,
        1. - 1.1 * v.at.z + .9 * (patchy - .5) + .3 * (litter.top - .5),
      ),
    );
  let shore = redShore(v.p, patchy);
  paint *= mix(1., .48, shore);
  let open =
    redCaveSky(t, v.at.z, v.at.y) * mix(c.open, 1., flat_) * mix(.4, 1., smoothstep(-.15, .35, v.at.y));
  return
    redPixel(RedMatter(paint, n, mix(.8, .4, shore), mix(.2, .9, shore), open, 1., 0.), v.p, face, v.pos);
}

// ---- Roots.

// Eight points along the middle of a root, measured from the foot of the tree.
struct RedRoot {
  @location(0) head: vec4f, // tree, seed, length, 1 where it leaves the trunk and 0 for a fork
  @location(1) a: vec4f,
  @location(2) b: vec4f,
  @location(3) c: vec4f,
  @location(4) d: vec4f, // the ground, half the width
  @location(5) e: vec4f,
  @location(6) f: vec4f,
  @location(7) g: vec4f,
  @location(8) h: vec4f,
  @location(9) mesh: vec4f, // columns, rows, tiles of bark around it
}

struct RedRootSkin {
  p: vec3f,
  n: vec3f,
  dir: vec3f,
  at: vec3f,
} // at: turns around, metres along, metres above the ground

fn redRootSkin(root: RedRoot, id: u32) -> RedRootSkin {
  let t = red.trees[u32(root.head.x)];
  let columns = u32(root.mesh.x);
  let uv = vec2f(f32(id % (columns + 1u)), f32(id / (columns + 1u))) / root.mesh.xy;
  // One smooth line through all points.
  var knots =
    array<vec4f, 10>(
      2. * root.a - root.b,
      root.a,
      root.b,
      root.c,
      root.d,
      root.e,
      root.f,
      root.g,
      root.h,
      2. * root.h - root.g,
    );
  let k = min(6u, u32(uv.y * 7.));
  let f = uv.y * 7. - f32(k);
  let k0 = knots[k];
  let k1 = knots[k + 1u];
  let k2 = knots[k + 2u];
  let k3 = knots[k + 3u];
  let line =
    k1 + .5 * f * (k2 - k0 + f * (2. * k0 - 5. * k1 + 4. * k2 - k3 + f * (3. * (k1 - k2) + k3 - k0)));
  let run =
    .5 * (k2 - k0 + 2. * f * (2. * k0 - 5. * k1 + 4. * k2 - k3) + 3. * f * f * (3. * (k1 - k2) + k3 - k0));
  let dir = normalize(run.xyz);
  let side = normalize(vec3f(-dir.z, 0., dir.x) + vec3f(1e-4, 0., 0.));
  let up = cross(side, dir);
  let along = uv.y * root.head.z;
  let wide = max(.004, line.w);
  // A tall fin where it carries on the buttress, a low back farther out.
  let tall = wide * (1. + .60 * root.head.w * exp(-along / (.42 * t.foot.w)));
  let seed = root.head.y * 50.;
  let turn = 2. * PI * uv.x - .5 * PI; // the seam is underneath
  let q = vec2f(cos(turn), sin(turn));
  // Knuckles, and ridges that run along it.
  let l = along / max(.12, wide);
  let knuckle = .34 * (noise(vec2f(.55 * l, seed)) - .5);
  let ridge =
    .30 * abs(2. * noise(vec2f(q.x * 1.6 + seed, q.y * 1.6 + .16 * l)) - 1.) + .16 * (noise(
      vec2f(q.x * 4.1 - seed, q.y * 4.1 + .42 * l),
    ) - .5);
  let lump = 1. + knuckle + ridge - .10;
  let sink = .08 + .5 * knuckle + .06 * (1. - uv.y);
  let p = t.foot.xyz + line.xyz + up * tall * sink + (side * q.x * wide + up * q.y * tall) * lump;
  let n = normalize(side * q.x * tall + up * q.y * wide);
  return
    RedRootSkin(p, n, dir, vec3f(uv.x, along, tall * (sink + q.y * lump) + .35 * max(0., abs(dir.y) - .4)));
}

struct RedRootOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) dir: vec3f,
  @location(3) at: vec3f, // turns, metres along, metres above the ground
  @location(4) @interpolate(flat) seed: f32,
  @location(5) @interpolate(flat) tiles: f32, // of bark around it
  @location(6) @interpolate(flat) tree: u32,
}

@vertex
fn redRootVS(root: RedRoot, @builtin(vertex_index) id: u32) -> RedRootOut {
  let s = redRootSkin(root, id);
  let p = warp(s.p);
  return RedRootOut(clip(p), p, s.n, s.dir, s.at, root.head.y, root.mesh.z, u32(root.head.x));
}

@vertex
fn redRootSun(root: RedRoot, @builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  return redSunPlace(warp(redRootSkin(root, id).p));
}

// Thinner bark than the trunk has, worn on the back, with needles and moss on it.
@fragment
fn redRootFS(v: RedRootOut) -> ZonePixel {
  let pixel = .7 * max(length(redDx(v.p)), length(redDy(v.p)));
  let salt = v.seed * 170.;
  let dx = redDx2(v.p.xz);
  let dy = redDy2(v.p.xz);
  // The bark of the trunk at half its size, whole around so that no seam shows.
  let uv =
    vec2f(
      (v.at.x + .03 * sin(1.1 * v.at.y + salt)) * v.tiles,
      v.at.y * mix(.55, .30, step(1.5, v.tiles)),
    ) + v.seed * vec2f(7., 3.);
  let bark = textureSampleBias(redBark, redSampler, uv, 1, redPass());
  let fine = textureSampleBias(redBark, redSampler, uv * vec2f(4., 3.), 2, redPass());
  let texels = f32(textureDimensions(redBark).x);
  let broad =
    textureSampleLevel(
      redBark,
      redSampler,
      uv,
      1,
      max(log2(texels / 20.), log2(texels * max(length(redDx2(uv)), length(redDy2(uv)))) + 1.),
    ).x;
  let hollow = bark.x - broad;
  // The shape as it is drawn, with its ridges.
  var face = normalize(v.n);
  let flat_ = normalize(cross(dpdy(v.p), dpdx(v.p)) + face * 1e-9);
  face = normalize(face + .55 * select(-flat_, flat_, dot(flat_, face) > 0.));
  let across = normalize(cross(v.dir, face));
  let slope = (bark.yz - .5) * 2.6 * red.bark.x + (fine.yz - .5) * 2.6 * (1. - smoothstep(.004, .016, pixel));
  var n = normalize(face + across * slope.x - v.dir * slope.y);
  let patchy = noise(v.p.xz * 2.9 + salt);
  // The tone of its own trunk, as redBarkMatter finds it.
  let own = hash(red.trees[v.tree].own.x * 53.);
  let fresh = saturate(bark.w + 1.1 * (red.bark.y - .6) + .36 * (own - .5) + .4 * (patchy - .5));
  var paint =
    redBarkPaint(fresh)
      * mix(.80, 1.18, fract(own * 7.))
      * mix(.42, 1.30, smoothstep(.22, .74, fine.x))
      * .92;
  paint *= mix(vec3f(.42, .30, .23), vec3f(1.), smoothstep(-.24, .04, hollow));
  var open = mix(.22, 1., smoothstep(-.28, .08, hollow)) * mix(.60, 1., smoothstep(0., .45, bark.x));
  let damp = redDamp(v.p, face, v.at.z, .5);
  let fuzz = redFuzz(v.p, face, damp * 1.05, pixel);
  paint = mix(paint, fuzz.rgb, .94 * fuzz.a);
  n = normalize(mix(n, face, .5 * fuzz.a));
  open = mix(open, .8, fuzz.a);
  // Needles lie on its back and bank up along its sides.
  let bank = 1. - smoothstep(.0, .10, v.at.z + .14 * (patchy - .5));
  let rest =
    max(bank, .62 * smoothstep(.55, .95, face.y) * smoothstep(.45, .70, patchy + .15 * (1. - bark.x)));
  if (rest > .02) {
    let litter = redLitter(v.p.xz, dx, dy);
    let on = smoothstep(.32, .58, rest + .5 * (litter.top - .5) * (1. - bank));
    paint = mix(paint, litter.paint, on);
    n = normalize(mix(n, normalize(face + vec3f(litter.tilt.x, 0., litter.tilt.y) * .6), on));
    open = mix(open, .8, on);
  }
  paint = mix(paint, RED_SNOW, redSnow(n, bark.x));
  let shore = redShore(v.p, patchy);
  paint *= mix(1., .48, shore);
  // The ground and the root itself keep the sky off its flanks.
  open *= mix(.55, 1., smoothstep(-.03, .20, v.at.z)) * mix(.74, 1., smoothstep(-.4, .6, face.y));
  return
    redPixel(
      RedMatter(
        paint,
        n,
        mix(.84, .34, shore),
        mix(.2, 1., shore) * (1. - .6 * fuzz.a),
        open,
        mix(.5, 1., bark.x),
        .2 * fuzz.a,
      ),
      v.p,
      face,
      v.pos,
    );
}

// ---- Litter: a bank of needles around the trunk.

struct RedBed {
  @location(0) span: vec4f, // tree, width of the bank, cells across and out
  @location(1) area: vec4f, // first and last bearing, nearest and farthest from the axis
  // Ground, metres above the foot: four across in each of eight rows outward.
  @location(2) a: vec4f,
  @location(3) b: vec4f,
  @location(4) c: vec4f,
  @location(5) d: vec4f,
  @location(6) e: vec4f,
  @location(7) f: vec4f,
  @location(8) g: vec4f,
  @location(9) h: vec4f,
}

fn redBedGround(bed: RedBed, uv: vec2f) -> f32 {
  var rows = array<vec4f, 8>(bed.a, bed.b, bed.c, bed.d, bed.e, bed.f, bed.g, bed.h);
  let y = saturate(uv.y) * 7.;
  let j = min(6u, u32(y));
  let line = mix(rows[j], rows[j + 1u], y - f32(j));
  let x = saturate(uv.x) * 3.;
  let i = min(2u, u32(x));
  return mix(line[i], line[i + 1u], x - f32(i));
}

struct RedBedAt {
  p: vec3f,
  gap: f32,
  edge: f32,
  steep: f32,
} // metres from the wood, 0 to 1 toward the rim

fn redBedAt(bed: RedBed, uv: vec2f) -> RedBedAt {
  let t = red.trees[u32(bed.span.x)];
  let deep = bed.area.w - bed.area.z;
  let a = mix(bed.area.x, bed.area.y, uv.x);
  let shape = redShape(t, a, redGround(t, a) + .10);
  let wide = bed.span.y * (.72 + .7 * noise(vec2f(cos(a), sin(a)) * 2.3 + t.own.x * 40.));
  let gap = mix(-.22, wide, uv.y * uv.y * .55 + uv.y * .45);
  let far = max(shape.r, .95 * t.foot.w) + gap;
  let at = t.foot.xz + vec2f(cos(a), sin(a)) * far;
  let v = (far - bed.area.z) / deep;
  let ground = redBedGround(bed, vec2f(uv.x, v));
  let next = redBedGround(bed, vec2f(uv.x, v + .25 / deep));
  let beside = redBedGround(bed, vec2f(uv.x + select(.25, -.25, uv.x > .5), v));
  // It keeps to the ground that the trunk stands in, not to boulders or the foot of a bank.
  let level = redBedGround(bed, vec2f(uv.x, saturate((max(shape.r, .95 * t.foot.w) - bed.area.z) / deep)));
  let off = max(smoothstep(.25, .60, abs(ground - level)), smoothstep(.12, .45, ground - redGround(t, a)));
  // Deep in the creases, thin on the backs of the folds.
  let bank = (.07 + .24 * (1. - shape.fold)) * exp(-max(0., gap) / .30) + .045 + .07 * (noise(at * 2.7) - .4);
  let edge = saturate(max(0., gap) / wide);
  return
    RedBedAt(
      vec3f(at.x, t.foot.y + ground + bank * (1. - edge * edge) - .05 * edge * edge, at.y),
      gap,
      edge,
      max(
        abs(next - ground) / .25,
        abs(beside - ground) / max(.1, .25 * far * (bed.area.y - bed.area.x)),
      ) + 1.2 * off,
    );
}

struct RedBedOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) at: vec3f,
} // gap, edge, steep

@vertex
fn redBedVS(bed: RedBed, @builtin(vertex_index) id: u32) -> RedBedOut {
  let columns = u32(bed.span.z);
  let uv = vec2f(f32(id % (columns + 1u)), f32(id / (columns + 1u))) / bed.span.zw;
  let s = redBedAt(bed, uv);
  let e1 = redBedAt(bed, uv + vec2f(.06, 0.)).p - s.p;
  let e2 = redBedAt(bed, uv + vec2f(0., .06)).p - s.p;
  var n = cross(e1, e2);
  n = normalize(select(-n, n, n.y > 0.) + vec3f(0., 1e-6, 0.));
  let p = warp(s.p);
  return RedBedOut(clip(p), p, n, vec3f(s.gap, s.edge, s.steep));
}

@fragment
fn redBedFS(v: RedBedOut) -> ZonePixel {
  let q = v.p.xz;
  let high = redLitterAt(q, redDx2(q), redDy2(q)).a;
  // It thins out in tufts and single needles as redDuffFS does, and slides off steep rock.
  let cover = 1.25 - 1.1 * v.at.y - smoothstep(.55, 1.15, v.at.z) - .9 * redShore(v.p, high);
  if (cover + 1.15 * (high - .5) + .75 * (redSoft(q * 3.1) - .5) + .45 * (redSoft(q * 11.) - .5) < .52) {
    discard;
  }
  return redDuff(v.p, normalize(v.n), saturate(cover), 1. - .45 * exp(-max(0., v.at.x) / .20), 0., 1., v.pos);
}

// ---- Young shoots that come up in rings around an old foot.

struct RedShoot {
  @location(0) root: vec4f, // where it comes up, seed
  @location(1) form: vec4f, // bearing it leans to, height, lean, sprays
}

struct RedShootOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec3f, // across -1 to 1, along 0 to 1, its length
  @location(3) @interpolate(flat) look: vec2f, // 1 for the stem, tone
}

const RED_NEEDLE = .019; // how far a needle reaches from its twig, in metres

fn redShootLine(s: RedShoot, v: f32) -> vec3f {
  let out = vec3f(cos(s.form.x), 0., sin(s.form.x));
  return
    s.root.xyz
      + s.form.y * (vec3f(0., v, 0.)
        + out * s.form.z * v * v
        + vec3f(-out.z, 0., out.x) * .05 * sin(5. * v + s.root.w * 30.))
      + redWind(s.root.xyz, s.root.w, .30 * s.form.y * v * v);
}

@vertex
fn redShootVS(s: RedShoot, @builtin(vertex_index) id: u32) -> RedShootOut {
  let quad = id / 4u;
  let corner = id % 4u;
  let x = select(-1., 1., corner == 1u || corner == 2u);
  let y = f32(corner > 1u);
  if (quad < 3u) {
    let v = (f32(quad) + y) / 3.;
    let p = redShootLine(s, v);
    let along = normalize(redShootLine(s, v + .05) - redShootLine(s, v - .05));
    let view = redView(p);
    let side = normalize(cross(along, view) + vec3f(1e-4));
    let r = max((.0025 + .0045 * s.form.y) * (1. - .75 * v), .40 * redPixelSize(p, false));
    let q = warp(p + side * x * r);
    return RedShootOut(clip(q), q, normalize(side * x * .8 + view), vec3f(x, v, 1.), vec2f(1., s.root.w));
  }
  let card = (quad - 3u) / 2u;
  let sprays = max(1., s.form.w);
  let key = s.root.w * 613. + f32(card) * 7.31;
  let one = hash(key);
  let two = hash(key + 3.7);
  let v = mix(.16, 1., (f32(card) + .6 * one) / sprays);
  let start = redShootLine(s, v);
  let bearing = 2.39996 * f32(card) + s.root.w * 40.;
  let top = f32(card) + 1. >= sprays;
  let out = vec3f(cos(bearing), 0., sin(bearing));
  let dir = normalize(select(out + vec3f(0., .45 - .35 * two, 0.), vec3f(0., 1., 0.) + .35 * out, top));
  let long = (.07 + .20 * s.form.y * (1. - .62 * v)) * (.75 + .5 * one) * select(1., .9, top);
  let wide = normalize(cross(dir, vec3f(.02, 1., .01)) + vec3f(0., .5 * (two - .5), 0.));
  let u = .5 * (f32((quad - 3u) & 1u) + y);
  let p =
    start
      + dir * long * u
      + wide * x * RED_NEEDLE
      - vec3f(0., .38 * long * u * u, 0.)
      + redWind(s.root.xyz, s.root.w + .1 * one, .5 * long * u * u);
  var n = normalize(cross(wide, dir - vec3f(0., .76 * u, 0.)));
  n = select(-n, n, n.y >= 0.);
  let q = warp(p);
  return RedShootOut(clip(q), q, n, vec3f(x, u, long), vec2f(0., two));
}

@fragment
fn redShootFS(v: RedShootOut) -> ZonePixel {
  let view = redView(v.p);
  var n = normalize(v.n);
  // Two flat rows of needles, slanted forward, longest below the middle.
  let count = v.uv.z / .0042;
  let phase = (v.uv.y - .42 * abs(v.uv.x) * RED_NEEDLE / v.uv.z) * count + select(0., .5, v.uv.x > 0.);
  let blur =
    max(
      length(redDx2(v.uv.xy) * vec2f(.42 * RED_NEEDLE / v.uv.z, 1.)),
      length(redDy2(v.uv.xy) * vec2f(.42 * RED_NEEDLE / v.uv.z, 1.)),
    ) * count;
  let row = abs(fract(phase) - .5) * 2.;
  if (v.look.x > .5) {
    return
      redPixel(
        RedMatter(mix(vec3f(.120, .060, .034), vec3f(.110, .130, .040), v.uv.y), n, .7, .3, .75, 1., 0.),
        v.p,
        n,
        v.pos,
      );
  }
  let reach = min(1., .45 + 2.4 * v.uv.y) * sqrt(max(0., 1. - pow(v.uv.y, 3.)));
  let share = abs(v.uv.x) / max(.01, reach);
  let wide = .74 * (1. - .55 * share * share * share);
  let stem = abs(v.uv.x) < .055;
  if (!stem && (share > 1. || row * (1. - smoothstep(.45, 1.1, blur)) > wide)) {
    discard;
  }
  n = select(-n, n, dot(n, view) > 0.);
  let young = smoothstep(.45, 1., v.uv.y + .4 * (v.look.y - .5));
  var paint =
    mix(vec3f(.034, .078, .018), vec3f(.135, .225, .040), young) * (1.12 - .45
      * row
      * (1. - smoothstep(.3, .8, blur)));
  paint = mix(paint, vec3f(.110, .085, .035), f32(stem) * .7);
  paint = mix(paint, vec3f(.19, .095, .04), step(.93, v.look.y));
  paint = mix(paint, RED_SNOW, redSnow(n, .5));
  return redPixel(RedMatter(paint, n, .5, .4, .8, 1., .55), v.p, n, v.pos);
}

// ---- Bark and dead wood that fell from above and lies around the foot.

struct RedShed {
  @location(0) start: vec4f, // one end, seed
  @location(1) to: vec4f, // the other end, half the width
  @location(2) form: vec4f, // how far it bows up, 1 for a stick, cells across and along
}

struct RedShedOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) side: vec3f,
  @location(3) uv: vec4f, // across -1 to 1, along 0 to 1, metres across and along
  @location(4) @interpolate(flat) look: vec2f, // 1 for a stick, seed
}

struct RedShedSkin {
  p: vec3f,
  n: vec3f,
  side: vec3f,
  uv: vec4f,
}

fn redShedSkin(s: RedShed, id: u32) -> RedShedSkin {
  let columns = u32(s.form.z);
  let uv = vec2f(f32(id % (columns + 1u)), f32(id / (columns + 1u))) / s.form.zw;
  let seed = s.start.w * 37.;
  let run = s.to.xyz - s.start.xyz;
  let long = max(.01, length(run));
  let dir = run / long;
  let side = normalize(cross(dir, vec3f(.01, 1., .02)));
  let up = cross(side, dir);
  let wind =
    (noise(vec2f(uv.y * 2.7 + seed, seed)) - .5) * .16 * long + (noise(vec2f(uv.y * 7.1 - seed, seed)) - .5)
      * .05
      * long;
  let bow = s.form.x * 4. * uv.y * (1. - uv.y);
  let taper = mix(.55 + .45 * smoothstep(0., .18, min(uv.y, 1. - uv.y)), 1. - .75 * uv.y, s.form.y);
  let wide = s.to.w * taper;
  // Bark dries into a gutter that rolls up along the edges. A stick is round.
  let roll = mix(1.35, PI, s.form.y);
  let turn = (2. * uv.x - 1.) * roll;
  let twist = .9 * (noise(vec2f(seed * 1.7, uv.y * 1.3)) - .5) * (1. - s.form.y);
  let e1 = side * cos(twist) + up * sin(twist);
  let e2 = up * cos(twist) - side * sin(twist);
  let c = vec2f(sin(turn), cos(turn));
  let flat_ = mix(.62, 1., s.form.y);
  let middle = s.start.xyz + dir * long * uv.y + side * wind + up * bow;
  return
    RedShedSkin(
      middle + (e1 * c.x + e2 * (c.y - .2) * flat_) * wide,
      normalize(e1 * c.x * flat_ + e2 * c.y),
      e1,
      vec4f(2. * uv.x - 1., uv.y, turn * wide, uv.y * long),
    );
}

@vertex
fn redShedVS(s: RedShed, @builtin(vertex_index) id: u32) -> RedShedOut {
  let k = redShedSkin(s, id);
  let p = warp(k.p);
  return RedShedOut(clip(p), p, k.n, k.side, k.uv, vec2f(s.form.y, s.start.w));
}

@fragment
fn redShedFS(v: RedShedOut) -> ZonePixel {
  let stick = v.look.x;
  let fine = textureSampleBias(redBark, redSampler, v.uv.zw / RED_FIBER + v.look.y * 7., 2, redPass());
  let bark = textureSampleBias(redBark, redSampler, v.uv.zw / vec2f(1.3, 2.6) + v.look.y * 3., 1, redPass());
  let pixel = .7 * max(length(redDx(v.p)), length(redDy(v.p)));
  // The ends and edges are torn along the fibre.
  let rim = min(1. - abs(v.uv.x), 4. * min(v.uv.y, 1. - v.uv.y));
  if (stick < .5 && fine.x * .55 + .25 * bark.x > .16 + 2.6 * rim) {
    discard;
  }
  let view = redView(v.p);
  let outer = normalize(v.n);
  let inside = dot(outer, view) < 0.;
  let face = select(outer, -outer, inside);
  let side = normalize(v.side);
  let slope = (fine.yz - .5) * 1.7 + (bark.yz - .5) * select(1.8, .3, inside);
  let n = normalize(face - side * slope.x - cross(face, side) * slope.y);
  // Gray outside, brown and fibrous within.
  let fresh = select(.10 + .45 * bark.w + .35 * (v.look.y - .5), .62 + .5 * (v.look.y - .5), inside);
  var paint =
    redBarkPaint(saturate(fresh))
      * mix(.45, 1.15, fine.x)
      * mix(.55, 1., select(bark.x, .8, inside))
      * mix(.75, 1.15, fract(v.look.y * 9.));
  paint = mix(paint, vec3f(.150, .118, .092) * (.5 + .8 * fine.x), stick * .7);
  let fuzz = redFuzz(v.p, face, .75 * redDamp(v.p, face, .1, 1.) * step(.45, fract(v.look.y * 17.)), pixel);
  paint = mix(paint, fuzz.rgb, .8 * fuzz.a);
  paint = mix(paint, RED_SNOW, redSnow(n, bark.x));
  let shore = redShore(v.p, bark.x);
  paint *= mix(1., .48, shore);
  return
    redPixel(
      RedMatter(
        paint,
        n,
        mix(.85, .4, shore),
        mix(.2, .9, shore),
        mix(.85, .45, f32(inside)) * mix(.5, 1., fine.x),
        1.,
        0.,
      ),
      v.p,
      face,
      v.pos,
    );
}
