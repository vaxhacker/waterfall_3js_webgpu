// Close detail of moss and lichen, drawn once into tiles that repeat without
// a seam: one layer for each kind of shoot or crust. Red is the height, green
// how young or bright the spot is, blue and alpha the slope of the height.
@group(0) @binding(0) var finer: texture_2d<f32>;
@group(0) @binding(1) var even: sampler;

const TAU = 6.2831853;

struct Corner {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) layer: u32,
}

@vertex
fn tileVS(@builtin(vertex_index) id: u32, @builtin(instance_index) layer: u32) -> Corner {
  let p = vec2f(f32((id << 1u) & 2u), f32(id & 2u));
  return Corner(vec4f(p * 2. - 1., 0., 1.), vec2f(p.x, 1. - p.y), layer);
}

// Four chances for one cell of a lattice that repeats after n cells.
fn dice(cell: vec2i, n: vec2i, salt: f32) -> vec4f {
  let c = vec2u((cell % n + n) % n);
  var v = vec4u(c, u32(salt), c.x ^ (c.y << 8u)) * 1664525u + 1013904223u;
  v += v.yzxy * v.wxyz;
  v ^= v >> vec4u(16u);
  v += v.yzxy * v.wxyz;
  return vec4f(v >> vec4u(8u)) / 16777216.;
}

// The number of a shoot that repeats after n of them, for the dice of its leaves.
// A shoot on the edge of the tile has its leaves on both sides.
fn again(shoot: i32, n: i32) -> i32 {
  return (shoot % n + n) % n;
}

fn soft(uv: vec2f, n: i32, salt: f32) -> f32 {
  let q = uv * f32(n);
  let c = vec2i(floor(q));
  let f = fract(q);
  let w = f * f * (3. - 2. * f);
  let m = vec2i(n);
  return
    mix(
      mix(dice(c, m, salt).x, dice(c + vec2i(1, 0), m, salt).x, w.x),
      mix(dice(c + vec2i(0, 1), m, salt).x, dice(c + vec2i(1, 1), m, salt).x, w.x),
      w.y,
    );
}

fn rounded(d: f32) -> f32 {
  return sqrt(max(0., 1. - d * d));
}

// Short needles that stand close, seen from above. Two sets out of step with
// each other, since one alone would stand in rows like a woven cloth.
fn cushionTile(uv: vec2f) -> vec2f {
  var best = vec2f(0.);
  for (var layer = 0; layer < 2; layer++) {
    let m = 37 + 6 * layer;
    let n = vec2i(m);
    let q = uv * f32(m);
    let home = vec2i(floor(q));
    for (var j = -1; j <= 1; j++) {
      for (var i = -1; i <= 1; i++) {
        let cell = home + vec2i(i, j);
        let r = dice(cell, n, 3. + 9. * f32(layer));
        let own = dice(cell, n, 57. + 9. * f32(layer)).xy;
        let d = q - vec2f(cell) - .5 - .92 * (r.xy - .5);
        let far = length(d);
        let a = atan2(d.y, d.x) + TAU * r.z;
        // Needle tips splay from a shaded stem. The second, finer whorl
        // grows more upright and catches the light along its narrow ridge.
        let t = fract(a / TAU * f32(6 + layer));
        let reach = (.51 + .22 * r.w) * (.8 + .36 * own.x);
        let u = far / reach;
        // Width is measured as a fraction of the angle between needles.
        // Tapering it to zero leaves a visible slot between adjacent tips.
        let width = .54 * (1. - u * u);
        let edge = abs(t - .5);
        if (edge >= width) {
          continue;
        }
        let rib = 1. - edge / width;
        let h = (.31 + .67 * r.w) * (1. - .56 * u * u) * (.8 + .2 * rib);
        if (h > best.x) {
          best = vec2f(h, sat1(.11 + .31 * own.y + .33 * u + .28 * rib));
        }
      }
    }
  }
  return vec2f(.12 + .88 * best.x, best.y);
}

// One flat frond: a stem with side branches that lean forward, each as long
// as it likes. The gaps between them are open, so that a frond still shows
// from afar.
fn frond(d: vec2f, len: f32, bend: f32, r: vec4f) -> vec2f {
  let s = d.x / len;
  if (s < -.02 || s > 1.) {
    return vec2f(0.);
  }
  let y = d.y - bend * s * s * len;
  let side = abs(y);
  let left = y < 0.;
  let wide = .27 * len * pow(max(0., sin(3.1416 * pow(sat1(s * .95 + .03), .55))), .9);
  let wave = (d.x - .8 * side) / len * 9. + select(0., .5, left) + r.w;
  let own = dice(vec2i(i32(floor(wave)), i32(r.x * 997.) + select(0, 499, left)), vec2i(1499), 41.).x;
  let reach = wide * (.62 + .42 * own);
  if (side > max(reach, .034 * len)) {
    return vec2f(0.);
  }
  let e = side / max(reach, 1e-4);
  let barb = rounded(min(1., abs(fract(wave) - .5) * 2. / (.66 - .4 * min(1., e * e)))) * step(e, 1.);
  let leaf = .5 + .5 * sin(side / len * 110. + r.w * 9.);
  let stem = rounded(min(1., side / (.034 * len)));
  let h = max(barb * (.8 - .34 * e * e) * (.86 + .14 * leaf), .9 * stem) * (1. - .3 * s * s);
  return
    vec2f(h, sat1(.12 + .42 * s + .42 * min(1., e) * barb + .12 * barb + .3 * (r.z - .5)) * step(.02, h));
}

fn featherTile(uv: vec2f) -> vec2f {
  var best = vec2f(0.);
  for (var layer = 0; layer < 4; layer++) {
    let m = 8 + layer;
    let n = vec2i(m);
    let q = uv * f32(m) + .37 * f32(layer);
    let home = vec2i(floor(q));
    for (var j = -2; j <= 2; j++) {
      for (var i = -2; i <= 2; i++) {
        let cell = home + vec2i(i, j);
        let r = dice(cell, n, 11. + f32(layer) * 5.);
        // Fronds creep the same way, with some straying.
        let a = .45 + 2. * (r.x - .5) + .7 * sin(TAU * uv.y);
        let t = vec2f(cos(a), sin(a));
        let d = q - vec2f(cell) - r.yz;
        let one = frond(vec2f(dot(d, t), dot(d, vec2f(-t.y, t.x))), 1.3 + .6 * r.w, .5 * (r.y - .5), r);
        let level = .17 * f32(layer) + .2 * r.w;
        let h = one.x * .4 + level * step(.02, one.x);
        if (h > best.x) {
          best = vec2f(h, one.y * (.3 + 1.15 * level));
        }
      }
    }
  }
  let under = .09 + .12 * soft(uv, 60, 5.);
  return select(vec2f(sat1(best.x), best.y), vec2f(under, .04), under > best.x);
}

// Round heads: a tight bud inside a ring of short hanging branches, each
// clad in small leaves. Longer branches fill the space below.
fn peatTile(uv: vec2f) -> vec2f {
  var best = vec2f(.0);
  for (var layer = 0; layer < 2; layer++) {
    let m = 10 + layer;
    let n = vec2i(m);
    let q = uv * f32(m) + .5 * f32(layer);
    let home = vec2i(floor(q));
    for (var j = -1; j <= 1; j++) {
      for (var i = -1; i <= 1; i++) {
        let cell = home + vec2i(i, j);
        let r = dice(cell, n, 23. + f32(layer));
        let d = q - vec2f(cell) - .5 - .8 * (r.xy - .5);
        let size = .52 + .16 * r.z;
        let e = length(d) / size;
        if (e > 1.15) {
          continue;
        }
        let level = .16 * f32(1 - layer) + .2 * r.w;
        let turn = atan2(d.y, d.x) / TAU + r.w;
        for (var ring = 0; ring < 3; ring++) {
          // Five groups of branches. The outer rings have pairs of longer
          // branches. Wrap their seeds across the seam in atan2.
          let arms = array(10., 10., 5.)[ring];
          let wave = (turn + .05 * (r.x - .5) * e * TAU) * arms + .37 * f32(ring);
          let branch = again(i32(floor(wave)), i32(arms));
          let own = dice(vec2i(branch, again(cell.x, m) * 13 + again(cell.y, m) * 5 + ring), vec2i(997), 31.);
          let reach = array(1.12, .86, .52)[ring] * (.82 + .3 * own.x);
          let u = e / reach;
          if (u > 1.) {
            continue;
          }
          let off = (fract(wave) - .5 + .34 * (own.y - .5) + .22 * (own.z - .5) * u * u) * TAU / arms * e;
          let half = (.073 + .052 * u * (1. - u) * 4.) * (1. - .8 * u * u * u);
          let side = abs(off) / half;
          if (side > 1.) {
            continue;
          }
          // Repeat along the branch, delaying each edge relative to the
          // centre. This bends the rows of scales around the branch.
          let scale = fract(u * 8. + own.w - side * .56);
          let leaf = rounded(abs(scale * 2. - 1.));
          let arch = 1. - pow(abs(u - .35) / .72, 2.);
          let h =
            (array(.34, .52, .66)[ring] + .22 * arch - .26 * f32(2 - ring) * u * u)
              * (.74 + .26 * rounded(side))
              * (.86 + .14 * leaf) + level * .7;
          if (h > best.x) {
            best =
              vec2f(
                h,
                sat1(.3 + .26 * f32(ring) - .34 * u + .2 * leaf + .4 * (r.y - .5) + .2 * (own.x - .5)),
              );
          }
        }
        let bud = .8 + level * .7 - 2.7 * e * e + .065 * sin(e * 70. + turn * TAU * 5.);
        if (e < .3 && bud > best.x) {
          best = vec2f(bud, sat1(.86 + .3 * (r.y - .5)));
        }
      }
    }
  }
  let under = .22 * soft(uv, 46, 5.) * soft(uv, 17, 9.);
  return select(vec2f(sat1(best.x), best.y), vec2f(under, .05), under > best.x);
}

// Strands that hang side by side, set with small pointed leaves.
fn curtainTile(uv: vec2f) -> vec2f {
  var best = vec2f(.0);
  for (var layer = 0; layer < 4; layer++) {
    let n = 9 + 4 * layer;
    let sway = 1.5 * (soft(uv, 3, 41. + f32(layer)) - .5) + .5 * (soft(uv, 9, 44. + f32(layer)) - .5);
    let x = uv.x * f32(n) + sway * (1. + .25 * f32(layer));
    let home = i32(floor(x));
    for (var i = -1; i <= 1; i++) {
      let strand = home + i;
      let r = dice(vec2i(strand, layer), vec2i(n, 7), 47.);
      let d = (x - f32(strand) - .5 - .7 * (r.x - .5)) / f32(n);
      let leaves = 34. + 8. * f32(layer);
      let level = .13 * f32(3 - layer) + .16 * r.z;
      let cord = rounded(min(1., abs(d) / .0042));
      if (cord > 0. && cord * .34 + level > best.x) {
        best = vec2f(cord * .34 + level, .12);
      }
      // A leaf starts at the strand and points down and out. Three rows reach any spot.
      for (var k = 0; k < 3; k++) {
        let y = uv.y * leaves + r.y;
        let row = floor(y) - f32(k);
        let u = (y - row) / 2.7;
        let own = dice(vec2i(again(strand, n), i32(row)), vec2i(997, i32(leaves)), 53.);
        let left = select(-1., 1., (i32(row) & 1) == 0);
        let mid = left * (.004 + .0165 * u * (1. - .35 * u) * (.7 + .6 * own.x));
        let half = .0072 * pow(sat1(u * 1.3), .45) * pow(sat1(1.02 - u), .8);
        let side = abs(d - mid) / max(1e-4, half);
        if (side > 1. || u > 1.) {
          continue;
        }
        let fold = .8 + .2 * smoothstep(0., .3, side);
        let h = (.42 - .12 * u) * (.72 + .28 * rounded(side)) * fold + level + .1 * own.y;
        if (h > best.x) {
          best = vec2f(h, sat1(.2 + .62 * u + .3 * (own.z - .5) + .25 * (r.w - .5)));
        }
      }
    }
  }
  return vec2f(sat1(best.x), best.y);
}

// Stars of stiff pointed leaves in two turns.
fn starTile(uv: vec2f) -> vec2f {
  var best = vec2f(.03, 0.);
  for (var layer = 0; layer < 2; layer++) {
    let m = 11 - 2 * layer;
    let n = vec2i(m);
    let q = uv * f32(m) + .43 * f32(layer);
    let home = vec2i(floor(q));
    for (var j = -1; j <= 1; j++) {
      for (var i = -1; i <= 1; i++) {
        let cell = home + vec2i(i, j);
        let r = dice(cell, n, 61. + f32(layer));
        let d = q - vec2f(cell) - .5 - .8 * (r.xy - .5);
        let size = .62 + .3 * r.z;
        let e = length(d) / size;
        if (e > 1.) {
          continue;
        }
        let points = 8. + floor(3. * r.w);
        let a = atan2(d.y, d.x) / TAU + r.x;
        for (var turn = 0; turn < 2; turn++) {
          // Offset the longer, lower whorl by half a blade. Its tips appear
          // through the gaps in the younger leaves above it.
          let wave = a * points + .5 * f32(turn);
          // Wrap the leaf number around the stem so atan2 has no seam.
          let blade = again(i32(floor(wave)), i32(points));
          let own = dice(vec2i(blade, again(cell.x, m) * 13 + again(cell.y, m) * 5 + turn), vec2i(997), 67.);
          let reach = select(.62, .86, turn == 1) + .14 * own.x;
          let u = e / reach;
          let bend = (own.y - .5) * .28 * u * u;
          let off = (fract(wave) - .5 + bend) * TAU / points * e;
          let half = .154 * (.18 + .82 * sqrt(u)) * (1. - u);
          if (half <= abs(off)) {
            continue;
          }
          // Pale midrib, folded sides and a tapered end above the older whorl.
          let side = off / half;
          let rib = 1. - smoothstep(.04, .27, abs(side));
          let rise = select(.84 - .27 * u * u, .64 - .39 * u * u, turn == 1);
          let h =
            (rise + .04 * rib - .085 * abs(side) + .035 * side) * (.8 + .2 * r.z) * (1. - .22 * f32(layer));
          let green = .2 + .35 * u + .27 * rib + .13 * side + .22 * own.z + .13 * f32(1 - turn);
          if (h > best.x) {
            best = vec2f(h, sat1(green));
          }
        }
      }
    }
  }
  return best;
}

struct Plate {
  edge: f32,
  id: vec4f,
  far: f32,
}

fn plates(uv: vec2f, n: i32, salt: f32, loose: f32) -> Plate {
  let q = uv * f32(n);
  let home = vec2i(floor(q));
  var near = 9.;
  var id = vec4f(0.);
  var to = vec2f(0.);
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let r = dice(home + vec2i(i, j), vec2i(n), salt);
      let d = vec2f(home) + vec2f(f32(i), f32(j)) + .5 + loose * (r.xy - .5) - q;
      let l = dot(d, d);
      if (l < near) {
        near = l;
        id = r;
        to = d;
      }
    }
  }
  var edge = 9.;
  for (var j = -2; j <= 2; j++) {
    for (var i = -2; i <= 2; i++) {
      let r = dice(home + vec2i(i, j), vec2i(n), salt);
      let d = vec2f(home) + vec2f(f32(i), f32(j)) + .5 + loose * (r.xy - .5) - q;
      let away = d - to;
      if (dot(away, away) > 1e-5) {
        edge = min(edge, dot(.5 * (to + d), normalize(away)));
      }
    }
  }
  return Plate(edge, id, sqrt(near));
}

// Cracked crust: small raised plates on black, with black fruit between them.
fn mapTile(uv: vec2f) -> vec2f {
  let shift = .02 * vec2f(soft(uv, 40, 71.) - .5, soft(uv, 40, 73.) - .5);
  let p = plates(uv + shift, 44, 79., .86);
  let grown = smoothstep(.02, .13, p.edge);
  let fruit = step(.8, p.id.z);
  let grain = soft(uv, 170, 83.);
  let h = grown * (.55 + .3 * p.id.w + .15 * grain) * mix(1., .6, fruit);
  return vec2f(.1 + .9 * h, mix(grown * (.62 + .38 * p.id.x * grain), .0, fruit));
}

// The skin of leafy lichens: wrinkles, pale specks and pinholes.
fn leafTile(uv: vec2f) -> vec2f {
  let fold = abs(soft(uv + .03 * soft(uv, 9, 91.), 17, 89.) - .5) + .5 * abs(soft(uv, 37, 93.) - .5);
  let p = plates(uv, 58, 97., .9);
  let speck = smoothstep(.36, .12, p.far) * step(.52, p.id.z);
  let grain = soft(uv, 150, 99.);
  return
    vec2f(
      sat1(.32 + .5 * fold + .4 * speck + .14 * (grain - .5)),
      sat1(.35 + .55 * speck + .5 * (grain - .5) + .4 * (p.id.x - .5)),
    );
}

// Small overlapping lobes with open discs, as on orange wall lichens.
fn sunburstTile(uv: vec2f) -> vec2f {
  let p = plates(uv, 25, 101., .8);
  let crowd = soft(uv, 5, 103.);
  let disc = step(.74 - .34 * crowd, p.id.z);
  let size = .3 + .12 * p.id.w;
  let e = p.far / size;
  let bowl = smoothstep(1.12, .98, e) * (.62 + .38 * smoothstep(.62, .9, e));
  let small = plates(uv + .02 * vec2f(soft(uv, 21, 107.), soft(uv, 21, 109.)), 52, 113., .9);
  let lobe = smoothstep(0., .3, small.edge) * (.35 + .3 * small.id.w);
  let on = disc * step(e, 1.12);
  return
    vec2f(mix(.08 + lobe, .42 + .55 * bowl, on), mix(.35 + .4 * small.id.x, select(.95, .12, e < .8), on));
}

// Fine forked threads that hang, with short hairs at right angles.
fn beardTile(uv: vec2f) -> vec2f {
  var best = vec2f(0.);
  for (var layer = 0; layer < 4; layer++) {
    let n = 8 + 5 * layer;
    let sway =
      2.2 * (soft(uv, 3, 141. + f32(layer)) - .5)
        + 1.1 * (soft(uv, 8, 144. + f32(layer)) - .5)
        + .35 * (soft(uv, 23, 148. + f32(layer)) - .5);
    let x = uv.x * f32(n) + sway * (1. + .4 * f32(layer));
    let home = i32(floor(x));
    for (var i = -1; i <= 1; i++) {
      let strand = home + i;
      let r = dice(vec2i(strand, layer), vec2i(n, 7), 151.);
      let d = (x - f32(strand) - .5 - .8 * (r.x - .5)) / f32(n);
      let level = .14 * f32(3 - layer) + .18 * r.z;
      let thick = .0046 - .0007 * f32(layer);
      let cord = rounded(min(1., abs(d) / thick));
      if (cord > 0. && cord * .4 + level > best.x) {
        best = vec2f(cord * .4 + level, .35 + .5 * cord);
      }
      // Hairs leave the thread on both sides, each at its own height.
      let rows = 54.;
      let y = uv.y * rows + r.y + .25 * sign(d);
      let own = dice(vec2i(again(strand, n) * 2 + i32(d > 0.), i32(floor(y))), vec2i(997, 54), 157.);
      let reach = .008 + .03 * own.x * own.x;
      let off = (fract(y) - .5 + .5 * (own.y - .5) - abs(d) * 22. * (own.z - .3)) / rows;
      let hair = rounded(min(1., abs(off) / .0016)) * step(abs(d), reach);
      if (hair > 0. && hair * .22 + level * .9 > best.x) {
        best = vec2f(hair * .22 + level * .9, .2 + .5 * hair);
      }
    }
  }
  return vec2f(sat1(best.x), best.y);
}

fn sat1(x: f32) -> f32 {
  return clamp(x, 0., 1.);
}

fn draw(layer: u32, uv: vec2f) -> vec2f {
  switch layer {
    case 0u: {
      return cushionTile(uv);
    }
    case 1u: {
      return featherTile(uv);
    }
    case 2u: {
      return peatTile(uv);
    }
    case 3u: {
      return curtainTile(uv);
    }
    case 4u: {
      return starTile(uv);
    }
    case 5u: {
      return mapTile(uv);
    }
    case 6u: {
      return leafTile(uv);
    }
    case 7u: {
      return sunburstTile(uv);
    }
    default: {
      return beardTile(uv);
    }
  }
}

// Height and brightness alone, in floats, for the slopes to be taken from.
@fragment
fn tileFS(v: Corner) -> @location(0) vec4f {
  // Four points inside the texel keep the thin leaves from breaking up.
  let e = dpdx(v.uv.x);
  var sum = vec2f(0.);
  for (var i = 0u; i < 4u; i++) {
    sum += draw(v.layer, v.uv + e * .5 * (vec2f(f32(i & 1u), f32(i >> 1u)) - .5));
  }
  return vec4f(sum * .25, 0., 1.);
}

@fragment
fn slopeFS(v: Corner) -> @location(0) vec4f {
  let side = i32(textureDimensions(finer).x);
  let at = vec2i(v.pos.xy);
  let here = textureLoad(finer, at, 0).rg;
  let right =
    textureLoad(finer, vec2i((at.x + 1) % side, at.y), 0).r - textureLoad(
      finer,
      vec2i((at.x + side - 1) % side, at.y),
      0,
    ).r;
  let down =
    textureLoad(finer, vec2i(at.x, (at.y + 1) % side), 0).r - textureLoad(
      finer,
      vec2i(at.x, (at.y + side - 1) % side),
      0,
    ).r;
  // Slopes in height per 32nd of the tile, gently squashed into a byte.
  // Keep this packing paired with shootSlope in moss.wgsl. A flat texel
  // has both slope channels at the midpoint, even beside a tile seam.
  let slope = vec2f(right, down) * .5 * f32(side) / 32.;
  return vec4f(here, .5 + .5 * slope / (1. + length(slope)));
}

@fragment
fn halveFS(v: Corner) -> @location(0) vec4f {
  return textureSampleLevel(finer, even, v.uv, 0.);
}
