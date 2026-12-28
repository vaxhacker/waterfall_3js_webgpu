// The forest floor: the fallen giant and all that grows on it, litter with
// cones and twigs, sorrel, sword ferns and young hemlocks, and the broken ends
// of stumps and tops. floor-bake.wgsl draws the textures.
const RED_LITTER = vec2f(1., 2.); // metres in a tile of litter
const RED_ROTTEN = vec2f(.8, 1.6); // metres in a tile of rotten wood

// The scene's noise without the creases between its points.
fn redSoft(p: vec2f) -> f32 {
  let i = floor(p);
  let f = p - i;
  return textureSampleLevel(grain, linear, (i + f * f * (3. - 2. * f) + .5) / 512., 0.).r;
}

fn redRain() -> f32 {
  return g.fx.x * g.weather.z;
}

// Corner of a quad, going around.
fn redCorner4(id: u32) -> vec2f {
  return vec2f(f32((id % 4u) == 1u || (id % 4u) == 2u), f32((id % 4u) > 1u));
}

// Litter from above, turned and mixed with itself so that the tile never shows.
// Colour, then height.
fn redLitterAt(q: vec2f, dx: vec2f, dy: vec2f) -> vec4f {
  let turn = mat2x2f(.55, .835, -.835, .55);
  let one = textureSampleGrad(redFloor, redSampler, q / RED_LITTER, 3, dx / RED_LITTER, dy / RED_LITTER);
  let two =
    textureSampleGrad(
      redFloor,
      redSampler,
      turn * q / RED_LITTER + .37,
      3,
      turn * dx / RED_LITTER,
      turn * dy / RED_LITTER,
    );
  let w = smoothstep(-.10, .10, redSoft(q * .9) - .5 + .5 * (two.a - one.a));
  let c = mix(one, two, w);
  return vec4f(c.rgb * c.rgb, c.a);
}

// Which way the litter leans at a place, from three looks at its height.
fn redLitterLean(q: vec2f, high: f32, e: f32, dx: vec2f, dy: vec2f) -> vec2f {
  return vec2f(redLitterAt(q + vec2f(e, 0.), dx, dy).a, redLitterAt(q + vec2f(0., e), dx, dy).a) - high;
}

// ---- The fallen giant. Bearing 0 is its upper side, h runs from the end on
// the bank to the far end. logRadius in floor.ts is the same as redLogRadius.
struct RedLog {
  @location(0) butt: vec4f, // where its axis starts, radius there
  @location(1) run: vec4f, // direction, length
  @location(2) more: vec4f, // seed, radius at the far end as a share, tiles of wood around, corners apart for each metre from the eye
  @location(3) span: vec4f, // first and last bearing, first and last metre of this piece
  @location(4) mesh: vec4f, // cells around, cells along, 0 the side, 1 its far end, 2 its near end
}

struct RedTimber {
  seed: f32,
  radius: f32,
  share: f32,
  long: f32,
  tiles: f32,
}

fn redTimber(log: RedLog) -> RedTimber {
  return RedTimber(log.more.x, log.butt.w, log.more.y, log.run.w, log.more.z);
}

// Columns: up, along, beside.
fn redLogFrame(along: vec3f) -> mat3x3f {
  let side = normalize(cross(along, vec3f(0., 1., 0.)));
  return mat3x3f(cross(side, along), along, side);
}

fn redLogRadius(k: RedTimber, a: f32, h: f32) -> f32 {
  return
    k.radius
      * mix(1., k.share, h / k.long)
      * (1.
        - .06 * cos(2. * a)
        + .030 * sin(2. * a + k.seed * 19. + .8 * h)
        + .024 * sin(3. * a - k.seed * 31. - 1.3 * h)
        + .016 * sin(5. * a + k.seed * 11. + 2.1 * h));
}

// Stubs of the limbs it had: metres beyond the wood, 1 on a stub.
fn redStub(k: RedTimber, a: f32, h: f32) -> vec2f {
  var most = vec2f(0.);
  for (var i = 0; i < 4; i++) {
    let d = k.seed * 41. + 7.3 * f32(i);
    let size = mix(.09, .17, hash(d + 2.1));
    // On top they have long rotted away under the moss.
    let bearing = select(-1., 1., i % 2 == 0) * mix(.95, 1.95, hash(d));
    let off = vec2f(redTurn(a - bearing) * k.radius, h - k.long * (.12 + .19 * f32(i) + .12 * hash(d + 5.7)));
    let far = length(off) / size;
    let high =
      mix(.07, .24, hash(d + 9.4)) * (1. - smoothstep(
        .62,
        1.05,
        far + .25 * (noise(off * 31.) - .5),
      )) + .07 * exp(-far * far * .22);
    if (high > most.x) {
      most = vec2f(high, 1. - smoothstep(.7, 1., far));
    }
  }
  return most;
}

// How far past its edge the bark still holds, below 0 where it has fallen off.
fn redHusk(k: RedTimber, a: f32, h: f32, fine: f32) -> f32 {
  let x = a * k.radius;
  let s = k.seed * 90.;
  // It comes off in plates as wide as a hand is long. Each splits along the grain and ends where it likes.
  let plate = floor(x / .23 + .9 * (redSoft(vec2f(x * .8 + s, h * .45)) - .5));
  let edge =
    .40 * redSoft(vec2f(x * .62 + s, h * .25))
      + .42 * redSoft(vec2f(plate * 3.71 + s, h * .55 + plate * 1.93))
      + .18 * mix(.5, redSoft(vec2f(x * 17., h * 2.3 - s)), fine);
  let flank = smoothstep(.5, 1.1, abs(a)) * (1. - smoothstep(2.3, 2.8, abs(a)));
  return
    edge
      - .505
      + .12 * flank
      - .55 * smoothstep(k.long - 2.6, k.long - .7, h)
      - .30 * (1. - smoothstep(.2, 1.1, h));
}

const RED_HUSK = .075; // metres of bark

// Checks that have opened along the grain: metres deep.
fn redCheck(k: RedTimber, a: f32, h: f32) -> f32 {
  var deep = 0.;
  for (var i = 0; i < 5; i++) {
    let d = k.seed * 67. + 3.9 * f32(i);
    let start = k.long * mix(-.15, .62, hash(d + 1.3));
    let stop = start + mix(1.6, 4.6, hash(d + 4.4));
    let here = smoothstep(start, start + .9, h) * (1. - smoothstep(stop - .9, stop, h));
    if (here <= 0.) {
      continue;
    }
    let line =
      mix(-2.1, 2.1, (f32(i) + .7 * hash(d)) / 4.7) + .055 * sin(1.9 * h + d) + .022 * sin(6.1 * h - d);
    let wide = here * mix(.016, .042, redSoft(vec2f(h * 2.3 + d, d)));
    deep =
      max(deep, here * .085 * (1. - smoothstep(.25 * wide, wide + .004, abs(redTurn(a - line)) * k.radius)));
  }
  return deep;
}

// Moss lies where rain falls and light does, 0 to 1. up is how far the face looks up.
fn redMossy(k: RedTimber, a: f32, h: f32, up: f32) -> f32 {
  let x = a * k.radius;
  let s = k.seed * 70.;
  let patchy =
    .60 * (redSoft(vec2f(x * 1.35 + s, h * .8)) - .5) + .42 * (redSoft(vec2f(x * 4.1, h * 3.1 + s)) - .5);
  return smoothstep(0., .20, .78 * up + patchy - mix(1.30, -.12, sqrt(red.bark.z)) - .25 * redSequoia());
}

// How thick it lies: cushions that lean on each other.
fn redPile(k: RedTimber, a: f32, h: f32, moss: f32) -> f32 {
  let q = vec2f(a * k.radius, h);
  let lump = .62 * redSoft(q * 4.6 + k.seed * 30.) + .38 * redSoft(q * 11. + k.seed * 50.);
  return moss * (.012 + .062 * lump);
}

// Metres that have broken away from an end at a place of its cross-section.
fn redTorn(k: RedTimber, q: vec2f, end: f32) -> f32 {
  let r = length(q);
  let turn = atan2(q.y, q.x) / (2. * PI) + .5;
  let s = k.seed * 50. + end * 13.;
  // Whole pieces of the trunk are gone, and what stands is split into splinters.
  let piece = floor(q / .44 + 1.2 * (vec2f(noise(q * 1.9 + s), noise(q * 1.9 + s + 19.)) - .5) + s);
  let gone = hash(dot(piece, vec2f(7.3, 13.9)) + s);
  let ring = r / .11 + 1.3 * (noise(q * 2.7 + s) - .5);
  let i = floor(ring);
  let count = max(3., round(2. * PI * (i + .5) * .11 / .17));
  let place = turn * count + hash(i * 3.7 + s);
  let j = floor(place) - count * floor(floor(place) / count);
  let c = hash(i * 17.3 + j * 5.1 + s);
  // Each breaks at a slant to one side.
  let ramp = select(fract(place), 1. - fract(place), hash(j * 3.1 + i * 7.7 + s) > .5);
  var own =
    .52 * gone * gone
      + .20 * c * c * c
      + .13 * ramp * ramp * (.3 + c)
      + .07 * (noise(vec2f(turn * 2. * PI * r * 46., ring)) - .5);
  // Three long ones still stand at the rim.
  for (var n = 0; n < 3; n++) {
    let d = s + 17. * f32(n);
    let off = abs(fract(turn - hash(d + .7) + .5) - .5) * 2. * PI * r + .5 * max(0., .80 * k.radius - r);
    own -= mix(.25, .62, hash(d + 3.1)) * saturate(1. - off / mix(.09, .20, hash(d + 5.9)));
  }
  // The whole break slants, and the heart has rotted out.
  let slant = .42 + .30 * dot(q, vec2f(cos(s), sin(s))) / k.radius;
  let heart = .30 * (1. - smoothstep(.10, .62, r / k.radius));
  return max(0., slant + own * (1. - .45 * smoothstep(.6, .1, r / k.radius)) + heart - .12);
}

struct RedHide {
  p: vec3f,
  high: f32,
}

// The surface without the relief that the fragments add.
fn redLogPlain(k: RedTimber, m: mat3x3f, butt: vec3f, a: f32, h: f32) -> vec3f {
  let out = m[0] * cos(a) + m[2] * sin(a);
  let moss = redMossy(k, a, h, out.y);
  let snow = .07 * red.place.z * smoothstep(.45, .9, out.y);
  return
    butt
      + m[1] * h
      + out * (redLogRadius(k, a, h)
        + redStub(k, a, h).x
        + redPile(k, a, h, moss) * (1. - red.place.z * .7)
        + snow);
}

// Metres that wood and bark stand out beyond that.
fn redLogRelief(k: RedTimber, a: f32, h: f32, up: f32, cell: f32) -> f32 {
  let lod = log2(max(1e-4, cell / RED_ROTTEN.x * f32(textureDimensions(redFloor).x)));
  let uv = vec2f(a / (2. * PI) * k.tiles + .03 * h, h / RED_ROTTEN.y);
  let wood = (textureSampleLevel(redFloor, redSampler, uv, 4, lod).x - .6) * .06 - redCheck(k, a, h);
  let moss = redMossy(k, a, h, up);
  return mix(wood, RED_HUSK, smoothstep(-.02, .02, redHusk(k, a, h, 1.))) * (1. - .7 * moss);
}

struct RedLogOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) at: vec4f, // bearing, metres along, share of the way from the rim to the heart, metres broken away
  @location(3) @interpolate(flat) wood: vec4f, // seed, radius, share, length
  @location(4) @interpolate(flat) run: vec4f, // direction, tiles around
}

struct RedLogSkin {
  p: vec3f,
  n: vec3f,
  at: vec4f,
}

fn redLogSkin(log: RedLog, id: u32, sunk: f32) -> RedLogSkin {
  let k = redTimber(log);
  let m = redLogFrame(log.run.xyz);
  let across = u32(log.mesh.x);
  let eye = scenePoint(g.eye.xyz);
  if (log.mesh.z > 0.) {
    // An end, from the rim inward.
    let far = log.mesh.z == 1.;
    let a = 2. * PI * f32(id % (across + 1u)) / log.mesh.x;
    let s = f32(id / (across + 1u)) / log.mesh.y;
    let rim = select(0., k.long, far);
    let bear = redTurn(a);
    let edge = redLogRadius(k, bear, rim);
    let q = vec2f(cos(a), sin(a)) * edge * (1. - s);
    let torn = redTorn(k, q, log.mesh.z);
    let h = select(torn, k.long - torn, far);
    let out = m[0] * cos(a) + m[2] * sin(a);
    let skin = redLogRelief(k, bear, h, out.y, .03);
    let r = mix(redLogRadius(k, bear, h) + skin, edge, smoothstep(0., .1, s)) * (1. - s) - sunk;
    let way = select(-1., 1., far);
    return RedLogSkin(log.butt.xyz + m[1] * (h - way * sunk) + out * r, m[1] * way, vec4f(a, h, s, torn));
  }
  // The side. The outermost cells are a skirt that hangs into the wood.
  let n = log.mesh.xy;
  let ij = vec2f(f32(id % (across + 3u)), f32(id / (across + 3u))) - 1.;
  let uv = clamp(ij, vec2f(-.6), n + .6) / n;
  let a = mix(log.span.x, log.span.y, uv.x);
  let full = mix(log.span.z, log.span.w, uv.y);
  let rim = vec2f(cos(a), sin(a));
  // It reaches a little past the break, so that no light shows between the two.
  let h =
    clamp(
      full,
      min(redTorn(k, rim * redLogRadius(k, a, 0.), 2.) - .03, k.long),
      k.long + .03 - redTorn(k, rim * redLogRadius(k, a, k.long), 1.),
    );
  let p = redLogPlain(k, m, log.butt.xyz, a, h);
  let e = .045;
  let n0 =
    cross(
      redLogPlain(k, m, log.butt.xyz, a + e / k.radius, h) - p,
      redLogPlain(k, m, log.butt.xyz, a, h + e) - p,
    );
  let out = m[0] * rim.x + m[2] * rim.y;
  let face = normalize(select(-n0, n0, dot(n0, out) > 0.));
  let cell = max((log.span.y - log.span.x) * k.radius / n.x, .01);
  let hang = select(0., 1.3 * cell, any(ij != clamp(ij, vec2f(0.), n)));
  let relief = redLogRelief(k, a, h, out.y, cell);
  return RedLogSkin(p + out * (relief - hang - sunk), face, vec4f(a, h, 0., 0.));
}

@vertex
fn redLogVS(log: RedLog, @builtin(vertex_index) id: u32) -> RedLogOut {
  let s = redLogSkin(log, id, 0.);
  let p = warp(s.p);
  return
    RedLogOut(
      clip(p),
      p,
      s.n,
      s.at,
      vec4f(log.more.x, log.butt.w, log.more.y, log.run.w),
      vec4f(log.run.xyz, log.more.z),
    );
}

@vertex
fn redLogSun(log: RedLog, @builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  return redSunPlace(warp(redLogSkin(log, id, .05).p));
}

// Wood that has lain for a hundred years. tone runs from gray to red rot.
fn redRotten(tone: f32, high: f32) -> vec3f {
  let gray = vec3f(.170, .150, .130);
  let brown = vec3f(.148, .094, .062);
  let rot = vec3f(.158, .076, .040);
  let paint = mix(mix(gray, brown, smoothstep(.15, .50, tone)), rot, smoothstep(.50, .85, tone));
  return paint * mix(.34, 1.22, smoothstep(.20, .86, high));
}

// Water draws up into old wood and leaves it dark, with a green line where the pool stands.
struct RedSoak {
  dark: f32,
  film: f32,
  green: f32,
}

fn redSoak(p: vec3f, rag: f32) -> RedSoak {
  let up = p.y - poolStage() + .30 * (rag - .5);
  let rain = redRain();
  return
    RedSoak(
      max(1. - smoothstep(.10, .85, up), .8 * rain),
      max(1. - smoothstep(.0, .16, up), .75 * rain),
      (1. - smoothstep(.02, .34, up)),
    );
}

@fragment
fn redLogFS(v: RedLogOut) -> ZonePixel {
  let k = RedTimber(v.wood.x, v.wood.y, v.wood.z, v.wood.w, v.run.w);
  let m = redLogFrame(v.run.xyz);
  let uv = vec2f(v.at.x / (2. * PI) * k.tiles + .03 * v.at.y, v.at.y / RED_ROTTEN.y);
  let dx = redDx2(uv);
  let dy = redDy2(uv);
  let px = redDx(v.p);
  let py = redDy(v.p);
  let pixel = max(length(px), length(py));
  let broad = redSoft(vec2f(v.at.x * k.radius * .9, v.at.y * .7) + k.seed * 20.);
  let soak = redSoak(v.p, broad);
  let a = v.at.x;
  let h = v.at.y;
  let n0 = normalize(v.n);
  let out = m[0] * cos(a) + m[2] * sin(a);
  let around = m[2] * cos(a) - m[0] * sin(a);
  let near = 1. - smoothstep(.006, .030, pixel);
  // Where bark still hangs, and its torn edge.
  let e = max(.010, .8 * pixel);
  let hold = redHusk(k, a, h, near);
  let wide = max(.010, .8 * pixel);
  let husk = smoothstep(-wide, wide, hold);
  let gross = husk * RED_HUSK - (1. - husk) * redCheck(k, a, h);
  let h1 = smoothstep(-wide, wide, redHusk(k, a + e / k.radius, h, near));
  let h2 = smoothstep(-wide, wide, redHusk(k, a, h + e, near));
  let lean =
    vec2f(
      h1 * RED_HUSK - (1. - h1) * redCheck(k, a + e / k.radius, h),
      h2 * RED_HUSK - (1. - h2) * redCheck(k, a, h + e),
    ) - gross;
  let wood = textureSampleGrad(redFloor, redSampler, uv, 4, dx, dy);
  // The bark of the standing trees, older.
  // What is left has shrunk and split, so its furrows are closer.
  let buv =
    vec2f(a / (2. * PI) * max(1., round(2. * PI * k.radius / RED_TILE.x * 1.25)), h / RED_TILE.y * 1.15);
  let bark = textureSampleGrad(redBark, redSampler, buv, 0, redDx2(buv), redDy2(buv));
  let deep = (1. - husk) * smoothstep(0., .05, redCheck(k, a, h));
  var slope =
    clamp(lean / e, vec2f(-2.4), vec2f(2.4)) + mix(
      (wood.yz - .5) * 5.,
      (bark.yz - .5) * RED_SLOPE * .9,
      husk,
    );
  let up = out.y;
  var tone =
    wood.w + .12 + .30 * (redSoft(vec2f(a * k.radius * .6, h * .33) + k.seed * 33.) - .5) - .30 * max(0., up);
  var paint = redRotten(tone, wood.x);
  let skin =
    mix(
      mix(vec3f(.182, .156, .134), vec3f(.185, .118, .080), .7 * redSequoia()),
      vec3f(.140, .080, .048),
      smoothstep(.35, .9, bark.w + .3 * (broad - .5)),
    ) * mix(.14, 1.25, smoothstep(.25, .85, bark.x));
  paint = mix(paint, skin, husk);
  // Under the edge of the bark, and in the checks, it is dark but not black.
  // A plate shades the wood on its lower side.
  let above = smoothstep(-wide, wide, redHusk(k, a - sign(a) * (.045 + pixel) / k.radius, h, near));
  let under = (1. - husk) * max(.6 * smoothstep(-.07, -.005, hold), above);
  paint *= (1. - .62 * under) * mix(1., .36, deep);
  // A film of algae on the damp flanks.
  let damp = redDamp(v.p, n0, max(0., v.p.y - poolStage()), 1.2);
  let algae =
    .42
      * smoothstep(.50, .85, damp + .5 * (broad - .5))
      * smoothstep(0., .6, up)
      * smoothstep(0., .4, red.bark.z);
  paint = mix(paint, vec3f(.066, .076, .026) * (.45 + .9 * mix(wood.x, bark.x, husk)), algae);
  var n = normalize(n0 - around * slope.x - v.run.xyz * slope.y);
  var open =
    mix(.30, 1., smoothstep(-.85, .35, up))
      * (1. - .45 * under)
      * mix(1., .35, deep)
      * mix(.45, 1., smoothstep(.1, .65, mix(wood.x, bark.x, husk)));
  var thin = 0.;
  // Needles gather on its back.
  let q = v.p.xz;
  let litter = redLitterAt(q, px.xz, py.xz);
  let drift = redSoft(q * 1.9 + k.seed * 40.);
  let strewn =
    smoothstep(.62, .86, up) * smoothstep(.36, .50, .62 * drift + .30 * litter.a + .16 * (up - .8));
  let bed = strewn * (1. - soak.film);
  paint = mix(paint, litter.rgb * 1.3, .92 * bed);
  open = mix(open, .55 + .45 * litter.a, bed);
  // Moss.
  let mossy = redMossy(k, a, h, up);
  if (mossy > .01) {
    let s =
      mossSkin(
        FEATHER,
        v.p,
        n0,
        saturate(.45 + .5 * damp),
        saturate(.55 - .6 * dot(n0, g.sun.xyz)),
        min(1., .25 + .85 * mossy),
        1.,
        7. + 90. * k.seed,
        .7 * pixel,
      );
    // Short moss covers everything in between, and the cushions stand on it.
    let pile =
      mix(.5, redSoft(vec2f(a * k.radius, h) * 46.), near) * .6 + .4 * redSoft(vec2f(a * k.radius, h) * 15.);
    let cushion = smoothstep(.10, .65, s.cover);
    let on = smoothstep(.10, .45, mossy + .35 * (s.cover - .5) + .30 * (pile - .5)) * (1. - .72 * bed);
    let short = mix(vec3f(.052, .074, .017), vec3f(.112, .122, .027), pile) * (.62 + .8 * pile);
    let lush =
      mix(short, max(redMossColor(s, 1.), short * .8), cushion) * mix(
        vec3f(.86, .95, .80),
        vec3f(1.18, 1.06, .85),
        broad,
      );
    paint = mix(paint, lush, on);
    n =
      normalize(
        mix(
          n,
          mix(normalize(n0 - (around * (pile - .5) + v.run.xyz * (broad - .5)) * .5), s.normal, cushion),
          .85 * on,
        ),
      );
    open = mix(open, .85, on);
    thin = .35 * on;
  }
  paint *= mix(vec3f(1.), vec3f(.40, .37, .35), soak.dark * (1. - .5 * thin));
  paint = mix(paint, vec3f(.030, .044, .014) * (.5 + wood.x), .7 * soak.green * (1. - husk * .5));
  let snow = redSnow(n, .5 * wood.x + .5 * broad);
  paint = mix(paint, RED_SNOW, snow);
  return
    redPixel(
      RedMatter(
        paint,
        n,
        mix(.88, .30, soak.film),
        mix(.10, 1., soak.film) * (1. - .7 * thin),
        mix(open, 1., .5 * snow),
        mix(1., .35, deep),
        thin * (1. - snow),
      ),
      v.p,
      n0,
      v.pos,
    );
}

// The end that broke: fibres along the grain on every torn slab.
@fragment
fn redBreakFS(v: RedLogOut) -> ZonePixel {
  let k = RedTimber(v.wood.x, v.wood.y, v.wood.z, v.wood.w, v.run.w);
  let m = redLogFrame(v.run.xyz);
  let facet = normalize(cross(dpdy(v.p), dpdx(v.p)));
  let view = redView(v.p);
  let broad = redSoft(vec2f(v.at.x * k.radius * .9, v.at.y * .7) + k.seed * 20.);
  let soak = redSoak(v.p, broad);
  let face = select(-facet, facet, dot(facet, view) > 0.);
  let across = dot(v.p, m[0]) * .8 + dot(v.p, m[2]);
  let fuv = vec2f(across / .5, v.at.y / 1.3);
  let fine = textureSampleBias(redFloor, redSampler, fuv, 4, redPass());
  let steep = 1. - abs(dot(face, m[1]));
  let heart = smoothstep(.35, .95, v.at.z);
  let hidden = smoothstep(.35, 1.25, v.at.w);
  var paint =
    mix(vec3f(.225, .150, .098), vec3f(.205, .085, .038), saturate(.60 * fine.w + .40 * heart - .1)) * mix(
      .30,
      1.25,
      fine.x,
    );
  paint *= mix(1., .45, hidden) * mix(1., .70, heart);
  let slope = (fine.yz - .5) * 2.2;
  var n = normalize(mix(face, v.n, .25) + m[2] * slope.x + m[1] * slope.y * .4);
  paint =
    mix(
      paint,
      vec3f(.050, .072, .020) * (.5 + fine.x),
      .75
        * smoothstep(.55, .85, broad + .30 * face.y + .4 * (red.bark.z - .4))
        * smoothstep(.25, .8, face.y + .2),
    );
  paint *= mix(vec3f(1.), vec3f(.40, .36, .34), soak.dark);
  paint = mix(paint, RED_SNOW, redSnow(n, fine.x));
  let open = mix(1., .38, hidden) * mix(.6, 1., steep);
  return
    redPixel(
      RedMatter(paint, n, mix(.86, .30, soak.film), mix(.12, 1., soak.film), open, mix(1., .5, hidden), 0.),
      v.p,
      face,
      v.pos,
    );
}

// Splinters that stand up from a break.
struct RedShardOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec3f, // metres across and along the fibres, share of its length
  @location(3) @interpolate(flat) tone: f32,
}

@vertex
fn redShardVS(log: RedLog, @builtin(vertex_index) id: u32) -> RedShardOut {
  let k = redTimber(log);
  let m = redLogFrame(log.run.xyz);
  let quad = id / 4u;
  let i = f32(quad / 2u);
  let hand = f32(quad % 2u);
  let corner = redCorner4(id);
  let d = k.seed * 131. + i * 2.17 + log.mesh.z * 71.;
  let c1 = hash(d);
  let c2 = hash(d + 3.3);
  let c3 = hash(d + 7.9);
  let c4 = hash(d + 13.1);
  let c5 = hash(d + 21.7);
  let far = log.mesh.z == 1.;
  let way = select(-1., 1., far);
  let a = 6.2832 * c1;
  // Every third stands along the rim, the others all over the break.
  let r =
    redLogRadius(k, redTurn(a), select(0., k.long, far))
      * select(sqrt(c2), 1. - .12 * c2, i % 3. == 0.)
      * .97;
  let q = vec2f(cos(a), sin(a)) * r;
  let torn = redTorn(k, q, log.mesh.z);
  let long = mix(.10, .52, c3 * c3) * (1. + .4 * step(.92, c4));
  let foot = torn + .10;
  let h = select(foot, k.long - foot, far);
  let out = m[0] * cos(a) + m[2] * sin(a);
  let around = m[2] * cos(a) - m[0] * sin(a);
  let wide =
    max(
      mix(.006, .026, c4 * c4) * (.6 + .6 * c3),
      .8 * log.more.w * distance(log.butt.xyz + m[1] * select(0., k.long, far), scenePoint(g.eye.xyz)),
    );
  let x = corner.x + hand - 1.; // -1 to 1 over both halves
  let y = corner.y;
  let bend = long * (.05 + .24 * c5 * c5) * y * y;
  let taper = 1. - y * mix(.80, .98, c2);
  let base = log.butt.xyz + m[1] * h + out * r;
  let p =
    base
      + m[1] * way * (long * y)
      + out * (bend - .35 * wide * abs(x) * taper)
      + around * (x * wide * taper + (c2 - .5) * .35 * long * y);
  let n = normalize(out + around * x * .6);
  let w = warp(p);
  return RedShardOut(clip(w), w, n, vec3f(x * wide + c1 * 7., long * y + c2 * 5., y), c5);
}

@fragment
fn redShardFS(v: RedShardOut) -> ZonePixel {
  let fine = textureSampleBias(redFloor, redSampler, v.uv.xy / vec2f(.5, 1.3), 4, redPass());
  let view = redView(v.p);
  let face = normalize(v.n) * select(-1., 1., dot(v.n, view) > 0.);
  let soak = redSoak(v.p, .5);
  var paint =
    mix(vec3f(.205, .165, .128), vec3f(.225, .108, .052), saturate(.6 * v.tone + .6 * fine.w - .1))
      * mix(.35, 1.25, fine.x)
      * mix(.50, 1., v.uv.z);
  paint *= mix(vec3f(1.), vec3f(.42, .38, .36), soak.dark);
  let n = normalize(face + vec3f(fine.y - .5, 0., fine.z - .5) * 1.4);
  paint = mix(paint, RED_SNOW, redSnow(n, fine.x));
  return
    redPixel(
      RedMatter(paint, n, mix(.85, .35, soak.film), mix(.12, .9, soak.film), mix(.4, 1., v.uv.z), 1., .12),
      v.p,
      face,
      v.pos,
    );
}

// ---- The ground. A plot is 6 by 6 cells of it with what lies and grows there.
struct RedPlot {
  @location(0) head: vec4f, // least x and z, metres of a cell, the whole metres that its heights count from and the seed
  @location(1) a: vec4f,
  @location(2) b: vec4f,
  @location(3) c: vec4f,
  @location(4) d: vec4f,
  @location(5) e: vec4f,
  @location(6) f: vec4f,
  @location(7) i: vec4f,
  @location(8) j: vec4f,
  @location(9) k: vec4f,
  @location(10) l: vec4f,
  @location(11) m: vec4f,
  @location(12) n: vec4f,
  @location(13) o: vec4f, // the last corner, things to draw, metres a pixel covers from a metre away, sorrel leaves with folds
}

struct RedEarth {
  y: f32,
  cover: f32,
  open: f32,
  lush: f32,
}

// Height in 2 mm, then litter, open sky and sorrel in 16 steps each less one bit, as pack in floor.ts.
fn redUnpack(v: f32) -> vec4f {
  let u = u32(v);
  return
    vec4f(
      f32(u >> 11u) / 500. - 1.,
      f32((u >> 7u) & 15u) / 15.,
      f32((u >> 4u) & 7u) / 7.,
      f32(u & 15u) / 15.,
    );
}

fn redEarthRows(plot: RedPlot) -> array<vec4f, 13> {
  return
    array(
      plot.a,
      plot.b,
      plot.c,
      plot.d,
      plot.e,
      plot.f,
      plot.i,
      plot.j,
      plot.k,
      plot.l,
      plot.m,
      plot.n,
      plot.o,
    );
}

fn redEarthAt(plot: RedPlot, at: vec2f) -> RedEarth {
  var rows = redEarthRows(plot);
  let i = vec2u(clamp(at, vec2f(0.), vec2f(5.)));
  let f = at - vec2f(i);
  var sum = vec4f(0.);
  for (var c = 0u; c < 4u; c++) {
    let o = vec2u(c & 1u, c >> 1u);
    let n = (i.y + o.y) * 7u + i.x + o.x;
    let w = mix(1. - f.x, f.x, f32(o.x)) * mix(1. - f.y, f.y, f32(o.y));
    sum += w * redUnpack(rows[n / 4u][n & 3u]);
  }
  return RedEarth(floor(plot.head.w) + sum.x, sum.y, sum.z, sum.w);
}

fn redEarthUp(plot: RedPlot, at: vec2f) -> vec3f {
  let lo = max(at - .5, vec2f(0.));
  let hi = min(at + .5, vec2f(6.));
  let dx =
    (redEarthAt(plot, vec2f(hi.x, at.y)).y - redEarthAt(
      plot,
      vec2f(lo.x, at.y),
    ).y) / ((hi.x - lo.x) * plot.head.z);
  let dz =
    (redEarthAt(plot, vec2f(at.x, hi.y)).y - redEarthAt(
      plot,
      vec2f(at.x, lo.y),
    ).y) / ((hi.y - lo.y) * plot.head.z);
  return normalize(vec3f(-dx, 1., -dz));
}

// Litter and what is small sink in as the snow settles, the lowest first.
const RED_BURIED = .15;

struct RedDuffOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) at: vec3f,
} // litter, open, sorrel

@vertex
fn redDuffVS(plot: RedPlot, @builtin(vertex_index) id: u32) -> RedDuffOut {
  let at = vec2f(f32(id % 7u), f32(id / 7u));
  let e = redEarthAt(plot, at);
  let q = plot.head.xy + at * plot.head.z;
  let p =
    warp(vec3f(q.x, e.y + mix(-.05, .035, smoothstep(.1, .75, e.cover)) - RED_BURIED * red.place.z, q.y));
  return RedDuffOut(clip(p), p, redEarthUp(plot, at), vec3f(e.cover, e.open, e.lush));
}

// How litter looks: also under the example tree of a window.
fn redDuff(p: vec3f, face: vec3f, cover: f32, open: f32, lush: f32, sun: f32, at: vec4f) -> ZonePixel {
  let q = p.xz;
  let dx = redDx2(q);
  let dy = redDy2(q);
  let pixel = max(length(dx), length(dy));
  let litter = redLitterAt(q, dx, dy);
  let e = max(.0030, .9 * pixel);
  let lean = redLitterLean(q, litter.a, e, dx, dy) * .026 / e;
  let broad = redSoft(q * .55 + 7.);
  let mid = redSoft(q * 2.1);
  let sequoia = redSequoia();
  // Under the giant sequoias it is dry, and dry needles are pale.
  var paint =
    litter.rgb
      * mix(vec3f(1.38, 1.36, 1.38), vec3f(2.15, 2.10, 2.10), broad)
      * mix(vec3f(1.), vec3f(1.62, 1.66, 1.70), sequoia * (1. - .6 * redRain()));
  // Moss creeps in from the stones around.
  let rim = 1. - smoothstep(.50, .78, cover + .30 * (mid - .5));
  let moss =
    red.bark.z
      * (1. - .8 * sequoia)
      * smoothstep(.42, .70, .55 * mid + .45 * rim + .25 * (broad - .5))
      * (1. - .65 * smoothstep(.45, .75, litter.a));
  paint = mix(paint, vec3f(.052, .074, .016) * (.30 + 1.5 * litter.a), saturate(1.6 * moss));
  // Far off the leaves of the sorrel are smaller than a pixel, and only their green is left.
  paint =
    mix(
      paint,
      vec3f(.050, .098, .024) * (.55 + .9 * mid),
      smoothstep(.25, .75, lush + .4 * (mid - .5)) * mix(.35, .85, smoothstep(.010, .030, pixel)),
    );
  let n = normalize(face - vec3f(lean.x, 0., lean.y) * min(1., .0045 / pixel + .25));
  let rain = redRain();
  let shore = max(redShore(p, mid), .8 * rain);
  paint *= mix(vec3f(1.), vec3f(.42, .40, .38), shore);
  let snow = redSnow(normalize(mix(n, face, .5)), litter.a);
  paint = mix(paint, RED_SNOW, snow);
  let shut = open * mix(.62, 1., smoothstep(.10, .62, litter.a));
  return
    redPixel(
      RedMatter(
        paint,
        n,
        mix(.90, .38, shore),
        mix(.06, .8, shore),
        shut,
        sun * mix(.70, 1., smoothstep(.1, .5, litter.a)),
        .10 * moss,
      ),
      p,
      face,
      at,
    );
}

@fragment
fn redDuffFS(v: RedDuffOut) -> ZonePixel {
  let q = v.p.xz;
  // It thins out toward its rim: first the bare spots grow, then only tufts and single needles are left.
  let high =
    textureSampleGrad(
      redFloor,
      redSampler,
      q / RED_LITTER,
      3,
      redDx2(q) / RED_LITTER,
      redDy2(q) / RED_LITTER,
    ).a;
  if (v.at.x + 1.15 * (high - .5) + .75 * (redSoft(q * 3.1) - .5) + .45 * (redSoft(q * 11.) - .5) < .47) {
    discard;
  }
  return redDuff(v.p, normalize(v.n), v.at.x, v.at.y, v.at.z, 1., v.pos);
}

// Ground for a tree that is shown on its own, out to where the fog takes it.
// 96 cells around, rings that widen. soilHeight in floor.ts rolls the same way.
fn redSoilRoll(q: vec2f) -> f32 {
  return
    .07 * sin(.61 * q.x + .33 * q.y)
      + .05 * sin(1.27 * q.y - .44 * q.x + 2.)
      + .025 * sin(2.3 * q.x + 1.9 * q.y + 1.);
}

struct RedSoilOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) gap: f32,
} // metres to the wood

@vertex
fn redSoilVS(@location(0) soil: vec4f, @builtin(vertex_index) id: u32) -> RedSoilOut {
  // cells around, rings, radius
  let t = red.trees[0];
  let around = u32(soil.x);
  let a = 2. * PI * f32(id % (around + 1u)) / soil.x;
  let s = f32(id / (around + 1u)) / soil.y;
  let wood = redShape(t, a, .1).r;
  let gap = (soil.z - wood) * s * s * s - .30 * (1. - s);
  let at = t.foot.xz + vec2f(cos(a), sin(a)) * (wood + gap);
  // Fallen needles bank up against the foot.
  let bank = .26 * exp(-max(0., gap) / .50) * (.7 + .6 * noise(at * 1.9));
  let level = smoothstep(0., 1.5, gap);
  let y = t.foot.y + bank + level * redSoilRoll(at - t.foot.xz);
  let e = .2;
  let r = at - t.foot.xz;
  let fall =
    vec2f(redSoilRoll(r + vec2f(e, 0.)) - redSoilRoll(r), redSoilRoll(r + vec2f(0., e)) - redSoilRoll(r))
      / e
      * level - normalize(r) * .45 * bank;
  let p = vec3f(at.x, y, at.y);
  return RedSoilOut(clip(p), p, normalize(vec3f(-fall.x, 1., -fall.y)), gap);
}

@fragment
fn redSoilFS(v: RedSoilOut) -> ZonePixel {
  // The trunk keeps the sun off a strip behind it.
  let sun = normalize(g.sun.xz);
  let off = v.p.xz - red.trees[0].foot.xz;
  let wide = red.trees[0].foot.w * 1.1;
  let dark =
    (1. - smoothstep(.8 * wide, 1.25 * wide, abs(dot(off, vec2f(-sun.y, sun.x))))) * smoothstep(
      0.,
      wide,
      -dot(off, sun),
    );
  let open = mix(.62, 1., smoothstep(-.10, .45, v.gap));
  let cover = .62 + .55 * (redSoft(v.p.xz * .8) - .5) + .25 * exp(-max(0., v.gap));
  return redDuff(v.p, normalize(v.n), cover, open, 0., 1. - .9 * dark, v.pos);
}

// Things that lie on the litter: twigs with their needles, cones, leaves,
// flakes of bark and bare sticks. A plot holds the same ones at any distance.
struct RedBitOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) look: vec4f, // kind, two random numbers, open sky
}

const RED_GONE = vec4f(0., 0., -1., 1.);

@vertex
fn redBitVS(plot: RedPlot, @builtin(vertex_index) id: u32) -> RedBitOut {
  let i = f32(id / 4u);
  let d = fract(plot.head.w) * 173. + i * 3.71;
  let c1 = hash(d);
  let c2 = hash(d + 2.9);
  let c3 = hash(d + 6.1);
  let c4 = hash(d + 11.7);
  let c5 = hash(d + 17.3);
  let none = RedBitOut(RED_GONE, vec3f(0.), vec3f(0., 1., 0.), vec2f(0.), vec4f(0.));
  let at = 6. * vec2f(c1, c2);
  let e = redEarthAt(plot, at);
  if (e.cover < .50 + .25 * c5) {
    return none;
  }
  let sequoia = redSequoia();
  // Of a hundred things: twigs with needles, cones, leaves, bark, sticks.
  let roll = c3 * (1. - .0001);
  let shares = mix(vec4f(.68, .77, .87, .93), vec4f(.50, .72, .74, .84), sequoia);
  let kind = dot(step(shares, vec4f(roll)), vec4f(1.));
  let q = plot.head.xy + at * plot.head.z;
  let up = redEarthUp(plot, at);
  let ground = vec3f(q.x, e.y + .035 - RED_BURIED * red.place.z, q.y);
  let far = distance(ground, scenePoint(g.eye.xyz));
  let pixel = plot.o.z * far;
  let turn = 6.2832 * c4;
  let long = normalize(vec3f(cos(turn), 0., sin(turn)) - up * dot(vec3f(cos(turn), 0., sin(turn)), up));
  let side = cross(up, long);
  let k = redCorner4(id) - .5;
  var size = vec2f(1.);
  var p = vec3f(0.);
  var n = up;
  if (kind == 1.) {
    // Cones are round, so they face the eye.
    let s = mix(.026, .058, sequoia) * (.8 + .4 * c5);
    if (s < 1.2 * pixel) {
      return none;
    }
    let view = normalize(scenePoint(g.eye.xyz) - ground);
    let right = normalize(cross(vec3f(0., 1., 0.), view));
    let top = cross(view, right);
    p =
      ground
        + up * .40 * s
        + (right * (k.x * cos(turn) - k.y * sin(turn)) + top * (k.x * sin(turn) + k.y * cos(turn)))
          * 1.15
          * s;
    n = normalize(view + .9 * top);
  } else if (kind == 4.) {
    // A stick, never thinner than a pixel.
    let stick = mix(.12, .60, c5 * c5);
    let thick = max(mix(.005, .017, c5), 1.1 * pixel);
    let view = normalize(scenePoint(g.eye.xyz) - ground);
    let lift = normalize(long + up * .10 * (c1 - .5));
    p =
      ground
        + up * (.012 + .02 * c2)
        + lift * k.y * stick
        + normalize(cross(lift, view)) * k.x * thick
        + side * .10 * stick * (.25 - k.y * k.y) * (c2 - .5);
    n = normalize(view + up);
  } else {
    let s = select(select(mix(.10, .17, c5), mix(.07, .12, c5), kind == 2.), mix(.07, .19, c5), kind == 3.);
    if (s < 2.5 * pixel) {
      return none;
    }
    size = select(vec2f(1.), vec2f(.55, 1.), kind != 0.);
    // It lies loosely: one end or one side is a little up.
    let tilt = (c1 - .5) * .34;
    let roll2 = (c2 - .5) * .5;
    p =
      ground
        + up * (.012 + .5 * s * (abs(tilt) + .4 * abs(roll2)))
        + long * k.y * s
        + side * k.x * size.x * s
        + up * s * (k.y * tilt + k.x * size.x * roll2 + .10 * (.25 - k.y * k.y));
    n = normalize(up - long * tilt - side * roll2);
  }
  let w = warp(p);
  return RedBitOut(clip(w), w, n, redCorner4(id), vec4f(kind, c4, c5, e.open));
}

@fragment
fn redBitFS(v: RedBitOut) -> ZonePixel {
  let kind = u32(v.look.x);
  // Its cell among the small things.
  var cells =
    array<vec2f, 5>(
      vec2f(select(0., 1., v.look.y > .6), 1.),
      vec2f(0., 2.),
      vec2f(1., 2.),
      vec2f(0., 3.),
      vec2f(0., 3.),
    );
  let uv = (cells[kind] + mix(vec2f(.015), vec2f(.985), vec2f(v.uv.x, 1. - v.uv.y))) / vec2f(2., 4.);
  var leaf = textureSampleBias(redFloor, redSampler, uv, 2, redPass());
  let face = normalize(v.n);
  let view = redView(v.p);
  let n0 = select(-face, face, dot(face, view) > 0.);
  var paint = vec3f(0.);
  if (kind == 4u) {
    leaf = vec4f(.5, 0., .5, 1.);
    paint =
      mix(vec3f(.080, .055, .040), vec3f(.140, .108, .084), v.look.y) * (.45 + .75 * (1. - pow(
        abs(2. * v.uv.x - 1.),
        2.,
      )));
  } else {
    if (leaf.a < .45) {
      discard;
    }
    let brown = mix(vec3f(.265, .105, .036), vec3f(.170, .100, .056), v.look.y);
    if (kind == 0u) {
      paint =
        select(brown, vec3f(.078, .088, .026), v.look.z > .88)
          * (.35 + 1.15 * leaf.r)
          * mix(.45, 1., smoothstep(.05, .3, leaf.g));
    } else if (kind == 1u) {
      paint = vec3f(.190, .095, .046) * leaf.r * 1.35;
    } else if (kind == 2u) {
      paint = mix(vec3f(.235, .130, .058), vec3f(.150, .090, .056), v.look.y) * (.35 + 1.2 * leaf.r);
    } else {
      paint = mix(vec3f(.150, .072, .036), vec3f(.115, .086, .066), v.look.y) * (.30 + 1.15 * leaf.r);
    }
  }
  let rain = redRain();
  paint *= mix(vec3f(1.), vec3f(.45, .42, .40), rain);
  let n = normalize(n0 + (leaf.b - .5) * vec3f(.8, 0., .6));
  paint = mix(paint, RED_SNOW, redSnow(n, leaf.r));
  return
    redPixel(
      RedMatter(paint, n, mix(.80, .4, rain), mix(.12, .8, rain), v.look.w, 1., .25 * leaf.g),
      v.p,
      n0,
      v.pos,
    );
}

// Redwood sorrel: three folded hearts on a stalk, a carpet a hand high.
struct RedSorrelOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) look: vec4f, // random, open sky, height in the carpet, cell
}

@vertex
fn redSorrelVS(plot: RedPlot, @builtin(vertex_index) id: u32) -> RedSorrelOut {
  let near = plot.o.w > 0.;
  let quad = id / 4u;
  let i = f32(select(quad, quad / 3u, near));
  let d = fract(plot.head.w) * 311. + i * 1.931 + .5;
  let c1 = hash(d);
  let c2 = hash(d + 5.3);
  let c3 = hash(d + 11.9);
  let c4 = hash(d + 23.1);
  let c5 = hash(d + 31.7);
  let none = RedSorrelOut(RED_GONE, vec3f(0.), vec3f(0., 1., 0.), vec2f(0.), vec4f(0.));
  let at = 6. * vec2f(c1, c2);
  let e = redEarthAt(plot, at);
  if (e.lush <= .10 + .80 * c3) {
    return none;
  }
  let q = plot.head.xy + at * plot.head.z;
  // The carpet is highest in its middle.
  let high = mix(.035, .13, c4) * mix(.45, 1.15, e.lush);
  let deep = RED_BURIED * red.place.z;
  if (high + .03 < deep) {
    return none;
  }
  let joint = vec3f(q.x, e.y + .02 + high - deep, q.y) + redWind(vec3f(q.x, e.y, q.y), c5, .05 * high / .1);
  let pixel = plot.o.z * distance(joint, scenePoint(g.eye.xyz));
  let long = mix(.030, .050, c5) * (.8 + .4 * e.lush);
  let up =
    normalize(
      redEarthUp(plot, at) + .55 * vec3f(c1 - .5, 0., c3 - .5) * vec3f(1., 0., 1.) + vec3f(0., .4, 0.),
    );
  let turn = 6.2832 * (c4 * 7.31 + c5);
  let x = normalize(vec3f(cos(turn), 0., sin(turn)) - up * dot(vec3f(cos(turn), 0., sin(turn)), up));
  let z = cross(up, x);
  if (!near) {
    let s = max(2.35 * long, 2.6 * pixel);
    let k = redCorner4(id) - .5;
    let w = warp(joint + (x * k.x + z * k.y) * s);
    return RedSorrelOut(clip(w), w, up, redCorner4(id), vec4f(c5, e.open, high / .13, 1.));
  }
  // A leaflet folds along its middle, from the joint to the notch, and droops.
  let b = 6.2832 * f32(quad % 3u) / 3.;
  let way = x * cos(b) + z * sin(b);
  let side = cross(up, way);
  let droop = mix(.08, .75, c3 * c3);
  let dir = normalize(way - up * droop);
  let over = normalize(cross(dir, side));
  let top = select(-over, over, dot(over, up) > 0.);
  let k = id % 4u;
  // Corners: joint, one lobe, notch, the other lobe.
  let y = array<f32, 4>(0., .66, 1.30, .66)[k];
  let s = array<f32, 4>(0., -.66, 0., .66)[k];
  let fold = mix(.15, .55, c2);
  let p = joint + long * (dir * y + side * s - top * fold * abs(s));
  let w = warp(p);
  return
    RedSorrelOut(
      clip(w),
      w,
      normalize(top + side * s * fold * 1.2),
      vec2f(.5 + s / 1.04, .5 - (y - .47) / 1.04),
      vec4f(c5, e.open, high / .13, 0.),
    );
}

@fragment
fn redSorrelFS(v: RedSorrelOut) -> ZonePixel {
  let inside = clamp(v.uv, vec2f(.01), vec2f(.99));
  let leaf =
    textureSampleBias(redFloor, redSampler, (vec2f(v.look.w, 0.) + inside) / vec2f(2., 4.), 2, redPass());
  if (leaf.a < .42 || any(inside != v.uv)) {
    discard;
  }
  let view = redView(v.p);
  let face = normalize(v.n);
  let seen = dot(face, view) > 0.;
  let n = select(-face, face, seen);
  var paint = mix(vec3f(.046, .108, .022), vec3f(.090, .172, .038), v.look.x) * (.42 + 1.15 * leaf.r);
  // Purple below.
  paint = mix(paint, vec3f(.078, .040, .050), select(.55, 0., seen));
  let rain = redRain();
  paint *= mix(1., .72, rain);
  let deep = mix(.35, 1., v.look.z);
  let snow = redSnow(n, leaf.r);
  paint = mix(paint, RED_SNOW, snow);
  return
    redPixel(
      RedMatter(
        paint,
        n,
        mix(.50, .25, rain),
        mix(.35, .9, rain),
        deep * v.look.y,
        mix(.5, 1., deep),
        .75 * leaf.g * (1. - snow),
      ),
      v.p,
      n,
      v.pos,
    );
}

// ---- Sword ferns: fronds that rise from one crown, arch over and hang.
struct RedFern {
  @location(0) root: vec4f, // where the plant stands, seed
  @location(1) form: vec4f, // length of a frond, fronds, pieces along one, metres a pixel covers from a metre away
  @location(2) lean: vec4f, // way the ground faces, open sky
}

struct RedFernOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) side: vec3f, // across the frond
  @location(4) @interpolate(flat) look: vec4f, // random, withered, 0 outside to 1 in the middle, open sky
}

struct RedFrond {
  p: vec3f,
  n: vec3f,
  side: vec3f,
  uv: vec2f,
  look: vec4f,
}

const RED_FRONDS = 17.;

fn redFrond(fern: RedFern, id: u32) -> RedFrond {
  let quad = id / 4u;
  let pieces = u32(fern.form.z);
  let which = f32(quad / (2u * pieces));
  let right = f32((quad / pieces) % 2u);
  let corner = redCorner4(id);
  let u = (f32(quad % pieces) + corner.y) / fern.form.z;
  let x = .5 * (corner.x + right) - .5; // across, -.5 to .5
  let hand = 2. * right - 1.;
  let seed = fern.root.w * 97. + which * 7.31;
  let c1 = hash(seed);
  let c2 = hash(seed + 3.7);
  let c3 = hash(seed + 9.1);
  let c4 = hash(seed + 15.7);
  // The youngest stand in the middle, the oldest lie on the ground and turn
  // brown. A frond keeps its place when others are left out far away.
  let inner = fract(which * .381966 + .13 + .05 * c4);
  let old = step(inner, .20) * step(.45, c3) * step(.86, fern.lean.y); // on a steep place they would hang like a trunk
  let a = 2.39996 * which + .9 * (c1 - .5) + fern.root.w * 6.28;
  // Fewer fronds far away, each of them wider.
  let few = sqrt(RED_FRONDS / fern.form.y);
  let long = fern.form.x * (.74 + .40 * c2) * mix(1., .74, inner * inner);
  let rise = mix(mix(.52, 1.30, pow(inner, .85)) + .28 * (c3 - .5), .10, old);
  let droop = mix(mix(.60, .80, inner) * (.75 + .5 * c1), .14, old);
  // The crown sits square on a slope, and the fronds bend back toward the light.
  let up = normalize(fern.lean.xyz + vec3f(0., .55, 0.));
  let level = vec3f(cos(a), 0., sin(a));
  let out = normalize(level - up * dot(level, up));
  let curl = (c4 - .5) * .55; // sideways, more toward the tip
  let flat_ = cross(up, out);
  let reach = cos(rise) * u + .30 * u * u * (1. - .4 * u);
  let lift = sin(rise) * u - .62 * droop * u * u - .10 * droop * u * u * u * u;
  let along =
    normalize(
      out * (cos(rise) + .6 * u - .36 * u * u)
        + up * (sin(rise) - 1.24 * droop * u - .40 * droop * u * u * u)
        + flat_ * 2. * curl * u,
    );
  let twist = (c2 - .5) * 1.1 * u + .25 * (c1 - .5);
  let side0 = normalize(cross(up, along));
  let side = normalize(side0 * cos(twist) + cross(along, side0) * sin(twist));
  let far = distance(fern.root.xyz, scenePoint(g.eye.xyz));
  let wide = max(.185 * long * few, 1.7 * fern.form.w * far);
  let sway = redWind(fern.root.xyz, fern.root.w, .45 * long * u * u);
  // Two halves in a shallow fold, deeper where it is young.
  let fold = mix(.18, .42, c3) * (1. - .5 * u);
  let over = cross(along, side);
  let lifted = select(-over, over, dot(over, up) > 0.);
  let p =
    fern.root.xyz
      + out * .02
      + long * (out * reach + up * lift + flat_ * curl * u * u)
      + lifted * abs(x) * fold * wide
      + side * x * wide
      + sway;
  let n = normalize(lifted - side * hand * fold);
  return RedFrond(p, n, side, vec2f(x + .5, 1. - u), vec4f(c1, old, inner, fern.lean.w));
}

@vertex
fn redFernVS(fern: RedFern, @builtin(vertex_index) id: u32) -> RedFernOut {
  let f = redFrond(fern, id);
  let p = warp(f.p);
  return RedFernOut(clip(p), p, f.n, f.uv, f.side, f.look);
}

struct RedCutOutline {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn redFernSun(fern: RedFern, @builtin(vertex_index) id: u32) -> RedCutOutline {
  let f = redFrond(fern, id);
  return RedCutOutline(redSunPlace(warp(f.p)), f.uv);
}

@fragment
fn redFernCut(v: RedCutOutline) {
  if (textureSample(redFloor, redSampler, v.uv, 0).a < .5) {
    discard;
  }
}

@fragment
fn redFernFS(v: RedFernOut) -> ZonePixel {
  let leaf = textureSampleBias(redFloor, redSampler, v.uv, 0, redPass());
  if (leaf.a < .47) {
    discard;
  }
  let view = redView(v.p);
  let face = normalize(v.n);
  let seen = dot(face, view) > 0.;
  let flat_ = select(-face, face, seen);
  let along = 1. - v.uv.y;
  let old = v.look.y;
  let young = smoothstep(.55, 1., v.look.z);
  let stalk = 1. - smoothstep(.05, .30, leaf.g);
  // Each leaflet is folded a little, so its halves catch the light in turn.
  let grainwise = normalize(cross(face, v.side));
  let n = normalize(flat_ + grainwise * (leaf.b - .5) * 1.1 + v.side * (leaf.r - .5) * .5);
  var paint =
    mix(
      vec3f(.034, .080, .019),
      vec3f(.082, .152, .030),
      .55 * young + .45 * v.look.x,
    ) * (.42 + 1.25 * leaf.r);
  paint = mix(paint, paint * vec3f(1.25, 1.12, 1.15) + vec3f(.010, .013, .006), select(1., 0., seen)); // paler below
  let dry = mix(vec3f(.108, .062, .030), vec3f(.082, .057, .036), v.look.x) * (.45 + .9 * leaf.r);
  paint = mix(paint, dry, max(old, .75 * smoothstep(.93, 1., along + .25 * (v.look.x - .5))));
  paint = mix(paint, vec3f(.072, .052, .022), .8 * stalk);
  let rain = redRain();
  paint *= mix(1., .72, rain);
  // Little sky reaches the heart of the plant.
  let open = v.look.w * mix(.22, 1., smoothstep(.02, .42, along)) * mix(.80, 1., v.look.z);
  let snow = .75 * redSnow(n, leaf.r) * smoothstep(.05, .3, along);
  paint = mix(paint, RED_SNOW, snow);
  let thin = .85 * leaf.g * (1. - .7 * old) * (1. - snow);
  return
    redPixel(
      RedMatter(
        paint,
        n,
        mix(.42, .22, rain),
        mix(.40, .95, rain) * (1. - .8 * old),
        open,
        mix(.30, 1., open),
        thin,
      ),
      v.p,
      flat_,
      v.pos,
    );
}

// ---- Young hemlocks, on the log more than anywhere: a stem whose tip nods,
// and flat branches that droop. The first quads are the stem.
const RED_STEM = 6u;

struct RedYoung {
  @location(0) root: vec4f, // where it stands, seed
  @location(1) form: vec4f, // height, branches, metres a pixel covers from a metre away, open sky
}

struct RedYoungOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) uv: vec2f,
  @location(3) @interpolate(flat) look: vec4f, // random, 1 for the stem, share of the height, open sky
}

fn redYoungLine(y: RedYoung, s: f32) -> vec3f {
  let a = y.root.w * 37.;
  let nod = smoothstep(.72, 1.05, s);
  let lean = vec2f(cos(a), sin(a));
  let off =
    lean * y.form.x * (.05 * s + .10 * nod * nod) + .03
      * y.form.x
      * vec2f(sin(3. * s + a), cos(2.3 * s + a))
      * s;
  return
    y.root.xyz
      + vec3f(off.x, y.form.x * (s - .07 * nod * nod), off.y)
      + redWind(y.root.xyz, y.root.w, .25 * y.form.x * s * s);
}

fn redYoungAt(y: RedYoung, id: u32) -> RedYoungOut {
  let quad = id / 4u;
  let corner = redCorner4(id);
  let tall = y.form.x;
  let eye = scenePoint(g.eye.xyz);
  if (quad < RED_STEM) {
    let s = (f32(quad) + corner.y) / f32(RED_STEM);
    let q = redYoungLine(y, s);
    let along = normalize(redYoungLine(y, s + .05) - redYoungLine(y, s - .05));
    let view = normalize(eye - q);
    let side = normalize(cross(along, view));
    let thick = max(.0095 * tall * (1. - .86 * s), .55 * y.form.z * distance(eye, q));
    return
      RedYoungOut(
        vec4f(0.),
        q + side * (2. * corner.x - 1.) * thick,
        normalize(view + side * (2. * corner.x - 1.)),
        vec2f(corner.x, s),
        vec4f(y.root.w, 1., s, y.form.w),
      );
  }
  let b = (quad - RED_STEM) / 2u;
  let part = f32((quad - RED_STEM) % 2u);
  let d = y.root.w * 211. + f32(b) * 2.93;
  let c1 = hash(d);
  let c2 = hash(d + 4.1);
  let c3 = hash(d + 8.8);
  let s = mix(.10, 1.0, pow((f32(b) + .35 + .5 * c1) / y.form.y, .92));
  let a = 2.39996 * f32(b) + .8 * (c2 - .5);
  let long =
    tall * (.12 + .40 * pow(max(0., 1. - s), .75)) * (.72 + .45 * c3) * smoothstep(-.05, .28, s) + .05 * tall;
  let u = .5 * (part + corner.y);
  let level = vec3f(cos(a), 0., sin(a));
  let rise = mix(-.05, .75, s * s);
  let bend = .50 + .30 * c1;
  let p0 = redYoungLine(y, min(.99, s));
  let middle = p0 + long * (level * (u - .10 * u * u) + vec3f(0., rise * u - bend * u * u, 0.));
  let along = normalize(level * (1. - .2 * u) + vec3f(0., rise - 2. * bend * u, 0.));
  let side0 = normalize(cross(vec3f(0., 1., 0.), along));
  let roll = (c3 - .5) * .7;
  let over = cross(along, side0);
  let side = side0 * cos(roll) + over * sin(roll);
  let wide = max(.50 * long, 2. * y.form.z * distance(eye, middle));
  let p = middle + side * (corner.x - .5) * wide + redWind(y.root.xyz, y.root.w + c1, .18 * long * u);
  let n = normalize(cross(side, along));
  return
    RedYoungOut(vec4f(0.), p, select(-n, n, n.y > 0.), vec2f(corner.x, 1. - u), vec4f(c2, 0., s, y.form.w));
}

@vertex
fn redYoungVS(y: RedYoung, @builtin(vertex_index) id: u32) -> RedYoungOut {
  var o = redYoungAt(y, id);
  o.p = warp(o.p);
  o.pos = clip(o.p);
  return o;
}

struct RedYoungCut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec3f,
}

@vertex
fn redYoungSun(y: RedYoung, @builtin(vertex_index) id: u32) -> RedYoungCut {
  let o = redYoungAt(y, id);
  return RedYoungCut(redSunPlace(warp(o.p)), vec3f(o.uv, o.look.y));
}

// Far away a branch is a haze of needles. It keeps its cover when less is asked of each spot.
fn redNeedles(uv: vec2f, part: f32) -> f32 {
  let texels = part * max(length(dpdx(uv)), length(dpdy(uv))) * f32(textureDimensions(redFloor).y);
  return mix(.42, .25, saturate(.36 * log2(max(1., texels))));
}

@fragment
fn redYoungGap(v: RedYoungCut) {
  let leaf = textureSample(redFloor, redSampler, v.uv.xy, 1);
  let least = redNeedles(v.uv.xy, 1.);
  if (v.uv.z < .5 && leaf.a < least) {
    discard;
  }
}

@fragment
fn redYoungFS(v: RedYoungOut) -> ZonePixel {
  let leaf = textureSampleBias(redFloor, redSampler, v.uv, 1, redPass());
  let stem = v.look.y > .5;
  let least = redNeedles(v.uv, g.sampling.x);
  if (!stem && leaf.a < least) {
    discard;
  }
  let view = redView(v.p);
  let face = normalize(v.n);
  let flat_ = select(-face, face, dot(face, view) > 0.);
  let out = 1. - v.uv.y;
  let twig = 1. - smoothstep(.05, .30, leaf.g);
  var paint =
    mix(
      vec3f(.034, .078, .024),
      vec3f(.086, .150, .038),
      saturate(.35 * v.look.x + .75 * smoothstep(.45, 1., leaf.r)),
    ) * (.45 + 1.1 * leaf.r);
  paint = mix(paint, vec3f(.105, .068, .042), .85 * twig);
  if (stem) {
    paint = mix(vec3f(.120, .088, .066), vec3f(.080, .095, .040), smoothstep(.6, 1., v.uv.y));
  }
  let n = normalize(flat_ + vec3f(leaf.r - .5, 0., leaf.b - .5) * select(.7, 0., stem));
  let rain = redRain();
  paint *= mix(1., .72, rain);
  let snow = redSnow(n, leaf.r) * select(1., .3, stem);
  paint = mix(paint, RED_SNOW, snow);
  let open = v.look.w * mix(.45, 1., max(select(out, 0., stem), v.look.z));
  return
    redPixel(
      RedMatter(
        paint,
        n,
        mix(.48, .25, rain),
        mix(.30, .9, rain),
        open,
        mix(.5, 1., open),
        select(.8 * leaf.g * (1. - snow), 0., stem),
      ),
      v.p,
      flat_,
      v.pos,
    );
}

// ---- Broken ends of stumps and snapped tops.
struct RedCut {
  @location(0) cut: vec4f,
} // tree, place along the axis, cells around, cells inward

struct RedCutSkin {
  p: vec3f,
  n: vec3f,
  at: vec4f,
} // bearing, share of the way to the heart, metres above the end, 1 on an old stump

// An old stump: slabs that still stand along one side of its rim, checks that
// run in from the bark, and a heart that has rotted into a bowl. stumpBowl in
// floor.ts is the same bowl.
fn redStumpTop(t: RedTree, a: f32, s: f32, R: f32) -> f32 {
  let d = t.own.x * 77.;
  let turn = a / (2. * PI) + .5;
  let count = max(8., round(2. * PI * R / .24));
  let place = turn * count + .8 * s;
  let c = hash(floor(place) - count * floor(floor(place) / count) + d);
  let point = 1. - .55 * pow(abs(2. * fract(place) - 1.), 1.6);
  let tall = smoothstep(.40, .95, .5 + .5 * sin(a + d) + .35 * (c - .5));
  let slab =
    (.10 + .75 * tall * c)
      * point
      * smoothstep(0., .035, s)
      * (1. - smoothstep(.07 + .10 * c, .16 + .22 * c, s));
  let lump = .12 * (noise(vec2f(cos(a), sin(a)) * R * (1. - s) * 4.1 + d) - .5) * smoothstep(.05, .2, s);
  let line =
    abs(fract(turn * 11. + .35 * sin(5. * s + d) + .2 * sin(a * 3. + d)) - .5) * 2. * PI * R * (1. - s) / 11.;
  let check =
    .14 * (1. - smoothstep(.01, .05, line)) * smoothstep(.02, .12, s) * (1. - smoothstep(.35, .60, s));
  return slab + lump - check - .30 * R * smoothstep(.12, .72, s);
}

fn redCutSkin(cut: RedCut, id: u32) -> RedCutSkin {
  let t = red.trees[u32(cut.cut.x)];
  let h = cut.cut.y;
  let around = u32(cut.cut.z);
  let a = 2. * PI * f32(id % (around + 1u)) / cut.cut.z;
  let s = f32(id / (around + 1u)) / cut.cut.w;
  let m = redFrame(t);
  let out = m[0] * cos(a) + m[2] * sin(a);
  let R = redShape(t, a, h).r;
  let old = t.wood.x == 1.;
  let q = vec2f(cos(a), sin(a));
  let jag =
    (noise(q * 4.7 + t.own.x * 50.) - .35) * 1.1 + .6 * (noise(q * 13. + t.own.x * 90. + 3. * s) - .5);
  var deep = R * (.42 * jag * smoothstep(0., .25, s) - .10 * s);
  if (old) {
    deep = redStumpTop(t, a, s, R);
  }
  // The rim meets the bark where it ends.
  let edge = R + redRelief(t, h) * (redBarkHeight(t, redGrain(t, a, h), a, h, R, .04) - RED_LEVEL);
  let n = normalize(m[1] + .5 * out * (noise(q * 9. + s * 7.) - .5));
  return
    RedCutSkin(
      redAxis(t, m, h) + out * mix(edge, R, smoothstep(0., .08, s)) * (1. - s) + m[1] * deep,
      n,
      vec4f(a, s, deep, select(0., 1., old)),
    );
}

struct RedCutOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) at: vec4f,
  @location(3) @interpolate(flat) seed: f32,
}

@vertex
fn redCutVS(cut: RedCut, @builtin(vertex_index) id: u32) -> RedCutOut {
  let s = redCutSkin(cut, id);
  let p = warp(s.p);
  return RedCutOut(clip(p), p, s.n, s.at, red.trees[u32(cut.cut.x)].own.x);
}

@vertex
fn redCutSun(cut: RedCut, @builtin(vertex_index) id: u32) -> @builtin(position) vec4f {
  return redSunPlace(warp(redCutSkin(cut, id).p));
}

@fragment
fn redCutFS(v: RedCutOut) -> ZonePixel {
  let px = redDx(v.p);
  let py = redDy(v.p);
  let pixel = max(length(px), length(py));
  let facet = normalize(cross(py, px));
  let fine =
    textureSampleBias(redFloor, redSampler, vec2f(v.p.x + .7 * v.p.z, v.p.y) / vec2f(.6, 1.4), 4, redPass());
  let litter = redLitterAt(v.p.xz, px.xz, py.xz);
  let face = normalize(mix(select(-facet, facet, dot(facet, redView(v.p)) > 0.), normalize(v.n), .35));
  let old = v.at.w;
  let broad = redSoft(v.p.xz * 1.7 + v.seed * 60.);
  var n = normalize(face + vec3f(fine.y - .5, 0., fine.z - .5) * 1.5);
  // Gray where the rain reaches, red rot toward the heart, and what has fallen in.
  var paint =
    redRotten(mix(.30 + .45 * fine.w, .05 + .45 * fine.w + .55 * smoothstep(.15, .6, v.at.y), old), fine.x);
  let bed = old * smoothstep(.45, .75, face.y) * smoothstep(.28, .50, v.at.y + .4 * (broad - .5));
  paint = mix(paint, litter.rgb, bed);
  var open = mix(.45, .95, fine.x) * mix(1., .55, old * smoothstep(.0, -.35, v.at.z));
  var thin = 0.;
  let much = old * red.bark.z * (1. - .6 * redSequoia());
  if (much > .02) {
    let skin =
      mossSkin(
        FEATHER,
        v.p,
        face,
        .8,
        saturate(.55 - .6 * dot(face, g.sun.xyz)),
        min(1., .35 + much * .8),
        1.,
        7. + 90. * v.seed,
        .7 * pixel,
      );
    let on =
      smoothstep(.15, .7, skin.cover)
        * smoothstep(.0, .25, .75 * face.y + .9 * (broad - .5) - mix(.95, .05, sqrt(much)))
        * (1. - .5 * bed);
    paint = mix(paint, max(redMossColor(skin, 1.), vec3f(.022, .034, .008)), on);
    n = normalize(mix(n, skin.normal, .8 * on));
    open = mix(open, .85, .6 * on);
    thin = .3 * on;
  }
  paint *= mix(1., .45, redRain());
  paint = mix(paint, RED_SNOW, redSnow(n, fine.x));
  return redPixel(RedMatter(paint, n, .85, .2, open, 1., thin), v.p, face, v.pos);
}
