// The sandstone shore of the Lake cliff formation: its stone, its trees and
// the open lake in front of it. src/sim/lake-cliff.ts holds the shape.
// g.lakeCliff: strength of the stripes, width of the shallow shelf, seed of
// the beds, height of one bed.
struct LakeStone {
  base: vec3f,
  normal: vec3f,
  rough: f32,
}

struct CliffFinish {
  color: vec3f,
  rough: f32,
  height: f32,
}

// Red carries the stone's value and occlusion, green the surveyed height,
// blue the outline of the lichen. Keep vertical splits upright on both walls
// and blend onto the top of each shelf instead of stretching over the turn.
fn cliffSample(q: vec3f, w: vec3f, lod: f32) -> vec3f {
  return
    textureSampleLevel(geologyMap, linear, q.zy, lod).rgb * w.x
      + textureSampleLevel(geologyMap, linear, q.xz, lod).rgb * w.y
      + textureSampleLevel(geologyMap, linear, q.xy, lod).rgb * w.z;
}

fn cliffFinish(
  p: vec3f,
  face: vec3f,
  color: vec3f,
  rough: f32,
  wet: f32,
  soaked: f32,
  fine: f32,
  broad: f32,
  pixel: f32,
) -> CliffFinish {
  let visible = smoothstep(-.25, .16, p.y) * (1. - smoothstep(.065, .22, pixel));
  let grain = visible * g.cliffSurface.y;
  let growth = visible * g.cliffSurface.z;
  if (max(grain, growth) <= 0.) {
    return CliffFinish(color, rough, 0.);
  }
  // Slow changes in the angle of the beds break the repeat across a headland.
  // While the map is in flight the same patches have procedural grain.
  let outcrop = noise(vec2f(.35 * p.x + .26 * p.z, .48 * p.y + 7.));
  let weather = noise(vec2f(.84 * p.x + .53 * p.z, p.y * 1.14 + .3 * outcrop));
  let near = 1. - smoothstep(.016, .095, pixel);
  var stone = vec3f(.70 + .8 * (fine - .5), broad, fine);
  var fleck = fine;
  if (g.geometry.w < 0.) {
    let axis = rockWeights(face);
    let rate = .24 * g.style.z;
    let q =
      p * vec3f(rate, -rate, rate) + vec3f(.17, .39, .71) + .15 * (outcrop - .5) + .034 * (weather - .5);
    let lod = log2(max(1., rate * f32(textureDimensions(geologyMap).x) * pixel));
    let wall = cliffSample(q, axis, lod);
    let chip = cliffSample(q * 2.67 + vec3f(.25, .67, .13), axis, lod + 1.42);
    stone = mix(wall, chip, .15 + .42 * smoothstep(.27, .76, outcrop));
    fleck = chip.b;
  }
  // Retain the chosen bed and its mineral stains under weathered, warmer
  // plates. A fresh split is darker at its base than a rain-washed edge.
  let split = 1. - smoothstep(.31, .69, stone.r);
  let open = split * (.38 + .62 * g.cliffSurface.x);
  let tone = clamp(1. + 1.65 * (stone.r - .70) + .42 * (stone.g - .47) + .72 * (weather - .5), .24, 1.46);
  let oxide = smoothstep(.42, .85, outcrop + .33 * (broad - .5)) * (1. - soaked);
  let dry = mix(vec3f(.96, .96, .98), vec3f(1.18, .92, .71), oxide);
  var base = color * mix(vec3f(1.), dry * tone * (1. - .43 * open), grain);
  // Small pale colonies gather on rough shoulders. Water scours a clean
  // path below the lip and darkens the adjacent, intermittently wet stone.
  let perch = smoothstep(-.55, .13, face.y) * (1. - smoothstep(.77, .99, face.y) * smoothstep(5.9, 6.5, p.y));
  let clean = (1. - sat(soaked)) * (1. - .78 * sat(wet));
  let damp = smoothstep(.3, .75, .52 * weather + .48 * broad + .18 * face.y);
  let edge = .87 - .56 * growth;
  let moss = smoothstep(edge - .09, edge + .09, .43 * stone.b + .35 * damp + .22 * fleck + .18 * (fine - .5));
  let cover = sat(2.4 * growth) * perch * clean * moss;
  let crust = mix(vec3f(.054, .072, .025), vec3f(.225, .247, .164), sat(.74 * fleck + .4 * fine));
  base = mix(base, crust * (.68 + .52 * stone.r), .86 * cover);
  let matte = mix(rough, max(rough, .72), .52 * grain * clean);
  let relief = .065 * stone.g + .022 * stone.r;
  return CliffFinish(base, mix(matte, .85, cover), g.finishDetail.x * near * (grain * relief + .004 * cover));
}

// Fine wind ripples break up the dry beach. The tide, a receding wave and
// the existing wet film leave progressively darker and smoother sand.
fn beachSand(p: vec3f, face: vec3f, fine: f32, pixel: f32, film: f32) -> LakeStone {
  let q = p.xz;
  let tone = noise(q * .59) - .5;
  let grain = noise(q * 103.) - .5;
  let close = 1. - smoothstep(.003, .016, pixel);
  let thread = noise(q * 5.2) - .5;
  let ridges = 25. * q.y + 7. * q.x + 5. * noise(q * 1.6) + 1.4 * thread;
  let comb = (1. - smoothstep(.026, .12, pixel)) * sin(ridges);
  let swash = g.shore.w * g.waves.x;
  let height = p.y - poolStage() + .07 * thread + .08 * tone;
  let damp = 1. - smoothstep(.03 + .74 * swash, .14 + swash, height);
  let wet = max(sat(film), damp);
  let sand =
    vec3f(.402, .273, .154) * (1.
      + .17 * tone
      + .09 * thread
      + .09 * (fine - .5)
      + .43 * close * grain
      + .052 * comb);
  let dark = mix(sand, sand * vec3f(.43, .46, .55), wet);
  let slope = vec2f(.29, 1.) * (.086 * comb) + .26 * close * vec2f(grain, noise(q * 179.) - .5);
  let n = normalize(face + (1. - .66 * wet) * vec3f(slope.x, 0., slope.y));
  return LakeStone(dark, n, mix(.86, .18, wet));
}

// Water seeps out of the seam under a bed and stains the stone below it. Each
// stain begins sharply at that seam and runs down for its own length, thinner
// and fainter on the way. x is how much of the stone it covers, y varies its
// colour, z is how wet it is. `down` is measured from the seam where the first
// ones begin, `wind` bends them a little, and `share` is how many there are.
fn seepStripes(
  s: f32,
  down: f32,
  horizon: f32,
  width: f32,
  reach: f32,
  wind: f32,
  share: f32,
  spread: f32,
  pixel: f32,
) -> vec3f {
  if (down < -.05 || down > 1.33 * reach + spread || share <= 0.) {
    return vec3f(0., .5, 0.);
  }
  let x = s / width + wind;
  let first = floor(x - .5);
  // Every stain is made of threads of water, and comes apart into them.
  let thread =
    .62 * noise(vec2f(s * 13. + horizon * 9., down * .5)) + .38 * noise(
      vec2f(s * 37. + horizon * 5., down * .9),
    );
  let bite = noise(vec2f(s * 5. + horizon * 3., down * 2.7)) - .5;
  let size = max(.01, g.lakeCliff.w);
  var found = vec3f(0., .5, 0.);
  for (var k = 0.; k < 2.; k += 1.) {
    let i = first + k;
    let present = smoothstep(0., .12, share - hash(i * 1.31 + horizon * 41.7));
    if (present <= 0.) {
      continue;
    }
    let b = hash(i * 2.17 + horizon * 23.1 + 11.);
    let c = hash(i * 3.91 + horizon * 13.9 + 29.);
    // Neighbours begin at different seams.
    let start = size * floor(spread * hash(i * 5.23 + horizon * 7.7 + 3.) / size);
    let away = down - start;
    let along = away / (reach * (.34 + 1. * b * b));
    if (away < -.05 || along >= 1.) {
      continue;
    }
    // Some run together with their neighbour on the way down.
    let pair = floor(i * .5);
    let joined =
      step(hash(pair * 2.71 + horizon * 5.9), .55)
        * select(.42, -.42, i - 2. * pair > .5)
        * smoothstep(.05, .7 + .3 * hash(pair * 1.7), along);
    let half =
      (.08 + .25 * c)
        * (1. - .6 * sat(along))
        * (1. + .2 * exp(-max(0., away) / .05))
        * (.85 + .3 * sin(down * (1.4 + 2.3 * c) + 20. * b));
    let soft = max(.05 + .16 * sat(along), .6 * pixel / width);
    let side = 1. - smoothstep(half - soft, half + soft, abs(x - i - .5 - joined + .16 * bite));
    let loose =
      mix(
        1.,
        smoothstep(.26, .62, thread),
        (.3 + .7 * sat(1.5 * along)) * (1. - smoothstep(.012, .05, pixel)),
      );
    let fade = 1. - sat(along);
    // The threads of a broad stain do not all leave the seam at one point.
    let top = away - 1.1 * width * max(0., .62 - thread) * step(.3, width);
    let cover =
      present
        * side
        * loose
        * smoothstep(-.012 - pixel, .012 + pixel + .12 * step(.3, width), top)
        * fade
        * (1.6 - .6 * fade);
    if (cover > found.x) {
      found = vec3f(cover, c, cover * (1. - sat(1.4 * along)));
    }
  }
  return found;
}

// The way of the water on the cliff in metres along the shore, see cliffVeer.
fn lakeVeer(kind: f32) -> f32 {
  return select(0., (kind - .25) / .07, kind > .03 && kind < .47);
}

// Water wanders on its way. Each layer of stripes does so by itself, so they
// cross and run into one another.
fn seepWander(f: f32, y: f32, layer: f32) -> f32 {
  return
    f
      + 1.05 * (noise(vec2f(f * .45 + layer * 17.3, y * .4 + layer * 3.)) - .5)
      + .26 * (noise(vec2f(f * 1.9 + layer * 7., y * 1.25)) - .5);
}

// How far a bed has grown together with the one below it, as in cliffForm.
fn lakeClosed(bed: f32, s: f32, seed: i32) -> f32 {
  return smoothstep(.36, .5, rockGrain(vec2f(.13 * s, 6000.5 + 3.7 * bed), seed));
}

// The tone of a bed, shared with those it has grown together with.
fn lakeBed(bed: f32, s: f32, shut: f32, seed: i32) -> f32 {
  let i = i32(bed);
  return
    mix(
      rockLattice(i, 5, seed),
      mix(rockLattice(i - 1, 5, seed), rockLattice(i - 2, 5, seed), lakeClosed(bed - 1., s, seed)),
      shut,
    );
}

fn lakeCliffStone(
  p: vec3f,
  kind: vec2f,
  face: vec3f,
  bumpy: vec3f,
  legacy: vec3f,
  fine: f32,
  broad: f32,
  wet: f32,
  pixel: f32,
) -> LakeStone {
  let s = (kind.y - 1.) * 128.;
  // Blocks that broke off the cap, and the sand they lie on.
  let loose = kind.x == 0.;
  // Beds follow the place on the shore, stains the way the water came down.
  let f = s + lakeVeer(kind.x);
  let size = max(.01, g.lakeCliff.w);
  let seed = i32(g.lakeCliff.z);
  let detail = clamp(dot(legacy, vec3f(5.)), .45, 1.7);
  let near = 1. - smoothstep(.006, .05, pixel);
  // Loose sand and flat slabs under the lake.
  if (p.y < -.2 && face.y > select(.45, 2., loose && kind.y != 1.)) {
    let slabs = noise(p.xz * vec2f(.8, 1.1) + 3.);
    let sand =
      mix(vec3f(.17, .13, .075), vec3f(.1, .077, .045), smoothstep(.35, .75, slabs)) * (.75 + .5 * fine);
    let stones = smoothstep(.62, .8, noise(p.xz * 5.3)) * near;
    return LakeStone(mix(sand, vec3f(.06, .05, .037), .6 * stones), normalize(mix(face, bumpy, .25)), .8);
  }
  // Count the beds as rock-profile.wgsl does, so colour changes on the ledges.
  let k = p.y / size + .5 * rockGrain(vec2f(.6 * s, 21.5), seed);
  let bed = floor(k);
  let shut = lakeClosed(bed, s, seed);
  let a = lakeBed(bed, s, shut, seed);
  let tone = mix(a, lakeBed(bed + 1., s, lakeClosed(bed + 1., s, seed), seed), smoothstep(.72, 1., k - bed));
  let group = rockGrain(vec2f(.27 * k, 3.5), seed + 7);
  let patchy = noise(vec2f(s * .16, p.y * .55 + 5.));
  // Cream and tan sandstone, whiter where rain has washed it.
  var base = mix(vec3f(.17, .12, .075), vec3f(.272, .222, .158), smoothstep(.2, .8, .6 * tone + .5 * group));
  base = mix(base, vec3f(.265, .245, .21), .65 * smoothstep(.5, .85, patchy + .25 * (tone - .5)));
  base =
    mix(
      base,
      vec3f(.2, .09, .032),
      .5 * smoothstep(.62, .9, rockGrain(vec2f(.33 * k + 9., s * .05), seed + 9)),
    );
  // The lowest beds hold the most iron. Their color fades upward in tongues.
  let tongue =
    1.15
      + 1.1 * noise(vec2f(s * .31, 7.))
      + .7 * (noise(vec2f(f * 1.9 + p.y * .2, 3.)) - .5)
      + .45 * (noise(vec2f(f * 5.1, p.y * .3)) - .5);
  let sill = smoothstep(tongue + .5, tongue - .55, p.y) * select(1., .3, loose);
  base =
    mix(
      base,
      mix(
        vec3f(.125, .045, .014),
        vec3f(.25, .105, .032),
        sat(tone + .7 * (noise(vec2f(f * 3.3, p.y * .55)) - .5)),
      ),
      .85 * sill,
    );
  let top = select(smoothstep(5.38, 5.72, p.y + .18 * (broad - .5)), .62, loose);
  base = mix(base, mix(vec3f(.075, .07, .06), vec3f(.17, .158, .135), tone), .88 * top);
  // Broad stains drift down the slope, tan and brown between the pale parts.
  let drift =
    noise(vec2f(f * .33 + p.y * .12, p.y * .21 + 11.)) + .45 * (noise(
      vec2f(f * 1.1 + p.y * .3, p.y * .5),
    ) - .5);
  let stain = smoothstep(.42, .78, drift) * (1. - top) * (1. - sill);
  base =
    mix(
      base,
      mix(vec3f(.115, .05, .018), vec3f(.18, .1, .045), tone),
      .8 * stain * mix(.4, 1., g.lakeCliff.x),
    );
  // Every bed is built of thinner ones.
  let lamina = noise(vec2f(s * .9, k * 5.3)) - .5;
  let hair = noise(vec2f(s * 1.7, k * 17.)) - .5;
  let steep = 1. - sat(face.y);
  base *= 1. + steep * near * (.38 * lamina + .2 * hair);
  // Seams between beds are dark in some places and closed in others.
  let open =
    smoothstep(.5, .85, noise(vec2f(s * .8 + bed * 5.1, bed * 2.7 + .5))) * (.3 + .7 * a) * (1. - shut);
  base *= 1. - .45 * steep * near * open * smoothstep(.16, .0, abs(k - bed - .03));
  if (top > 0.) {
    // Upright cracks split the cap.
    let course = floor(k * .43 + .4);
    let wide = .35 + .6 * hash(course * 3.7 + 5.);
    let crack = abs(fract(s / wide + hash(course) * 9. + 1.4 * noise(vec2f(s * .4, course))) - .5) * wide;
    base *=
      1. - .6
        * top
        * near
        * smoothstep(.035, .0, crack - .004)
        * smoothstep(.3, .6, noise(vec2f(s * 2., course * 3.)));
  }
  base *= mix(1., .55 + .45 * detail, .35 + .4 * near);
  // Rain and spray leave thin streaks everywhere on a steep face.
  let streak = noise(vec2f(f * 7., p.y * .45 + 2.)) * .6 + .4 * noise(vec2f(f * 19., p.y * .9));
  base *= 1. - steep * .3 * g.lakeCliff.x * smoothstep(.45, .8, streak);
  var rough = .86;
  var damp = wet;
  if (g.lakeCliff.x > 0. && p.y > -.1 && face.y < .86) {
    let share = g.lakeCliff.x;
    let onSlope = .55 + .45 * steep;
    // Under the cap: manganese and algae, nearly black, and some lime.
    let high = 5.55 + .12 * (rockGrain(vec2f(.5 * s, 2.), seed) - .5);
    let wind = .3 * (noise(vec2f(f * 3., p.y * 2.6)) - .5);
    let w0 = seepWander(f, p.y, 0.);
    let w1 = seepWander(f, p.y, 1.);
    let w2 = seepWander(f, p.y, 2.);
    // Seeps gather in some stretches of the cliff and leave others clean.
    let many =
      share * (.35 + .95 * smoothstep(
        vec3f(.2),
        vec3f(.8),
        vec3f(noise(vec2f(s * .23, .5)), noise(vec2f(s * .23 + 31., 9.6)), noise(vec2f(s * .23 + 67., 17.8))),
      ));
    // Little sun and much water reach the stone right under the cap.
    let under =
      steep
        * smoothstep(high - 1.5 - 1.3 * noise(vec2f(s * .7 + wind, 21.)), high, p.y)
        * smoothstep(high + .35, high, p.y);
    base = mix(base, vec3f(.036, .033, .03) * (.6 + .8 * tone), min(.9, 1.3 * share) * under);
    // Metres below a seam, counted in beds, so that a stain begins on one.
    let seam = vec4f((floor(vec4f(5.62, 5.2, 4.8, 3.4) / size) - k) * size);
    let a0 = seepStripes(w0, seam.x, 0., .62, 5.2, wind, many.x, .3, pixel);
    let a1 = seepStripes(w1, seam.x, 1., .19, 3., 1.7 * wind, .8 * many.x, .6, pixel);
    let a2 = seepStripes(w2, seam.y, 2., .36, 3.6, wind, .42 * many.y, 1.5, pixel);
    // Two more beds let water through, with iron in it.
    let m0 = seepStripes(w1, seam.y, 3., .95, 5., .7 * wind, .85 * many.y, 1.9, pixel);
    let m1 = seepStripes(w0, seam.z, 4., .16, 3., 1.7 * wind, .75 * many.y, 2.2, pixel);
    let l0 = seepStripes(w2, seam.w, 5., .5, 3.6, wind, .95 * many.z, 1.8, pixel);
    let l1 = seepStripes(w0, seam.w, 6., .2, 2.6, 1.7 * wind, .85 * many.z, 1.8, pixel);
    let rust = vec3f(.085, .02, .008);
    let orange = vec3f(.33, .095, .014);
    base = mix(base, vec3f(.36, .345, .31), .62 * a2.x);
    base = mix(base, mix(orange, vec3f(.33, .17, .04), l0.y), .85 * onSlope * l0.x);
    base = mix(base, mix(rust, orange, l1.y), .75 * onSlope * l1.x);
    base = mix(base, mix(rust, orange, smoothstep(.3, .8, m0.y)), .85 * onSlope * m0.x);
    base = mix(base, mix(vec3f(.02, .014, .01), rust, m1.y), .78 * onSlope * m1.x);
    base =
      mix(base, mix(vec3f(.016, .015, .013), vec3f(.07, .035, .014), smoothstep(.45, .9, a0.y)), .88 * a0.x);
    base = mix(base, mix(vec3f(.018, .017, .015), vec3f(.13, .05, .012), a1.y), .8 * a1.x);
    let algae = smoothstep(.72, .95, a0.y + .3 * noise(vec2f(s * 2., p.y * 3.))) * a0.x;
    base = mix(base, vec3f(.06, .095, .028), .5 * algae);
    let seep = max(max(a0.z, a1.z), max(max(m0.z, m1.z), max(l0.z, l1.z)));
    damp = max(damp, .75 * seep * (.5 + .5 * share));
  }
  // The foot stays wet and dark, with a little weed on it.
  let foot = smoothstep(.42, .06, p.y + .16 * (broad - .5)) * step(-.1, p.y + .1);
  base = mix(base, base * vec3f(.42, .4, .36) + vec3f(.004, .009, .002) * fine, .85 * foot);
  damp = max(damp, .7 * foot);
  // Soil, moss and needles wherever the ground is level on top.
  let ground = smoothstep(.55, .82, face.y + .2 * (broad - .5)) * smoothstep(5.9, 6.5, p.y);
  let soil =
    mix(vec3f(.05, .032, .018), vec3f(.045, .085, .018), smoothstep(.35, .62, broad + .3 * (fine - .5)));
  base = mix(base, soil * (.6 + .8 * fine), ground);
  let turf =
    smoothstep(.12, .5, face.y)
      * (1. - ground)
      * smoothstep(.45, .7, noise(vec2f(s * 1.3, k * .8)))
      * smoothstep(.3, 1., p.y);
  base = mix(base, vec3f(.05, .07, .024) * (.5 + fine), .16 * turf);
  base *= 1. - .38 * damp;
  // Silt settles on whatever has lain in the lake for long.
  if (loose) {
    base = mix(base, vec3f(.19, .155, .1), .6 * smoothstep(.05, -.35, p.y));
  }
  rough = mix(rough, select(.42, .62, loose), damp);
  base = .72 * mix(vec3f(dot(base, vec3f(.3, .5, .2))), base, .86);
  let along = normalize(vec3f(face.z, 0., -face.x) + vec3f(.0001, 0., 0.));
  let up = normalize(cross(face, along) + vec3f(0., .0001, 0.));
  let lift =
    noise(vec2f(s * 1.7, k * 17. + .35))
      - noise(vec2f(s * 1.7, k * 17. - .35))
      + .8 * (noise(vec2f(s * .9, k * 5.3 + .2)) - noise(vec2f(s * .9, k * 5.3 - .2)));
  let n = normalize(mix(face, bumpy, select(.32, .8, loose)) - up * (.55 * lift * near * steep * sign(up.y)));
  return LakeStone(base, n, rough);
}

// Maple, birch, spruce, bushes and dead wood, told apart by the last bits
// of the shade. g.grove.z turns the leaves in autumn.
fn lakeTree(p: vec3f, kind: i32, shade: f32, fine: f32, broad: f32) -> vec3f {
  let mark = i32(round(fract(shade * 32.) * 32.));
  let id = mark % 5;
  let tone = f32(mark / 5) * .2;
  let own = hash(floor(p.x * .55) * 7.1 + floor(p.z * .55) * 3.3);
  if (kind == 2) {
    if (id == 1) {
      let bark = smoothstep(.52, .6, noise(vec2f(p.x * 9. + p.z * 7., p.y * 31.)));
      return mix(vec3f(.55, .52, .45), vec3f(.05, .045, .04), bark);
    }
    if (id == 4) {
      return vec3f(.2, .185, .165) * (.7 + .5 * fine);
    }
    return vec3f(.085, .062, .045) * (.7 + .6 * fine);
  }
  var leaf = mix(vec3f(.045, .115, .014), vec3f(.09, .17, .02), own);
  if (id == 1) {
    leaf = mix(vec3f(.085, .17, .022), vec3f(.13, .2, .03), own);
  }
  if (id == 2) {
    leaf = mix(vec3f(.018, .05, .018), vec3f(.028, .068, .02), own);
  }
  if (id == 3) {
    leaf = mix(vec3f(.05, .11, .016), vec3f(.085, .13, .022), broad);
  }
  if (id != 2) {
    let turn = smoothstep(.42, .94, g.grove.z + .42 * mix(own, broad, .4));
    let autumn =
      mix(vec3f(.75, .36, .03), vec3f(.6, .075, .012), select(smoothstep(.4, .7, own), 0., id == 1));
    leaf = mix(leaf, autumn, turn);
  }
  // No two crowns share a green: some are deep, some young and yellow.
  leaf *= mix(vec3f(.5, .56, .72), vec3f(1.5, 1.22, .95), tone);
  return leaf * (.72 + .55 * fine);
}

// Winter on the cliff. Snow heaps on some of the beds, higher here and lower
// there, and thins out up the wall behind it. The cap holds the most. Drifts
// lean on the foot, and the hollow face between them stays bare. Beds that have
// grown together leave no ledge for it.
struct Lying {
  amount: f32,
  normal: vec3f,
}

fn driftTop(s: f32, seed: i32) -> f32 {
  let broad = rockGrain(vec2f(.31 * s, 7000.5), seed);
  return g.ice.z * (.06 + 1.15 * broad * broad + .26 * rockGrain(vec2f(1.3 * s, 7100.5), seed));
}

fn cliffSnow(p: vec3f, kind: vec2f, face: vec3f, blotch: f32, fine: f32, footprint: f32) -> Lying {
  let s = (kind.y - 1.) * 128.;
  let size = max(.01, g.lakeCliff.w);
  let seed = i32(g.lakeCliff.z);
  let k = p.y / size + .5 * rockGrain(vec2f(.6 * s, 21.5), seed);
  let bed = floor(k);
  let up = (k - bed) * size;
  let lies = smoothstep(.5, .78, noise(vec2f(s * .6, bed * 3.7)));
  let heap =
    .15
      * lies
      * (.35 + .9 * noise(vec2f(s * 2.7, bed * 1.9 + 4.)))
      * step(.5, hash(bed * 1.71 + 3.))
      * (1. - lakeClosed(bed, s, seed));
  let ledge = (1. - smoothstep(.3 * heap, heap + .012, up + .03 * (fine - .5))) * smoothstep(.015, .05, heap);
  let cap = smoothstep(5.45, 5.95, p.y);
  let low = 1. - smoothstep(1.1, 2.5, p.y + 1.6 * (noise(vec2f(s * .23, 3.)) - .5));
  // Fallen blocks carry it too.
  let level =
    max(cap, step(kind.x, 0.)) * smoothstep(.35, .75, face.y + .3 * (blotch - .5) + .14 * (fine - .5));
  // A drift is a heap of its own. It ends in a clean line on the stone, and the
  // beds below it no longer show.
  let high = driftTop(s, seed);
  let edge =
    high
      - p.y
      + .035 * (noise(vec2f(s * 5.3, p.y * 3.)) - .5)
      + .014 * (noise(vec2f(s * 23., p.y * 19.)) - .5);
  let soft = max(.007, .7 * footprint);
  let drift = smoothstep(-soft, soft, edge) * smoothstep(0., .05, high);
  let out = normalize(vec3f(face.x, 0., face.z) + vec3f(0., 0., 1e-4));
  let along = vec3f(out.z, 0., -out.x);
  let lean = (driftTop(s + .12, seed) - driftTop(s - .12, seed)) / .24;
  let ripple = vec2f(noise(vec2f(s * 3.1, p.y * 4.3)) - .5, noise(vec2f(s * 3.1 + 40., p.y * 4.3)) - .5);
  // Steepest halfway up, and rounded off where it meets the wall.
  let steep = mix(.35, .85, smoothstep(0., .45, edge));
  let heaped =
    normalize(out * steep + vec3f(0., 1., 0.) - along * (.55 * lean + .3 * ripple.x) + out * .25 * ripple.y);
  let thin = g.ice.z * max(level, ledge * max(cap, .85 * low));
  let flat = normalize(mix(face, normalize(out * .4 + vec3f(0., 1., 0.)), ledge));
  return Lying(unmelted(p) * max(thin, drift), normalize(mix(flat, heaped, drift)));
}

// Snow all around throws the light of the sky back up at the wall.
fn snowFill(n: vec3f) -> vec3f {
  let light =
    dot(skyTint(), vec3f(.2126, .7152, .0722)) * g.ambient.x + .15 * dot(
      lightColor(),
      vec3f(.2126, .7152, .0722),
    );
  return vec3f(1., .96, .91) * g.ice.z * light * (.2 + .13 * sat(.35 - n.y));
}

// Leaves fall one spray at a time as the frost deepens. Spruce keeps its needles.
fn leafDown(shade: f32, at: vec3f) -> bool {
  let mark = i32(round(fract(shade * 32.) * 32.));
  if (mark % 5 == 2) {
    return false;
  }
  return
    hash(floor(at.x * 2.1) * 3.7 + floor(at.y * 2.1) * 11.3 + floor(at.z * 2.1) * 5.9) < smoothstep(
      .15,
      .7,
      g.ice.z,
    );
}

// What the lake looks like from far away, along a ray that meets it.
fn lakeAway(dir: vec3f) -> vec3f {
  let rise = normalize(vec3f(dir.x, .16 + abs(dir.y), dir.z));
  let sky = environment(rise, .3);
  let light =
    dot(skyTint(), vec3f(.2, .5, .3)) * g.ambient.x * .72 + dot(lightColor(), vec3f(.2, .5, .3)) * .05;
  return vec3f(.004, .024, .052) * light + .3 * sky;
}

// The last strip of water below the horizon lies beyond the drawn grid.
fn lakeHorizon(dir: vec3f, sky: vec3f, pixel: vec2f) -> vec3f {
  if (atLake() && g.scene.z == 0.) {
    return lakeBeyond(dir, sky, pixel);
  }
  return sky;
}

fn lakeBeyond(dir: vec3f, sky: vec3f, pixel: vec2f) -> vec3f {
  if (g.eye.y < 0.) {
    // Under water the lake fades into its own blue on every side.
    let light = dot(skyTint(), vec3f(.2, .5, .3)) * g.ambient.x + dot(lightColor(), vec3f(.2, .5, .3)) * .05;
    return mix(sky, vec3f(.006, .05, .085) * light, 1. - smoothstep(.15, .6, dir.y));
  }
  if (dir.y >= .004) {
    return sky;
  }
  // In the same paint, haze and color grade as the last of the drawn water, see
  // atmospheric and dyeLayer.
  let forward = pow(sat(dot(dir, g.sun.xyz)), 5.);
  let haze = skyTint() * .46 + lightColor() * (forward * .092 + .004);
  let density = airDensity(forward);
  let away =
    mix(
      waterPaint(lakeAway(dir)),
      haze,
      1. - exp(-(clamp(g.eye.y / max(.0001, -dir.y), 90., 260.) - 7.) * density * g.air.w),
    );
  return mix(sky, gradeLayer(away, Z_POOL, 0., 1., 0., pixel), 1. - smoothstep(-.0012, .0004, dir.y));
}

// Each triangle of a crown is a spray of small leaves with gaps between them.
fn lakeLeafGap(corner: vec3f, at: vec3f, pixel: f32) -> bool {
  let near = 1. - smoothstep(.012, .05, pixel);
  if (near <= 0.) {
    return false;
  }
  let q = corner.xy * 4.6 + vec2f(floor(at.x * 3.) * .37 + corner.z, floor(at.z * 3.) * .71);
  let rim = min(corner.x, min(corner.y, corner.z));
  return noise(q * 1.7) + .9 * rim < .42 * near;
}

// A cliff in the open takes more of the sun and less of the fill that knows
// no shadow, so the hollow under the cap turns dark and blue.
fn lakeSun(light: f32, l: f32, bounce: f32, up: f32) -> vec3f {
  let w = vec3f(.2126, .7152, .0722);
  let sky = skyTint();
  let shade = dot(lightColor(), w) * mix(vec3f(1.), sky / max(.05, dot(sky, w)), .4);
  return
    lightColor() * (light * l * .2)
      + shade * (.03 + .05 * up + .085 * max(0., -up))
      + bounce * (mix(shade * .2, lightColor() * .16, l) - lightColor() * .38);
}
