// Bark and trunk: taper, burls, furrows, colour and moss, and the patches of
// surface that carry the relief. The foot adds itself in foot.wgsl.
const RED_TILE = vec2f(2.4, 4.8); // metres of bark in one tile, around and up
const RED_DEPTH = .20; // metres from the ridges to the furrows
const RED_SLOPE = 6.; // slopes run from half of this down to half up
const RED_FIBER = vec2f(.40, .80); // the same for the fibres of layer 2
const RED_LEVEL = .62; // height of the bark where the trunk has its radius

// Radius at a height as a share of the radius above the flare.
// A standing sequoia is a column. The same curve as taper in sites.ts.
fn redTaper(t: RedTree, h: f32) -> f32 {
  let s = clamp(h / t.rise.w, 0., 1.);
  if (redSequoia() == 1. && t.wood.x == 0.) {
    return pow(max(.0004, 1. - s * s * s), .7);
  }
  return pow(max(.0004, 1. - s), .78);
}

// Round knobs that have grown into each other.
struct RedKnobs {
  high: f32, // 0 between them, 1 on top
  crease: f32, // 0 where two of them meet
  far: f32, // from the middle of the nearest, in cells
  own: f32, // a random number of the nearest
}

fn redKnobs(p: vec2f, seed: f32) -> RedKnobs {
  let c = floor(p);
  var k = RedKnobs(0., 0., 9., 0.);
  var next = 9.;
  var sum = 0.;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let at = c + vec2f(f32(x), f32(y));
      let id = dot(at, vec2f(17.13, 59.71)) + seed;
      let own = hash(id + 3.3);
      let far =
        length(p - at - .5 - .8 * (vec2f(hash(id), hash(id + 5.7)) - .5)) * mix(.70, 1.9, hash(id + 9.1));
      sum += mix(.25, 1., own) * exp(-3.4 * far * far);
      if (far < k.far) {
        next = k.far;
        k.far = far;
        k.own = own;
      } else if (far < next) {
        next = far;
      }
    }
  }
  k.crease = next - k.far;
  k.high = 1. - exp(-1.25 * sum);
  return k;
}

struct RedBurl {
  off: vec2f,
  size: f32,
  near: f32,
  seed: f32,
} // metres from its middle, its size, 1 on it to 0 beside it

// Burls grow low on the trunk, and not on every tree. Sequoias seldom have one.
fn redBurl(t: RedTree, a: f32, h: f32, i: u32) -> RedBurl {
  let R = t.foot.w;
  let d = t.own.x * 61.7 + 19.3 * f32(i);
  let big = hash(d + 3.1);
  let size = R * (.19 + .36 * big * big);
  let off = vec2f(redTurn(a - 6.2832 * hash(d + 7.7)) * R, h - R * (.8 + 4.7 * hash(d + 5.3)));
  if (t.wood.x != 0. || hash(d) > .55 - .38 * redSequoia() || max(abs(off.x), .7 * abs(off.y)) > 1.9 * size) {
    return RedBurl(off, size, 0., d);
  }
  // It hangs: a long shoulder above, a short chin below. No rim is round.
  let q = off / size;
  let rim = length(vec2f(q.x, q.y * select(1.45, .78, q.y > 0.))) + .85 * (noise(q * 1.7 + d * 9.) - .5);
  return RedBurl(off, size, 1. - smoothstep(.50, 1.35, rim), d);
}

// Where on the burl a point lies, bent so that no knob is a circle.
fn redKnobPlace(b: RedBurl) -> vec2f {
  let q = b.off / b.size;
  let bent = q + .42 * (vec2f(noise(q * 2.3 + b.seed), noise(q * 2.3 + b.seed + 37.)) - .5);
  return 1.25 * (bent + .20 * (vec2f(noise(bent * 6.1 + b.seed), noise(bent * 6.1 + b.seed + 53.)) - .5));
}

// Radius with the long shallow flutes and the burls.
fn redBurls(t: RedTree, a: f32, h: f32, bare: f32) -> f32 {
  let seed = t.own.x;
  var r =
    bare * (1.
      + .022 * sin(3. * a + seed * 13. + .09 * h)
      + .018 * sin(5. * a - seed * 29. - .13 * h)
      + .016 * sin(9. * a + seed * 51. + .21 * h + .8 * sin(.17 * h))
      + .030 * (noise(vec2f(cos(a), sin(a)) * 4.7 + vec2f(.05, .03) * h + seed * 170.) - .5));
  for (var i = 0u; i < 3u; i++) {
    let b = redBurl(t, a, h, i);
    if (b.near <= 0.) {
      continue;
    }
    let k = redKnobs(redKnobPlace(b), b.seed);
    r += b.size * b.near * (.10 + .95 * k.high);
  }
  return r;
}

// Tiles of bark around the trunk. Every tree has ridges of its own width.
fn redTiles(t: RedTree) -> f32 {
  return max(1., round(t.wood.y * mix(.58, 1.10, hash(t.own.x * 11.))));
}

// Metres of relief at a height: old bark is thickest near the ground, and broad
// ridges have the deeper furrows.
fn redRelief(t: RedTree, h: f32) -> f32 {
  return
    RED_DEPTH
      * clamp(.9 * t.wood.y / redTiles(t), .8, 1.5)
      * red.bark.x
      * red.bark.w
      * clamp(t.foot.w * mix(.45, 1., redTaper(t, 1.6 * h)) / 1.9, .06, 1.25);
}

// Two kinds of bark lie on the trunk, in two unequal wraps. One or the other
// shows by turns, so that the eye never finds the tile again. The second has more
// ridges, to fill a trunk where it spreads.
struct RedWrap {
  uv: vec2f,
  along: vec2f, // how uv changes with each metre up
  tiles: f32, // around the trunk
}

struct RedGrain {
  wraps: array<RedWrap, 2>,
  burl: f32, // 1 where the skin of a burl takes the place of the bark
  part: vec2f, // how the burls bend the grain, as redParting finds it
}

// The grain parts around a burl like a stream around a stone. x is how far a
// bearing moves aside, y is 1 on a burl and 0 away from all of them.
fn redParting(t: RedTree, bearing: f32, height: f32) -> vec2f {
  var part = vec2f(0.);
  for (var i = 0u; i < 3u; i++) {
    let b = redBurl(t, bearing, height, i);
    part = vec2f(part.x - .38 * b.near * b.off.x / t.foot.w, max(part.y, b.near));
  }
  return part;
}

fn redGrained(t: RedTree, bearing: f32, h: f32, part: vec2f) -> RedGrain {
  let a = bearing + part.x;
  // Every tree winds in its own way: most a little, some a lot.
  let seed = t.own.x;
  let one = redTiles(t);
  let two = one + max(1., round(.30 * one));
  let size = RED_TILE.y * red.bark.w * t.wood.y / one;
  let v = h / size;
  let much = hash(seed * 7.);
  let spin = (.05 + .75 * much * much * much) * select(-1., 1., hash(seed * 17.) > .35);
  var u = spin * v + .060 * sin(1.7 * v + seed * 40.) + .022 * sin(4.3 * v + seed * 23.);
  var du = (spin + .102 * cos(1.7 * v + seed * 40.) + .0946 * cos(4.3 * v + seed * 23.)) / size;
  // The grain of a sequoia is nearly straight.
  if (redSequoia() > .5) {
    u *= .40;
    du *= .40;
  }
  let turn = a / (2. * PI);
  return
    RedGrain(
      array(
        RedWrap(vec2f(turn * one + u, v + hash(seed * 3.)), vec2f(du, 1. / size), one),
        RedWrap(
          vec2f(turn * two + 1.2 * u + .37, 1.17 * v + .41 + hash(seed * 5.)),
          vec2f(1.2 * du, 1.17 / size),
          two,
        ),
      ),
      smoothstep(.10, .62, part.y),
      part,
    );
}

fn redGrain(t: RedTree, a: f32, h: f32) -> RedGrain {
  return redGrained(t, a, h, redParting(t, a, h));
}

// The burl that a point lies on, of the three a tree may have.
fn redNearest(t: RedTree, a: f32, h: f32) -> RedBurl {
  var best = redBurl(t, a, h, 0u);
  for (var i = 1u; i < 3u; i++) {
    let b = redBurl(t, a, h, i);
    if (b.near > best.near) {
      best = b;
    }
  }
  return best;
}

fn redSeed(t: RedTree) -> f32 {
  return 7. + 90. * t.own.x;
}

// Slow noise on the trunk without a seam. tall draws it out along the grain.
fn redPatches(t: RedTree, a: f32, h: f32, f: f32, tall: f32) -> f32 {
  return noise(vec2f(cos(a), sin(a)) * f * t.foot.w + vec2f(.31, .23) * f / tall * h + t.own.x * 300.);
}

fn redPatch(t: RedTree, a: f32, h: f32, f: f32) -> f32 {
  return redPatches(t, a, h, f, 1.);
}

// How much of the second wrap shows. wide is the radius here as a share of the
// radius above the flare.
// over is how far its ridges stand above those of the first.
fn redSecond(t: RedTree, a: f32, h: f32, wide: f32, over: f32) -> f32 {
  return
    smoothstep(
      .44,
      .56,
      redPatches(t, a, h, .55, 2.) + .35 * over + .35 * (wide - 1.12) + .5 * (hash(t.own.x * 31.) - .5),
    );
}

fn redBarkHeight(t: RedTree, grain: RedGrain, a: f32, h: f32, r: f32, cell: f32) -> f32 {
  let lod = log2(max(1e-4, .6 * cell / (RED_TILE.x * red.bark.w) * f32(textureDimensions(redBark).x)));
  let one = textureSampleLevel(redBark, redSampler, grain.wraps[0].uv, 0, lod).x;
  let two = textureSampleLevel(redBark, redSampler, grain.wraps[1].uv, 1, lod).x;
  return mix(one, two, redSecond(t, a, h, r / (t.foot.w * redTaper(t, h)), two - one));
}

// Old trunks are braided of cords as wide as an arm or a body, which part and
// join on the way up. 0 in the fold between two of them, 1 on the back of one.
// around is a bearing that winds with the grain, soft the width of the fold.
fn redCords(t: RedTree, around: f32, h: f32, soft: f32) -> f32 {
  let p = vec2f(cos(around), sin(around)) * t.foot.w;
  let seed = t.own.x;
  // Noise passes through its middle along lines: these are the folds. Metres from the nearest.
  let one = abs(noise(p * 2.3 + vec2f(.21, .13) * h + seed * 171.) - .5) / .95;
  let two =
    abs(noise(p.yx * 3.7 + vec2f(-.17, .29) * h + seed * 93. + 40.) - .5) / 1.5 + .035 * smoothstep(
      .45,
      .75,
      noise(p + .11 * h + seed * 51.),
    );
  return 1. - exp(-min(one, two) / soft);
}

fn redWinding(w: RedWrap) -> f32 {
  return 2. * PI * w.uv.x / w.tiles;
}

// Metres of a cord above its folds, and how much of it corners this far apart can carry.
const RED_CORD = .55;

fn redCorded(t: RedTree) -> f32 {
  return RED_CORD * mix(.60, 1.25, hash(t.own.x * 41.)) * (1. - .62 * redSequoia());
}

// Where lightning ran down a trunk, or a neighbour fell against it, the bark is
// gone in a long strip along the grain and gray wood lies bare. x is metres from
// the torn edge, more inside, y metres from the middle of the strip, z the share
// of its length.
fn redScar(t: RedTree, winding: f32, h: f32) -> vec3f {
  let seed = t.own.x;
  let R = t.foot.w;
  let start = R * (.9 + 2.4 * hash(seed * 37.));
  let s = (h - start) / (R * (4. + 9. * hash(seed * 43.)));
  if (t.wood.x != 0. || hash(seed * 71.3) > .34 || s <= 0. || s >= 1.) {
    return vec3f(-1., 0., 0.);
  }
  let x = redTurn(winding - 6.2832 * hash(seed * 83.) - .10 * sin(.45 * h + seed * 9.)) * R;
  if (abs(x) > .5 * R) {
    return vec3f(-1., x, s);
  }
  let half =
    R
      * mix(.05, .13, hash(seed * 97.))
      * pow(4. * s * (1. - s), .6)
      * (.55 + .9 * noise(vec2f(.7 * h, seed * 60.)));
  // The straps beside it are torn off at different heights.
  let torn =
    .10 * (noise(vec2f(x * 21., h * .9) + seed * 31.) - .5) + .05 * (noise(
      vec2f(x * 55., h * 2.7) + seed * 13.,
    ) - .5);
  return vec3f(half - abs(x) + torn * min(1., R), x, s);
}

struct RedPart {
  @location(0) span: vec4f, // tree, start and end along the axis, corners apart in metres at least
  @location(1) turn: vec4f, // first and last bearing, cells across + 32 * cells along, corners apart for each metre from the eye. Not above 0 for plain bark
}

struct RedWood {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) @interpolate(flat) tree: vec2u, // which, and 1 for plain bark
  @location(3) at: vec4f, // bearing, distance along the axis, burnt, fold
  @location(4) r: f32,
  @location(5) part: vec2f, // how the grain parts around the burls
}

// How much taller than wide the cells are at a distance, as tallness in trunk.ts.
fn redTall(far: f32) -> f32 {
  return clamp(.25 * far, 2., 10.);
}

// Corners stand closer along the outline of a trunk, where the relief shows
// against the sky. The same as edging in trunk.ts.
fn redEdge(facing: f32) -> f32 {
  return mix(.42, 2.2, smoothstep(.12, .62, abs(facing)));
}

// Trunks that stand back in the haze need fewer corners. The same as sparse in trunk.ts.
fn redSparse(far: f32) -> f32 {
  return 1. + .6 * smoothstep(22., 40., far);
}

struct RedCorner {
  s: RedSurface,
  p: vec3f,
  a: f32,
  h: f32,
  part: vec2f,
}

// One corner of a patch. The outermost ring of cells is a skirt that hangs into
// the wood and closes the gaps beside a coarser patch.
fn redCorner(part: RedPart, id: u32, sunk: f32) -> RedCorner {
  let t = red.trees[u32(part.span.x)];
  let sides = u32(part.turn.z);
  let n = vec2f(f32(sides % 32u), f32(sides / 32u));
  let ij = vec2f(f32(id % (sides % 32u + 3u)), f32(id / (sides % 32u + 3u))) - 1.;
  // The skirt also reaches under the patches beside it, so no crack looks through the trunk.
  let uv = clamp(ij, vec2f(-.7), n + .7) / n;
  let a = mix(part.turn.x, part.turn.y, uv.x);
  let h = mix(part.span.y, part.span.z, uv.y);
  let s = redSurface(t, a, h);
  // Take from the relief only what the corners can carry, by the distance and
  // not by the patch, so that nothing jumps when a patch divides.
  let far = distance(s.p, scenePoint(g.eye.xyz));
  let cell =
    max(
      part.span.w,
      abs(part.turn.w) * far * redSparse(far) * redEdge(dot(s.n, redView(s.p))) * max(1., .25 * redTall(far)),
    );
  var bark = -1.3;
  var part_ = vec2f(0.);
  if (sunk == 0.) {
    let grain = redGrain(t, a, h);
    part_ = grain.part;
    let winding = redWinding(grain.wraps[0]);
    let cord = redCorded(t) * (redCords(t, winding, h, .07) - .75) * (1. - smoothstep(.12, .40, cell));
    // The torn walls of a sequoia are too fine for corners. Coarse and fine patches would part there.
    bark =
      (redBarkHeight(t, grain, a, h, s.shape.r, select(cell, 2. * cell, redSequoia() > .5))
        - RED_LEVEL
        + cord) * (1. - .55 * grain.burl);
    let scar = redScar(t, winding, h).x;
    // Living bark rolls in along both sides of it.
    bark =
      mix(
        bark + .55 * exp(-pow((scar + .07) / .06, 2.)),
        -.80,
        smoothstep(-.3 * cell, .3 * cell + .02, scar),
      );
  }
  let m = redFrame(t);
  let out = m[0] * cos(a) + m[2] * sin(a);
  // Where the trunk is thinner than a cell the skirt must not come out on the far side.
  let hang = select(0., min(1.2 * cell, .8 * s.shape.r), any(ij != clamp(ij, vec2f(0.), n)));
  return RedCorner(s, s.p + out * ((1. - .8 * s.shape.burnt) * redRelief(t, h) * bark - hang), a, h, part_);
}

@vertex
fn redTrunkVS(part: RedPart, @builtin(vertex_index) id: u32) -> RedWood {
  let c = redCorner(part, id, 0.);
  let p = warp(c.p);
  return
    RedWood(
      clip(p),
      p,
      c.s.n,
      vec2u(u32(part.span.x), select(0u, 1u, part.turn.w <= 0.)),
      vec4f(c.a, c.h, c.s.shape.burnt, c.s.shape.fold),
      c.s.shape.r,
      c.part,
    );
}

// The sun's map holds the bottom of the furrows. The relief shades itself.
@vertex
fn redTrunkSun(part: RedPart, @builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  return redSunPlace(warp(redCorner(part, id, 1.).p));
}

// Where on which trunk this pixel is.
struct RedPoint {
  t: RedTree,
  p: vec3f,
  n: vec3f,
  up: vec3f,
  around: vec3f,
  a: f32,
  h: f32,
  above: f32, // metres above the ground here
  shape: RedShape,
}

// Weathered gray, brown, and the rust of wood that lay open lately.
fn redBarkPaint(fresh: f32) -> vec3f {
  let sequoia = redSequoia();
  let gray = mix(vec3f(.190, .162, .139), vec3f(.326, .168, .109), sequoia);
  let brown = mix(vec3f(.168, .108, .073), vec3f(.282, .121, .063), sequoia);
  let rust = mix(vec3f(.265, .112, .051), vec3f(.262, .092, .041), sequoia);
  return mix(mix(gray, brown, smoothstep(.10, .45, fresh)), rust, smoothstep(.45, .95, fresh));
}

struct RedBark {
  height: f32, // 0 in a furrow, 1 on a ridge
  hollow: f32, // height above a hand's breadth of bark around it
  crease: f32, // the same for a finger's breadth
  fresh: f32,
  slope: vec2f, // around and up
}

// How much of the sun comes past the ridges beside a point. plain, from 0 to 1,
// is how much of a guess from the depth of the furrow takes its place.
fn redFurrowSun(
  w: RedWrap,
  layer: i32,
  bark: RedBark,
  toward: vec3f,
  relief: f32,
  around: f32,
  lod: f32,
  pixel: f32,
  plain: f32,
) -> f32 {
  if (toward.z <= .02) {
    return 1.;
  }
  let lean = toward.xy / max(.12, toward.z) * relief;
  let share = 1. / (1. + 3. * abs(lean.x) + .8 * abs(lean.y));
  let mean = saturate(share + (1. - share) * clamp(6. * bark.hollow, -1., 1.));
  let height = bark.height;
  if (plain >= 1.) {
    return mean;
  }
  let run = vec2f(lean.x * w.tiles * around + lean.y * w.along.x, lean.y * w.along.y);
  let top = max(.05, 1.02 - height);
  var open = 1.;
  for (var i = 1; i <= 7; i++) {
    let rise = top * f32(i * i) / 49.;
    let there = textureSampleLevel(redBark, redSampler, w.uv + run * rise, layer, lod + .8).x;
    // No edge of the shade is sharper than a pixel.
    open = min(open, 1. - saturate((there - height - rise) * (4. + .30 / (rise + 16. * pixel))));
  }
  return mix(open, mean, plain);
}

// Moss whose shoots are finer than a pixel: colour in rgb, cover in a. It grows
// where mossSkin lets it grow.
fn redMossAfar(p: vec3f, n: vec3f, wet: f32, shade: f32, amount: f32, seed: f32) -> vec4f {
  let ground = saturate(.12 + .55 * wet + .35 * shade + .25 * smoothstep(-.35, .75, n.y));
  let hold = patchHold(p, n, ground, 2. * amount, .5, seed);
  if (hold <= 0.) {
    return vec4f(0.);
  }
  let color = mossPigment(mossBuild(FEATHER), .60, .45, .55, .5, .5, faceNoise(p, n, 2.3, 71.), 0., 0.);
  return vec4f(color * RED_MOSS * mix(1., .66, wet), smoothstep(.05, .55, hold));
}

// The skin of a burl: small knobs, and wrinkles that run around the large ones.
// x is metres above the shape of the trunk, y how open it lies.
fn redGnarl(burl: RedBurl, off: vec2f, pixel: f32) -> vec2f {
  var b = burl;
  b.off = off;
  let place = redKnobPlace(b);
  let large = redKnobs(place, b.seed);
  let small = redKnobs(place * 2.6 + 7., b.seed + 71.);
  let cell = b.size / 1.25;
  let wave = cell * .075; // metres from one wrinkle to the next
  let folds = noise(place * 3.1 + b.seed * 3.);
  let wrinkle = abs(sin(PI * (large.far / .075 + 5.5 * folds + 1.1 * noise(place * 8.))));
  let shown = (1. - smoothstep(.14, .45, pixel / wave)) * smoothstep(.30, .62, noise(place * 2.2 + 31.));
  let pinch = smoothstep(.50, .72, noise(place * 1.7 + b.seed + 11.)); // some knobs fold over the next, others run into it
  let split = smoothstep(.0, .05, abs(noise(place * vec2f(2.7, 2.1) + b.seed * 5.) - .5)); // cracks across it
  let high =
    cell * (.16 * small.high - .06 * pinch * exp(-large.crease / .10) - .022 * (1. - split)) + wave
      * .16
      * shown
      * (wrinkle - .6);
  let hole = 1. - (1. - smoothstep(.10, .20, large.far)) * step(.80, large.own);
  let open =
    mix(1., smoothstep(-.06, .26, large.crease), .85 * pinch)
      * mix(.70, 1., smoothstep(0., .22, small.crease))
      * mix(.62, 1., split)
      * mix(1., mix(.55, 1., smoothstep(0., .5, wrinkle)), shown)
      * mix(.72, 1., hole);
  return vec2f(high - .05 * cell * (1. - hole), open);
}

// The gray outer face of a strap has dried and split into plates, two or three
// fingers wide and up to an arm long. Their ends are torn along the grain, and
// some of them curl out over the next.
struct RedPlate {
  side: f32, // metres from the nearest long edge
  tip: f32, // metres above its lower end
  top: f32, // metres below its upper end
  own: f32, // a random number of the plate
  curl: f32, // -1 at one long edge, 1 at the other
  below: f32,
  above: f32, // 0 where it runs on into the next, 1 where it broke off
}

fn redPlate(t: RedTree, winding: f32, h: f32) -> RedPlate {
  let R = t.foot.w;
  let seed = t.own.x * 61.;
  let count = max(3., round(2. * PI * R / .046));
  let ring = vec2f(cos(winding), sin(winding)) * R;
  let k =
    winding / (2. * PI) * count
      + .95 * (noise(ring * 6. + vec2f(2.3, 1.7) * h + seed) - .5)
      + .34 * (noise(ring * 27. + vec2f(11., -8.) * h + seed) - .5);
  let column = floor(k);
  let x = k - column;
  let id = column - count * floor(column / count) + seed;
  let c = hash(id * 7.7 + .3);
  let long = mix(.11, .60, c * c);
  let torn =
    .10 * (noise(ring * 62. + vec2f(1.3, -.9) * h + seed) - .5) + .055 * (noise(
      ring * 170. + vec2f(-2.1, 1.7) * h,
    ) - .5);
  let y = h / long + 17. * hash(id * 3.1) + (.07 * (x - .5) * (hash(id * 5.3) - .5) + torn) / long;
  let row = floor(y);
  return
    RedPlate(
      min(x, 1. - x) * .046,
      (y - row) * long,
      (1. - y + row) * long,
      hash(id * 1.37 + row * 2.71),
      2. * x - 1.,
      smoothstep(.35, .80, hash(id * 2.9 + row * 5.1)),
      smoothstep(.35, .80, hash(id * 2.9 + (row + 1.) * 5.1)),
    );
}

// Plain bark is for Low, the mirror and small pictures: it has no fibres, and the
// furrows take their mean share of the sun.
fn redBarkMatter(q: RedPoint, part: vec2f, plain: bool) -> RedMatter {
  let t = q.t;
  let a = q.a;
  let h = q.h;
  let grained = redGrained(t, a, h, part);
  let bald = grained.burl;
  let bark_ = 1. - .55 * bald; // a little of the bark runs on over a burl
  let relief = redRelief(t, h) * (1. - .8 * q.shape.burnt) * bark_;
  let around = 1. / (2. * PI * q.shape.r); // turns for each metre around
  let wraps = grained.wraps;
  // What a pixel covers. Seen from below it is long and narrow, and since the bark
  // runs lengthwise it keeps its detail: only its width across the grain counts.
  let px = redDx(q.p);
  let py = redDy(q.p);
  let pixel = .7 * max(length(px), length(py));
  let slim = max(.7 * max(abs(dot(px, q.around)), abs(dot(py, q.around))), pixel / 6.);
  let bare = t.foot.w * redTaper(t, h);
  let texels = f32(textureDimensions(redBark).x);
  // From afar the ridges no longer decide where one wrap ends and the next begins,
  // and then most places need only one of them.
  let close = select(1. - smoothstep(.012, .030, slim), 0., plain);
  var share = vec2f(1.);
  if (close <= 0.) {
    let second = redSecond(t, a, h, q.shape.r / bare, 0.);
    share = vec2f(1. - second, second);
  }
  var read: array<RedBark, 2>;
  var dx: array<vec2f, 2>;
  var dy: array<vec2f, 2>;
  var lod: array<f32, 2>;
  for (var k = 0; k < 2; k++) {
    let w = wraps[k];
    dx[k] = redDx2(w.uv);
    dy[k] = redDy2(w.uv);
    lod[k] =
      max(0., log2(texels * max(max(abs(dx[k].x), abs(dy[k].x)), .3 * max(abs(dx[k].y), abs(dy[k].y)))));
  }
  var texel: array<vec4f, 2>;
  for (var k = 0; k < 2; k++) {
    if (share[k] > 0.) {
      texel[k] = textureSampleGrad(redBark, redSampler, wraps[k].uv, k, 1.3 * dx[k], 1.3 * dy[k]);
    }
  }
  if (close > 0.) {
    let second = redSecond(t, a, h, q.shape.r / bare, close * (texel[1].x - texel[0].x));
    share = vec2f(1. - second, second);
  }
  for (var k = 0; k < 2; k++) {
    if (share[k] <= 0.) {
      continue;
    }
    let w = wraps[k];
    let c = texel[k];
    // The mean height around, or of the pixel if that is more.
    let hand = textureSampleLevel(redBark, redSampler, w.uv, k, max(log2(texels / 24.), lod[k] + 1.2)).x;
    var finger = mix(c.x, hand, .35);
    if (!plain) {
      finger = textureSampleLevel(redBark, redSampler, w.uv, k, max(log2(texels / 192.), lod[k] + .6)).x;
    }
    // The slopes are baked for a tile that lies flat. Here it is bent and stretched.
    let rise = (c.yz - .5) * RED_SLOPE * RED_TILE * relief / RED_DEPTH;
    read[k] =
      RedBark(
        c.x,
        c.x - hand,
        c.x - finger,
        c.w,
        vec2f(rise.x * w.tiles * around, rise.x * w.along.x + rise.y * w.along.y),
      );
  }
  let two = share.y;
  let one = 1. - two;
  let height = one * read[0].height + two * read[1].height;
  let hollow = one * read[0].hollow + two * read[1].hollow;
  // Dark lines as thin as a pixel break into dots if they are drawn at full strength.
  let crease = (one * read[0].crease + two * read[1].crease) * mix(1., .40, smoothstep(.002, .009, slim));
  var slope = one * read[0].slope + two * read[1].slope;

  // Fibres, as far as a pixel can show them.
  let k = select(0, 1, two > .5);
  let main = wraps[k];
  let finer = RED_TILE / RED_FIBER;
  let turns = vec2f(round(finer.x * main.tiles) / main.tiles, finer.y);
  let fx = dx[k] * turns;
  let fy = dy[k] * turns;
  let fuv = main.uv * turns;
  let seen =
    select(
      1. - smoothstep(
        1.2,
        4.5,
        log2(texels * max(max(abs(fx.x), abs(fy.x)), .2 * max(abs(fx.y), abs(fy.y)))),
      ),
      0.,
      plain,
    );
  var fine = vec4f(.5, .5, .5, 0.);
  if (seen > 0.) {
    fine = textureSampleGrad(redBark, redSampler, fuv, 2, fx, fy);
    // The walls of a sequoia's furrows are deep and narrow on the tile, so fibres are
    // drawn out wide there. Finer ones take their place.
    if (redSequoia() > .5 && height - hollow < .58) {
      let thin = vec2f(round(turns.x * main.tiles * 3.) / main.tiles, turns.y * 1.3);
      let thinner =
        textureSampleGrad(
          redBark,
          redSampler,
          main.uv * thin + vec2f(.37, .61),
          2,
          1.2 * dx[k] * thin,
          1.2 * dy[k] * thin,
        );
      fine = mix(fine, thinner, smoothstep(.58, .42, height - hollow));
    }
  }
  // The fibres of a sequoia differ more in colour.
  let grain = mix(.5, select(fine.x, 3. * fine.x - 1., redSequoia() > .5), seen);
  // Further off the same strands at three and a half times their size: torn edges and hair as wide as a finger.
  let bold =
    select(
      (1. - smoothstep(
        1.1,
        3.7,
        log2(texels * max(max(abs(fx.x), abs(fy.x)), .2 * max(abs(fx.y), abs(fy.y)))) - 1.8,
      )) * (1. - .6 * seen),
      0.,
      plain,
    );
  var strand = vec4f(.5, .5, .5, 0.);
  if (bold > .02) {
    let less = vec2f(max(1., round(turns.x * main.tiles / 3.5)) / main.tiles, turns.y / 3.5);
    strand =
      textureSampleGrad(
        redBark,
        redSampler,
        main.uv * less + vec2f(.37, .61),
        2,
        1.3 * dx[k] * less,
        1.3 * dy[k] * less,
      );
  }

  // Between the deep cords and the loose hairs, ribbons of fibrous bark
  // catch the light even when a pixel is too wide for a single fibre.
  // Use the continuous first wrap so their direction survives a tile join.
  let ribbon = mix(1., .45, seen) * (1. - smoothstep(.022, .065, slim)) * (1. - bald);
  var ribbonGrain = vec3f(0.);
  if (ribbon > .01) {
    let rate = vec2f(round(1.34 * wraps[0].tiles) / wraps[0].tiles, 1.68);
    let uv = wraps[0].uv * rate + vec2f(.28, .72);
    ribbonGrain =
      (textureSampleGrad(redBark, redSampler, uv, 2, dx[0] * rate, dy[0] * rate).xyz - .5) * ribbon;
    slope += ribbonGrain.yz * min(1., relief / .10) * RED_SLOPE * .72;
  }

  // The cords, and the folds between them.
  let winding = redWinding(wraps[0]);
  let soft = .07 + .8 * slim;
  let wind = 2. * PI * wraps[0].along.x / wraps[0].tiles;
  let cord = redCords(t, winding, h, soft);
  let step_ = vec2f(max(.02, slim), max(.08, pixel));
  let deep = relief * redCorded(t) * .07 / soft;
  if (!plain) {
    slope +=
      deep
        * vec2f(
          redCords(t, winding + step_.x / q.shape.r, h, soft) - cord,
          redCords(t, winding + wind * step_.y, h + step_.y, soft) - cord,
        )
        / step_;
  }
  // The straps beside a fold reach into it, so that its edge is torn.
  let fold = mix(1., saturate(cord + .75 * (height - .60)), min(1., deep / .05));

  // What stands out weathers to gray, rust shows where it broke. Trees
  // differ, and so do the sides and the lengths of one tree.
  let blotch = redPatch(t, a, h, .9);
  let broad = redPatches(t, a, h, .23, 2.);
  let streak = redPatches(t, a, h, 1.7, 9.);
  let sequoia = redSequoia();
  let own = hash(t.own.x * 53.);
  let fresh =
    saturate(
      one * read[0].fresh
        + two * read[1].fresh
        + 1.1 * (red.bark.y - .6)
        + .36 * (own - .5)
        + .30 * (blotch - .5)
        + .50 * (broad - .5)
        + .34 * (streak - .5)
        + .14 * (grain - .5) * seen
        + .42 * (.62 - fold),
    );
  // The outer face is gray and hard, with little hair and with plates.
  let gray =
    (1. - smoothstep(.24, .50, fresh)) * smoothstep(-.09, .02, hollow) * (1. - .9 * sequoia) * (1. - bald);
  slope +=
    ((1. - .6 * gray) * seen * (fine.yz - .5) + .60
      * (1. - .4 * gray)
      * bold
      * bold
      * (strand.yz - .5)) * RED_SLOPE;
  let plated = select(gray * (1. - smoothstep(.0020, .0048, slim)), 0., plain);
  var chip = 1.;
  if (plated > .02) {
    let plate = redPlate(t, winding, h);
    let lift = exp(-plate.tip / .016) * plate.below;
    let apart = mix(.12, 1., smoothstep(.30, .65, fract(plate.own * 7.3)));
    let split = apart * (1. - smoothstep(.0003, .0024 + .0040 * plate.own + slim, plate.side));
    let shade = plate.above * exp(-plate.top / (.004 + .006 * plate.own));
    slope += plated * vec2f(.34 * plate.curl * abs(plate.curl) * plate.own, -.34 * lift);
    chip =
      mix(
        1.,
        mix(.80, 1.15, plate.own) * (1. - .70 * split) * (1. - .62 * shade) * (1. + .20 * lift),
        plated,
      );
  }

  var gnarl = vec2f(0., 1.);
  var face = q.n;
  if (bald > 0.) {
    // The knobs are finer than the corners of the trunk, so their faces are found here.
    let d = max(.015, 1.5 * pixel);
    let r = redShape(t, a, h).r;
    let m = redFrame(t);
    let across = m[2] * cos(a) - m[0] * sin(a);
    face =
      normalize(
        m[0] * cos(a)
          + m[2] * sin(a)
          - across * (redShape(t, a + d / r, h).r - r) / d
          - m[1] * (redShape(t, a, h + d).r - r) / d,
      );
    face = normalize(mix(q.n, face, smoothstep(0., .3, bald)));
    let b = redNearest(t, a, h);
    let e = max(.004, pixel);
    gnarl = redGnarl(b, b.off, pixel);
    slope +=
      bald
        * (vec2f(
          redGnarl(b, b.off + vec2f(e, 0.), pixel).x,
          redGnarl(b, b.off + vec2f(0., e), pixel).x,
        ) - gnarl.x)
        / e;
  }
  var n = normalize(face - q.around * slope.x - q.up * slope.y);
  let strong = min(1., relief / .10);

  // Colour.
  var paint = redBarkPaint(fresh) * mix(.80, 1.18, fract(own * 7.)) * mix(.74, 1.22, streak);
  // It is dark between the fibres and under the torn edge of a sheet.
  paint *=
    chip
      * mix(1., mix(mix(.42, .76, gray), mix(1.30, 1.13, gray), smoothstep(.22, .74, fine.x)), seen)
      * mix(1., mix(mix(.60, .78, gray), mix(1.24, 1.12, gray), smoothstep(.26, .72, strand.x)), bold)
      * mix(.74, 1.16, smoothstep(-.045, .030, crease * strong));
  // Frayed fibres bleach at the tips, leaving red-brown shadows underneath.
  paint *= clamp(1. + vec3f(1.1, 1.5, 1.75) * ribbonGrain.x, vec3f(.58), vec3f(1.54));
  // Old furrows hold dust and soot. Their shade is a matter of light, further down.
  paint *= mix(vec3f(.80, .62, .50), vec3f(1.), smoothstep(-.24, .02, hollow * strong));

  paint *= mix(vec3f(.86, .74, .66), vec3f(1.), smoothstep(.02, .40, fold));
  if (bald > 0.) {
    let skin =
      mix(redBarkPaint(.16), redBarkPaint(.52), smoothstep(.30, .70, blotch))
        * .95
        * mix(.72, 1.25, noise(vec2f(a * t.foot.w, h) * 9. + t.own.x * 70.));
    paint = mix(paint, skin * mix(vec3f(.30, .22, .18), vec3f(1.), smoothstep(.0, .7, gnarl.y)), .68 * bald);
  }

  let scar = redScar(t, winding, h);
  let stripped = smoothstep(-.6 * slim - .002, .6 * slim + .002, scar.x) * (1. - bald);
  if (stripped > 0.) {
    // Gray wood that has dried and split, honey where it was torn lately, and char.
    let crack =
      smoothstep(
        .0,
        .10,
        abs(
          noise(vec2f(scar.y * 34. + 1.3 * noise(vec2f(2. * h, t.own.x * 9.)), h * .55) + t.own.x * 90.) - .5,
        ),
      );
    let ply = noise(vec2f(scar.y * 75., h * 1.7) + t.own.x * 50.);
    let grainy = noise(vec2f(scar.y * 26., h * .8) + t.own.x * 70.);
    var wood =
      mix(
        mix(vec3f(.300, .246, .190), vec3f(.300, .190, .112), sequoia),
        vec3f(.330, .190, .095),
        smoothstep(.42, .75, noise(vec2f(scar.y * 8., h * .7) + t.own.x * 20.)),
      )
        * mix(.62, 1.20, ply)
        * mix(.66, 1.22, grainy);
    let char_ =
      step(.5, hash(t.own.x * 113.)) * (1. - smoothstep(
        .10,
        .55,
        scar.z + .30 * (ply - .5) + .35 * (blotch - .5),
      ));
    wood = mix(wood, vec3f(.020, .017, .015), .93 * char_);
    wood *=
      mix(1., mix(.55, 1.20, fine.x), seen) * mix(mix(.25, 1., smoothstep(.1, .6, slim / .02)), 1., crack);
    paint = mix(paint, wood, stripped);
    // The torn bark stands over its edge.
    let wall = 1. - smoothstep(.0, .035, scar.x);
    n =
      normalize(
        mix(
          n,
          normalize(
            q.n - q.around * (sign(scar.y) * 2.2 * wall * min(1., relief / .08) + .6
              * seen
              * (fine.y - .5)
              * RED_SLOPE),
          ),
          stripped,
        ),
      );
  }
  let laid = 1. - stripped;

  // Moss keeps to the side of the falls and climbs from the ground. Lichen has
  // the dry ridges.
  let low = exp(-max(0., q.above) / (1.5 * t.foot.w));
  let damp = redDamp(q.p, q.n, q.above, 1.1 * t.foot.w);
  let shaded = saturate(.55 - .6 * dot(q.n, g.sun.xyz));
  let amount = red.bark.z * mix(.12, .75, low) * mix(1., .45, sequoia);
  var moss = 0.;
  var thin = 0.;
  if (amount * damp * laid > .02) {
    // It holds on to the straps, so it runs up and down with them.
    let tufts =
      .6 * noise(vec2f(winding * t.foot.w * 11., h * 1.6) + t.own.x * 40.) + .4 * noise(
        vec2f(winding * t.foot.w * 34., h * 6.) + t.own.x * 80.,
      );
    // It thins out into single tufts, and lodges in cracks and on ledges.
    let single =
      mix(noise(vec2f(winding * t.foot.w * 92., h * 47.) + t.own.x * 30.), .5, smoothstep(.004, .012, slim));
    let wet =
      saturate(
        .08
          + .72 * damp * mix(.5, 1., low)
          - 1.2 * clamp(hollow, -.25, .12)
          - 2.4 * clamp(crease, -.06, .05)
          + .30 * clamp(n.y, -.4, .7)
          + .60 * (tufts - .5)
          + .5 * (single - .5),
      );
    // High up and on the dry side even the best place is too poor, by what patchHold asks for.
    let ground = saturate(.12 + .55 * wet + .35 * shaded + .25 * smoothstep(-.35, .75, q.n.y));
    let room = .42 + .95 * ground > mix(1.55, -.12, sqrt(saturate(amount)));
    let shoots = select(1. - smoothstep(.0075, .0110, pixel), 0., plain);
    var skin = vec4f(0.);
    var lean = q.n;
    if (room && shoots < 1.) {
      skin = redMossAfar(q.p, q.n, wet, shaded, min(1., amount), redSeed(t));
    }
    if (room && shoots > 0.) {
      let drawn = mossSkin(FEATHER, q.p, q.n, wet, shaded, min(1., amount), .5, redSeed(t), 1.6 * pixel);
      // Toward the edge of a cushion fewer and fewer shoots are left.
      let around_ = vec2f(winding * t.foot.w, h);
      let dust =
        .50 * noise(around_ * vec2f(125., 80.) + t.own.x * 70.) + .50 * noise(
          around_ * vec2f(330., 210.) + t.own.x * 20.,
        );
      let spread = patchHold(q.p, q.n, ground, 2. * min(1., amount), .5, redSeed(t));
      skin =
        mix(
          skin,
          vec4f(
            redMossColor(drawn, .5),
            smoothstep(.10, .60, drawn.cover) * smoothstep(-.05, .12, 1.25 * spread - dust - .10),
          ),
          shoots,
        );
      lean = mix(q.n, drawn.normal, shoots);
    }
    moss = .92 * laid * skin.a;
    let green = mix(skin.rgb, vec3f(.105, .120, .030) * (.5 + skin.g * 3.), .40);
    // In a furrow it is dark, but still green and a little brighter than the wood.
    paint =
      mix(
        paint,
        max(
          green
            * mix(.50, 1.08, smoothstep(-.22, .05, hollow))
            * mix(.70, 1.06, smoothstep(-.04, .02, crease)),
          vec3f(.050, .082, .019) * mix(.80, 1.20, tufts) * clamp(.40 + 9. * skin.g, .45, 1.45),
        ),
        moss,
      );
    // Its shoots stand on the relief of the bark.
    n = normalize(n + .85 * moss * (lean - q.n));
    thin = .3 * moss;
  }
  let crust =
    smoothstep(.10, .75, red.bark.z)
      * (1. - .6 * sequoia)
      * smoothstep(.54, .80, redPatch(t, a, h, .7) + .09 * gray)
      * smoothstep(-.08, .06, hollow);
  if (crust > .01) {
    // Rosettes as long as a pixel can show them, and their gray green beyond.
    let near = select(1. - smoothstep(.0035, .0075, pixel), 0., plain);
    var skin = vec4f(.25, .285, .225, .24);
    if (near > 0.) {
      let drawn = lichenSkin(ROSETTE, q.p, q.n, .3 * damp, .5, crust, .055, 1., pixel);
      skin = mix(skin, vec4f(drawn.color, .8 * drawn.cover), near);
    }
    paint = mix(paint, skin.rgb, skin.a * mix(crust, 1., near) * (1. - moss));
  }
  let hair =
    max(fine.w * seen, .45 * strand.w * bold)
      * (1. - moss)
      * laid
      * smoothstep(.35, .60, fresh + .4 * (blotch - .5));
  paint = mix(paint, vec3f(.46, .27, .13), .85 * hair);
  // Snow lies on ledges a hand wide, not on every fibre, and the wind packs some
  // of it into the furrows of one side.
  var ledge = normalize(mix(q.n, n, .40));
  var hold = height;
  if (sequoia > .5) {
    ledge = normalize(mix(q.n, n, .20));
    hold = height - .18;
  }
  let blown =
    red.place.z
      * smoothstep(.15, .85, dot(q.n, vec3f(-.80, 0., .60)))
      * smoothstep(.50, .72, streak + .35 * (blotch - .5))
      * smoothstep(.12, -.08, hollow)
      * (1. - smoothstep(.0, .35, -ledge.y));
  paint = mix(paint, vec3f(.76, .85, .92), max(redSnow(ledge, saturate(hold)), .75 * blown));
  let shore = redShore(q.p, blotch);
  paint *= mix(1., .48, shore);

  let toward = vec3f(dot(g.sun.xyz, q.around), dot(g.sun.xyz, q.up), dot(g.sun.xyz, q.n));
  // Where a trunk throws its shade there is no sun to hold out of the furrows.
  var dim = select(smoothstep(.018, .040, slim), 1., plain);
  if (toward.z > .02 && dim < 1. && redFarShade(q.p + q.n * .4) <= 0.) {
    dim = 1.;
  }
  let furrow =
    mix(
      mix(1., redFurrowSun(main, k, read[k], toward, relief, around, lod[k], slim, dim), laid),
      1.,
      .6 * moss,
    );
  // Broken sunlight under the canopy. Project onto a plane perpendicular
  // to the light so hollows and ridges share the same patches of shade.
  let cover = g.redwoods.x * (1. - smoothstep(8., 34., q.above));
  var canopy = 1.;
  if (cover > .01 && toward.z > 0.) {
    let plane = sunPlane(q.p).xy;
    let gaps = .58 * noise(plane * .72) + .28 * noise(plane * 2.4) + .14 * noise(plane * 6.2);
    canopy -= cover * .64 * (1. - smoothstep(.34, .65, gaps));
  }
  // Even the bottom of a furrow has a little light from the walls beside it.
  let sunken = mix(.16, 1., smoothstep(-.36, .02, hollow)) * mix(.58, 1., smoothstep(-.055, .012, crease));
  let bark_open = mix(1., sunken, strong) * mix(.34, 1., smoothstep(.0, .45, fold)) * mix(1., gnarl.y, bald);
  // Little of the sun gets past the edges of a furrow, wherever it stands.
  let entry = mix(1., mix(.16, 1., smoothstep(.12, .80, bark_open)), laid * (1. - .6 * moss));
  // An eye this near sees into them, as the light goes back and forth between their red walls.
  let open =
    max(
      mix(.33, .16, smoothstep(.0010, .0050, slim)),
      mix(bark_open, mix(.30, 1., smoothstep(0., .09, scar.x)), stripped),
    );
  return
    RedMatter(
      paint,
      n,
      mix(.86, .34, shore),
      mix(.25, 1., shore) * (1. - .7 * moss),
      max(mix(open, .75, .42 * moss), .5 * hair),
      max(furrow * entry, .5 * hair) * canopy,
      thin,
    );
}

fn redTrunkPoint(v: RedWood) -> RedPoint {
  let t = red.trees[v.tree.x];
  let n = normalize(v.n);
  let axis = redFrame(t)[1];
  let up = normalize(axis - n * dot(axis, n));
  return
    RedPoint(
      t,
      v.p,
      n,
      up,
      cross(n, up),
      v.at.x,
      v.at.y,
      redUp(t, v.at.x, v.at.y),
      RedShape(v.r, v.at.z, v.at.w),
    );
}

// Nothing here may discard: the card settles the depth of the trunks early, so
// that what stands behind them costs nothing.
@fragment
fn redTrunkFS(v: RedWood) -> ZonePixel {
  let q = redTrunkPoint(v);
  return
    redPixel(redFootMatter(q, redBarkMatter(q, v.part, v.tree.y == 1u), v.tree.y == 1u), v.p, q.n, v.pos);
}

// Patches that reach into the mouth of a burnt hollow.
@fragment
fn redMouthFS(v: RedWood) -> ZonePixel {
  let q = redTrunkPoint(v);
  let gone = redFootGone(q, .7 * max(length(redDx(v.p)), length(redDy(v.p))));
  let matter = redFootMatter(q, redBarkMatter(q, v.part, v.tree.y == 1u), v.tree.y == 1u);
  if (gone) {
    discard;
  }
  return redPixel(matter, v.p, q.n, v.pos);
}

// What has come loose: slabs that peel off the ridges, strips that lift at one
// end, and single fibres. They break the edge of a ridge and the outline.
struct RedLoose {
  @location(0) span: vec4f, // tree, first bearing, first height, seed
  @location(1) size: vec4f, // width in radians, height in metres, metres a pixel covers from a metre away, 0 slabs, 1 strips, 2 fibres
}

struct RedLooseOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec4f, // metres across and along it, share of its length, share of its width
  @location(3) skin: vec2f, // the bark it broke off from
  @location(4) @interpolate(flat) look: vec4f, // fresh, tone, moss, 1 for a fibre
}

@vertex
fn redLooseVS(patch_: RedLoose, @builtin(vertex_index) id: u32) -> RedLooseOut {
  let gone =
    RedLooseOut(vec4f(0., 0., -1., 1.), vec3f(0.), vec3f(0., 1., 0.), vec4f(0.), vec2f(0.), vec4f(0.));
  let t = red.trees[u32(patch_.span.x)];
  let strip = id / 12u;
  let step_ = (id / 4u) % 3u;
  let corner = id % 4u;
  let fibre = f32(patch_.size.w == 2.);
  let slab = f32(patch_.size.w == 0.);
  let dice = patch_.span.w * 3.73 + f32(strip) * 1.618 + 31. * t.own.x;
  let c1 = hash(dice);
  let c2 = hash(dice + 11.3);
  let c3 = hash(dice + 23.9);
  let c4 = hash(dice + 41.7);
  let c5 = hash(dice + 67.1);
  var real = mix(mix(mix(.007, .026, c3 * c3), mix(.030, .105, c3 * c3), slab), mix(.0006, .0013, c3), fibre);
  // A sequoia sheds small flakes, no slabs.
  let flake = slab > .5 && redSequoia() > .5;
  if (flake) {
    real *= .55;
  }
  let a = patch_.span.y + patch_.size.x * c1;
  let h = patch_.span.z + patch_.size.y * c2;
  let eye = scenePoint(g.eye.xyz);
  let m = redFrame(t);
  let out = m[0] * cos(a) + m[2] * sin(a);
  // Fibres thinner than a pixel are fewer, and those are drawn a pixel wide. Strips and slabs that thin are left out.
  let pixel = patch_.size.z * distance(redAxis(t, m, h) + out * t.foot.w * redTaper(t, h), eye);
  if (real < pixel * mix(1.1, .25 + .75 * c5, fibre)) {
    return gone;
  }
  // Slabs come loose in groups, and long stretches of a trunk have none.
  if (slab > .5 && fract(c5 * 13.) > 1.15 * smoothstep(.40, .62, redPatches(t, a, h, 1.3, 1.6))) {
    return gone;
  }
  let grain = redGrain(t, a, h);
  let winding = redWinding(grain.wraps[0]);
  if (grain.burl > .05 || redScar(t, winding, h).x > -.02) {
    return gone;
  }
  // Fibres hang at the edges of the furrows, strips and slabs on the ridges.
  let shape = redShape(t, a, h);
  if (shape.burnt > .05) {
    return gone;
  }
  let bark = redBarkHeight(t, grain, a, h, shape.r, .004);
  let by = a + .018 / shape.r;
  let edge = abs(bark - redBarkHeight(t, redGrain(t, by, h), by, h, shape.r, .004));
  let smooth_ = edge < .05 + .05 * c5 + .04 * slab;
  let low = bark < mix(.52, .56, slab);
  if (select(low || (edge > .16), smooth_, fibre > .5)) {
    return gone;
  }
  let s = redSurface(t, a, h);
  // Where moss lies thick it covers them.
  let above = redUp(t, a, h);
  let moss = red.bark.z * exp(-max(0., above) / (1.5 * t.foot.w)) * redDamp(s.p, s.n, above, 1.1 * t.foot.w);
  if (moss > mix(.03, .10, fibre) + .12 * c4) {
    return gone;
  }
  let relief = redRelief(t, h);
  let size = mix(1., min(1., relief / .12), slab);
  let wide = max(real * size, 1.5 * pixel);
  var long =
    mix(mix(mix(.06, .24, c4), mix(.38, 1.40, c4 * c4), slab), mix(.02, .085, c4 * c4), fibre) * size;
  if (flake) {
    long *= .18;
  }
  let u = (f32(step_) + f32(corner == 2u || corner == 3u)) / 3.;
  let x = select(-.5, .5, corner == 1u || corner == 2u);
  // Most hang from the top end.
  let up = select(-1., 1., fract(c5 * 7.) > mix(.42, .76, slab));
  let slant = (hash(dice + 91.) - .5) * mix(mix(.35, .16, slab), 1.9, fibre);
  let dir = normalize(s.up * up + s.around * slant);
  // The trunk widens in a curve toward the ground: a long one bends out with it.
  let bend =
    slab * max(
      0.,
      2. * t.foot.w * (redTaper(t, h) + redTaper(t, h + up * long) - 2. * redTaper(t, h + .5 * up * long)),
    );
  let lift =
    long * mix(mix(mix(.02, .22, c2 * c2), mix(.07, .28, c2 * c2), slab), mix(.15, .9, c1), fibre)
      + slab * size * (.012 + .026 * c2)
      + bend;
  let curl = long * (hash(dice + 53.) - .5) * mix(mix(.15, .45, slab), 1.4, fibre);
  let cord = redCords(t, winding, h, .07);
  let root = s.p + out * (relief * (bark - RED_LEVEL + redCorded(t) * (cord - .75)) - .0015 + .004 * slab);
  let side = normalize(cross(dir, s.n));
  let sag = vec3f(0., -1., 0.) * long * .25 * u * u * fibre;
  let middle = root + dir * long * u + s.n * lift * u * u + side * curl * u * u + sag;
  let along =
    normalize(dir * long + 2. * u * (s.n * lift + side * curl) + vec3f(0., -.5 * long * u * fibre, 0.));
  let toward = normalize(eye - middle);
  let flat_ = normalize(side + s.n * (hash(dice + 29.) - .5) * 1.1 * u);
  // Seen on edge a strap turns toward the eye before it gets thinner than a pixel.
  let shown = length(flat_ - toward * dot(flat_, toward)) * wide;
  let turned = cross(along, toward);
  let across =
    normalize(
      mix(
        flat_,
        turned * select(-1., 1., dot(turned, flat_) >= 0.),
        max(fibre, 1. - smoothstep(1., 2.6, shown / pixel)),
      ),
    );
  let taper = mix(1. - .35 * u * u, max(1. - .8 * u, min(1., 1.2 * pixel / wide)), fibre);
  let p = warp(middle + across * x * wide * taper);
  var n = normalize(cross(across, along));
  if (dot(n, s.n) < 0.) {
    n = -n;
  }
  let back = f32(dot(n, toward) < 0.);
  n *= 1. - 2. * back;
  // It has the colour of the bark it hangs on, and rust behind. A fibre is fresh wood.
  let here = textureSampleLevel(redBark, redSampler, grain.wraps[1].uv, 1, 3.).w;
  let fresh =
    saturate(
      mix(here, .75, fibre)
        + .12 * back * (1. - fibre)
        + .2 * (hash(dice + 77.) - .5)
        + 1.1 * (red.bark.y - .6),
    );
  let skin = grain.wraps[1].uv + vec2f(x * wide, u * long * up) / (RED_TILE * red.bark.w);
  let tone = mix(1., .62, back * (1. - fibre));
  return
    RedLooseOut(
      clip(p),
      p,
      normalize(mix(n, s.n, .35)),
      vec4f(x * wide + dice, u * long, u, x),
      skin,
      vec4f(fresh, (.74 + .4 * c4) * tone, moss, fibre),
    );
}

@fragment
fn redLooseFS(v: RedLooseOut) -> ZonePixel {
  let fine = textureSampleBias(redBark, redSampler, v.uv.xy / RED_FIBER, 2, redPass());
  let bark = textureSampleBias(redBark, redSampler, v.skin, 1, redPass());
  // The end frays into its fibres, and the sides are torn, as far as a pixel can
  // show it. On a narrower one that would leave single dots.
  let few = smoothstep(.12, .40, g.sampling.x * fwidth(v.uv.w));
  if
    (v.look.w < .5 && fine.x < .75
      * (1. - few)
      * max(smoothstep(.50, 1., v.uv.z), smoothstep(.62, 1., 2. * abs(v.uv.w))) - .02)
  {
    discard;
  }
  var paint = redBarkPaint(saturate(v.look.x + .6 * (bark.w - .5)));
  paint *=
    v.look.y * mix(
      mix(.55, 1., smoothstep(0., .3, v.uv.z)) * (.45 + .9 * fine.x) * (.55 + .7 * bark.x),
      1.,
      v.look.w,
    );
  paint = mix(paint, vec3f(.075, .105, .022), smoothstep(.08, .30, v.look.z) * (1. - .4 * v.look.w));
  let n = normalize(v.n);
  return redPixel(RedMatter(paint, n, .85, .2, .9, 1., .25), v.p, n, v.pos);
}
