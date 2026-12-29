// Open water in front of the Lake cliff: it runs on past the pool to the horizon.
const LAKE_REACH = 146.;

// The outer ring of the pool's grid stretches out to the horizon. Waves of
// the grid settle before they reach it.
fn lakeReach(ij: vec2i, coord: vec2f, n: u32) -> vec2f {
  if (atLake()) {
    let d = coord - vec2f(0., g.pool.y);
    let outer = vec2<bool>(ij.x == 0 || ij.x == i32(n), ij.y == 0 || ij.y == i32(n));
    return vec2f(0., g.pool.y) + select(d, sign(d) * LAKE_REACH, outer);
  }
  return coord;
}

// 1 on the pool's own water, 0 where the open lake begins.
fn lakeCalm(coord: vec2f) -> f32 {
  if (atLake()) {
    let d = coord - vec2f(0., g.pool.y);
    let cell = g.pool.x / g.detail.x;
    return smoothstep(1.01 * cell, 1.01 * cell + 2.2, .5 * g.pool.x - max(abs(d.x), abs(d.y)));
  }
  return 1.;
}

// Look upwind in the wave solver's solid mask. Sample a widening fan
// along the mean direction of the two short bands. Positions are in metres
// so the sheltered reach stays fixed across grid resolutions.
fn lakeShelter(id: u32) -> f32 {
  let n = u32(g.detail.x);
  let ij = vec2i(i32(id % (n + 1u)), i32(id / (n + 1u)));
  let calm = lakeCalm(gridPosition(ij, n));
  if (calm == 0.) {
    return 0.;
  }
  let cells = g.detail.x / g.pool.x;
  var cover = 0.;
  for (var i = 0; i < 3; i++) {
    let reach = array(.65, 1.5, 2.8)[i] * cells;
    let centre = ij - vec2i(round(reach * vec2f(.81, .58)));
    let side = vec2i(round(reach * vec2f(-.14, .20)));
    let blocked = 2. * sat(-cell(centre).z) + sat(-cell(centre + side).z) + sat(-cell(centre - side).z);
    cover += .25 * array(.45, .35, .20)[i] * blocked;
  }
  // Fade out before the last row stretches to the horizon.
  return cover * calm;
}

// Small waves driven by a light wind: the slope of the water, and in z how
// much of it is too fine to see from here. That part widens the highlight.
fn lakeWaves(p: vec2f, pixel: f32, shelter: f32) -> vec3f {
  let t = clockScaled(sceneSeconds(0.), g.waves.y * g.pattern.w, LAKE);
  var slope = vec2f(0.);
  var lost = 0.;
  for (var i = 0; i < 4; i++) {
    let k = array(.62, 1.7, 4.3, 10.7)[i];
    let turn = array(.52, .16, .83, .41)[i];
    // The swell passes the headland. Scale the fine slopes before
    // accumulating their unresolved variance in the reflection.
    let steep = array(.12, .27, .36, .3)[i] * select(1., 1. - .72 * shelter, i >= 2);
    let wind = vec2f(cos(turn), sin(turn));
    let q = vec2f(dot(p, wind), dot(p, vec2f(-wind.y, wind.x)));
    let at =
      vec2f(
        clockCells(t, -1.25 * sqrt(k), q.x * k - .8 * sin(q.y * k * .13 + f32(i))),
        q.y * k * .34 + f32(i) * 17.,
      );
    let keep = 1. - smoothstep(.18, .62, pixel * k);
    lost += (1. - keep * keep) * steep * steep;
    if (keep <= 0.) {
      continue;
    }
    let a = noise(at + vec2f(.35, 0.)) - noise(at - vec2f(.35, 0.));
    let b = noise(at + vec2f(0., .35)) - noise(at - vec2f(0., .35));
    slope += keep * steep * 2.6 * (a * wind + .34 * b * vec2f(-wind.y, wind.x));
  }
  // Gusts leave darker and smoother patches.
  let gust = .55 + .9 * noise(p * .045 + vec2f(.012, .006) * clockWhole(t));
  return vec3f(slope * gust, lost * gust * gust);
}

struct LakeBody {
  through: vec3f,
  glow: vec3f,
}

// Clear water over sand is green and turquoise. Where the floor drops away
// only a deep blue comes back.
fn lakeBody(dist: f32, depth: f32, l: f32, tint: vec3f, far: f32) -> LakeBody {
  let murk = .45 + g.tint.w / g.surface.y;
  // The floor is lost to sight before it ends, so the pool blends into open water.
  let through = exp(-murk * dist * vec3f(2.3, .62, .56)) * (1. - smoothstep(1.3, 2.9, depth)) * (1. - far);
  let own = tint / max(.05, dot(tint, vec3f(.3, .5, .2)));

  let light =
    dot(skyTint(), vec3f(.2, .5, .3)) * g.ambient.x * .72 + dot(lightColor(), vec3f(.2, .5, .3))
      * .05
      * (.35 + .65 * l);
  let shallow = exp(-.95 * max(0., depth - .25)) * (1. - smoothstep(1.3, 2.9, depth));
  let glow =
    mix(vec3f(.004, .024, .052), vec3f(.009, .047, .055), shallow * (1. - far)) * mix(vec3f(1.), own, .2);
  return LakeBody(through, glow * light);
}

// Waves show the viewer their near sides, so a rough lake mirrors less at a
// low angle than a calm one: the slope spreads the angle at which it is met.
fn lakeSheen(mu: f32, open: vec3f) -> f32 {
  return min(1., sqrt(mu * mu + .03 + 2. * open.z));
}

// A crest spills first over shallow water. Fragments of foam hang behind
// it, with a thin fringe where the advancing sheet meets dry ground.
fn surfFoam(p: vec2f, depth: f32, gap: f32, grain: f32, pixel: f32) -> f32 {
  let size = g.shore.w * g.waves.x;
  let shallows = 1. - smoothstep(.14 + size, .34 + 3.7 * size, depth);
  let wave = oceanWave(p);
  // Drift with the orbit of the wave. Filter the smaller pores out
  // when a pixel covers more than a few centimetres of water.
  let q = p + size * vec2f(.4 * wave.y, .83 * wave.z);
  let islands = noise(q * vec2f(3.5, 5.6)) - .5;
  let pores = noise(q * 13. + 1.7 * islands) - .5;
  let fine = mix(pores, 0., smoothstep(.025, .14, pixel));
  let froth = .57 * islands + .87 * fine + .7 * (grain - .5);
  // The steep leading face breaks first. The back of each crest
  // leaves rows of bubbles with irregular windows of clear water.
  let crest = wave.x + .31 * wave.z + .76 * froth;
  let spill = smoothstep(.66 - .61 * shallows, 1.19 - .33 * shallows, crest);
  let torn = smoothstep(-.27, .38, froth + .16 * wave.z);
  let lip = min(gap, max(0., depth + size * wave.x) * 2.);
  let lace = (1. - smoothstep(.01, .23, lip - .14 * froth)) * (.42 + .54 * torn);
  let wash = max(lace, spill * (.105 + .895 * shallows) * (.16 + .84 * torn));
  return
    sat(wash * g.surface.x * g.fx.y * 1.24) * smoothstep(0., .14, size) * (1. - smoothstep(.21, .76, pixel));
}

// How deep the lake is here, from the ground under the pool.
fn lakeDepth(id: u32) -> f32 {
  let n = u32(g.detail.x);
  let p = gridPosition(vec2i(i32(id % (n + 1u)), i32(id / (n + 1u))), n);
  let d = .3;
  return
    -.25 * (receiver(p + vec2f(d, 0.))
      + receiver(p - vec2f(d, 0.))
      + receiver(p + vec2f(0., d))
      + receiver(p - vec2f(0., d)));
}

// The mirror image, drawn out toward the viewer by waves too small to see. It
// softens to the sides as well, so no upright edge stays sharp in it.
fn lakeMirror(uv: vec2f, rough: f32) -> vec3f {
  let reach = min(.1, .55 * sqrt(rough + .0022));
  var sum = vec4f(0.);
  for (var i = 0; i < 9; i++) {
    let t = (f32(i) - 4.) * .25;
    let side = array(.35, -.8, .55, -.25, 0., .3, -.6, .85, -.4)[i];
    let weight = 1.1 - t * t;
    sum += vec4f(mirrorAt(uv + reach * vec2f(.45 * side, t + .25)), 1.) * weight;
  }
  return sum.rgb / sum.w;
}
