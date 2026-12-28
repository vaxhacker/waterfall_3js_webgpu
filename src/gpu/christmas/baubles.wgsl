// Glass balls and small ornaments. Each hangs from a place on a twig, upright by
// its weight, and is drawn in measures of its own: 1 is its size in meters.
struct XmasHung {
  @location(0) at: vec4f, // where it hangs, size
  @location(1) paint: vec4f, // color, tree
  @location(2) accent: vec4f, // second color, finish: see xmasGlassFS and xmasFigureFS
  @location(3) more: vec4f, // kind, its own number, bearing of its front, meters from the hook to its origin
  @location(4) form: vec4f, // columns of the mesh, sky that reaches it, pattern or rods, unused
  @builtin(vertex_index) index: u32,
}

struct XmasHungOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) q: vec3f, // place in its own measures: x right, y up, z to its front
  @location(4) uv: vec2f, // around and along, 0 to 1
  @location(5) @interpolate(flat) paint: vec4f,
  @location(6) @interpolate(flat) accent: vec4f,
  @location(7) @interpolate(flat) more: vec4f,
  @location(8) @interpolate(flat) form: vec4f,
}

/** Its own axes in those of the tree, turned and swinging a little in the wind. */
fn xmasTurned(q: vec3f, v: XmasHung, live: f32) -> vec3f {
  let t = xmas.more.w;
  let phase = 6.283 * v.more.y;
  let wind = xmas.more.y * live;
  let a = v.more.z + wind * .25 * sin(.41 * t + phase);
  let d = vec3f(sin(a), 0., -cos(a)) * q.x + vec3f(0., q.y, 0.) + vec3f(cos(a), 0., sin(a)) * q.z;
  let tilt =
    wind * .1 * vec2f(sin(1.9 * t + 1.7 * phase) + .4 * sin(2.7 * t + phase), sin(1.6 * t + 2.3 * phase));
  return d + vec3f(-tilt.x * d.y, tilt.x * d.x + tilt.y * d.z, -tilt.y * d.y);
}

/** Share of fresh snow on a face that looks up this much. A dusting leaves ornaments bare. */
fn xmasCap(up: f32) -> f32 {
  let load = smoothstep(.3, .95, xmas.more.x);
  let edge = mix(1.05, .42, load);
  return smoothstep(edge - .04, edge + .14, up) * step(.001, load);
}

fn xmasHungAt(v: XmasHung, q: vec3f, n: vec3f, live: f32) -> array<vec3f, 2> {
  let face = xmasTurned(n, v, live);
  let heap = v.at.w * .2 * xmasCap(face.y) * smoothstep(.3, 1., xmas.more.x);
  return
    array<vec3f, 2>(xmasTurned(q * v.at.w - vec3f(0., v.more.w, 0.), v, live) + vec3f(0., heap, 0.), face);
}

fn xmasHungOut(v: XmasHung, q: vec3f, n: vec3f, uv: vec2f) -> XmasHungOut {
  let id = u32(v.paint.w);
  let d = xmasHungAt(v, q, n, 1.);
  // All of it moves with its hook, so that it keeps its shape.
  let p = warp(xmasWorld(v.at.xyz, id) + d[0]);
  return XmasHungOut(clip(p), p, v.at.xyz + d[0], d[1], q, uv, v.paint, v.accent, v.more, v.form);
}

fn xmasHungSun(v: XmasHung, q: vec3f, n: vec3f) -> vec4f {
  return xmasSunPlace(v.at.xyz + xmasHungAt(v, q, n, 0.)[0], u32(v.paint.w));
}

/** The light of all lamps together, and of one of them. */
fn xmasLampsMean() -> vec3f {
  return xmasOwn(XMAS_LIGHTS, 1u).rgb * xmasOwn(XMAS_LIGHTS, 0u).x * xmasOwn(XMAS_BAUBLES, 0u).y;
}

fn xmasLampSeen(own: f32) -> vec3f {
  return
    xmasOwn(XMAS_LIGHTS, 2u + u32(4.99 * fract(own * 41.))).rgb
      * xmasLampShow(floor(own * 900.))
      * xmasOwn(XMAS_LIGHTS, 0u).x;
}

/** What a mirror on the tree sees in a direction: the scene, the dark boughs on
 * the side of the trunk, and the lamps on them. The lamps stand in fixed places
 * around each ornament. `blur` is the width in radians of all that one pixel sees. */
fn xmasAround(dir: vec3f, local: vec3f, seed: f32, rough: f32, blur: f32, open: f32) -> vec3f {
  let wide = sqrt(blur * blur + rough * rough * .8);
  let level = log2(max(1., blur * f32(textureDimensions(radianceMap).y) / PI)) / 7.;
  // A little soft at the least: the ball draws half the sky together, and thin clouds would look like scratches.
  let sky =
    environment(dir, max(.46, max(1.8 * rough, level))) * mix(
      1.6,
      .4,
      smoothstep(.1 + wide, -.25 - wide, dir.y),
    );
  let out = normalize(vec3f(local.x, .3 * length(local.xz) + .001, local.z));
  // The tips of the boughs stand out against the sky.
  let at = dir * 9. + 61. * seed;
  let tips = .7 * (noise(at.xy) + noise(at.zy) - 1.);
  let soft = 1. / (1. + 170. * blur * blur + 130. * pow(rough, 3.));
  let depth = dot(dir, out) - .7 * (1. - open) + .6 * tips * soft;
  let boughs =
    max(smoothstep(.1 + wide, -.1 - wide, depth), .85 * smoothstep(.6, .86, dir.y + .5 * tips * soft));
  let snow = xmas.more.x * mix(.4, smoothstep(.35, .7, noise(at.zx * 1.3 + at.y)), soft);
  let relief = .35 + 3.2 * (tips + .5) * (tips + .5) * soft + .8 * (1. - soft);
  let green =
    (mix(vec3f(.02, .07, .028), XMAS_SNOW * .45, snow) * skyTint() * .5 * open + mix(
      vec3f(.17, .21, .09),
      XMAS_SNOW * .5,
      snow,
    ) * xmasLampsMean()) * relief;
  var seen = mix(sky, green, boughs);

  // One lamp in each cell of a net of directions, in rows like the string that carries them.
  let turn = atan2(dir.z, dir.x) / 6.28318 + .5;
  let rise = (asin(clamp(dir.y, -1., 1.)) + .16 * sin(12.5664 * turn + 6. * seed)) / PI * 8. + 4.;
  let row = floor(rise);
  let ring = max(.25, cos((row - 3.5) * PI / 8.));
  let many = ceil(14. * ring);
  let along = turn * many;
  let cell = floor(along);
  let own = hash(cell + 31. * row + 97. * seed);
  let off =
    (vec2f(along - cell, rise - row) - .5 - .4 * (vec2f(own, hash(own * 713. + 3.)) - .5)) * vec2f(
      6.28318 * ring / many,
      PI / 8.,
    );
  // Some are close by, most are farther off.
  let close = pow(fract(own * 7.3), 3.);
  let small = .016 + .03 * close;
  let spread = sqrt(small * small + wide * wide * .5);
  let inside = smoothstep(.5, .3, max(abs(along - cell - .5), abs(rise - row - .5)));
  let point =
    (.35 + close) * exp(-dot(off, off) / (spread * spread)) * small * small / (spread * spread) * inside;
  let lit = step(fract(own * 29.7), xmasOwn(XMAS_BAUBLES, 0u).x);
  seen += xmasLampSeen(own) * lit * boughs * 20. * mix(point, .004, smoothstep(.08, .22, spread));
  // The nearest lamp hangs above and a little to one side, and lights the glass around its picture.
  let side = select(-1., 1., fract(seed * 17.) > .5);
  let near =
    normalize(out * 1.1 + vec3f(-out.z, 0., out.x) * side * (.4 + .4 * fract(seed * 5.)) + vec3f(0., .8, 0.));
  let gap = acos(clamp(dot(dir, near), -1., 1.));
  let size = .0025 + wide * wide * .5;
  return
    seen + xmasLampSeen(seed)
      * xmasOwn(XMAS_BAUBLES, 0u).y
      * (18. * pow(.0025 / size, .55) * exp(-gap * gap / size) + .26 * exp(-gap * gap * 3.) + .03);
}

/** How far the skin turns within a pixel, in radians: that wide a piece of the world is in it. */
fn xmasBend(n: vec3f) -> f32 {
  return min(.7, max(length(dpdx(n)), length(dpdy(n))) * g.sampling.x);
}

/** Glass, metal and lacquer. */
struct XmasGlaze {
  paint: vec3f,
  n: vec3f,
  rough: f32,
  metal: f32, // silvered from behind: reflections take the color
  coat: f32, // clear and hard on the outside: white reflections, strongest at the rim
  dull: f32, // share of the color that shows in any light
  spark: f32, // glitter
}

fn xmasGlazed(z: XmasGlaze, v: XmasHungOut, bend: f32, open: f32, extra: vec3f) -> ZonePixel {
  let view = xmasView(v.p);
  let n = normalize(z.n + view * max(0., .03 - dot(z.n, view)));
  let nv = sat(dot(n, view));
  let rough = pow(pow(z.rough, 4.) + .35 * bend * bend, .25);
  let rim = z.coat * (.04 + .96 * pow(1. - nv, 5.)) * (1. - .7 * z.rough);
  let tint = z.paint * z.metal * (1. - rim) + rim;
  let snow = xmasCap(normalize(v.n).y + .22 * (noise(v.local.xz * 140.) - .5));
  var shine = xmasAround(reflect(-view, n), v.local, v.more.y, z.rough, 2. * bend, open) * tint;
  shine +=
    lightColor()
      * shadow(v.p + n * .03)
      * min(ggx(n, view, max(.08, rough), .04), 8.)
      * (tint + .25 * z.coat);
  // A ball of a few pixels has no picture in it any more, but still its color.
  let dull = min(1., z.dull * (1. + .9 * smoothstep(.07, .28, bend)));
  var m = xmasPlain(mix(z.paint * dull, XMAS_SNOW, snow), normalize(mix(n, vec3f(0., 1., 0.), .35 * snow)));
  m.rough = mix(z.rough, 1., snow);
  m.coat = 0.;
  // The side of the tree and the belly lie in the shade.
  m.open =
    open * mix(
      .25,
      1.,
      smoothstep(-.7, .8, dot(n, normalize(vec3f(v.local.x, .7 * length(v.local.xz) + .001, v.local.z)))),
    );
  m.glow = (shine + extra + z.paint * z.spark) * (1. - snow);
  return xmasPixel(m, v.p, v.local, u32(v.paint.w), 41., v.pos);
}

/** Coverage of a painted band around d=0, with its edges as soft as a pixel. */
fn xmasBand(d: f32, half: f32, pixel: f32) -> f32 {
  return sat((half - abs(d)) / pixel + .5) * min(1., 2. * half / pixel);
}

/** Flakes of glitter in a skin at q, each tilted its own way. They grow with the
 * distance, so that none is finer than a pixel, and then calm down to a sheen. */
fn xmasGlitter(q: vec3f, n: vec3f, view: vec3f, pixel: f32, seed: f32) -> f32 {
  let level = clamp(log2(.6 / pixel), 2., 6.6);
  let near = normalize(view + vec3f(.3 * sin(9. * seed), .8, .3 * cos(9. * seed)));
  var sum = 0.;
  for (var k = 0u; k < 2u; k++) {
    let cell = floor(q * exp2(floor(level) + f32(k)));
    let id = dot(cell, vec3f(1., 57., 113.)) + 31. * seed;
    let tilt = vec3f(hash(id), hash(id + 17.3), hash(id + 41.9)) - .5;
    let face = sat(dot(normalize(n + 1.1 * tilt), near));
    sum +=
      (.35 + .9 * hash(id + 5.1) + 6. * pow(face, 48.)) * select(1. - fract(level), fract(level), k == 1u);
  }
  return mix(1.05, sum, smoothstep(2.6, 4.6, level));
}

/** Skin of a glass body: 0 ball, 1 drop, 2 onion with a spire below, 3 ball with
 * a pressed star in front. a goes around, b from pole to pole. */
fn xmasGlassSkin(kind: u32, a: f32, b: f32) -> vec3f {
  let ring = vec3f(sin(a), 0., cos(a)) * sin(b);
  if (kind == 1u) {
    return ring * 1.13 * pow(max(0., sin(.5 * b)), .8) + vec3f(0., .12 + 1.22 * cos(b), 0.);
  }
  if (kind == 2u) {
    let low = sat((b / PI - .58) / .42);
    return ring * (1. - .62 * smoothstep(0., .75, low)) + vec3f(0., .86 * cos(b) - .78 * low * low, 0.);
  }
  if (kind == 3u) {
    let far = sin(b);
    var z = cos(b);
    if (b < .72) {
      let t = far / sin(.72);
      z = cos(.72) - (1. - t) * (.42 + .13 * cos(8. * a) * sin(PI * t));
    }
    return vec3f(ring.x, ring.z, z);
  }
  return ring + vec3f(0., cos(b), 0.);
}

fn xmasGlassPoint(v: XmasHung) -> array<vec3f, 3> {
  let fine = u32(v.form.x);
  let kind = u32(v.more.x);
  let uv = vec2f(f32(v.index % (fine + 1u)), 2. * f32(v.index / (fine + 1u))) / v.form.x;
  let a = 6.28318 * uv.x;
  let b = PI * uv.y;
  let c = clamp(b, .03, PI - .03);
  let n =
    normalize(
      cross(
        xmasGlassSkin(kind, a, c + .02) - xmasGlassSkin(kind, a, c - .02),
        xmasGlassSkin(kind, a + .02, c) - xmasGlassSkin(kind, a - .02, c),
      ),
    );
  return array<vec3f, 3>(xmasGlassSkin(kind, a, b), select(n, -n, kind == 3u), vec3f(uv, 0.));
}

@vertex
fn xmasGlassVS(v: XmasHung) -> XmasHungOut {
  let s = xmasGlassPoint(v);
  return xmasHungOut(v, s[0], s[1], s[2].xy);
}

@vertex
fn xmasGlassSun(v: XmasHung) -> @builtin(position) vec4f {
  let s = xmasGlassPoint(v);
  return xmasHungSun(v, s[0], s[1]);
}

/** Finish: 0 is mirror glass, 1 satin, 2 glitter all over. */
@fragment
fn xmasGlassFS(v: XmasHungOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let q = v.q;
  let pixel = max(1e-4, max(length(dpdx(q)), length(dpdy(q))) * g.sampling.x);
  let bend = xmasBend(v.n);
  let a = atan2(q.x, q.z);
  let far = max(.12, length(q.xz));
  let kind = u32(v.form.z);
  // Painted on: a belt, a swirl, icing that runs down, fine rings, or dots.
  var trim = 0.;
  if (kind == 1u) {
    trim = max(xmasBand(q.y, .2, pixel), xmasBand(abs(q.y) - .3, .022, pixel));
  } else if (kind == 2u) {
    trim = xmasBand(fract(a * .7958 + q.y * .8 + v.more.y) - .5, .23, pixel * (.8 / far + .8));
  } else if (kind == 3u) {
    trim = sat((q.y - .42 - .13 * sin(7. * a + 9. * v.more.y) - .07 * sin(3. * a)) / (pixel * 1.6) + .5);
  } else if (kind == 4u) {
    trim = xmasBand((fract(q.y * 4.5 + .5) - .5) / 4.5, .02, pixel) * smoothstep(.85, .75, abs(q.y));
  } else if (kind == 5u) {
    let row = floor(q.y * 3.6 + .5);
    let many = max(4., round(11. * sqrt(max(0., 1. - row * row / 12.96))));
    let along = (fract(a / 6.28318 * many + .5 * abs(row % 2.)) - .5) * 6.28318 * far / many;
    trim = sat((.055 - length(vec2f(along, q.y - row / 3.6))) / pixel + .5);
  }
  let dented = u32(v.more.x) == 3u;
  if (dented) {
    // A star of foil on the eight pleats of the dent, and a ring around it.
    let far = length(q.xy);
    let point = abs(2. * fract(atan2(q.x, q.y) * 1.27324 + .5) - 1.);
    trim =
      max(sat((mix(.27, .6, point) - far) / (1.6 * pixel) + .5), xmasBand(far - .68, .03, pixel)) * step(
        0.,
        q.z,
      );
  }
  let satin = min(v.accent.w, 1.);
  let all = sat(v.accent.w - 1.);
  let paint = mix(v.paint.rgb, v.accent.rgb, trim);
  let pressed = f32(dented) * trim;
  let grain = max(all * (1. - trim), trim * (1. - pressed) * (1. - .8 * all));
  let n = normalize(v.n);
  var z =
    XmasGlaze(
      paint,
      n,
      mix(mix(.03, .34, satin), .6, grain),
      mix(mix(.95, .62, satin), .3, grain),
      mix(mix(1., .35, satin), .1, grain),
      mix(mix(.3, .5, satin), .7, grain),
      0.,
    );
  if (grain > .01) {
    let flakes = xmasGlitter(q, n, xmasView(v.p), pixel, v.more.y);
    let light = dot(skyTint() * .3 + xmasLampsMean() * .8 + lightColor() * .05, vec3f(.33));
    z.dull *= mix(1., .3 + .7 * min(flakes, 1.6), grain);
    z.spark = grain * max(0., flakes - 1.) * light * .8;
  }
  return xmasGlazed(z, v, bend, v.form.y, vec3f(0.));
}

// A metal cap, its loop, and the wire hook over the twig. The rows of the mesh go
// along all three. Where one ends and the next begins, a ring has no width.
const XMAS_CAP =
  array<vec4f, 5>(
    vec4f(0., .17, 0., 1.),
    vec4f(.15, .17, .4, .9),
    vec4f(.18, .14, .9, .4),
    vec4f(.2, .005, 1., 0.),
    vec4f(.15, -.05, .3, -1.),
  );

fn xmasHookPoint(v: XmasHung) -> array<vec3f, 2> {
  let fine = u32(v.form.x);
  let row = v.index / (fine + 1u);
  let a = 6.28318 * f32(v.index % (fine + 1u)) / v.form.x;
  let size = v.at.w;
  let neck = -v.more.w;
  if (row < 5u) {
    let s = XMAS_CAP[row] * vec4f(v.more.x, v.more.x, 1., 1.);
    let crimp = select(1., 1. + .05 * cos(a * .5 * v.form.x), row == 3u);
    return
      array<vec3f, 2>(
        vec3f(sin(a) * s.x * crimp * size, s.y * size + neck, cos(a) * s.x * crimp * size),
        vec3f(sin(a) * s.z, s.w, cos(a) * s.z),
      );
  }
  let top = neck + .17 * v.more.x * size;
  let eye = .085 * size;
  var c = vec3f(0.);
  var out = vec3f(1., 0., 0.);
  var side = vec3f(0., 0., 1.);
  var end = false;
  if (row < 16u) {
    let t = 6.28318 * f32(clamp(row, 6u, 15u) - 6u) / 9.;
    out = vec3f(sin(t), -cos(t), 0.);
    c = vec3f(0., top + eye * .8, 0.) + out * eye;
    end = row == 5u;
  } else {
    // Up from the loop, over the twig, and a little way down behind it.
    let t = f32(clamp(row, 17u, 26u) - 17u) / 9.;
    let twig = .011 + .05 * size;
    let over = twig * .6;
    side = vec3f(1., 0., 0.);
    if (t < .36) {
      out = vec3f(0., 0., 1.);
      c = vec3f(0., mix(top + eye * 1.7, over, t / .36), 0.);
    } else {
      let turn = min(1., (t - .36) / .5) * 3.6;
      out = vec3f(0., sin(turn), cos(turn));
      c = vec3f(0., over, -twig) + out * twig;
    }
    end = row == 16u || row == 27u;
  }
  let wire =
    select(max(.016 * size, .4 * xmasPixelSize(xmas.trees[u32(v.paint.w)].place.xyz + v.at.xyz)), 0., end);
  let n = out * cos(a) + side * sin(a);
  return array<vec3f, 2>(c + n * wire, n);
}

@vertex
fn xmasHookVS(v: XmasHung) -> XmasHungOut {
  let id = u32(v.paint.w);
  let s = xmasHookPoint(v);
  let d = xmasTurned(s[0], v, 1.);
  let p = warp(xmasWorld(v.at.xyz, id) + d);
  return
    XmasHungOut(
      clip(p),
      p,
      v.at.xyz + d,
      xmasTurned(s[1], v, 1.),
      s[0] / v.at.w,
      vec2f(0.),
      v.paint,
      v.accent,
      v.more,
      v.form,
    );
}

@vertex
fn xmasHookSun(v: XmasHung) -> @builtin(position) vec4f {
  return xmasSunPlace(v.at.xyz + xmasTurned(xmasHookPoint(v)[0], v, 0.), u32(v.paint.w));
}

@fragment
fn xmasHookFS(v: XmasHungOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  return
    xmasGlazed(
      XmasGlaze(v.paint.rgb, normalize(v.n), .22, .85, .4, .25, 0.),
      v,
      xmasBend(v.n),
      v.form.y,
      vec3f(0.),
    );
}

// The small ornaments. The numbers are those of `figures` in baubles.ts.
const XMAS_CANE = 0u;
const XMAS_BELL = 1u;
const XMAS_STAR = 2u;
const XMAS_RODS = 3u;
const XMAS_ICICLE = 4u;
const XMAS_CONE = 5u;
const XMAS_HEART = 6u;
const XMAS_COOKIE = 7u;
const XMAS_ACORN = 8u;
const XMAS_MUSHROOM = 9u;
const XMAS_SWEET = 10u;
// Turned pieces: radius and height, from the top down. They start at xmasLathe.
// 0 · Bell: outside, lip, inside, clapper.
// 19 · Acorn: stalk, cup, nut.
// 34 · Mushroom: hat, gills, stem with a ring.
// 49 · Wrapped sweet, lying: paper, sweet, paper.
const XMAS_TURNED =
  array<vec2f, 61>(
    vec2f(0., 0.),
    vec2f(.2, -.02),
    vec2f(.36, -.13),
    vec2f(.45, -.35),
    vec2f(.49, -.65),
    vec2f(.55, -.92),
    vec2f(.68, -1.15),
    vec2f(.86, -1.3),
    vec2f(.88, -1.36),
    vec2f(.8, -1.37),
    vec2f(.6, -1.15),
    vec2f(.48, -.9),
    vec2f(.4, -.4),
    vec2f(0., -.2),
    vec2f(0., -1.25),
    vec2f(.14, -1.29),
    vec2f(.2, -1.42),
    vec2f(.14, -1.55),
    vec2f(0., -1.6),
    vec2f(0., 0.),
    vec2f(.07, 0.),
    vec2f(.06, -.12),
    vec2f(.12, -.2),
    vec2f(.42, -.24),
    vec2f(.63, -.4),
    vec2f(.68, -.6),
    vec2f(.62, -.7),
    vec2f(.55, -.7),
    vec2f(.56, -.95),
    vec2f(.47, -1.25),
    vec2f(.28, -1.5),
    vec2f(.07, -1.6),
    vec2f(.03, -1.7),
    vec2f(0., -1.72),
    vec2f(0., 0.),
    vec2f(.34, -.04),
    vec2f(.64, -.2),
    vec2f(.83, -.46),
    vec2f(.86, -.64),
    vec2f(.76, -.7),
    vec2f(.5, -.62),
    vec2f(.2, -.6),
    vec2f(.18, -.8),
    vec2f(.34, -.88),
    vec2f(.19, -.94),
    vec2f(.2, -1.25),
    vec2f(.28, -1.55),
    vec2f(.2, -1.7),
    vec2f(0., -1.72),
    vec2f(0., -.86),
    vec2f(.4, -1.08),
    vec2f(.3, -.86),
    vec2f(.1, -.6),
    vec2f(.34, -.48),
    vec2f(.47, -.26),
    vec2f(.5, 0.),
    vec2f(.47, .26),
    vec2f(.34, .48),
    vec2f(.1, .6),
    vec2f(.3, .86),
    vec2f(0., .86),
  );

fn xmasLathe(kind: u32) -> vec2u {
  if (kind == XMAS_BELL) {
    return vec2u(0u, 19u);
  }
  if (kind == XMAS_ACORN) {
    return vec2u(19u, 15u);
  }
  if (kind == XMAS_MUSHROOM) {
    return vec2u(34u, 15u);
  }
  return vec2u(49u, 12u);
}

/** Outline of a flat piece around its middle. */
fn xmasOutline(kind: u32, a: f32) -> vec2f {
  let d = vec2f(sin(a), cos(a));
  if (kind == XMAS_HEART) {
    return
      vec2f(16. * d.x * d.x * d.x, 13. * d.y - 5. * cos(2. * a) - 2. * cos(3. * a) - cos(4. * a) + 2.) * .06;
  }
  // The gingerbread man: from his belly to the end of his head, arms and legs.
  let limbs =
    array<vec3f, 5>(
      vec3f(0., .62, .36),
      vec3f(.68, .2, .2),
      vec3f(-.68, .2, .2),
      vec3f(.36, -.76, .23),
      vec3f(-.36, -.76, .23),
    );
  var far = .36;
  for (var i = 0u; i < 5u; i++) {
    let limb = limbs[i].xy;
    let long = length(limb);
    let along = dot(d, limb) / long;
    let edge = limbs[i].z / max(1e-3, abs(d.x * limb.y - d.y * limb.x) / long);
    if (along > 0.) {
      far =
        max(
          far,
          select(
            edge,
            long * along + sqrt(max(0., limbs[i].z * limbs[i].z - long * long * (1. - along * along))),
            edge * along > long,
          ),
        );
    }
  }
  return d * far;
}

/** Meters along a cane for a row of its mesh: closer together at the round ends. */
fn xmasCaneAt(row: f32) -> f32 {
  let edge = min(row, 26. - row);
  let s = select(.1 + (edge - 3.) * .1375, .1 * (1. - sqrt(max(0., 1. - edge * edge / 9.))), edge < 3.);
  return select(s, 2.95 - s, row > 13.);
}

/** The skin of a figure, its loop at the origin. c goes around, row along. */
fn xmasFigureSkin(kind: u32, c: f32, row: f32, seed: f32) -> vec3f {
  let a = 6.28318 * c;
  if (kind == XMAS_CANE) {
    // Up the stick and around the crook that lies on the twig.
    let s = xmasCaneAt(row);
    let bend = clamp((s - 1.72) / .31, 0., PI);
    let out = vec3f(-cos(bend), sin(bend), 0.);
    let rest = vec2f(min(0., s - 1.72), max(0., s - 1.72 - .31 * PI));
    let end = min(s, 2.95 - s) / .1;
    let wide = .105 * sqrt(max(0., 1. - pow(1. - min(1., end), 2.)));
    let p =
      out * .31 + vec3f(0., -.205 + rest.x - rest.y, 0.) + (out * cos(a) + vec3f(0., 0., sin(a))) * wide;
    return vec3f(p.x * .98 - p.y * .18, p.x * .18 + p.y * .98, p.z);
  }
  if (kind == XMAS_ICICLE) {
    let t = row / 22.;
    return
      vec3f(sin(a), 0., cos(a))
        * .19
        * pow(max(0., 1. - t), .8)
        * min(1., .5 + 9. * t)
        * (1. + .2 * cos(3. * a + 15. * t)) + vec3f(.05 * sin(5. * t + 6. * seed) * t, -2.4 * t, 0.);
  }
  if (kind == XMAS_HEART || kind == XMAS_COOKIE) {
    let s = array<f32, 8>(0., .55, .84, .96, 1., .96, .8, 0.)[u32(clamp(row, 0., 7.))];
    let next = array<f32, 8>(0., .55, .84, .96, 1., .96, .8, 0.)[u32(clamp(row + 1., 0., 7.))];
    let t = mix(s, next, fract(row));
    let thick = .13 * sqrt(max(0., 1. - pow(t, select(9., 5., kind == XMAS_COOKIE))));
    return vec3f(xmasOutline(kind, a) * t + vec2f(0., -.98), select(-1., 1., row < 4.) * thick);
  }
  let span = xmasLathe(kind);
  let k = u32(clamp(row, 0., f32(span.y - 1u)));
  let s = mix(XMAS_TURNED[span.x + k], XMAS_TURNED[span.x + min(k + 1u, span.y - 1u)], row - f32(k));
  if (kind == XMAS_SWEET) {
    let fold = 1. + .2 * cos(7. * a) * smoothstep(.6, .8, abs(s.y));
    return vec3f(s.y, -.5 + sin(a) * s.x * fold, cos(a) * s.x * fold);
  }
  return vec3f(sin(a) * s.x, s.y, cos(a) * s.x);
}

/** Flat straws and the branches of a snowflake: both ends, half the width, and depth. */
fn xmasRod(k: u32, flake: bool) -> array<vec4f, 2> {
  if (!flake) {
    let a = PI * f32(k) / 12.;
    let d = vec2f(sin(a), cos(a)) * select(1., .8, k % 2u == 1u);
    return
      array<vec4f, 2>(
        vec4f(d, .045, .012 * (f32(k % 4u) - 1.5)),
        vec4f(-d, .045, .012 * (f32(k % 4u) - 1.5)),
      );
  }
  if (k < 3u) {
    let a = PI * f32(k) / 3.;
    let d = vec2f(sin(a), cos(a));
    return array<vec4f, 2>(vec4f(d, .05, 0.), vec4f(-d, .05, 0.));
  }
  let arm = (k - 3u) % 6u;
  let level = (k - 3u) / 12u;
  let side = select(-1., 1., ((k - 3u) / 6u) % 2u == 1u);
  let a = PI * f32(arm) / 3.;
  let foot = vec2f(sin(a), cos(a)) * (.62 - .27 * f32(level));
  let b = a + side * PI / 3.;
  return
    array<vec4f, 2>(
      vec4f(foot, .042, .0),
      vec4f(foot + vec2f(sin(b), cos(b)) * (.3 - .05 * f32(level)), .042, 0.),
    );
}

fn xmasFigurePoint(v: XmasHung) -> array<vec3f, 3> {
  let kind = u32(v.more.x);
  let seed = v.more.y;
  let fine = u32(v.form.x);
  if (kind == XMAS_CONE) {
    // Scales in a spiral, wide open near the tip. Each is a kite, folded along its middle.
    let k = f32(v.index / 8u);
    let t = (k + .5) / v.form.z;
    let a = 2.39996 * k;
    let out = vec3f(sin(a), 0., cos(a));
    let side = vec3f(cos(a), 0., -sin(a));
    let core = .5 * pow(sin(PI * (.16 + .8 * t)), .8);
    let long = (.2 + .34 * sin(PI * (.12 + .78 * t))) * sqrt(60. / v.form.z);
    let corner =
      array<vec3f, 8>(
        vec3f(0., 0., 0.),
        vec3f(-.62, .62, 0.),
        vec3f(0., 1., .1),
        vec3f(0., .55, .2),
        vec3f(0., 0., 0.),
        vec3f(0., .55, .2),
        vec3f(0., 1., .1),
        vec3f(.62, .62, 0.),
      )[v.index % 8u];
    let way = normalize(out - vec3f(0., .25 + .9 * t, 0.));
    let up = normalize(vec3f(0., 1., 0.) + out * (.25 + .9 * t));
    let p =
      vec3f(0., -.12 - 1.72 * t, 0.)
        + out * core * .55
        + (way * corner.y + side * corner.x + up * corner.z) * long;
    return array<vec3f, 3>(p, normalize(up + out), vec3f(corner.y, t, 0.));
  }
  let row = v.index / (fine + 1u);
  let column = v.index % (fine + 1u);
  let c = f32(column) / v.form.x;
  if (kind == XMAS_STAR) {
    let a = 6.28318 * c;
    let far = select(1., .43, column % 2u == 1u);
    let p = vec3f(vec2f(sin(a), cos(a)) * far * f32(row == 1u), .24 * (1. - f32(row)));
    return array<vec3f, 3>(p - vec3f(0., 1., 0.), vec3f(0., 0., 1.), vec3f(c, length(p.xy), 0.));
  }
  if (kind == XMAS_RODS) {
    let rod = xmasRod(row / 4u, v.form.z > 0.);
    let end = rod[select(0u, 1u, row % 4u >= 2u)];
    let along = normalize(rod[1].xy - rod[0].xy);
    let across = vec2f(-along.y, along.x);
    let open = f32(row % 4u == 1u || row % 4u == 2u);
    let corner = array<vec2f, 4>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., 1.))[column % 4u];
    let thick = select(.016, .04, v.form.z > 0.);
    // The ends run out in a point.
    let tip = along * (1. - open) * select(-1., 1., row % 4u >= 2u) * end.z * 1.5;
    let p = vec3f(end.xy + tip + across * corner.x * end.z * open, end.w + corner.y * thick * open);
    return array<vec3f, 3>(p - vec3f(0., 1., 0.), vec3f(0., 0., 1.), vec3f(0.));
  }
  let r = f32(row);
  let p = xmasFigureSkin(kind, c, r, seed);
  let around = xmasFigureSkin(kind, c + .01, r, seed) - xmasFigureSkin(kind, c - .01, r, seed);
  let along = xmasFigureSkin(kind, c, r + .45, seed) - xmasFigureSkin(kind, c, max(0., r - .45), seed);
  var n = cross(along, around);
  if (dot(n, n) < 1e-10) {
    n = select(vec3f(0., -1., 0.), vec3f(0., 1., 0.), row == 0u);
  }
  if (kind == XMAS_HEART || kind == XMAS_COOKIE) {
    n = -n;
    if (row == 0u || row == 7u) {
      n = vec3f(0., 0., select(-1., 1., row == 0u));
    }
  }
  return array<vec3f, 3>(p, normalize(n), vec3f(c, r, 0.));
}

@vertex
fn xmasFigureVS(v: XmasHung) -> XmasHungOut {
  let s = xmasFigurePoint(v);
  return xmasHungOut(v, s[0], s[1], s[2].xy);
}

@vertex
fn xmasFigureSun(v: XmasHung) -> @builtin(position) vec4f {
  let s = xmasFigurePoint(v);
  return xmasHungSun(v, s[0], s[1]);
}

/** Finish: 0 polished metal, 1 lacquer and sugar, 2 wood, straw and bark, 3 felt and dough. */
@fragment
fn xmasFigureFS(v: XmasHungOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let kind = u32(v.more.x);
  let q = v.q;
  let uv = v.uv;
  let pixel = max(1e-4, max(length(dpdx(q)), length(dpdy(q))) * g.sampling.x);
  let view = xmasView(v.p);
  let bend = xmasBend(v.n);
  let facet = normalize(cross(dpdx(v.p), dpdy(v.p)) + view * 1e-9);
  var n = normalize(v.n);
  var paint = v.paint.rgb;
  var open = v.form.y;
  if (kind == XMAS_STAR || kind == XMAS_RODS || kind == XMAS_CONE) {
    // Folded and flat pieces show their facets.
    n = select(-facet, facet, dot(facet, view) > 0.);
  }
  if (kind == XMAS_CANE) {
    let s = xmasCaneAt(uv.y);
    let turn = fract(uv.x + s * 1.9);
    // One broad stripe and one thin beside it.
    paint =
      mix(
        paint,
        v.accent.rgb,
        max(xmasBand(turn - .3, .21, pixel * 2.), xmasBand(turn - .76, .045, pixel * 2.)),
      );
  } else if (kind == XMAS_BELL) {
    if (uv.y > 9.3 && uv.y < 14.) {
      open *= .35;
    }
    paint = mix(paint, v.accent.rgb, xmasBand(q.y + 1.02, .035, pixel) + xmasBand(q.y + .42, .03, pixel));
  } else if (kind == XMAS_STAR) {
    // Foil is never quite flat.
    n = normalize(n + .3 * (vec3f(noise(q.xy * 7.), noise(q.yx * 7. + 17.), noise(q.xy * 5. + 51.)) - .5));
  } else if (kind == XMAS_RODS && v.form.z == 0.) {
    // Thread ties the straws in the middle, where they lie over one another.
    let far = length(q.xy + vec2f(0., 1.));
    paint *=
      (.55 + .45 * smoothstep(.05, .6, far)) * (.8 + .4 * noise(vec2f(far * 5., atan2(q.x, q.y + 1.) * 40.)));
    paint = mix(paint, v.accent.rgb, max(xmasBand(far - .3, .03, pixel), xmasBand(far, .09, pixel)));
  } else if (kind == XMAS_CONE) {
    paint = mix(paint * .35, mix(paint, v.accent.rgb, smoothstep(.72, 1., uv.x)), smoothstep(.1, .8, uv.x));
    open *= .4 + .6 * uv.x;
  } else if (kind == XMAS_HEART || kind == XMAS_COOKIE) {
    let y = q.y + .98;
    let grain = noise(vec2f(q.x * 30. + 90. * v.more.y, q.y * 2.5));
    let crumbs = noise(q.xy * 70. + 90. * v.more.y);
    paint *= select(select(1., .72 + .5 * grain, v.accent.w > 1.5), .82 + .36 * crumbs, v.accent.w > 2.5);
    // A sewn or iced border, and what makes him a man.
    var line = xmasBand(uv.y - 2.62, .2, pixel * 9.);
    if (kind == XMAS_COOKIE) {
      let x = abs(q.x);
      line = max(line, sat((.05 - length(vec2f(x - .13, y - .7))) / pixel + .5));
      line = max(line, xmasBand(length(vec2f(x, y - .62)) - .17, .02, pixel) * step(y, .57));
      line = max(line, sat((.06 - min(length(vec2f(x, y - .18)), length(vec2f(x, y + .08)))) / pixel + .5));
    } else {
      line *= step(.4, fract(atan2(q.x, y) * 4.5));
    }
    if (q.z > 0.) {
      paint = mix(paint, v.accent.rgb, line);
    }
  } else if (kind == XMAS_ACORN) {
    if (uv.y < 7.5) {
      let net = vec2f(uv.x * 14. + uv.y * .5, uv.x * 14. - uv.y * .5);
      paint = v.accent.rgb * (.55 + .6 * sat(2.2 * length(fract(net) - .5)));
    } else {
      paint *= .8 + .35 * noise(vec2f(uv.x * 60., uv.y));
    }
  } else if (kind == XMAS_MUSHROOM) {
    if (uv.y > 4.5) {
      paint = v.accent.rgb * select(1., .6 + .4 * sat(cos(uv.x * 188.) * .5 + .5), uv.y < 7.);
    } else {
      let net = vec2f(uv.x * 7. + .5 * floor(uv.y * .9), uv.y * .9);
      let spot = (fract(net) - .5) * vec2f(6.28318 * max(.2, length(q.xz)) / 7., .42);
      paint = mix(paint, vec3f(.9, .86, .78), sat((.085 - length(spot)) / pixel + .5) * step(.35, uv.y));
    }
  } else if (kind == XMAS_SWEET) {
    paint = mix(paint, v.accent.rgb, xmasBand(fract(uv.x * 4. + q.x * .55) - .5, .22, pixel * 1.6));
  }
  let made = v.accent.w;
  if (made > 1.5) {
    var m = xmasPlain(paint, n);
    m.rough = select(.62, .95, made > 2.5);
    m.coat = select(.3, .05, made > 2.5);
    m.open = open;
    // Light comes through straw.
    m.thin = select(0., .7, kind == XMAS_RODS);
    let snow = xmasCap(n.y);
    m.paint = mix(m.paint, XMAS_SNOW, snow);
    return xmasPixel(m, v.p, v.local, u32(v.paint.w), 41., v.pos);
  }
  return
    xmasGlazed(
      XmasGlaze(
        paint,
        n,
        select(.12, .16, made > .5),
        select(.92, 0., made > .5),
        1.,
        select(.1, .95, made > .5),
        0.,
      ),
      v,
      bend,
      open,
      vec3f(0.),
    );
}

/** Clear glass: what is behind shows through, its edges are dark and its ridges catch the lamps. */
@fragment
fn xmasClearFS(v: XmasHungOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let bend = xmasBend(v.n);
  let n = normalize(v.n);
  let view = xmasView(v.p);
  let nv = dot(n, view);
  if (nv < 0.) {
    discard;
  }
  let seed = v.more.y;
  let rim = .12 + .88 * pow(1. - nv, 2.5);
  var shine = xmasAround(reflect(-view, n), v.local, seed, .04, 2. * bend, v.form.y) * rim * 2.5;
  shine += lightColor() * shadow(v.p + n * .03) * min(ggx(n, view, max(.1, bend), .04), 8.) * .6;
  // The light of the lamps behind it gathers in the glass.
  shine += v.paint.rgb * xmasAround(normalize(-view - .8 * n), v.local, seed, .05, 3. * bend, v.form.y) * .8;
  shine += v.paint.rgb * (skyTint() * .2 + xmasLampsMean() * .12) * (.2 + rim) * v.form.y;
  let snow = xmasCap(n.y);
  let held = max(.34 + .58 * pow(1. - nv, 1.3), snow);
  let light = mix(shine, XMAS_SNOW * (skyTint() * .4 + xmasLampsMean() * .3), snow);
  return zonePixel(vec4f(atmospheric(v.p, light), held), Z_PROPS);
}
