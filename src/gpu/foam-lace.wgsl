// Foam on the open pool: a web of froth around round holes. It never turns
// see-through as a whole. With age its holes open, until only threads and then
// loose flecks are left. One height decides all of it: high on the web, low in
// the middle of a hole, and the age says how much of it still floats.

struct Lace {
  cover: f32, // 1 on foam, 0 on open water, with a hard edge between
  thick: f32, // how high the froth stands, 0 to 1
  slope: vec2f, // which way its top leans
  milk: f32, // share of fine bubbles in the water below
}

// The mean distance that laceHole returns.
const LACE_MEAN = .52;

// The nearest of the holes around a point: the way to it, and the distance as a
// share of its size. Four neighbours are enough while the middles stay close
// to those of their cells.
fn laceHole(p: vec2f, seed: i32) -> vec3f {
  let first = floor(p - .5);
  var near = vec3f(0., 0., 9.);
  for (var i = 0; i < 4; i++) {
    let cell = first + vec2f(f32(i & 1), f32(i >> 1));
    let own = textureLoad(grain, (vec2i(cell) + seed) & vec2i(511), 0).rgb;
    let away = p - cell - .5 - .66 * (own.xy - .5);
    let size = .5 + .55 * own.z;
    let far = length(away) / size;
    if (far < near.z) {
      near = vec3f(away / max(.02, length(away)), far);
    }
  }
  return near;
}

// Height of the web at a place in metres, about 0 to 1, and its slope. Holes come
// in three sizes. Each fades to its mean before it gets smaller than a pixel.
fn laceWeb(p: vec2f, crest: vec2f, span: f32, fresh: f32, pixel: f32) -> vec3f {
  let bend = noise2(p * 1.7) * .62 + noise2(p * 4.4 + 31.) * .23 + noise2(p * 11. + 67.) * .07;
  let q = raftFrame(p + g.bubbleRaft.z * bend, crest);
  let wide = laceHole(q / span, 3);
  let mid = laceHole(q / (.37 * span) + 3. * bend, 41);
  let small = laceHole(q / (.135 * span) + bend.yx, 97);
  let seen = 1. - smoothstep(vec3f(.16), vec3f(.6), vec3f(pixel) / (span * vec3f(1., .37, .135)));
  // Young froth has many small holes, old froth a few wide ones.
  let part = mix(vec3f(.62, .27, .11), vec3f(.3, .42, .28), fresh);
  let web = dot(part, mix(vec3f(LACE_MEAN), vec3f(wide.z, mid.z, small.z), seen));
  let patches = noise(p * 1.05 + 83.) * .6 + noise(p * 2.6 + 17.) * .4;
  let lean = .55 * wide.xy * seen.x + .4 * mid.xy * seen.y + .22 * small.xy * seen.z;
  let down = vec2f(-crest.y, crest.x);
  return vec3f(web + .62 * (patches - .5), lean.x * crest + lean.y / 1.35 * down);
}

fn noise2(p: vec2f) -> vec2f {
  return textureSampleLevel(grain, linear, p / 512., 0.).gb - .5;
}

// Across the current, then down it, where holes are drawn out by a third. Crest
// points along the lip of the falls.
fn raftFrame(p: vec2f, crest: vec2f) -> vec2f {
  return vec2f(dot(p, crest), dot(p, vec2f(-crest.y, crest.x)) / 1.35);
}

// Supply is the foam that the water carries here, 0 to 1. It halves at a steady
// rate, so its logarithm is the age of the foam.
fn foamLace(p: vec2f, velocity: vec2f, supply: f32, liquid: f32, pixel: f32) -> Lace {
  let fresh = sat(1. + .17 * log(max(1e-5, supply)));
  // By now the last flecks are gone, and only a trace of pale water is left.
  if (fresh < .12) {
    return Lace(0., 0., vec2f(0.), fresh * fresh);
  }
  // Two copies ride the current and take turns starting again while unseen.
  // Heights are mixed, not colours, so no edge is ever drawn twice. Both
  // carry the same pattern and each place has its own turn, or the pool would
  // swell and thin with every turn.
  let phase = fract(g.eye.w + 1.7 * noise(p * .15 + 51.));
  let other = fract(phase + .5);
  let share = smoothstep(0., 1., abs(2. * phase - 1.));
  let span = g.bubbleRaft.y;
  let a = laceWeb(p - velocity * (phase - .5), g.impactAxis.xy, span, fresh, pixel);
  let b = laceWeb(p - velocity * (other - .5), g.impactAxis.xy, span, fresh, pixel);
  // The mean of two layers is flatter the less they are alike. Undo that. They
  // stand half a second of current apart: the nearer, the more alike.
  let alike = span / (span + 1.9 * length(velocity));
  let mean = vec3f(LACE_MEAN, 0., 0.);
  let web =
    (mix(a, b, share) - mean) / sqrt(
      share * share + (1. - share) * (1. - share) + 2. * alike * share * (1. - share),
    ) + mean;
  // Holes open above this line. Lace openings raises it, and so does draining.
  let line = mix(1.07, .28, pow(fresh, 1.7)) + .12 * (g.bubbleRaft.x - .68) + .1 * (.35 - liquid);
  // The boil is soft, old lace is cut sharp.
  let edge = .03 + .1 * fresh * fresh * fresh + .55 * min(1., pixel / span);
  let cover = smoothstep(line - edge, line + edge, web.x);
  let thick = smoothstep(line - .05, line + .75, web.x);
  return Lace(cover, thick, web.yz, fresh * fresh);
}

// Froth is a heap of small mirrors: it returns most light, from any side. Its
// thin parts and its hollows are half as bright as its crests.
fn laceLight(lace: Lace, n: vec3f, visibility: f32, grit: f32) -> vec3f {
  let lean = normalize(vec3f(n.x - .8 * lace.slope.x, 1., n.z - .8 * lace.slope.y));
  let sun = sat(dot(lean, g.sun.xyz));
  let side = dot(lace.slope, g.sun.xz) / max(.2, length(g.sun.xz));
  let crest = sat(.12 + .85 * lace.thick + 1.15 * (grit - .5) - .3 * side);
  let shade = 1. - .72 * g.bubbleLight.w * (1. - smoothstep(0., .9, crest));
  let sky = skyTint() * (1.02 + .12 * crest);
  return (sky + lightColor() * visibility * (.05 + .25 * sun)) * max(.2, shade) * g.bubbleLight.z;
}
