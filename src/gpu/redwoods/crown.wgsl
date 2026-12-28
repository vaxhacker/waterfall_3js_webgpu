// Branches and leaves. One instance is a storey of eight limbs on one trunk.
// Every limb, branch and spray finds its own shape from its number, so nothing
// is stored and the same limb looks alike in every view and at every distance.
struct RedStorey {
  @location(0) part: vec4f, // tree, height of the lowest and the highest limb, number of the first
  @location(1) form: vec4f, // cells around and along a limb, or level (0 far to 2 near) and cards on a branch; branches on a limb; how soft leaf edges are
  @location(2) size: vec4f, // longest limb in metres, where the living crown begins (0 to 1), kind, size of a card
}

const RED_LIVING = 0.;
const RED_DEAD = 1.;
const RED_SHOOT = 2.; // a tuft of young leaves straight from the bark
const RED_LIMBS = 8u; // in a storey, as in crown.ts

struct RedLimb {
  start: vec3f,
  out: vec3f,
  side: vec3f,
  long: f32,
  thick: f32,
  rise: f32,
  sag: f32,
  kink: vec4f, // how it turns at two elbows, sideways and up at each
  bend: vec2f, // where they are
  seed: f32,
  crown: f32, // 0 where the crown begins, 1 at the top of the tree
  kind: f32,
  buried: f32, // metres of it inside the trunk
}

// Where the middle of a trunk stands when no wind blows.
fn redStill(t: RedTree, h: f32) -> vec3f {
  let m = redFrame(t);
  let s = max(0., h) / t.rise.w;
  let turn = t.own.x * vec2f(5., 11.);
  let bend = t.wood.z * (sin(vec2f(2.4, 1.7) * s + turn) - sin(turn));
  return t.foot.xyz + m[1] * h + m[0] * bend.x + m[2] * bend.y;
}

// Metres a limb can grow before it meets one other trunk. n counts from 1, and
// 0 is no trunk. Without the wind, so that no limb changes its length.
fn redFree(own: RedTree, h: f32, bearing: f32, s: RedStorey, n: u32) -> f32 {
  if (n == 0u) {
    return 1e3;
  }
  let t = red.trees[n - 1u];
  let foot = redStill(own, h);
  let up = foot.y - t.foot.y;
  let away = (redStill(t, up) - foot).xz;
  let out = vec2f(cos(bearing), sin(bearing));
  let ahead = dot(away, out);
  let beside = dot(away, vec2f(-out.y, out.x));
  let wide = t.foot.w * redTaper(t, up) + .30 + .03 * s.size.x;
  if (ahead <= 0. || abs(beside) >= wide || up < 0. || up > t.wood.w) {
    return 1e3;
  }
  return max(.25, ahead - sqrt(wide * wide - beside * beside) - own.foot.w * redTaper(own, h));
}

fn redLimb(s: RedStorey, i: u32) -> RedLimb {
  let t = red.trees[u32(s.part.x)];
  let number = s.part.w + f32(i);
  let key = number * 1.371 + t.own.x * 917.;
  let sequoia = redSequoia();
  let h = mix(s.part.y, s.part.z, (f32(i) + hash(key)) / f32(RED_LIMBS));
  let crown = saturate((h / t.rise.w - s.size.y) / (1. - s.size.y));
  let bearing = number * 2.39996 + 1.5 * (hash(key + 11.3) - .5);
  let out = vec3f(cos(bearing), 0., sin(bearing));
  let side = vec3f(-out.z, 0., out.x);
  let m = redFrame(t);
  let bare = t.foot.w * redTaper(t, h);
  let own = hash(key + 23.7);
  let wild = hash(key + 37.1);
  let tilt = hash(key + 53.9);
  var l: RedLimb;
  l.start = redAxis(t, m, h) + (m[0] * cos(bearing) + m[2] * sin(bearing)) * bare * .93;
  l.out = out;
  l.side = side;
  l.seed = own;
  l.crown = crown;
  l.kind = s.size.z % 4.;
  // It never grows through the trunk of a neighbour.
  let free =
    min(
      redFree(t, h, bearing, s, u32(s.size.z / 4.) % 256u),
      redFree(t, h, bearing, s, u32(s.size.z / 1024.)),
    );
  l.buried = .07 * bare;
  l.bend = vec2f(.16 + .30 * hash(key + 61.3), .52 + .26 * hash(key + 71.9));
  // Coast redwoods are slim and thin out to the top. Sequoias are round.
  let slim = mix(.60, 1., smoothstep(0., .25, crown)) * pow(max(0., 1.03 - crown), .60);
  let round = mix(.72, 1., smoothstep(0., .2, crown)) * sqrt(max(.02, 1.02 - pow(crown, 2.6)));
  // Most limbs of a coast redwood are thin and nearly straight, like spokes.
  // One in eight is old, thick and crooked.
  let aged = smoothstep(.84, .90, wild);
  l.long = .35 + s.size.x * mix(slim, round, sequoia) * (.48 + .62 * own + .30 * aged);
  // A patch of open sky favours several neighbours at once. Shorten
  // shaded limbs together, leaving uneven windows into the crown.
  let exposure = .5 + .5 * cos(2. * bearing + 11. * t.own.x + 6. * crown + sin(17. * crown));
  let shelter =
    smoothstep(.1, .9, exposure) * smoothstep(.05, .22, crown) * (1. - smoothstep(.76, .98, crown));
  l.long *= 1. - mix(.28, .18, sequoia) * shelter;
  l.long = min(l.long, free);
  let toward = out.x + .3;
  if (red.more.w > 0. && toward > 0.) {
    // Toward the scale of a window the long limbs are shorter, each by its own
    // measure, and so are those that could turn to it at an elbow.
    let room = max(.3, (red.more.w - l.start.x) / clamp(toward, .3, 1.)) * mix(1., .72, wild);
    l.long = l.long / pow(1. + pow(l.long / room, 4.), .25);
  }
  // They hang near the ground and reach up near the top.
  l.rise = mix(mix(-.12, .95, crown * sqrt(crown)), mix(-.30, .62, crown), sequoia) + .50 * (tilt - .5);
  l.sag = mix((.20 + .34 * hash(key + 83.)) * (1. - .6 * crown), .10, sequoia);
  let crooked = mix(mix(.10 + .22 * wild, .95, aged), .75 + .5 * wild, sequoia);
  let way = select(-1., 1., hash(key + 97.) > .5);
  l.kink =
    crooked * vec4f(
      way * .75,
      mix(.18, .85, sequoia) * (tilt + .35),
      -way * (.55 + .7 * tilt),
      mix(.10, .45, sequoia) + .35 * (own - .5),
    );
  // The few big limbs of a sequoia are as thick as whole trees.
  l.thick =
    min(
      mix(
        (.0052 * l.long + .009) * (.8 + .5 * wild) * (1. + 1.7 * aged),
        (.010 * l.long + .012) * (.75 + .9 * wild) * (2.1 + 2. * aged),
        sequoia,
      ),
      .45 * bare,
    );
  if (l.kind == RED_DEAD) {
    // Short spikes, nearly straight, that broke off where they were still thick.
    l.long = min(free, (.22 + s.size.x * (.05 + .34 * own * own * own)) * mix(1., .8, sequoia));
    l.rise = .60 * (tilt - .66);
    l.sag = .04;
    l.kink = l.kink * mix(.45, .9, own);
    l.thick = .013 + .012 * l.long + .032 * wild * wild;
  }
  if (l.kind == RED_SHOOT) {
    l.long = .25 + .45 * own;
    l.rise = .9 * tilt;
    l.kink = vec4f(0.);
  }
  return l;
}

// 0 before an elbow and a straight run after it, with a round corner.
fn redElbow(a: f32, e: f32) -> f32 {
  return .5 * (a - e + sqrt((a - e) * (a - e) + .006));
}

// The middle of a limb, 0 at the trunk and 1 at its tip.
fn redLimbLine(l: RedLimb, a: f32) -> vec3f {
  let one = redElbow(a, l.bend.x) - redElbow(0., l.bend.x);
  let two = redElbow(a, l.bend.y) - redElbow(0., l.bend.y);
  let turn =
    l.kink.xy * one
      + l.kink.zw * two
      + .012 * a * vec2f(sin(19. * a + l.seed * 40.), sin(23. * a + l.seed * 70.));
  let y = l.rise * a - l.sag * a * a + turn.y;
  return
    l.start
      + l.long * (l.out * a + l.side * turn.x + vec3f(0., y, 0.))
      + redWind(l.start, l.seed, .10 * l.long * a * a);
}

fn redLimbAhead(l: RedLimb, a: f32) -> vec3f {
  return normalize(redLimbLine(l, a + .02) - redLimbLine(l, a - .02));
}

fn redLimbRadius(l: RedLimb, a: f32) -> f32 {
  let tip = select(.10, .42, l.kind == RED_DEAD);
  return l.thick * mix(1., tip, pow(a, .8));
}

// Metres that one pixel covers here. Thin wood never gets narrower than that,
// or it would break into dots. The sun's map needs no such margin.
fn redPixelSize(p: vec3f, sun: bool) -> f32 {
  if (sun) {
    return 0.;
  }
  return 2. * max(.05, clip(p).w) / (length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)) * g.screen.y);
}

// The crown shades itself: how much sky and how much sun get to a place. Light
// comes from its own side, from above, and more of it far out on the limbs.
fn redInCrown(l: RedLimb, a: f32) -> vec2f {
  let toward = normalize(g.sun.xz + vec2f(1e-4, 0.));
  let facing = dot(l.out.xz, toward);
  let open = mix(.34, 1., saturate(.10 + .62 * a + .42 * l.crown));
  let sun =
    smoothstep(-.50, .75, facing * (.35 + .65 * a) + .75 * (l.crown - .35) + .55 * (a - .5) + .35 * g.sun.y);
  return vec2f(open, mix(.10, 1., sun));
}

// at: along, dead, metres around and along. join: metres beside its foot and up
// the trunk, and how much it is still part of the trunk.
struct RedLimbSkin {
  p: vec3f,
  n: vec3f,
  at: vec4f,
  light: vec2f,
  join: vec3f,
}

// Where a limb leaves the trunk it swells into a collar, taller than wide.
fn redCollar(out: f32, thick: f32) -> f32 {
  return exp(-max(0., out) / (.03 + 1.5 * thick));
}

fn redCell(c: u32) -> vec2f {
  return vec2f(f32(c == 1u || c == 2u), f32(c > 1u));
}

fn redTube(middle: vec3f, ahead: vec3f, turn: f32) -> vec3f {
  let side = normalize(cross(ahead, vec3f(.01, 1., .02)));
  return side * cos(turn) + cross(side, ahead) * sin(turn);
}

fn redLimbSkin(s: RedStorey, id: u32, sun: bool) -> RedLimbSkin {
  let quad = id / 4u;
  let l = redLimb(s, quad % RED_LIMBS);
  let columns = u32(s.form.x);
  let cell = quad / RED_LIMBS;
  let uv = (vec2f(f32(cell % columns), f32(cell / columns)) + redCell(id % 4u)) / s.form.xy;
  let a = pow(uv.y, 1.6);
  let middle = redLimbLine(l, a);
  let ahead = redLimbAhead(l, a);
  let n = redTube(middle, ahead, 2. * PI * uv.x);
  // Knots and old scars, so that no limb is a pipe.
  let knot =
    1.
      + .16 * sin(31. * a + l.seed * 50.) * sin(12. * a + l.seed * 90.)
      + .10 * sin(4. * PI * uv.x + 17. * a + l.seed * 30.);
  let collar = redCollar(a * l.long - l.buried, l.thick);
  let dead = f32(l.kind == RED_DEAD);
  // Dead wood broke off in splinters.
  let end = dead * smoothstep(.90, 1., a);
  let r =
    max(redLimbRadius(l, a) * knot * (1. + .62 * collar) * (1. - .8 * end), .62 * redPixelSize(middle, sun));
  let splinter = end * l.thick * 1.6 * sin(6. * PI * uv.x + l.seed * 40.);
  let p = middle + n * r + vec3f(0., .75 * n.y * r * collar, 0.) + ahead * splinter;
  return
    RedLimbSkin(
      p,
      normalize(n + 1.1 * collar * ahead),
      vec4f(a, dead, abs(2. * uv.x - 1.) * PI * l.thick, a * l.long),
      redInCrown(l, a),
      vec3f(dot(p - l.start, l.side), p.y, collar),
    );
}

struct RedLimbOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) at: vec4f,
  @location(3) light: vec2f,
  @location(4) join: vec3f,
}

fn redLimbOut(s: RedLimbSkin) -> RedLimbOut {
  let p = warp(s.p);
  return RedLimbOut(clip(p), p, s.n, s.at, s.light, s.join);
}

@vertex
fn redLimbVS(s: RedStorey, @builtin(vertex_index) id: u32) -> RedLimbOut {
  return redLimbOut(redLimbSkin(s, id, false));
}

@vertex
fn redLimbSun(s: RedStorey, @builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  return redSunPlace(warp(redLimbSkin(s, id, true).p));
}

// A thick old limb that ends in an elbow, where a second trunk rises. The
// same line gives the foot of that trunk in crown.ts.
struct RedElder {
  @location(0) root: vec4f, // tree, height on it, bearing, metres out from its axis
  @location(1) grow: vec4f, // rise, curve up, radius at the trunk and at the elbow
  @location(2) form: vec4f, // cells around and along, seed, 0
}

// It leaves the tree nearly level and turns up into the second trunk.
fn redElderLine(e: RedElder, a: f32) -> vec3f {
  let t = red.trees[u32(e.root.x)];
  let out = vec3f(cos(e.root.z), 0., sin(e.root.z));
  let sway = a * (1. - a) * vec2f(sin(5. * a + e.form.z * 30.), sin(7. * a + e.form.z * 50.));
  let far = 1. - (1. - a) * (1. - a);
  return
    redAxis(t, redFrame(t), e.root.y) + e.root.w * (out * far
      + vec3f(-out.z, 0., out.x) * .30 * sway.x
      + vec3f(0., e.grow.x * far + e.grow.y * a * a * a + .16 * sway.y, 0.));
}

fn redElderSkin(e: RedElder, id: u32) -> RedLimbSkin {
  let columns = u32(e.form.x);
  let uv = vec2f(f32(id % (columns + 1u)), f32(id / (columns + 1u))) / e.form.xy;
  let a = uv.y;
  let middle = redElderLine(e, a);
  let ahead = normalize(redElderLine(e, min(1., a + .03)) - redElderLine(e, a - .03));
  // Level and upright parts of the limb share one side, so the skin does not twist.
  let across = vec3f(-sin(e.root.z), 0., cos(e.root.z));
  let side = normalize(across - ahead * dot(across, ahead));
  let turn = 2. * PI * uv.x;
  let n = side * cos(turn) + cross(side, ahead) * sin(turn);
  let lump =
    1.
      + (1. - a) * (.07 * sin(6. * PI * uv.x + 9. * a + e.form.z * 20.) + .08 * sin(8. * a + e.form.z * 60.))
      + .03 * sin(10. * PI * uv.x - 15. * a);
  // At the end it is as wide as the trunk it bears.
  let t = red.trees[u32(e.root.x)];
  let bare = t.foot.w * redTaper(t, e.root.y);
  let foot = redAxis(t, redFrame(t), e.root.y);
  let collar = redCollar(length((middle - foot).xz) - bare, .7 * e.grow.z);
  let r = mix(e.grow.z, 1.04 * e.grow.w, smoothstep(.45, 1., a)) * (1. + .75 * collar) * lump;
  let p = middle + n * r + vec3f(0., .7 * n.y * r * collar, 0.);
  return
    RedLimbSkin(
      p,
      normalize(n + 1.1 * collar * ahead),
      vec4f(0., 0., abs(2. * uv.x - 1.) * PI * e.grow.z, 1.3 * a * e.root.w),
      vec2f(.62, .7),
      vec3f(dot(p - foot, across), p.y, collar),
    );
}

@vertex
fn redElderVS(e: RedElder, @builtin(vertex_index) id: u32) -> RedLimbOut {
  return redLimbOut(redElderSkin(e, id));
}

@vertex
fn redElderSun(e: RedElder, @builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  return redSunPlace(warp(redElderSkin(e, id).p));
}

@fragment
fn redLimbFS(v: RedLimbOut) -> ZonePixel {
  let face = normalize(v.n);
  let dead = v.at.y;
  // The bark of the trunk runs out onto the collar, and there it still stands upright.
  let join = smoothstep(.22, .75, v.join.z);
  let own = v.at.zw * vec2f(.42, .21);
  let trunk = v.join.xy * vec2f(.42, .21);
  let bark =
    mix(
      textureSampleBias(redBark, redSampler, own, 0, redPass()),
      textureSampleBias(redBark, redSampler, trunk, 0, redPass()),
      join,
    );
  // Fibres, where a pixel can show them.
  let fibre =
    mix(
      textureSampleBias(redBark, redSampler, own * vec2f(4., 3.), 2, redPass()),
      textureSampleBias(redBark, redSampler, trunk * vec2f(4., 3.), 2, redPass()),
      join,
    );
  let slope = (bark.yz - .5) * 2.4 + (fibre.yz - .5) * 1.4;
  // Ridges run along the limb, whichever way it turns.
  let u = cross(face, dpdy(v.p)) * dpdx(own.x) + cross(dpdx(v.p), face) * dpdy(own.x);
  let w = cross(face, dpdy(v.p)) * dpdx(own.y) + cross(dpdx(v.p), face) * dpdy(own.y);
  let n = normalize(face - u / max(1e-9, length(u)) * slope.x - w / max(1e-9, length(w)) * slope.y);
  let old = mix(vec3f(.185, .110, .075), vec3f(.150, .120, .095), smoothstep(.1, .6, v.at.x));
  var paint = mix(old, vec3f(.310, .285, .250), dead) * (.45 + .95 * bark.w) * mix(.55, 1., bark.x);
  paint = mix(paint, redBarkPaint(saturate(bark.w + .25 * (red.bark.y - .5))) * mix(.40, 1.05, bark.x), join);
  paint *= mix(.62, 1.25, smoothstep(.22, .74, fibre.x));
  // Moss and lichen lie on top of the wood.
  let top = smoothstep(.15, .75, n.y + .5 * (bark.x - .5)) * (1. - dead) * red.bark.z;
  paint =
    mix(paint, vec3f(.075, .105, .024) * (.5 + .9 * bark.w), top * (1. - smoothstep(.25, 1., v.at.x)) * .85);
  paint = mix(paint, vec3f(.76, .85, .92), redSnow(n, bark.x));
  // The collar has the light of the trunk, less a little in the crook below.
  let crook = 1. - .34 * v.join.z * (.6 - .4 * n.y);
  let light = mix(v.light, vec2f(.95, 1.), join) * crook;
  return
    redPixel(RedMatter(paint, n, .85, .25, light.x * mix(.55, 1., bark.x), light.y, 0.), v.p, face, v.pos);
}

// A branch of a limb.
struct RedBranch {
  at: vec3f,
  dir: vec3f,
  long: f32,
  along: f32,
  hand: f32,
  dice: vec3f,
}

fn redBranch(l: RedLimb, b: u32) -> RedBranch {
  let key = l.seed * 613. + f32(b) * 7.31;
  let dice = vec3f(hash(key), hash(key + 1.7), hash(key + 3.9));
  // The first goes on from the tip. The others fall between those before them,
  // so that a limb that shows fewer is thinner but not shorter.
  let place = fract(f32(b) * .618034 + .37 * l.seed);
  let sequoia = redSequoia() > 0.;
  // Inside the crown it is too dark for leaves: the limbs are bare there.
  let bare = select(select(.36, .42, sequoia), .02, l.kind == RED_SHOOT) * (1. - .72 * l.crown);
  let along = select(mix(bare, 1., place), .97, b == 0u);
  let ahead = redLimbAhead(l, along);
  let side = normalize(cross(ahead, vec3f(0., 1., .01)));
  let hand = select(-1., 1., (b & 1u) == 0u);
  let spread = select(mix(1.15, .50, along) + .7 * (dice.x - .5), .2 * (dice.x - .5), b == 0u);
  let drop = select(-.16 - .55 * dice.y * (1. - .6 * l.crown) + .34 * l.crown, .25 + .5 * dice.y, sequoia);
  let dir = normalize(ahead * cos(spread) + side * hand * sin(spread) + vec3f(0., drop, 0.));
  let long =
    select(
      min(2.1, .40 + l.long * .30 * (1. - .45 * along) * (.60 + .80 * dice.z)),
      min(3.4, .42 + l.long * .40 * (1. - .52 * along) * (.72 + .56 * dice.z)),
      sequoia,
    );
  return RedBranch(redLimbLine(l, along), dir, long, along, hand, dice);
}

// Branches hang a little more toward their tips and follow the limb late.
fn redBranchLine(l: RedLimb, b: RedBranch, s: f32) -> vec3f {
  let sag = select(.34 * (1. - .7 * l.crown), -.18, redSequoia() > 0.);
  return
    b.at
      + b.dir * b.long * s
      - vec3f(0., sag * b.long * s * s, 0.)
      + redWind(b.at, l.seed - .45 + .12 * b.dice.x, .20 * b.long * s);
}

struct RedSpray {
  p: vec3f,
  n: vec3f,
  uv: vec2f,
  look: vec4f,
  light: vec3f,
} // look: layer, brown, hue, softness, or -1 for a plain one. light: sky, sun, and how far out on the limb

fn redSprayCorner(s: RedStorey, id: u32) -> RedSpray {
  let quad = id / 4u;
  let l = redLimb(s, quad % RED_LIMBS);
  let cell = redCell(id % 4u);
  let level = s.form.x;
  let near = level > 1.;
  // Only near sprays show that they bend.
  let halves = select(1u, 2u, near && redSequoia() == 0.);
  let half = (quad / RED_LIMBS) % halves;
  let card = quad / (halves * RED_LIMBS);
  let uv = vec2f(cell.x, (f32(half) + cell.y) / f32(halves));
  let cards = u32(s.form.y);
  let j = card % cards;
  let branch = card / cards;
  let b = redBranch(l, branch);
  let key = l.seed * 389. + f32(card) * 3.77;
  let dice = vec3f(hash(key + .9), hash(key + 2.3), hash(key + 4.1));
  // The last branch that still shows at this distance fades in by growing.
  let grown = saturate(s.form.z - f32(branch)) * s.size.w;
  let sequoia = redSequoia() > 0.;
  var root = b.at;
  var dir = b.dir;
  var size = vec2f(.67, 1.26) * b.long;
  var sag = .34 * (1. - .7 * l.crown);
  var layer = 5.;
  var brown = step(.965, dice.z) * .8;
  var wide = normalize(cross(dir, vec3f(0., 1., .01)) + vec3f(0., 1.1 * (b.dice.x - .5), 0.));
  var puff = vec3f(0., 1., 0.);
  if (l.kind == RED_DEAD) {
    layer = 6.;
    size = vec2f(.5, 1.) * (.35 + .42 * l.long);
    brown = 1.;
  } else if (sequoia) {
    // A rounded puff at the end of a branch. Near, it is made of small brushes
    // that grow outward and up from inside it, far away of a few large tufts.
    let whole = clamp(.45 + .50 * b.long, .55, 1.75);
    let axis = normalize(b.dir * .50 + l.out * .25 + vec3f(0., .68, 0.));
    let e1 = normalize(cross(axis, vec3f(.3, .2, .9)));
    let e2 = cross(axis, e1);
    let turn = 2.39996 * f32(j) + l.seed * 40.;
    let lean = select(1.25 * sqrt((f32(j) + .35) / f32(cards)), 0., j == 0u) * select(1., 1.32, near);
    let radial = axis * cos(lean) + (e1 * cos(turn) + e2 * sin(turn)) * sin(lean);
    let across = e1 * sin(turn) - e2 * cos(turn);
    let roll = 1.9 * (dice.x - .5);
    dir = radial;
    if (near) {
      dir = normalize(radial + vec3f(0., .30, 0.) + .5 * (dice - .5));
      root = redBranchLine(l, b, .50 + .34 * dice.x) + radial * whole * (.10 + .22 * dice.y);
      size = vec2f(.5, 1.) * clamp(.20 + .34 * whole, .36, .70) * (.78 + .44 * dice.z);
      layer = floor(2.99 * fract(7.3 * dice.y));
    } else {
      root = redBranchLine(l, b, .62) - axis * .10 * whole;
      size = vec2f(1.22, 1.14) * whole * (.82 + .30 * dice.y);
      layer = 3. + floor(2.99 * dice.z);
    }
    wide = normalize(across * cos(roll) + cross(dir, across) * sin(roll));
    sag = .08;
    puff = radial;
  } else if (level > 0.) {
    // Sprays on both sides of the branch and one at its end. Each hangs and
    // turns its own way, so that some of them face every eye.
    let place = select(.06 + .90 * (f32(j) - .6 * dice.x) / f32(cards), select(.50, .72, near), j == 0u);
    root = redBranchLine(l, b, place);
    let ahead = normalize(redBranchLine(l, b, place + .04) - redBranchLine(l, b, place - .04));
    let side = normalize(cross(ahead, vec3f(0., 1., .01))) * select(-1., 1., (j & 1u) == 0u);
    let spread = select(1.02 + .9 * (dice.y - .5) - .35 * place, .3 * (dice.y - .5), j == 0u);
    let hang = (.12 + .75 * dice.z * dice.z) * (1. - .6 * l.crown);
    dir = normalize(ahead * cos(spread) + side * sin(spread) - vec3f(0., hang, 0.));
    let flat = normalize(cross(dir, vec3f(0., 1., .01)));
    // Boughs lie flat in layers with sky between them.
    let roll = select(1.0, 1.5, near) * (dice.x - .5) + .5 * (b.dice.y - .5);
    wide = flat * cos(roll) + cross(flat, dir) * sin(roll);
    if (fract(dice.y * 7.7) > .5) {
      wide = -wide;
    }
    let long =
      select(clamp(b.long * .68, .60, 1.38), clamp(b.long * .34, .30, .58), near)
        * (1.15 - .55 * place)
        * (.72 + .55 * dice.y);
    size = vec2f(.52, 1.) * long;
    sag = .30 * (1. - .6 * l.crown);
    let pick = hash(key + 6.7);
    layer = select(3. + f32(pick > .5), floor(2.99 * pick), near);
  } else if (j > 0u) {
    // Far away a second bough fills the other side of the branch.
    root = redBranchLine(l, b, .22);
    let ahead = redLimbAhead(l, b.along);
    dir =
      normalize(
        b.dir * .75
          + ahead * .9 * (dice.x - .2)
          + l.side * (dice.y - .5) * 1.3
          - vec3f(0., .18 + .35 * dice.z, 0.),
      );
    wide = normalize(cross(dir, vec3f(0., 1., .01)) + vec3f(0., 1.4 * (dice.x - .5), 0.));
    size *= .82;
  }
  // Outer sprays fan out in the light. Keep their stems on the branch.
  size.x *= 1. + .18 * smoothstep(.24, .92, b.along) * (1. - .6 * redSequoia());
  size *= grown;
  let v = uv.y;
  let swing = redWind(root, l.seed - .60 + .2 * dice.y, .42 * size.y * v);
  let p = root + dir * size.y * v + wide * (uv.x - .5) * size.x - vec3f(0., sag * size.y * v * v, 0.) + swing;
  let tangent = dir - vec3f(0., 2. * sag * v, 0.);
  var n = normalize(cross(wide, tangent));
  n = select(-n, n, n.y >= 0.);
  // A crown is round: its leaves catch the light by where they are as well.
  n = normalize(n + puff * select(.35, .9, sequoia) + l.out * .35 * b.along);
  let reach = saturate(b.along * .72 + .28 * v);
  let light = vec3f(redInCrown(l, reach), reach);
  return RedSpray(p, n, vec2f(uv.x, 1. - v), vec4f(layer, brown, dice.y, s.form.w), light);
}

struct RedSprayOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) look: vec4f,
  @location(4) light: vec3f,
}

@vertex
fn redSprayVS(s: RedStorey, @builtin(vertex_index) id: u32) -> RedSprayOut {
  let c = redSprayCorner(s, id);
  let p = warp(c.p);
  return RedSprayOut(clip(p), p, c.n, c.uv, c.look, c.light);
}

// Drawn looks ink every gap they find, so there a spray is one plain shape.
fn redDrawn() -> bool {
  return g.style.x == 8. || (g.style.x >= CARTOON && g.style.x <= ANIME);
}

// How much of its mass a spray of a coast redwood has to keep. Far away a crown
// closes near the trunk, or its limbs would stand bare like those of a winter tree.
// Toward the ends of the limbs sprays stay thin, with sky between them.
fn redLeafMass(v: RedSprayOut, size: f32) -> f32 {
  return smoothstep(.040, .070, size) * (1. - smoothstep(.60, .95, v.light.z)) * (1. - redSequoia());
}

// How much smoother than needed boughs are read, so no gap is a lone pixel. Far
// boughs have no soft edges any more. They are read more blurred instead.
// `size` is a pixel in metres.
fn redLeafBias(v: RedSprayOut, size: f32, mass: f32) -> f32 {
  let layer = v.look.x;
  let edge = max(0., v.look.w);
  let low = f32(textureDimensions(redLeaves).x <= 256u);
  let bough =
    mix(.55 + .25 * low, .45, redSequoia())
      + 1.25 * smoothstep(.045, .070, size) * (1. - edge)
      + .80 * mass * edge;
  return select(select(0., bough, layer > 2. && layer < 6.), 2.8, redDrawn() && layer < 6.);
}

// The edge to cut at. Smaller copies of an image average thin leaves away and
// fill thick ones up. This is the edge that keeps each as dense as it is.
fn redLeafEdge(uv: vec2f, layer: f32, bias: f32) -> f32 {
  let size = vec2f(textureDimensions(redLeaves));
  let dx = dpdx(uv) * size;
  let dy = dpdy(uv) * size;
  let one = dot(dx, dx);
  let two = dot(dy, dy);
  let mip = max(0., bias + .5 * log2(max(1e-6, min(one, two))));
  if (layer == 6.) {
    return mix(.52, .20, saturate((mip - 1.) * .17));
  }
  if (redDrawn()) {
    return select(.13, .22, layer == 5.);
  }
  let near = layer < 3.;
  // Narrow sprays blur with distance. Where they would fade to haze, the cut sinks
  // and keeps their share. Nearer it stays high, or they would grow fat like leaves.
  // One seen edge-on is averaged along its length too, as far as the sampler goes,
  // and is read from a smaller copy beyond that. On Low the image is half as large,
  // so each copy is as blurred as the next smaller one, and the sampler goes half as far.
  let low = f32(size.x <= 256.);
  let stretch = .5 * log2(max(1., max(one, two) / max(1e-6, min(one, two))));
  let read = mip + low + .5 * min(stretch, 3. - low) + max(0., stretch - 3. + low);
  let far = max(.12, .52 - .050 * max(0., read - 4.4) - .06 * max(0., read - 7.));
  let coast = select(far, .51 - .09 * saturate((mip - 3.) * .33), near);
  let sequoia = select(.54, .50 + .11 * saturate(mip * .5), near);
  return mix(coast, sequoia, redSequoia());
}

// Where soft edges follow, the solid part of a thin spray is narrower. Drawn looks
// have none.
fn redLeafCut(v: RedSprayOut, bias: f32, mass: f32) -> f32 {
  let thin = mix(.12, -.02, mass) * max(0., v.look.w) * (1. - redSequoia());
  return redLeafEdge(v.uv, v.look.x, bias) + select(thin, 0., redDrawn());
}

// A leaf seen along its flat side would show as a row of dashes. It fades out before.
fn redSprayFacing(v: RedSprayOut) -> f32 {
  let across = normalize(cross(dpdx(v.p), dpdy(v.p)));
  return smoothstep(.05, .17, abs(dot(across, redView(v.p))));
}

struct RedSprayDark {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) layer: f32,
  @location(2) p: vec3f,
}

@vertex
fn redSpraySun(s: RedStorey, @builtin(vertex_index) id: u32) -> RedSprayDark {
  let c = redSprayCorner(s, id);
  let p = warp(c.p);
  return RedSprayDark(redSunPlace(p), c.uv, c.look.x, p);
}

// The sun is half a degree wide. On its way down from a crown the shadow of a
// needle melts into that of its bough, or the wood below would show stripes.
@fragment
fn redSprayCut(v: RedSprayDark) {
  let texel = length(cross(dpdx(v.p), g.sun.xyz));
  let blur = .0046 * redAbove(v.p) / max(.2, g.sun.y);
  let bias = clamp(log2(max(1e-4, blur) / max(1e-4, texel)), 0., 4.);
  if
    (textureSampleBias(redLeaves, redSampler, v.uv, u32(v.layer), bias).a < redLeafEdge(v.uv, v.layer, bias))
  {
    discard;
  }
}

fn redLeafMatter(v: RedSprayOut, leaf: vec4f) -> RedMatter {
  let sequoia = redSequoia();
  let view = redView(v.p);
  let face = normalize(v.n);
  let below = dot(face, view) < 0.;
  let n = select(face, -face, below);
  // Sprays near the tips are young and light, those inside the crown dark.
  let tone = leaf.r + .22 * (v.look.z - .5) + .10 * (v.light.x - .7);
  var paint =
    mix(
      mix(vec3f(.019, .034, .014), vec3f(.026, .040, .015), sequoia),
      mix(vec3f(.052, .082, .030), vec3f(.070, .094, .031), sequoia),
      smoothstep(.12, .62, tone),
    );
  paint =
    mix(paint, mix(vec3f(.125, .190, .048), vec3f(.160, .190, .062), sequoia), smoothstep(.60, .98, tone));
  // Cooler, shaded foliage at the stem. The pale outer tips receive sky
  // even when the rest of a spray sits under the next storey.
  let tip = smoothstep(.22, .95, 1. - v.uv.y) * smoothstep(.25, .82, leaf.r);
  paint *= mix(vec3f(.76, .86, .90), vec3f(1.22, 1.16, .87), tip);
  // Two pale bands under every needle.
  if (below) {
    paint = mix(paint, vec3f(.080, .112, .076), .42 * leaf.g * (1. - .85 * sequoia));
  }
  let brown = max(leaf.b, v.look.y * (1. - .4 * leaf.r));
  let bark = mix(vec3f(.105, .060, .034), vec3f(.190, .170, .145), step(5.5, v.look.x));
  paint = mix(paint, bark * (.55 + .9 * leaf.r), brown);
  // Snow lies thick along the middle of a spray. The tips of its needles stick out.
  let rim = abs(v.uv.x - .5) + .24 * smoothstep(.50, 1., v.uv.y) - .45 * (leaf.r - .4);
  paint =
    mix(paint, vec3f(.76, .85, .92), redSnow(face, leaf.r) * (1. - smoothstep(.10, .30, rim)) * f32(!below));
  return
    RedMatter(
      paint,
      n,
      mix(.56, .70, sequoia),
      mix(.30, .12, sequoia),
      v.light.x * (.56 + .62 * leaf.r + .10 * tip),
      v.light.y,
      leaf.g * (1. - brown) * mix(.85, .60, sequoia) * (1. + .35 * tip),
    );
}

// How far a place on a spray lies from its stem, whose bends bakeSpray draws.
fn redSprayStem(uv: vec2f, layer: f32) -> f32 {
  let p = vec2f(uv.x - .5, 1. - uv.y) * vec2f(.40, .80) - vec2f(0., .012);
  let salt = 3. + 13. * layer;
  return p.x - (.030 * sin(7. * p.y + salt) + .012 * sin(17. * p.y + 2. * salt)) * smoothstep(0., .3, p.y);
}

// Neon lights whatever turns its side to the eye. On thousands of leaves that
// is a rain of dots, so they stay dark between the glowing limbs. Only the ribs
// of some of the nearest sprays shine, as long as they are wider than a pixel.
fn redLeafFace(v: RedSprayOut, n: vec3f) -> vec3f {
  if (g.neonPalm.x <= 0.) {
    return n;
  }
  let view = redView(v.p);
  let off = redSprayStem(v.uv, v.look.x);
  let rib =
    1. - smoothstep(.55, 1.35, abs(off) / max(1e-6, g.sampling.x * length(vec2f(dpdx(off), dpdy(off)))));
  let close = (1. - smoothstep(.005, .009, redPixelSize(v.p, false))) * smoothstep(.10, .25, v.uv.y);
  let some = f32(v.look.x < 3. && v.look.y == 0. && v.look.z > .5) * (1. - redSequoia());
  return normalize(mix(view, normalize(cross(view, vec3f(.31, .9, .27))), rib * close * some));
}

@fragment
fn redSprayFS(v: RedSprayOut) -> ZonePixel {
  let pixel = redPixelSize(v.p, false);
  // A plain tree is as leafy on a sharp screen as on any other. Its boughs are
  // read as if a pixel were 7 cm, because needles without soft edges leave it
  // bare. The tufts of a sequoia are thicker, so theirs are 3.5.
  let size = select(pixel, max(pixel, mix(.07, .035, redSequoia())), v.look.w < 0.);
  let mass = redLeafMass(v, size);
  let bias = redLeafBias(v, size, mass) + log2(size / pixel) + redPass();
  let leaf = textureSampleBias(redLeaves, redSampler, v.uv, u32(v.look.x), bias);
  if (leaf.a < redLeafCut(v, bias, mass) + .7 * (1. - redSprayFacing(v))) {
    discard;
  }
  let m = redLeafMatter(v, leaf);
  return redPixel(m, v.p, redLeafFace(v, m.n), v.pos);
}

// A soft edge. The lamps of a scene would make its pixels a third dearer, even
// when they are off, so it takes their light from the corners of its card.
struct RedEdgeOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) look: vec4f,
  @location(4) light: vec3f,
  @location(5) lamps: vec3f,
}

@vertex
fn redSprayEdgeVS(s: RedStorey, @builtin(vertex_index) id: u32) -> RedEdgeOut {
  let c = redSprayCorner(s, id);
  let p = warp(c.p);
  let view = redView(p);
  let n = select(c.n, -c.n, dot(c.n, view) < 0.);
  let white = vec3f(1.);
  let lamps = rig(p, n, view, white, .6) + fireLight(p, n, view, white, .6);
  return RedEdgeOut(clip(p), p, c.n, c.uv, c.look, c.light, lamps * c.light.x);
}

// What the hard cut leaves out: pixels that a leaf covers in part. They blend
// over the finished picture, so gaps finer than a pixel turn into soft shade. On
// a thin spray they cover no more than the leaf does, or it would grow into a
// broad leaf against the sky.
@fragment
fn redSprayEdgeFS(e: RedEdgeOut) -> ZonePixel {
  let v = RedSprayOut(e.pos, e.p, e.n, e.uv, e.look, e.light);
  let size = redPixelSize(v.p, false);
  let mass = redLeafMass(v, size);
  let bias = redLeafBias(v, size, mass) + redPass();
  let leaf = textureSampleBias(redLeaves, redSampler, v.uv, u32(v.look.x), bias);
  let cut = redLeafCut(v, bias, mass);
  let sequoia = redSequoia() > 0.;
  let facing = redSprayFacing(v);
  if
    (leaf.a >= cut + .7 * (1. - facing) || leaf.a < select(.11, .08, sequoia) || facing <= 0. || redDrawn())
  {
    discard;
  }
  let m = redLeafMatter(v, leaf);
  let view = redView(v.p);
  let face = redLeafFace(v, m.n);
  let lit = redDay(m, v.p, face, redFacing(m, view), view) + m.paint * e.lamps;
  var pixel = redAired(lit, v.p, face, view, v.pos);
  let whole = min(1., leaf.a / cut);
  let share =
    select(mix(saturate((leaf.a - .04) / (cut - .04)), pow(whole, 1.1), mass), pow(whole, 1.2), sequoia);
  // The fog lies on the picture already, so an edge brings its own share.
  pixel.color = vec4f(redHazed(pixel.color.rgb, v.p, v.pos), v.look.w * facing * share);
  return pixel;
}

// The bare wood of a branch, a ribbon that always shows its round side.
@vertex
fn redTwigVS(s: RedStorey, @builtin(vertex_index) id: u32) -> RedLimbOut {
  let quad = id / 4u;
  let l = redLimb(s, quad % RED_LIMBS);
  let cell = redCell(id % 4u);
  let rest = quad / RED_LIMBS;
  let b = redBranch(l, rest / 3u);
  let a = (f32(rest % 3u) + cell.y) / 3. * select(.92, .66, redSequoia() > 0.);
  let p = redBranchLine(l, b, a);
  let ahead = normalize(redBranchLine(l, b, a + .05) - redBranchLine(l, b, a - .05));
  let view = redView(p);
  let side = normalize(cross(ahead, view) + vec3f(1e-4));
  let r =
    max(
      mix(.0045, .0013, a) * b.long * mix(1., 2.2, redSequoia()) + .002,
      .55 * redPixelSize(p, false),
    ) * saturate(s.form.z - f32(rest / 3u));
  let x = 2. * cell.x - 1.;
  return
    redLimbOut(
      RedLimbSkin(
        p + side * x * r,
        normalize(side * x * .9 + view),
        vec4f(.7, 0., .5 * cell.x, a * b.long),
        redInCrown(l, b.along),
        vec3f(0.),
      ),
    );
}
