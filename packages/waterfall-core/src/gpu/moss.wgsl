// Moss with a body and lichen with an edge, laid over whatever stone, bark or
// masonry is drawn below. The stone is drawn once more, raised by the height
// of the moss, and each pixel follows its ray down into cushions and shoots.
struct MossLook {
  kind: vec4f, // kind of moss, kind of lichen, spread, dryness
  form: vec4f, // depth, shoot size, hanging length, how strictly it follows water and shade
  tone: vec4f, // turn of the hue in radians, red tips, glow, drops
  grow: vec4f, // cover, patch size, fuzz, stalks
  crust: vec4f, // cover of lichen, colony size, turn of its hue, relief
  detail: vec4f, // steps through the shoots, share of masonry that is covered, way to the dry side of the stone in a window
}

@group(1) @binding(0) var<uniform> moss: MossLook;
@group(1) @binding(1) var mossTiles: texture_2d_array<f32>;

// Where it grows

// Two chances from 0 to 1: how well the spot suits moss, and lichen.
fn mossGround(p: vec3f, n: vec3f) -> vec2f {
  let across = moss.detail.zw;
  if (any(across != vec2f(0.))) {
    let dry = smoothstep(-.3, .35, dot(p.xz, across) + .4 * (faceNoise(p, n, 2.7, 29.) - .5) - .1 * n.y);
    return mix(vec2f(.62), mix(vec2f(.95, .05), vec2f(.1, 1.), dry), moss.form.w);
  }
  let high = p.y - poolStage();
  let shore = exp(-1.15 * max(0., high)) * smoothstep(10., 6., length(p.xz - vec2f(0., 1.)));
  let spray = exp(-.42 * length((p - vec3f(-.7, 1., -3.)) * vec3f(1., .55, 1.)));
  let damp = sat(.8 * shore + 1.15 * spray + .45 * g.fx.x * g.weather.z);
  // A sun that circles would drag the growth around with it.
  let south = normalize(select(vec3f(g.sun.x, .35, g.sun.z), vec3f(.5, .35, .6), g.orrery.x > 0.));
  let sunny = .5 + .5 * dot(n, south);
  let level = smoothstep(-.35, .75, n.y);
  // Water finds channels down a cliff. Let broad dry ribs interrupt the
  // mat between them, leaving shelves and wet hollows continuously planted.
  let wall = 1. - smoothstep(.12, .7, abs(n.y));
  let track = faceNoise(p * vec3f(1., .29, 1.), n, 1.14, 39.);
  let wet = sat(.08 + .62 * damp + .3 * (1. - sunny) + .32 * level + wall * (.73 * track - .45));
  let dry = sat(.12 + .55 * (1. - damp) + .42 * sunny + .22 * smoothstep(.3, 3.5, high) - .16 * level);
  // The hills beyond the glen stay as the scene made them.
  let glen = smoothstep(24., 13., length(p.xz));
  return mix(vec2f(.62), vec2f(wet, dry), moss.form.w) * glen;
}

// Water that runs over a spot scours it bare: the falls, the lip and the pool.
fn mossScour(p: vec3f) -> f32 {
  if (any(moss.detail.zw != vec2f(0.))) {
    return 1.;
  }
  let running = max(1. - clearOfFalls(p), sillFilm(p, .5, .5, .03).x);
  return sat(1. - 1.6 * running) * mossShore(p);
}

fn mossShore(p: vec3f) -> f32 {
  return smoothstep(.015, .09, p.y - poolStage());
}

// Whether this is the coat on the rock of a slide. All others are compiled
// without what is asked here (shader-source.ts).
fn bySlide() -> bool {
  return true;
}

// Whether the water of a slide runs over other stone there. A cliff follows the
// slide's rock a hand further back and banks come out of it here and there, and
// their moss would stand in the water.
fn slideWets(p: vec3f) -> f32 {
  let place = rockPart(0u);
  let side = rockPart(1u);
  if (abs(p.x - place.x) > side.x + side.y || p.y > place.y || abs(p.z - rockOut(p.x, p.y)) > .5) {
    return 0.;
  }
  // The rows of its lanes go down from the lip.
  var above = 0u;
  var below = u32(floorField[0].x) - 1u;
  while (below - above > 1u) {
    let row = (above + below) / 2u;
    if (slideLane(row, SLIDE_LANES / 2u, 0u).y > p.y) {
      above = row;
    } else {
      below = row;
    }
  }
  let away = max(slideLane(above, 0u, 0u).x - p.x, p.x - slideLane(above, SLIDE_LANES - 1u, 0u).x);
  return 1. - smoothstep(.05, .45, away);
}

// The stone of a slide knows how far its water is, in metres. Growth keeps an
// uneven distance: here more than that, there less.
fn slideAway(p: vec3f, n: vec3f, away: f32) -> f32 {
  return away * (.4 + 1.3 * faceNoise(p, n, 2.7, 47.));
}

// How much of its height moss has there. Close by it stays lower than the
// water, and under it there is only a skin on the stone.
fn slideHigh(away: f32) -> f32 {
  return mix(.12 * smoothstep(0., .06, away), 1., smoothstep(.02, .45, away));
}

// How firmly growth holds a spot, from 0 at its margin to 1 well inside.
fn mossHold(p: vec3f, n: vec3f, ground: f32, crack: f32, cover: f32, salt: f32) -> f32 {
  return
    peltSite(p, n) * patchHold(
      p,
      n,
      ground + .3 * crack,
      cover * (1. - pow(1. - moss.kind.z, 1.7)),
      moss.grow.y,
      salt,
    );
}

// The same for lichen, on ground this dry.
fn crustHold(p: vec3f, n: vec3f, dry: f32, cover: f32) -> f32 {
  return mossHold(p, n, .86 * dry, 0., 1.6 * cover, 61.);
}

struct Choice {
  kind: u32,
  lead: f32,
}

// The wild mix: every kind on the ground it likes best, and by how much it
// leads there. Two kinds that meet both thin out toward the line between them.
fn mossChoice(p: vec3f, n: vec3f, ground: f32, crack: f32) -> Choice {
  let kind = u32(moss.kind.x);
  if (kind != MIXED) {
    return Choice(kind, 1.);
  }
  let high = p.y - poolStage();
  let rag = .3 * (faceNoise(p, n, 9., 5.) - .5) + .16 * (faceNoise(p, n, 31., 7.) - .5);
  let drift =
    vec4f(
      faceNoise(p, n, 1.3, 11.),
      faceNoise(p, n, 1.3, 23.),
      faceNoise(p, n, 1.7, 37.),
      faceNoise(p, n, 2.3, 53.),
    )
      - .5
      + rag * vec4f(1., -1., .7, -.7);
  let steep = 1. - smoothstep(-.1, .5, n.y);
  // Peat keeps to level ground by the water, stars to level ground above it.
  let bog = smoothstep(.45, .85, n.y);
  let want =
    vec4f(
      1.9 * drift.x + .16 + .4 * crack,
      1.9 * drift.y + .2 + .2 * ground,
      1.9 * drift.z - .5 + .75 * bog * exp(-1.1 * max(0., high)),
      1.9 * drift.w - .3 + .45 * bog,
    );
  var best = Choice(CUSHION, 1.);
  var top = want.x;
  for (var i = 1; i < 4; i++) {
    best.lead = min(best.lead, abs(want[i] - top));
    if (want[i] > top) {
      best = Choice(vec4u(CUSHION, FEATHER, PEAT, STAR)[i], want[i] - top);
      top = want[i];
    }
  }
  let falls = steep * (.75 + drift.x) - max(.42, top);
  if (falls > 0.) {
    return Choice(CURTAIN, falls);
  }
  best.lead = min(best.lead, -falls);
  return best;
}

struct Shoots {
  hit: bool,
  p: vec3f, // where the ray meets a shoot
  normal: vec3f, // of the shoot
  pile: vec3f, // of the cushion under it
  high: f32, // height within the shoots
  young: f32, // brightness of the spot, 0 deep and 1 tip
  round: f32, // height on the cushion, 0 at its foot
  open: f32, // light that reaches down between the shoots
  seed: f32,
  own: f32,
  foot: vec3f, // on the stone below
  home: vec3f, // where its cushion is seated
  shade: f32, // beside a cushion, how dark the bare stone is
}

// The way of a ray down to stone that curves away under it.
struct Way {
  start: vec3f,
  ray: vec3f,
  n: vec3f, // of the stone below its start
  ahead: vec3f, // along the stone
  lift: f32, // height of the start above the stone
  facing: f32, // how steeply it comes down
  bend: f32, // turn of the stone in radians a metre
}

fn wayHigh(w: Way, t: f32) -> f32 {
  return w.lift - w.facing * t + .5 * w.bend * t * t;
}

fn wayFoot(w: Way, t: f32) -> vec3f {
  return w.start + w.ray * t - normalize(w.n + w.ahead * w.bend * t) * wayHigh(w, t);
}

fn shootWeights(n: vec3f, dome: vec3f) -> vec3f {
  // Rounding the normal used to switch whole leaves at once. Let the
  // cushion steer the projections while the rock steadies the pattern.
  // A cutoff below 1/3 always leaves a nonzero sum, even at the corner
  // where all three planes have equal weight. Skip the weak planes.
  let w = max(vec3f(0.), rockWeights(mix(n, dome, .65)) - .18);
  return w / (w.x + w.y + w.z);
}

// Project shoots across a bend without cutting a leaf at the join.
// Unpack each slope in its own plane before blending in world space.
struct MossTips {
  head: vec2f,
  slope: vec3f,
}

// slopeFS stores k = slope / (1 + length(slope)) in two biased bytes.
// Bound the inverse gain on nearly vertical leaves, where a one-byte
// error could otherwise make a wet highlight jump across the stem.
fn shootSlope(t: vec4f) -> vec2f {
  let k = t.ba * 2. - 1.;
  return k / max(.12, 1. - length(k));
}

fn shootTile(q: vec3f, w: vec3f, layer: u32, lod: f32) -> MossTips {
  var x = vec4f(0., 0., .5, .5);
  var y = x;
  var z = x;
  if (w.x > 0.) {
    x = textureSampleLevel(mossTiles, linear, q.zy, layer, lod);
  }
  if (w.y > 0.) {
    y = textureSampleLevel(mossTiles, linear, q.xz + .34, layer, lod);
  }
  if (w.z > 0.) {
    z = textureSampleLevel(mossTiles, linear, q.xy + .73, layer, lod);
  }
  // x reads ZY, y reads XZ and z reads XY. Both Y derivatives need
  // the sign flip from the downward texture axis in mossMeet. Decode
  // before adding, since the slope packing is nonlinear.
  let a = shootSlope(x) * w.x;
  let b = shootSlope(y) * w.y;
  let c = shootSlope(z) * w.z;
  return MossTips(x.rg * w.x + y.rg * w.y + z.rg * w.z, vec3f(b.x + c.x, -a.y - c.y, a.x + b.y));
}

// Follow the ray from the raised surface to the pile, then down between the
// shoots.
fn mossMeet(
  start: vec3f,
  ray: vec3f,
  lift: f32,
  bend: f32,
  lay: Lay,
  layer: u32,
  near: f32,
  lod: f32,
  pixel: f32,
) -> Shoots {
  let n = lay.n;
  let m = lay.m;
  let facing = max(.05, -dot(ray, n));
  var out = Shoots(false, start, n, n, .5, .5, 1., 1., 0., 0., start, start, 0.);
  // On a round stone the ray may miss the ground, and leaves the raised surface
  // again as far behind its nearest point as that lies ahead.
  let meets = facing * facing - 2. * bend * lift;
  let run =
    min(.6, select(2. * facing / max(bend, 1e-3), 2. * lift / (facing + sqrt(max(0., meets))), meets > 0.));
  // A ray that comes straight down passes few cushions.
  let steps =
    max(1., min(moss.detail.x, 2. + run * sqrt(max(0., 1. - facing * facing)) / (.09 * m.cell)) * lay.coarse);
  let way = Way(start, ray, n, normalize(ray + n * facing + 1e-6), lift, facing, bend);
  var t = 0.;
  var before = 0.;
  var gap = lift;
  var pile = Pile(0., 0., 0., 0., vec3f(0.), start);
  var found = false;
  for (var i = 1.; i < steps + 1.; i += 1.) {
    let next = run * select(min(1., i / steps), .62, steps == 1.);
    pile = mossHeap(wayFoot(way, next), lay, false);
    let g1 = wayHigh(way, next) - pile.high;
    if (g1 <= 0. || steps == 1.) {
      found = pile.high > -m.shoot * .8 * lay.depth;
      t =
        select(
          mix(before, next, sat(gap / (gap - g1 + 1e-6))),
          min(run, (lift - pile.high) / facing),
          steps == 1.,
        );
      break;
    }
    before = next;
    gap = g1;
  }
  if (!found) {
    // A ray that leaves over the edge of the stone meets the sky, not its shade.
    out.shade =
      smoothstep(-m.shoot, 0., pile.high / max(.1, lay.depth))
        * smoothstep(0., .3, lay.hold)
        * (1. - smoothstep(0., .006, wayHigh(way, run)));
    return out;
  }
  if (steps > 1.) {
    for (var i = 0; i < 2; i++) {
      pile = mossPile(wayFoot(way, t), lay);
      t +=
        clamp(
          (wayHigh(way, t) - pile.high) / max(.05, facing - bend * t),
          -run / steps * .5,
          run / steps * .5,
        ) * .7;
    }
  }
  let hit = start + ray * t;
  let foot = wayFoot(way, t);
  let dome = normalize(n - pile.slope);
  out.pile = dome;
  out.foot = foot;
  out.home = pile.home;
  out.round = pile.round;
  out.seed = pile.seed;
  out.own = pile.own;
  // Skimming rays would cross a whole tuft between samples and stretch
  // the last leaf into a streak. Compress just the open layer at the rim.
  let slant = max(.2, -dot(ray, dome));
  let depth = m.shoot * lay.depth * mix(.8, .48, moss.kind.w);
  let deep = max(1e-4, min(depth, m.wide * moss.form.y * slant * .64));
  let scale = vec3f(1., -1., 1.) / (m.tile * moss.form.y);
  let weights = shootWeights(n, dome);
  // Warp the entry point once in world space to break up repetition.
  // Keep the short ray straight within the tuft. A new warp at each
  // step would move the leaf while searching for its surface.
  let place = (hit + .014 * sin(hit.zxy * 9.)) * scale;
  let slide = (ray - dome * dot(ray, dome)) * scale;
  // The skim limit keeps the ray inside one shoot width. In the close
  // cylinder sweeps eight steps kept the median height and tip error
  // below 1% against 48 steps. Ultra still searches the big cushions
  // above at full resolution.
  let hops = max(1., ceil(min(8., moss.detail.x) * smoothstep(.05, .8, near)));
  // Shoots a few pixels wide are soft to the eye, with no black between them.
  let crisp = 1. - smoothstep(.07, .36, pixel / (m.wide * moss.form.y));
  var s = 0.;
  var over = 0.;
  // The cushions of the lining are higher than the ray that comes in below them.
  let ground = max(wayHigh(way, t), pile.high) / deep;
  for (var i = 0.; i <= hops; i += 1.) {
    var tile = shootTile(place + slide * s, weights, layer, lod);
    let left = (1. - tile.head.r) * near - s * slant / deep;
    if (left <= 0. || i >= hops || near <= .05) {
      if (left < 0. && i > 0.) {
        // The gap changed sign between over and left. Interpolate back
        // along that last step, guarding a nearly flat crossing.
        s -= deep / slant / hops * sat(left / min(-1e-4, left - over));
        // The last step can overshoot into an adjoining leaf. Pick its
        // rib and colour at the refined intersection while it is visible.
        if (crisp > 0.) {
          tile = shootTile(place + slide * s, weights, layer, lod);
        }
      }
      // Between the last shoots of the margin the stone shows.
      if ((1. - tile.head.r) * near > ground + .02) {
        out.shade = .8;
        return out;
      }
      out.hit = true;
      out.high = mix(.6, tile.head.r, mix(.8, 1., crisp));
      out.young = mix(.42, tile.head.g, mix(.8, 1., crisp));
      // Only the slope along the local tangent plane should tip the
      // normal. Its component along the dome would change the strength.
      let tilt = tile.slope - dome * dot(dome, tile.slope);
      out.normal = normalize(dome - .55 * tilt * near * moss.grow.z * mix(.55, 1., crisp));
      break;
    }
    over = left;
    s += deep / slant / hops;
  }
  out.p = hit + ray * s;
  out.open = mix(.6, mix(mix(.4, .13, crisp), 1., smoothstep(.05, .9, out.high)), near);
  return out;
}

// Drawing

struct Mossy {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f, // on the raised surface
  @location(1) normal: vec3f,
  @location(2) ground: vec4f, // height raised, bare of water, crack, share
  @location(3) @interpolate(flat) hard: f32, // 1 for stone with sharp edges, 2 for the layer that lines gaps between raised faces
  @location(4) low: f32, // how much of its height the moss has
  @location(5) soaked: f32, // by the water of a slide beside it
}

fn mossLift() -> f32 {
  let kind = u32(moss.kind.x);
  var lift = 0.;
  for (var k = 0u; k < 5u; k++) {
    if (kind == MIXED || kind == k) {
      let m = mossBuild(k);
      lift = max(lift, m.sheet + m.tall + m.lump);
    }
  }
  return lift * moss.form.x + .001;
}

const LINING = 2.;

// Metres for one pixel at a depth from the eye.
fn mossPixel(depth: f32) -> f32 {
  let lens = length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y));
  return 2. * max(.05, depth) / (lens * g.screen.y) * g.sampling.x;
}

fn mossRaise(p: vec3f, n: vec3f, crack: f32, share: f32, hard: f32) -> Mossy {
  return mossLay(p, n, crack, share, hard, mossScour(p), 1., 0.);
}

fn mossLay(
  p: vec3f,
  n: vec3f,
  crack: f32,
  share: f32,
  hard: f32,
  bare: f32,
  high: f32,
  soaked: f32,
) -> Mossy {
  // Seen along a level face, a ray runs on past the edge of the stone, and
  // would find moss over empty air. The moss lies lower there. On a round
  // stone the outline is made of cushions that face the eye more than this.
  let facing = dot(n, normalize(scenePoint(g.eye.xyz) - p));
  var low = mix(.2, 1., smoothstep(.02, .3, facing));
  if (bySlide()) {
    low *= high;
  }
  // Just clear of the stone, a little more with distance so that they never flicker.
  let least = .0012 + .00035 * length(p - g.eye.xyz);
  // When it is only a few pixels high, the coat lies on the stone and keeps its
  // shading. Narrow faces along an edge would hang in the air as dotted lines.
  let tall = mossLift() * low;
  let raise = smoothstep(3., 9., tall / mossPixel((g.vp * vec4f(scenePoint(p), 1.)).w));
  let lining = hard == LINING;
  let lift = select(max(least, tall * raise), least, lining);
  // Where the coat lies flat there are no gaps to line.
  let clear = bare * select(1., smoothstep(0., .2, raise), lining);
  let raised = p + n * lift;
  return Mossy(clip(raised), raised, n, vec4f(lift, clear, crack, share), hard, low, soaked);
}

fn mossHide() -> Mossy {
  return Mossy(vec4f(0., 0., -2., 1.), vec3f(0.), vec3f(0., 1., 0.), vec4f(0.), 0., 1., 0.);
}

// Whether moss lies on banks of this kind at all: on stone and masonry, and
// not on the boat, carvings and moving parts.
fn mossBears(kind: f32) -> bool {
  let whole = i32(kind + .5);
  return whole == 0 || whole == 4 || (whole == 6 && kind >= 6. && (kind <= 6.011 || kind >= 6.106));
}

fn mossBank(v: Geometry, lining: bool) -> Mossy {
  let kind = i32(v.kind.x + .5);
  if (!mossBears(v.kind.x) || (kind == 6 && g.style.w == 12.)) {
    return mossHide();
  }
  var speed = 0.;
  let p = displace(v, &speed);
  var n = v.n;
  if (kind == 0 && v.kind.y > 2.) {
    let code = u32(v.kind.y);
    n = shootNormal(vec2f(f32((code >> 12u) & 63u), f32(code >> 18u)) / 63.);
  }
  let hard = kind != 0 || abs(v.kind.y) <= 2.;
  return
    mossRaise(
      p,
      normalize(n),
      .5,
      select(1., sqrt(moss.detail.y), kind != 0),
      select(f32(hard), LINING, lining),
    );
}

fn mossScan(v: Geometry, i: Instance) -> Mossy {
  if (i.data.x >= 7.) {
    return mossHide();
  }
  let s = scanVertex(v, i);
  return mossRaise(s.p, s.n, .5, 1., 0.);
}

fn mossRoot(v: Geometry) -> Mossy {
  if ((u32(v.kind.x) >> 6u) == 1u) {
    return mossHide();
  }
  var speed = 0.;
  let p = treePoint(v, &speed);
  let code = u32(v.kind.y);
  return mossRaise(p, shootNormal(vec2f(f32((code >> 12u) & 63u), f32(code >> 18u)) / 63.), .5, 1., 0.);
}

// A bank beside a slide, or the wall of a cliff behind one.
fn mossBeside(v: Geometry, lining: bool) -> Mossy {
  var bank = mossBank(v, lining);
  bank.ground.y *= 1. - slideWets(bank.p - bank.normal * bank.ground.x);
  return bank;
}

// Under the water of a slide nothing holds, and beside it moss is a thin wet skin.
fn mossSlide(v: Geometry, lining: bool) -> Mossy {
  let p = warp(v.p);
  let away = slideAway(p, v.n, v.kind.y);
  return
    mossLay(
      p,
      v.n,
      .5,
      1.,
      select(0., LINING, lining),
      smoothstep(0., .16, away) * mossShore(p),
      slideHigh(away),
      (1. - smoothstep(.1, .8, away)) * mossShore(p),
    );
}

// The second instance lies on the stone itself and shows in the gaps of the first.
@vertex
fn mossBankVS(v: Geometry, @builtin(instance_index) layer: u32) -> Mossy {
  return mossBank(v, layer == 1u);
}

@vertex
fn mossBesideVS(v: Geometry, @builtin(instance_index) layer: u32) -> Mossy {
  return mossBeside(v, layer == 1u);
}

@vertex
fn mossScanVS(v: Geometry, i: Instance) -> Mossy {
  return mossScan(v, i);
}

@vertex
fn mossRootVS(v: Geometry) -> Mossy {
  return mossRoot(v);
}

@vertex
fn mossSlideVS(v: Geometry, @builtin(instance_index) layer: u32) -> Mossy {
  return mossSlide(v, layer == 1u);
}

fn mossHue(c: vec3f, turn: f32) -> vec3f {
  if (turn == 0.) {
    return c;
  }
  let axis = vec3f(.57735027);
  let along = axis * dot(axis, c);
  return max(vec3f(0.), along + (c - along) * cos(turn) + cross(axis, c) * sin(turn));
}

fn mossLight(
  p: vec3f,
  s: Shoots,
  n: vec3f,
  view: vec3f,
  color: vec3f,
  young: f32,
  rough: f32,
  wet: f32,
  shade: f32,
  pixel: f32,
) -> vec3f {
  let sun = dot(s.normal, g.sun.xyz);
  let sky = g.ambient.x * skyTint() * (.23 + .16 * s.normal.y) + vec3f(.028, .036, .026);
  // Light goes round a soft surface and comes back pale at its rim.
  let wrapped = sat((sun + .28) / 1.28);
  // Back-facing facets on a leaf are common. Only the outline of the
  // whole cushion should carry the broad velvet sheen.
  let grazing = pow(1. - sat(dot(normalize(mix(s.pile, s.normal, .3)), view)), 2.5);
  var lit = color * s.open * (sky + lightColor() * shade * .4 * wrapped);
  lit += color * s.open * lightColor() * max(0., dot(s.normal, normalize(vec3f(-.4, .9, .2)))) * .07;
  lit +=
    (color + .02)
      * grazing
      * s.open
      * (.5 * skyTint() * g.ambient.x + .32 * lightColor() * shade * sat(sun + .5));
  // Against the light the tips light up from within.
  let through = pow(sat(dot(-view, g.sun.xyz)), 4.) * .85 + .16 * sat(-sun);
  lit +=
    moss.tone.z
      * color
      * vec3f(1.25, 1.3, .5)
      * lightColor()
      * shade
      * through
      * (.25 + .75 * young)
      * s.open
      * (.35 + .65 * grazing);
  lit += lightColor() * shade * ggx(s.normal, view, rough, .04) * mix(.05, .5, wet) * s.open;
  if (wet > .02) {
    let dir = reflect(-view, s.normal);
    lit +=
      environment(dir, rough) * schlick(.04, sat(dot(view, s.normal))) * sat(dir.y + .3) * .7 * wet * s.open;
  }
  return lit;
}

// Water in front of `through`: a pale rim, a glint and the light it gathers.
fn waterLens(n: vec3f, view: vec3f, bent: vec3f, through: vec3f, glint: f32, shade: f32) -> vec3f {
  return
    mix(through, environment(reflect(-view, n), .15), schlick(.02, sat(dot(view, n)))) + lightColor()
      * shade
      * (glint * ggx(n, view, .16, .04) + .25 * pow(sat(dot(bent, g.sun.xyz)), 6.));
}

// Water that beads: the sky turned upside down in it, and one glint.
fn waterBead(p: vec3f, n: vec3f, view: vec3f, behind: vec3f, shade: f32) -> vec3f {
  let bent = refract(-view, n, .75);
  return
    waterLens(
      n,
      view,
      bent,
      .55 * environment(normalize(vec3f(bent.x, -bent.y + .25, bent.z)), .5) + behind,
      .5,
      shade,
    );
}

// The window sees its stone from afar, where real beads are smaller than a
// pixel. Its drops are larger: small balls that sit in the moss, dark toward
// the sun but for the glint, and bright on the far side.
fn windowDew(s: Shoots, view: vec3f, moss: vec3f, amount: f32, shade: f32) -> vec3f {
  let q = (s.p - s.home) / .045;
  let cell = floor(q);
  let first = hash(dot(cell, vec3f(12.99, 78.23, 41.71)) + s.seed * 61.);
  let r = vec4f(first, hash(first * 91.3), hash(first * 57.7 + 3.), hash(first * 33.1 + 7.));
  let size = (.09 + .12 * fract(r.x * 17.)) * step(r.w, amount) * smoothstep(.15, .5, s.round);
  let d = (q - cell - .5 - .4 * (r.xyz - .5)) / max(size, 1e-3);
  let depth = dot(d, view);
  let across = d - depth * view;
  let far = dot(across, across);
  let front = sqrt(max(0., 1. - far));
  // The moss covers what lies deeper in it than the near side of the ball.
  if (far >= 1. || depth > front || depth < -1.2) {
    return moss;
  }
  let n = normalize(across + view * front);
  let bent = refract(-view, n, .75);
  let gathered = 1. - smoothstep(-.35, .6, dot(n, g.sun.xyz));
  let through =
    moss * mix(.45, 1.7, gathered) + .32 * gathered * environment(normalize(bent + vec3f(0., 1.2, 0.)), .5);
  return
    mix(
      moss,
      waterLens(n, view, bent, through, 2.5, shade),
      (1. - smoothstep(.7, 1., far)) * smoothstep(0., .2, amount),
    );
}

// Sphagnum spectra (Salko et al., 2023, doi 10.1002/ece3.10197)
// and the paired measurements in doi 10.17632/wm5fcxdmzd.3 informed
// these scene colours. Green heads generally lightened more than
// russet ones. The samples also lost different amounts of water, so
// the Dryness dial describes appearance and carries no time scale.
fn peatHead(high: f32, young: f32, round: f32, broad: f32, own: f32, red: f32, dry: f32) -> vec3f {
  let straw = smoothstep(.35, .84, .65 * broad + .35 * own);
  let fresh = mix(vec3f(.042, .068, .007), vec3f(.065, .049, .01), straw);
  let faded = mix(vec3f(.108, .132, .034), vec3f(.116, .096, .031), straw);
  let pale = smoothstep(.12, .97, dry);
  let russet = mix(vec3f(.069, .015, .011), vec3f(.078, .033, .014), pale);
  // Fade each pigment first. Mixing every head toward the same straw
  // colour last would erase the red tips control at full dryness.
  let dye = mix(mix(fresh, faded, pale), russet, red);
  let tips = sat(.52 * young + .35 * high + .25 * round - .11);
  return dye * (.59 + 2.7 * tips * tips) * mix(vec3f(.74, .9, 1.1), vec3f(1.03, 1., .9), tips);
}

struct Lit {
  lit: vec3f,
  color: vec3f,
  damp: f32,
}

// `sunken` is for the lining: its cushions are hidden, and must not shade it.
fn mossShade(
  hit: Shoots,
  kind: u32,
  lay: Lay,
  view: vec3f,
  near: f32,
  pixel: f32,
  sunken: bool,
  soaked: f32,
) -> Lit {
  var s = hit;
  let n = lay.n;
  let m = lay.m;
  let own = hash(s.seed * 91.7 + .3);
  let other = hash(s.own * 53.1 + 7.);
  let broad = faceNoise(s.p, n, 2.3, 71.);
  var damp = max(g.weather.z * .83, 1. - smoothstep(.0, .35 + .3 * broad, s.p.y - poolStage()));
  if (bySlide()) {
    damp = max(damp, soaked);
  }
  damp *= g.fx.x;
  let dry = moss.kind.w * (1. - .6 * damp);
  // The shoot tiles resolve millimetres. Between them and the large domes
  // lie clumps a few centimetres wide. Keep both scans fixed to the stone as
  // the eye moves, and stretch the clumps down the face of hanging moss.
  let weights = rockWeights(n);
  let leaf = mossGrain(s.p, weights, pixel);
  let lengthwise = select(.32, .16, kind == CURTAIN);
  let clump = mossGrain(s.p * vec3f(.32, lengthwise, .32) + .37, weights, .32 * pixel);
  // Lift a scattering of hair tips out of the dark foot. Keep the
  // spacing fixed in metres and fade each band before it aliases.
  let fuzz = moss.grow.z;
  let fine = 1. - smoothstep(.0018, .006, pixel);
  let medium = 1. - smoothstep(.009, .032, pixel);
  var hairs = vec3f(0.);
  if (medium > 0.) {
    hairs = faceNoise3(s.p, n, 36., 21.) - .5;
  }
  if (fine > 0.) {
    hairs = mix(hairs, faceNoise3(s.p, n, 243., 31.) - .5, fine);
  }
  let strands = medium * min(1., 1.6 * fuzz) * (1. - .46 * near);
  let tuft = clamp(2.1 * clump + .32 * (broad - .5), -.46, .46);
  let young = sat(mix(.44, s.young, near) + .66 * leaf + .22 * tuft + .65 * hairs.x * strands);
  let high = sat(mix(.64, s.high, near) + .28 * leaf + .17 * tuft);
  let crown = smoothstep(.15, .92, .55 * s.round + .45 * young + .19 * tuft);
  var color: vec3f;
  if (kind == PEAT) {
    // Peat moss reddens from the top of a cushion down.
    let red =
      smoothstep(
        1.55 - moss.tone.y,
        1.95 - moss.tone.y,
        .5 * own + .7 * broad + .45 * s.round + .25 * s.young,
      );
    color = peatHead(high, young, s.round, broad, own, red, dry);
  } else {
    color = mossPigment(m, high, young, s.round, own, other, broad, 0., dry);
    let sunlit = mix(vec3f(.95, 1., 1.), vec3f(1.55, 1.21, .72), young * near);
    let age = smoothstep(.43, .86, .57 * broad + .43 * own - .19 * tuft);
    let root = mix(vec3f(.032, .054, .019), vec3f(.087, .055, .022), age);
    let velvet = mix(root, color * sunlit, .47 + .48 * crown);
    let silver = smoothstep(.39, .73, hairs.x + .53 * leaf + .34 * young) * strands;
    color = mix(velvet + .13 * silver * vec3f(1., 1., .69), color, dry);
  }
  color *= clamp(1. + 1.6 * leaf + .44 * tuft + .97 * strands * hairs.y, .42, 1.9);
  color = mossHue(color, moss.tone.x) * mix(1., .72, damp);
  s.open *= mix(.69, 1.06, smoothstep(.0, .59, s.round));
  s.normal = normalize(s.normal + .55 * strands * hairs);
  // Once wet, exposed tips give narrower glints than the shaded foot.
  // Dry heads share the broad lobe, even on the brightest tips.
  let rough = mix(.91, .56 - .19 * crown, damp);
  var shade = shadow(s.p + n * .006);
  if (moss.detail.x > 4. && shade > 0. && !sunken) {
    // The next cushion toward the sun stands in the light.
    let reach = lay.m.cell * .22;
    let toward = g.sun.xyz - n * dot(g.sun.xyz, n);
    let rise = max(.12, dot(g.sun.xyz, n));
    let foot = s.p - n * dot(s.p - s.foot, n);
    let ahead = mossHeap(foot + toward * reach, lay, false).high - dot(s.p - s.foot, n) - rise * reach;
    shade *= 1. - .8 * lay.coarse * smoothstep(.0, .012, ahead);
  }
  let snow = unmelted(s.p) * g.ice.z * smoothstep(.31, .93, s.normal.y + .42 * broad);
  color = mix(color, vec3f(.76, .85, .92), snow);
  var lit = mossLight(s.p, s, n, view, color, young * (1. - snow), rough, damp * (1. - snow), shade, pixel);
  if (g.style.w == 2.) {
    lit *= .34;
  }
  if (finishShare(5.) > 0.) {
    lit += lavaBounce(s.p, s.normal, view, color, rough) * finishShare(5.);
  }
  if (g.style.w == 12.) {
    lit += sluiceLight(s.p, s.normal, view, color, rough, false);
  }
  if (any(moss.detail.zw != vec2f(0.))) {
    lit = windowDew(s, view, lit, moss.tone.w * (1. - dry) * (1. - snow), shade);
  }
  // Beads sit on the tips, a few to a cushion, while they are wide enough to be round.
  let beads =
    moss.tone.w * (.3 + .7 * damp) * (1. - dry) * (1. - snow) * (1. - smoothstep(.0005, .0011, pixel));
  if (beads > 0.) {
    let up = mossUp(s.pile);
    let side = cross(s.pile, up);
    let q = vec2f(dot(s.p - s.home, side), dot(s.p - s.home, up)) / .0125;
    let cell = floor(q);
    let first = hash(dot(cell, vec2f(12.99, 78.23)) + s.seed * 61.);
    let r = vec3f(first, hash(first * 91.3), hash(first * 57.7 + 3.));
    let size = (.09 + .12 * fract(r.x * 17.)) * step(r.z, .5 * beads) * smoothstep(.35, .7, s.round);
    let d = (fract(q) - .5 - .5 * (r.xy - .5)) / max(size, 1e-3);
    let far = dot(d, d);
    if (far < 1.) {
      let round = normalize(side * d.x + up * d.y + s.pile * sqrt(1. - far));
      lit =
        mix(
          lit,
          waterBead(s.p, round, view, .5 * lit, shade),
          (1. - smoothstep(.7, 1., far)) * smoothstep(0., .4, beads),
        );
    }
  }
  lit +=
    s.open * (rig(s.p, s.normal, view, color, .9)
      + strike(s.p, s.normal, view, color)
      + fireLight(s.p, s.normal, view, color, .9));
  return Lit(lit, color, damp);
}

// Under the water of a slide, and as far as it soaks the stone beside it, moss
// thins out to a slick green skin in streaks.
fn wetSkin(p: vec3f, n: vec3f, soaked: f32) -> f32 {
  let run = p * vec3f(1., .3, 1.);
  let streaks =
    .5 * faceNoise(run, n, 5., 13.) + .3 * faceNoise(run, n, 17., 17.) + .2 * faceNoise(p, n, 41., 19.);
  return .62 * soaked * smoothstep(.38, .64, streaks) * sat(moss.grow.x) * moss.kind.z * (1. - moss.kind.w);
}

@fragment
fn mossFS(v: Mossy) -> ZonePixel {
  let across = dpdx(v.p);
  let down = dpdy(v.p);
  let nx = dpdx(v.normal);
  let ny = dpdy(v.normal);
  let pixel = min(length(across), length(down)) * g.sampling.x;
  // Seen edge-on a pixel is long. Shoots are filtered between its two sides,
  // or they would break up into streaks.
  let long = sqrt(pixel * clamp(max(length(across), length(down)) * g.sampling.x, pixel, 9. * pixel));
  var clear = v.ground.y > 0.;
  if (bySlide()) {
    clear = clear || v.soaked > 0.;
  }
  if (!clear || (g.detail.z > 0. && v.p.y < poolStage())) {
    discard;
  }
  let n = normalize(v.normal);
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let facing = dot(n, view);
  // Smoothed normals still look this way along the edge of a face that is turned
  // away, and would leave a line of moss in the air above it.
  let flatFace = cross(across, down);
  let turnedAway = dot(flatFace, view) * dot(flatFace, n) <= 0.;
  if (facing < .02 || turnedAway) {
    discard;
  }
  let lift = v.ground.x;
  // Where the ray would reach bare stone, and the stone below its middle.
  let run = min(lift / facing, .3);
  let foot = v.p - view * run - n * (lift - facing * run);
  let middle = mix(v.p - n * lift, foot, .6);
  var place = mossGround(middle, n);
  if (bySlide()) {
    place.x += .3 * v.soaked;
  }
  let choice = mossChoice(middle, n, place.x, v.ground.z);
  let kind = choice.kind;
  let m = mossBuild(kind);
  var hold =
    mossHold(
      middle,
      n,
      place.x * (1. - .5 * moss.kind.w),
      v.ground.z,
      moss.grow.x * v.ground.w * v.ground.y,
      3.,
    )
      * v.ground.y
      * mix(.6, 1., smoothstep(0., .13, choice.lead));
  let lining = v.hard == LINING;
  // The raised surface ends before it is seen from the side, where it would be
  // a thin line in the air. The lining goes on to the edge.
  hold *= select(smoothstep(.05, .12, facing), smoothstep(.02, .06, facing), lining);
  let bare = hold <= select(0., .3, lining);
  var skin = false;
  if (bySlide()) {
    skin = bare && v.soaked > 0. && !lining;
  }
  if (bare && !skin) {
    discard;
  }
  let lay =
    Lay(
      m,
      n,
      f32(kind == CURTAIN),
      hold,
      1. - smoothstep(.12, .5, pixel / m.cell),
      1. - smoothstep(.12, .45, pixel / (.37 * m.cell)),
      moss.form.x * v.low,
    );
  let near = 1. - smoothstep(.3, .9, long / (m.shoot * moss.form.y));
  let texel = m.tile * moss.form.y / f32(textureDimensions(mossTiles).x);
  let lod = max(0., log2(max(long * 1.1, 1e-6) / texel));
  // How the normals turn along the way of the ray tells how round the stone is.
  let ahead = normalize(n * facing - view + 1e-6);
  let g0 = vec3f(dot(across, across), dot(across, down), dot(down, down));
  let g1 = vec2f(dot(across, ahead), dot(down, ahead));
  let turned =
    (nx * (g0.z * g1.x - g0.y * g1.y) + ny * (g0.x * g1.y - g0.y * g1.x)) / max(
      1e-14,
      g0.x * g0.z - g0.y * g0.y,
    );
  // A sharp turn is soon over, so it counts for less.
  let round = max(0., dot(turned, ahead)) * f32(v.hard == 0.);
  let bend = round / (1. + .25 * round);
  var s = Shoots();
  if (!skin) {
    s = mossMeet(v.p, -view, lift, bend, lay, kind, near, lod, pixel);
  }
  // The stone right beside a cushion lies in its shade.
  var lit = vec3f(.004, .005, .003);
  var alpha = .6 * s.shade;
  var color = lit;
  var damp = 0.;
  if (s.hit) {
    let made = mossShade(s, kind, lay, view, near, pixel, lining, v.soaked);
    lit = made.lit;
    color = made.color;
    damp = made.damp;
    alpha = 1.;
  }
  if (bySlide()) {
    if (skin) {
      s.p = v.p;
      s.normal = n;
      s.pile = n;
      s.open = .9;
      damp = g.fx.x * v.soaked;
      color = mossHue(vec3f(.035, .05, .012), moss.tone.x);
      lit = mossLight(v.p, s, n, view, color, .3, mix(.8, .3, damp), damp, shadow(v.p + n * .006), pixel);
      alpha = wetSkin(v.p, n, v.soaked);
    }
  }
  // The skin has no holes. Their edges in the depth would show through the water.
  if ((alpha < .02 && !skin) || (lining && !s.hit)) {
    discard;
  }
  if (modelView()) {
    lit = modelSurface(s.p, s.normal, view, color, lit, vec3f(1.));
  }
  if (g.neon.y > 0.) {
    lit = neonBanks(lit, s.p, pixel);
  }
  if (s.hit || skin) {
    lit = atmospheric(s.p, gradeTarget(lit, g.plantGrade));
  }
  return gradeSample(vec4f(lit, alpha), select(Z_STONE, Z_PLANTS, s.hit || skin), s.p.y, damp, 0., v.pos.xy);
}
