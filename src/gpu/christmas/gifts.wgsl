/** What lies on the ground stays there. Only the tree above it sways. */
fn xmasLie(p: vec3f, id: u32) -> vec3f {
  return warp(xmas.trees[id].place.xyz + p);
}

/** Nearer to the eye than the stones it lies on. */
fn xmasNudge(p: vec3f, most: f32) -> vec3f {
  let toEye = scenePoint(g.eye.xyz) - p;
  let away = length(toEye);
  return p + toEye / away * min(most, .1 * away);
}

/** Clip space of what lies there. Stones and moss are rougher than the ground
 * that carries it, so its depth is a little nearer than its place. */
fn xmasLain(p: vec3f) -> vec4f {
  let q = clip(p);
  let near = clip(xmasNudge(p, .045));
  return vec4f(q.xy, near.z / near.w * q.w, q.w);
}

fn xmasStill(p: vec3f, id: u32) -> f32 {
  return xmasPixelSize(xmas.trees[id].place.xyz + p);
}

/** 0 to 3 are the colors of the theme, 4 is kraft paper, 5 is white. */
fn xmasGiftPaint(which: f32) -> vec3f {
  if (which > 4.5) {
    return vec3f(.86, .83, .77);
  }
  if (which > 3.5) {
    return vec3f(.42, .27, .145);
  }
  return xmasOwn(XMAS_GIFTS, 1u + u32(which)).rgb;
}

/** 1 inside of a shape that is `d` away. What gets finer than a pixel turns into its mean. */
fn xmasGiftInk(d: f32, px: f32) -> f32 {
  return sat(.5 - d / px);
}

fn xmasGiftFar(px: f32, size: f32) -> f32 {
  return smoothstep(.45, 1.1, px / size);
}

struct XmasGiftIn {
  @location(0) at: vec4f,
  @location(1) up: vec4f,
  @location(2) side: vec4f,
  @location(3) size: vec4f,
  @location(4) paint: vec4f,
  @location(5) more: vec4f,
  @builtin(vertex_index) index: u32,
}

struct XmasGiftOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) q: vec3f,
  @location(3) n: vec3f,
  @location(4) @interpolate(flat) up: vec4f,
  @location(5) @interpolate(flat) side: vec4f,
  @location(6) @interpolate(flat) size: vec4f,
  @location(7) @interpolate(flat) paint: vec4f,
  @location(8) @interpolate(flat) more: vec4f,
}

fn xmasGiftPower(x: f32, e: f32) -> f32 {
  return sign(x) * pow(abs(x) + 1e-6, e);
}

/** A box with round edges, a drum or a soft parcel, from the middle of its
 * underside over its walls to the middle of its top: place and normal. */
fn xmasGiftFace(index: u32, size: vec3f, shape: f32, columns: u32, edge: f32) -> array<vec3f, 2> {
  let n = columns / 4u;
  let arc = select(3u, 5u, columns > 16u);
  let i = (index % (columns + 1u)) % columns;
  let j = index / (columns + 1u);
  let corner = i / n;
  let a = (f32(corner) + f32(i % n) / f32(n - 1u)) * 1.570796;
  let dir = vec2f(cos(a), sin(a));
  let low = j <= arc;
  let k = select(j - arc - 1u, j - 1u, low);
  if (j == 0u) {
    return array<vec3f, 2>(vec3f(0.), vec3f(0., -1., 0.));
  }
  if (j == 2u * arc + 1u) {
    return array<vec3f, 2>(vec3f(0., size.y, 0.), vec3f(0., 1., 0.));
  }
  let b = (f32(k) / f32(arc - 1u) - select(0., 1., low)) * 1.570796;
  if (shape > 1.5 && shape < 2.5) {
    // Like a cushion, pulled in where the ribbon goes around.
    let c = 6.283185 * f32(i) / f32(columns);
    let t = (f32(j) / f32(2u * arc + 1u) - .5) * 3.14159;
    let flat = vec2f(xmasGiftPower(cos(c), .42), xmasGiftPower(sin(c), .42)) * pow(max(cos(t), 0.), .5);
    let tie = exp(-pow(flat.x * 4.5, 2.)) + exp(-pow(flat.y * 4.5, 2.));
    let y = .5 + .5 * xmasGiftPower(sin(t), .85) * (1. - .17 * sat(tie));
    let m =
      vec3f(
        xmasGiftPower(cos(c), 1.4) * size.y / size.x * .5,
        1.3 * xmasGiftPower(sin(t), 1.15),
        xmasGiftPower(sin(c), 1.4) * size.y / size.z * .5,
      );
    return
      array<vec3f, 2>(
        vec3f(flat.x * size.x, y * size.y, flat.y * size.z),
        normalize(m + vec3f(0., 1e-3, 0.)),
      );
  }
  let round = select(edge, size.x, shape > .5 && shape < 1.5);
  let core =
    (size.xz - round) * vec2f(select(1., -1., corner == 1u || corner == 2u), select(1., -1., corner >= 2u));
  let flat = core + dir * (round - edge + edge * cos(b));
  let y = select(size.y - edge + edge * sin(b), edge + edge * sin(b), low);
  return array<vec3f, 2>(vec3f(flat.x, y, flat.y), vec3f(cos(b) * dir.x, sin(b), cos(b) * dir.y));
}

fn xmasGiftEdge(size: vec3f) -> f32 {
  return clamp(.035 * min(size.y, 2. * min(size.x, size.z)), .003, .009);
}

@vertex
fn xmasGiftVS(v: XmasGiftIn) -> XmasGiftOut {
  let id = u32(v.at.w);
  let q = xmasGiftFace(v.index, v.size.xyz, v.up.w, u32(v.more.x), xmasGiftEdge(v.size.xyz));
  let local = v.at.xyz + mat3x3f(v.side.xyz, v.up.xyz, cross(v.side.xyz, v.up.xyz)) * q[0];
  let p = xmasLie(local, id);
  return
    XmasGiftOut(xmasLain(p), p, local, q[0], q[1], v.up, v.side, v.size, v.paint, vec4f(v.more.yzw, v.at.w));
}

@vertex
fn xmasGiftSun(v: XmasGiftIn) -> @builtin(position) vec4f {
  let q = xmasGiftFace(v.index, v.size.xyz, v.up.w, u32(v.more.x), xmasGiftEdge(v.size.xyz));
  return
    xmasSunPlace(v.at.xyz + mat3x3f(v.side.xyz, v.up.xyz, cross(v.side.xyz, v.up.xyz)) * q[0], u32(v.at.w));
}

fn xmasGiftStar(q: vec2f, r: f32) -> f32 {
  let a = abs(fract(atan2(q.x, q.y) / 1.2566371 + .5) - .5) * 1.2566371;
  let p = length(q) * vec2f(cos(a), sin(a));
  // From a point of the star to the next hollow.
  let tip = vec2f(r, 0.);
  let dent = .44 * r * vec2f(.809, .588);
  let way = normalize(dent - tip);
  return dot(p - tip, vec2f(-way.y, way.x)) * -1.;
}

fn xmasGiftTree(q: vec2f, r: f32) -> f32 {
  // Three skirts, one above the other, and a short trunk.
  let y = q.y / r;
  let tier = clamp(floor((y + .75) / .55), 0., 2.);
  let top = -.75 + .55 * (tier + 1.) + .24 * (2. - tier) * .5;
  let wide = (.72 - .17 * tier) * sat((top - y) / (.55 + .12 * (2. - tier)));
  let body = max(abs(q.x) / r - wide, max(-.75 - y, y - 1.02)) * .8;
  return min(body, max(abs(q.x) / r - .11, abs(y + .85) - .13)) * r;
}

/** How much of the second color (x) and of the third (y) a printed paper shows. */
fn xmasGiftPrint(uv: vec2f, kind: f32, px: f32, scale: f32) -> vec2f {
  if (kind < .5 || kind > 5.5) {
    return vec2f(0.);
  }
  if (kind < 1.5) {
    // stripes, a broad one and a fine one
    let d = abs(fract(uv.x / (.052 * scale)) - .5) * .052 * scale;
    let broad = mix(xmasGiftInk(d - .0085 * scale, px), .33, xmasGiftFar(px, .02 * scale));
    let fine =
      mix(xmasGiftInk(abs(d - .0145 * scale) - .0014 * scale, px), .11, xmasGiftFar(px, .006 * scale));
    return vec2f(broad, fine);
  }
  if (kind > 4.5) {
    // plaid
    let cell = .075 * scale;
    let d = abs(fract(uv / cell) - .5) * cell;
    let band = vec2f(xmasGiftInk(d.x - .013 * scale, px), xmasGiftInk(d.y - .013 * scale, px));
    let thin =
      vec2f(
        xmasGiftInk(abs(d.x - .026 * scale) - .0012 * scale, px),
        xmasGiftInk(abs(d.y - .026 * scale) - .0012 * scale, px),
      );
    return
      vec2f(
        mix((band.x + band.y) * .5, .35, xmasGiftFar(px, .03 * scale)),
        mix(max(thin.x, thin.y), .1, xmasGiftFar(px, .005 * scale)),
      );
  }
  let cell = select(select(.062, .05, kind < 3.5), .036, kind < 2.5) * scale;
  let g0 = uv / cell;
  let row = floor(g0.y);
  let g1 = vec2f(g0.x + .5 * fract(row * .5) * 2., g0.y);
  let own = floor(g1);
  let q = (fract(g1) - .5) * cell;
  if (kind < 2.5) {
    return vec2f(mix(xmasGiftInk(length(q) - .27 * cell, px), .23, xmasGiftFar(px, .5 * cell)), 0.);
  }
  if (kind < 3.5) {
    let turn = 6.28 * hash(own.x * 7.3 + own.y * 31.7);
    let size = cell * (.3 + .14 * hash(own.x * 3.1 + own.y * 17.));
    let s = vec2f(q.x * cos(turn) - q.y * sin(turn), q.x * sin(turn) + q.y * cos(turn));
    return vec2f(mix(xmasGiftInk(xmasGiftStar(s, size), px), .15, xmasGiftFar(px, .6 * cell)), 0.);
  }
  let other = step(.72, hash(own.x * 5.7 + own.y * 13.3));
  let tree =
    mix(
      xmasGiftInk(xmasGiftTree(q - vec2f(0., -.02 * cell), .36 * cell), px),
      .2,
      xmasGiftFar(px, .6 * cell),
    );
  return
    select(
      vec2f(tree, 0.),
      vec2f(0., mix(xmasGiftInk(xmasGiftStar(q, .3 * cell), px), .15, xmasGiftFar(px, .6 * cell))),
      other > .5,
    );
}

/** Slope of small creases in paper, along both of its directions. */
fn xmasGiftCrease(uv: vec2f) -> vec2f {
  let h = noise(uv);
  return vec2f(noise(uv + vec2f(.4, 0.)) - h, noise(uv + vec2f(0., .4)) - h);
}

/** Snow that has settled on something of the heap, more of it out from under the tree. */
fn xmasGiftSnow(local: vec3f, up: f32, id: u32) -> f32 {
  let snow = xmas.more.x;
  if (snow <= 0.) {
    return 0.;
  }
  let out = smoothstep(.35, 1.05, length(local.xz) / xmas.trees[id].form.x);
  let grain = .5 * noise(local.xz * 9. + 7.) + .3 * noise(local.xz * 31.) + .2 * noise(local.xz * 90.);
  return
    smoothstep(.0, .17, smoothstep(.45, .95, up) * snow * (.62 + .5 * out) + grain * .7 - .76) * smoothstep(
      .3,
      .7,
      up,
    );
}

@fragment
fn xmasGiftFS(v: XmasGiftOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let id = u32(v.more.w);
  let px = max(xmasPixelSize(v.p), 1e-4);
  let size = v.size.xyz;
  let q = v.q;
  var n = normalize(v.n);
  let shape = v.up.w;
  let wall = abs(n);
  let scale = clamp(2.6 * min(size.x, size.z) + .45, .6, 1.5);
  var uv = vec2f(q.x, 0.);
  var dent = 0.;
  var lean = vec3f(0.);
  var lid = 0.;
  if (shape < .5) {
    if (wall.x > max(wall.y, wall.z)) {
      // The folded end: the sides are tucked in first, then the upper flap comes
      // down and the lower one over it, each cut off at 45 degrees.
      let e = size.z - abs(q.z);
      let t = size.y - q.y;
      let far = min(.62 * size.y, 1.1 * size.z);
      let lower = min((e - q.y) * .707, far - q.y);
      let upper = min((e - t) * .707, far - t);
      let line = max(.0022, .8 * px);
      let strong = .55 * min(1., .0034 / line);
      if (lower > 0.) {
        uv = vec2f(size.x + q.y, q.z);
        lean = vec3f(0., -.13, 0.);
        dent = -.25 * strong * exp(-lower / line);
      } else if (upper > 0.) {
        uv = vec2f(size.x + t, q.z);
        lean = vec3f(0., .1, 0.);
        dent = strong * exp(lower / line);
      } else {
        uv = vec2f(size.x + e, q.y);
        lean = vec3f(0., 0., -.2 * sign(q.z));
        dent = strong * exp(max(lower, upper) / line) + .16;
      }
    } else if (wall.y > wall.z) {
      uv = vec2f(q.x, size.y + size.z - q.z);
    } else {
      uv = vec2f(q.x, select(-q.y, q.y, n.z > 0.));
    }
  } else if (shape < 1.5) {
    if (wall.y > .7) {
      uv = q.xz;
    } else {
      uv = vec2f(atan2(q.z, q.x) * size.x, q.y);
    }
    // A lid with a rim that stands out a little.
    lid = step(size.y - max(.3 * size.y, .02), q.y);
    let rim = size.y - max(.3 * size.y, .02) - q.y;
    if (rim > 0. && wall.y < .7) {
      dent = .6 * exp(-rim / max(.005, px));
    } else if (wall.y < .7) {
      n = normalize(n + vec3f(0., -.35 * exp(rim / max(.002, px)), 0.));
    }
  } else {
    uv = q.xz * 1.1;
  }
  let foil = v.paint.w;
  let kraft = v.paint.x > 3.5 && v.paint.x < 4.5;
  let printed = xmasGiftPrint(uv + v.size.w * .37, v.side.w, px, scale) * (1. - lid);
  var paint =
    mix(
      mix(xmasGiftPaint(v.paint.x), xmasGiftPaint(v.paint.y), printed.x),
      xmasGiftPaint(v.paint.z),
      printed.y,
    );
  if (lid > .5) {
    paint = xmasGiftPaint(v.paint.y);
  }
  let near = 1. - smoothstep(.0015, .006, px);
  if (kraft) {
    paint *= .86 + .28 * mix(.5, noise(uv * vec2f(700., 160.)), near);
  }
  // Paper is never quite flat. It is creased most along the edges and folds.
  let edge = min(min(size.x - abs(q.x), size.z - abs(q.z)), min(q.y, size.y - q.y));
  let soft = step(1.5, shape);
  let creases =
    xmasGiftCrease(uv * 42. + 31. * v.size.w) * (.32
      + .5 * exp(-max(edge, 0.) / .02)
      + 2.4 * soft) + xmasGiftCrease(uv * 11. + 13. * v.size.w) * (.5 + 1.6 * soft);
  let crumple = creases * mix(.55, 1.05, foil) * mix(.45, 1., near) * (1. - lid);
  n =
    normalize(
      n
        + lean * select(1., .6, foil > .5)
        + vec3f(crumple.x, 0., crumple.y) * wall.y
        + vec3f(crumple.x, crumple.y, 0.) * wall.z
        + vec3f(0., crumple.y, crumple.x) * wall.x,
    );
  var m = xmasPlain(paint, n);
  m.rough = select(mix(.42, .2, foil), .86, kraft);
  m.metal = .88 * foil;
  m.coat = select(mix(.55, 1., foil), .08, kraft);
  // The ribbon around it, a band each way.
  let band = v.more.x;
  if (band > .5) {
    let twine = band > 3.5;
    let half = select(clamp(.075 * 2. * min(size.x, size.z), .007, .02), .0022, twine);
    let off = v.more.z;
    var d = 1.;
    if (wall.x < .75) {
      d = abs(q.x - off * size.x) - half;
    }
    if (band < 1.5 || band > 2.5) {
      if (wall.z < .75) {
        d = min(d, abs(q.z - .6 * off * size.z) - half);
      }
    }
    if (twine) {
      d =
        min(
          d,
          min(
            select(1., abs(q.x - off * size.x - .007) - half, wall.x < .75),
            select(1., abs(q.z - .6 * off * size.z - .007) - half, wall.z < .75),
          ),
        );
    }
    let on = xmasGiftInk(d, max(px, .0006)) * select(1., min(1., half / px * 1.6), twine);
    dent =
      max(dent * (1. - on), .5 * (1. - on) * exp(-max(d, 0.) / max(.0035, .8 * px)) * min(1., .006 / px));
    let rib = cos(d * 2600.) * .1 * (1. - smoothstep(.0003, .0009, px));
    let color = select(xmasGiftPaint(v.paint.z), vec3f(.62, .46, .27), twine);
    m.paint = mix(m.paint, color * (.9 + .3 * smoothstep(-half, 0., d)), on);
    m.n =
      normalize(
        mix(
          m.n,
          normalize(v.n) + vec3f(rib, .25 * rib, rib) * (1. - wall) + .35 * creases.xyx * (1. - wall),
          on,
        ),
      );
    m.rough = mix(m.rough, select(.34, .9, twine), on);
    m.metal = mix(m.metal, select(.35, 0., twine), on);
    m.coat = mix(m.coat, select(.9, 0., twine), on);
  }
  m.paint *= 1. - sat(dent);
  m.n = mat3x3f(v.side.xyz, v.up.xyz, cross(v.side.xyz, v.up.xyz)) * m.n;
  // Less light gets in near the ground, on sides that look at the trunk, and deep under the boughs.
  let out = length(v.local.xz) / xmas.trees[id].form.x;
  m.open =
    mix(.5, 1., smoothstep(0., .45, q.y / max(.1, size.y)))
      * mix(.55, 1., smoothstep(.2, 1., out))
      * (.8 + .2 * dot(m.n.xz, normalize(v.local.xz + 1e-4)));
  let snow = xmasGiftSnow(v.local, m.n.y, id);
  m.paint = mix(m.paint, XMAS_SNOW, snow);
  m.rough = mix(m.rough, .8, snow);
  m.metal *= 1. - snow;
  m.coat *= 1. - .8 * snow;
  return xmasPixel(m, v.p, v.local, id, 41., v.pos);
}

// Snow that has settled as a cushion on a present.
@vertex
fn xmasGiftCapVS(v: XmasGiftIn) -> XmasGiftOut {
  let id = u32(v.at.w);
  let deep = v.size.y * smoothstep(.22, 1., xmas.more.x);
  let size = vec3f(v.size.x, max(deep, .001), v.size.z);
  let q = xmasGiftFace(v.index, size, v.up.w, u32(v.more.x), min(.49 * size.y, .02));
  let way = vec2f(q[1].x, q[1].z);
  let wave = noise(v.at.xz * 31. + q[0].xz * 26.) - .5;
  let bulge =
    vec3f(way.x, 0., way.y) * (.014 * wave - .003) + vec3f(
      0.,
      select(0., .5 * wave * size.y, q[0].y > .6 * size.y),
      0.,
    );
  let local = v.at.xyz + mat3x3f(v.side.xyz, v.up.xyz, cross(v.side.xyz, v.up.xyz)) * (q[0] + bulge);
  let p = xmasLie(local, id);
  return
    XmasGiftOut(
      select(xmasLain(p), vec4f(0., 0., -1., 1.), deep < .002),
      p,
      local,
      q[0],
      q[1],
      v.up,
      v.side,
      vec4f(size, v.size.w),
      v.paint,
      vec4f(v.more.yzw, v.at.w),
    );
}

fn xmasGroundSnow(local: vec3f, n: vec3f, px: f32) -> XmasMatter {
  let soft =
    xmasGiftCrease(local.xz * 19.) * .9 + xmasGiftCrease(local.xz * 90.)
      * .35
      * (1. - smoothstep(.002, .008, px));
  var m = xmasPlain(XMAS_SNOW, normalize(n + vec3f(soft.x, 0., soft.y)));
  m.rough = .75;
  m.coat = .12;
  m.thin = .25;
  return m;
}

@fragment
fn xmasGiftCapFS(v: XmasGiftOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let n = mat3x3f(v.side.xyz, v.up.xyz, cross(v.side.xyz, v.up.xyz)) * normalize(v.n);
  var m = xmasGroundSnow(v.local, n, xmasPixelSize(v.p));
  m.open = .75 + .25 * sat(n.y);
  return xmasPixel(m, v.p, v.local, u32(v.more.w), 41., v.pos);
}

// Ribbons: the loops of a bow, its tails and curls, the knot, and a small tag.
struct XmasBowIn {
  @location(0) at: vec4f,
  @location(1) up: vec4f,
  @location(2) side: vec4f,
  @location(3) form: vec4f,
  @location(4) more: vec4f,
  @location(5) paint: vec4f,
  @builtin(vertex_index) index: u32,
}

struct XmasBowOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) uv: vec2f,
  @location(4) @interpolate(flat) look: vec4f,
  @location(5) @interpolate(flat) id: u32,
}

/** A ribbon that lies on the face from the knot outward and falls over the edge,
 * `far` away: how far out, and how high over the face. */
fn xmasTrail(x: f32, far: f32) -> vec2f {
  let r = .012;
  let over = x - (far - r);
  if (over <= 0.) {
    return vec2f(x, 0.);
  }
  let turn = min(over / r, 1.35);
  let rest = max(0., over - 1.35 * r);
  return vec2f(far - r + r * sin(turn) + rest * .22, -r * (1. - cos(turn)) - rest * .975);
}

/** The middle line of a ribbon at `t`: out, up and across, and half its width. */
fn xmasRibbonLine(t: f32, kind: f32, form: vec4f, more: vec4f) -> vec4f {
  let long = form.x;
  if (kind < .5) {
    // a loop
    let b = .785398 * sin(3.14159 * (t - .5));
    let r = long * sqrt(max(0., cos(2. * b)));
    let a = form.z + more.x * b;
    return
      vec4f(
        r * cos(a),
        max(.002, r * sin(a) + .004),
        more.y * sin(3.14159 * t) * r,
        form.y * mix(.3, 1., smoothstep(0., .5 * long, r)),
      );
  }
  if (kind < 1.5) {
    // a tail with a notch
    let q = xmasTrail(t * long, more.x);
    let wave = .5 - .5 * cos(6.283 * (t * 1.6 + more.z));
    return
      vec4f(
        q.x,
        q.y + .004 + .13 * form.y * 3. * wave * smoothstep(0., .2, t),
        more.y * t * t * long,
        form.y * mix(.4, 1., smoothstep(0., .16, t)),
      );
  }
  if (kind < 2.5) {
    // a curl
    let turns = 6.283185 * more.y * t;
    let r = form.z * (.55 + .45 * sin(3.14159 * min(1., t * 1.2)));
    let q = xmasTrail(t * long, more.x);
    return
      vec4f(
        q.x + r * .35 * sin(turns * .5),
        q.y + .003 + r * (1. - cos(turns + more.z)),
        r * sin(turns + more.z) * 1.1,
        form.y * (1. - .6 * smoothstep(.85, 1., t)),
      );
  }
  if (kind < 3.5) {
    // the knot
    let a = mix(-.35, 3.49, t);
    return vec4f(long * cos(a), long * .95 * max(0., sin(a)) + .002, 0., form.y * (1. - .16 * sin(a)));
  }
  // The tag on its string
  let on = smoothstep(.2, .3, t);
  return
    vec4f(
      t * long,
      .006 + .02 * long * sin(3. * t),
      .1 * long * (1. - t),
      mix(.0009, form.y, smoothstep(.2, .36, t)),
    );
}

@vertex
fn xmasBowVS(v: XmasBowIn) -> XmasBowOut {
  let id = u32(v.at.w);
  let columns = u32(v.paint.y);
  let t = f32(v.index % (columns + 1u)) / v.paint.y;
  let across = f32(v.index / (columns + 1u)) - 1.;
  let kind = v.up.w;
  let here = xmasRibbonLine(t, kind, v.form, v.more);
  let before = xmasRibbonLine(max(0., t - .02), kind, v.form, v.more);
  let after = xmasRibbonLine(min(1., t + .02), kind, v.form, v.more);
  let along = normalize(after.xyz - before.xyz + vec3f(1e-6, 0., 0.));
  // Across the ribbon: level, and square to the line.
  let wide = normalize(vec3f(0., 0., 1.) - along * along.z);
  var q = here.xyz + wide * across * max(here.w, .55 * xmasStill(v.at.xyz, id));
  if (kind > .5 && kind < 1.5 && across == 0. && t == 1.) {
    q -= along * here.w * .9;
  }
  // A ribbon arches a little across its width.
  let n = cross(wide, along);
  q += n * select(.1, .02, kind > 3.5) * here.w * (1. - across * across);
  let axes = mat3x3f(v.side.xyz, v.up.xyz, cross(v.side.xyz, v.up.xyz));
  let local = v.at.xyz + axes * q;
  let p = xmasLie(local, id);
  return
    XmasBowOut(
      xmasLain(p),
      p,
      local,
      axes * (n + wide * across * .28),
      vec2f(t, across),
      vec4f(kind, v.paint.x, v.paint.zw),
      id,
    );
}

@fragment
fn xmasBowFS(v: XmasBowOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let view = xmasView(v.p);
  let px = xmasPixelSize(v.p);
  var n = normalize(v.n);
  let inner = dot(n, view) < 0.;
  n = select(n, -n, inner);
  let kind = v.look.x;
  var m = xmasPlain(xmasGiftPaint(v.look.y), n);
  if (kind > 3.5) {
    m.paint = mix(vec3f(.5, .36, .2), vec3f(.8, .74, .62), step(.2, v.uv.x));
    let t = (v.uv.x - .36) / .64;
    let hole = length(vec2f((v.uv.x - .32) * 2.2, v.uv.y * .55)) - .07;
    let line =
      step(abs(v.uv.y), .62 - .3 * step(.6, t))
        * step(.18, t)
        * (1. - smoothstep(.02, .05, abs(fract(t * 4.) - .5) - .04))
        * step(t, .85);
    m.paint *= 1. - .75 * line * (1. - smoothstep(.0012, .003, px));
    m.paint = mix(m.paint, vec3f(.03), sat(-hole * 40.) * step(.24, v.uv.x));
    m.rough = .8;
    m.coat = .1;
  } else {
    let wired = smoothstep(.72, .9, abs(v.uv.y)) * (1. - smoothstep(.001, .004, px));
    m.paint *= select(1., .6, inner && kind < .5) * (1. + .3 * wired);
    m.rough = .3 + .12 * wired;
    m.metal = .4;
    m.coat = .95;
    // Deep in the bow it is dark.
    m.open = mix(.4, 1., smoothstep(.02, .4, min(v.uv.x, select(1., 1. - v.uv.x, kind < .5))));
  }
  let snow = xmasGiftSnow(v.local, n.y, v.id) * .8;
  m.paint = mix(m.paint, XMAS_SNOW, snow);
  m.coat *= 1. - snow;
  m.metal *= 1. - snow;
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}

// The cloth around the foot.
struct XmasSkirtIn {
  @location(0) a: vec4f,
  @location(1) b: vec4f,
  @location(2) c: vec4f,
  @location(3) d: vec4f,
  @location(4) e: vec4f,
  @location(5) f: vec4f,
  @location(6) h: vec4f,
  @location(7) i: vec4f,
  @location(8) place: vec4f, // column and ring, tree, size: below 0 under a toy train
  @location(9) loose: vec4f,
  @builtin(vertex_index) index: u32,
}

struct XmasSkirtOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) uv: vec4f,
  @location(4) @interpolate(flat) id: u32,
  @location(5) @interpolate(flat) sewn: f32,
}

fn xmasSkirtBlend(t: f32) -> vec4f {
  let s = t * t;
  let c = s * t;
  return .5 * vec4f(-c + 2. * s - t, 3. * c - 5. * s + 2., -3. * c + 4. * s + t, c - s);
}

const XMAS_SKIRT = vec2f(48., 10.);

/** A point of the cloth, and how high it is in its folds, from -1 to 1. */
fn xmasSkirtPoint(v: XmasSkirtIn, t: vec2f) -> vec4f {
  let w = xmasSkirtBlend(t.x);
  let q =
    mat4x2f(
      mat4x2f(v.a.xy, v.a.zw, v.b.xy, v.b.zw) * w,
      mat4x2f(v.c.xy, v.c.zw, v.d.xy, v.d.zw) * w,
      mat4x2f(v.e.xy, v.e.zw, v.f.xy, v.f.zw) * w,
      mat4x2f(v.h.xy, v.h.zw, v.i.xy, v.i.zw) * w,
    ) * xmasSkirtBlend(t.y);
  let a = (v.place.x + t.x) / XMAS_SKIRT.x * 6.283185;
  let s = (v.place.y + t.y) / XMAS_SKIRT.y;
  let own = xmas.trees[u32(v.place.z)].form.z * 40.;
  let free = mix(mix(v.loose.x, v.loose.y, t.x), mix(v.loose.z, v.loose.w, t.x), t.y);
  // Broad folds that open toward the edge, and small gathers around the trunk.
  let broad =
    sin(a * 11. + 1.7 * sin(a * 4. + own) + own) * .62 + .38 * sin(
      a * 19. + 2.2 * sin(a * 3. - own) + 3. * s,
    );
  let small = sin(a * 31. + 1.4 * sin(a * 5. + own));
  let fold = mix(small, broad, smoothstep(.12, .45, s)) * mix(.35, 1., free);
  let tall =
    abs(v.place.w) * (.036 * pow(s, 1.4) * free + .008
      * smoothstep(0., .08, s)
      * (1. - smoothstep(.2, .55, s)));
  let r = q.x + tall * .45 * fold;
  return vec4f(r * cos(a), q.y + tall * (.8 + fold), r * sin(a), fold * smoothstep(0., .1, s));
}

@vertex
fn xmasSkirtVS(v: XmasSkirtIn) -> XmasSkirtOut {
  let id = u32(v.place.z);
  let t = vec2f(f32(v.index % 5u), f32(v.index / 5u)) / 4.;
  let here = xmasSkirtPoint(v, t);
  let local = here.xyz;
  let n =
    normalize(
      cross(
        xmasSkirtPoint(v, t + vec2f(0., .08)).xyz - local,
        local - xmasSkirtPoint(v, t + vec2f(.08, 0.)).xyz,
      ),
    );
  let p = xmasLie(local, id);
  return
    XmasSkirtOut(
      xmasLain(p),
      p,
      local,
      n,
      vec4f((v.place.xy + t) / XMAS_SKIRT, abs(v.place.w), here.w),
      id,
      step(0., v.place.w),
    );
}

@fragment
fn xmasSkirtFS(v: XmasSkirtOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let px = max(xmasPixelSize(v.p), 1e-4);
  let view = xmasView(v.p);
  let own = xmasOwn(XMAS_GIFTS, 0u);
  var n = normalize(v.n);
  n = select(n, -n, dot(n, view) < 0.);
  let s = v.uv.y;
  let r = length(v.local.xz);
  let long = s * v.uv.z;
  let near = 1. - smoothstep(.0015, .006, px);
  let fuzz =
    xmasGiftCrease(v.local.xz * 150.) * near
      + xmasGiftCrease(v.local.xz * 27.) * .8
      + xmasGiftCrease(v.local.xz * 9. + 3.) * 1.1;
  // Velvet is dark where one looks into it, and lighter where the nap was brushed.
  let nap = .6 * noise(v.local.xz * 7. + 17.) + .4 * noise(v.local.xz * 23.);
  let dye = xmasGiftPaint(own.x);
  var paint = mix(vec3f(dot(dye, vec3f(.3, .59, .11))), dye, .84) * (.36 + .44 * nap);
  // A row of small trees and stars sewn on, between two seams.
  let many = max(12., round(6.283 * v.uv.z * .8 / .17));
  let cell = 6.283 * .8 * v.uv.z / many;
  let at = vec2f((fract(v.uv.x * many) - .5) * cell, .8 * v.uv.z - long);
  let star = fract(floor(v.uv.x * many) * .5) > .25;
  let sewn = select(xmasGiftTree(at, .36 * cell), xmasGiftStar(at, .33 * cell), star);
  let patch0 = mix(xmasGiftInk(sewn, px), .25 * step(abs(at.y), .3 * cell), xmasGiftFar(px, .2 * cell));
  let seam = min(abs(long - .8 * v.uv.z - .55 * cell), abs(long - .8 * v.uv.z + .55 * cell));
  let stitch =
    xmasGiftInk(seam - .0022, px)
      * smoothstep(.2, .35, abs(fract(v.uv.x * many * 6.) - .5))
      * min(1., .0044 / px);
  // Under a track the sewn row would show in pieces between the sleepers.
  let motif = max(patch0, stitch) * v.sewn;
  paint = mix(paint, xmasGiftPaint(own.z), motif);
  let raised = v.sewn * (1. - motif) * exp(-abs(sewn) / max(.004, px)) * .3;
  // A plush edge
  let trim = smoothstep(-.6 * px, .6 * px, long - .925 * v.uv.z);
  let tuft = .75 + .5 * noise(v.local.xz * 70.);
  paint =
    mix(
      paint * (1. - raised) * (1. - .22 * near + .44 * near * noise(v.local.xz * 260.)),
      xmasGiftPaint(own.y) * tuft,
      trim,
    );
  paint *= 1. - .45 * exp(-abs(long - .925 * v.uv.z) / max(.006, px)) * (1. - trim);
  var m = xmasPlain(paint, normalize(n + vec3f(fuzz.x, 0., fuzz.y) * mix(.7, 2.2, trim)));
  m.rough = .95;
  m.coat = 0.;
  // Felt and velvet shine softly where one looks along them.
  m.paint *= 1. + 1.5 * pow(1. - sat(dot(n, view)), 2.5);
  // Little light gets down between the folds, and under the hem.
  m.paint *= mix(.38, 1., smoothstep(-1.05, .35, v.uv.w));
  m.open = mix(.45, 1., smoothstep(.15, 1., r / xmas.trees[v.id].form.x));
  m.paint = mix(m.paint, XMAS_SNOW, xmasGiftSnow(v.local, n.y, v.id));
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}

// The stand: a ring around the sawn trunk, its screws, and four legs that each find the ground.
struct XmasStandOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) @interpolate(flat) look: vec4f,
}

@vertex
fn xmasStandVS(
  @builtin(vertex_index) index: u32,
  @location(0) what: vec4f,
  @location(1) form: vec4f,
) -> XmasStandOut {
  let id = u32(what.x);
  let a = 6.283185 * f32(index % 9u) / 8.;
  let t = f32(index / 9u) / 8.;
  let edge = vec2f(xmasGiftPower(cos(a), .4), xmasGiftPower(sin(a), .4));
  let round = vec2f(cos(a), sin(a));
  let out = vec3f(cos(what.z), 0., sin(what.z));
  let across = vec3f(-out.z, 0., out.x);
  var local: vec3f;
  var n: vec3f;
  if (what.y < .5) {
    // the ring: over its rim from the inside to the outside
    let b = 6.283185 * t;
    let dir = vec3f(cos(b), 0., sin(b));
    local = dir * (form.x + form.z * .5 * edge.x) + vec3f(0., form.y + form.w * edge.y, 0.);
    n = dir * round.x + vec3f(0., round.y, 0.);
  } else if (what.y < 1.5) {
    // a leg: from the ring outward, bent down to its foot
    let bend = smoothstep(.1, .95, t);
    let at = vec2f(mix(form.x, form.z, 1. - pow(1. - t, 1.35)), mix(form.y, form.w, pow(bend, 1.3)));
    let thick = .1 * form.x + .006;
    local =
      out * (at.x + thick * edge.y * bend)
        + vec3f(0., at.y + thick * edge.y * (1. - .6 * bend), 0.)
        + across * edge.x * thick * mix(1.5, 2.3, t);
    n = normalize(across * round.x + (vec3f(0., 1., 0.) + out * bend) * round.y);
  } else {
    // a screw with a bar through its end
    let x = mix(.9 * form.x, form.x + form.z, t);
    let thick = form.w * select(1., 2.2, t > .8);
    local = out * x + vec3f(0., form.y + thick * round.y, 0.) + across * thick * round.x;
    n = across * round.x + vec3f(0., round.y, 0.);
  }
  let p = xmasLie(local, id);
  return XmasStandOut(xmasLain(p), p, local, n, vec4f(what.xyw, 0.));
}

@fragment
fn xmasStandFS(v: XmasStandOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let wood = v.look.z > .5 && v.look.y > .5 && v.look.y < 1.5;
  let grain = noise(vec2f(atan2(v.local.z, v.local.x) * 40., length(v.local.xz) * 18.));
  var m =
    xmasPlain(select(vec3f(.028, .034, .03), vec3f(.36, .2, .09) * (.6 + .7 * grain), wood), normalize(v.n));
  m.rough = select(.45, .75, wood);
  m.coat = select(.7, .2, wood);
  m.open = .5;
  return xmasPixel(m, v.p, v.local, u32(v.look.x), 41., v.pos);
}

// What lies on the ground without a body of its own: soft shade under the tree, needles and snow.
struct XmasGroundIn {
  @location(0) place: vec4f,
  @location(1) a: vec4f,
  @location(2) b: vec4f,
  @location(3) c: vec4f,
  @location(4) d: vec4f,
  @location(5) e: vec4f,
  @location(6) f: vec4f,
  @location(7) h: vec4f,
  @location(8) i: vec4f,
  @location(9) j: vec4f,
  @builtin(vertex_index) index: u32,
}

struct XmasGroundOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) cover: f32,
  @location(4) @interpolate(flat) id: u32,
}

@vertex
fn xmasGroundVS(v: XmasGroundIn) -> XmasGroundOut {
  let id = u32(v.place.w);
  var all = array<vec4f, 9>(v.a, v.b, v.c, v.d, v.e, v.f, v.h, v.i, v.j);
  let x = v.index % 4u;
  let z = v.index / 4u;
  let k = (z + 1u) * 6u + x + 1u;
  let here = all[k / 4u][k % 4u];
  let y = floor(here) * .001;
  let slope =
    vec2f(
      floor(all[(k + 1u) / 4u][(k + 1u) % 4u]) - floor(all[(k - 1u) / 4u][(k - 1u) % 4u]),
      floor(all[(k + 6u) / 4u][(k + 6u) % 4u]) - floor(all[(k - 6u) / 4u][(k - 6u) % 4u]),
    )
      * .0005
      / v.place.z;
  let deep = .03 * smoothstep(.4, 1., xmas.more.x) * fract(here);
  let local = vec3f(v.place.x + f32(x) * v.place.z, y + deep, v.place.y + f32(z) * v.place.z);
  let p = xmas.trees[id].place.xyz + local;
  return
    XmasGroundOut(
      clip(warp(xmasNudge(p, .065))),
      p,
      local,
      normalize(vec3f(-slope.x, 1., -slope.y)),
      fract(here) / .9,
      id,
    );
}

/** Fallen needles in cells of a hand's breadth: how much of one covers this place, and its shade. */
fn xmasGroundNeedles(p: vec2f, px: f32) -> vec2f {
  let cell = .03;
  let own = floor(p / cell);
  let r = hash(own.x * 12.7 + own.y * 37.3 + 3.);
  let turn = 6.283 * hash(own.x * 5.1 + own.y * 71.9);
  let q = (fract(p / cell) - .5 - vec2f(r - .5, .5 - hash(r * 91.)) * .3) * cell;
  let along = vec2f(cos(turn), sin(turn));
  let d = max(abs(dot(q, vec2f(-along.y, along.x))) - .0007, abs(dot(q, along)) - .0095);
  let wide = max(px, .0004);
  return vec2f(xmasGiftInk(d, wide) * min(1., .0014 / px * 1.4) * step(.3, r), r);
}

@fragment
fn xmasGroundFS(v: XmasGroundOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let tree = xmas.trees[v.id];
  let r = length(v.local.xz) / tree.form.x;
  let px = max(xmasPixelSize(v.p), 1e-4);
  let cover = sat(v.cover);
  // The patch of snow around the foot grows outward. It ends in lobes and crumbs, not in a mist.
  let patchy =
    .5 * noise(v.local.xz * 4. + 11.)
      + .27 * noise(v.local.xz * 13.)
      + .15 * noise(v.local.xz * 41.)
      + .08 * noise(v.local.xz * 130.);
  let deep =
    1.1 * (mix(.55, 1.7, smoothstep(.45, 1., xmas.more.x)) - r)
      + 1.5 * (patchy - .5)
      - 1.6 * (1. - cover)
      - 1.6 * (1. - smoothstep(.36, .56, xmas.more.x));
  let snow = smoothstep(0., max(.07, 3. * px), deep);
  var needles = 0.;
  var tone = 0.;
  let thick = cover * (1. - snow) * smoothstep(1.35, .5, r);
  if (px < .006) {
    let one = xmasGroundNeedles(v.local.xz, px);
    let two = xmasGroundNeedles(v.local.zx * 1.13 + 5.3, px);
    needles = max(one.x, two.x) * step(1. - thick, .15 + .8 * noise(v.local.xz * 9.));
    tone = select(two.y, one.y, one.x > two.x);
  }
  needles *= 1. - smoothstep(.003, .006, px);
  let dark = .42 * cover * smoothstep(1.2, .25, r) * (1. - .55 * snow);
  let laid = snow + (1. - snow) * needles;
  let a = 1. - (1. - laid) * (1. - dark);
  if (a < .004) {
    discard;
  }
  var m = xmasGroundSnow(v.local, v.n, px);
  m.paint *= mix(.72, 1., smoothstep(0., .22, deep));
  m.paint =
    mix(
      m.paint,
      mix(vec3f(.035, .07, .02), vec3f(.2, .1, .035), tone),
      needles * (1. - snow) / max(laid, .001),
    );
  m.open = mix(.6, 1., smoothstep(.2, 1., r));
  let lit = select(vec3f(0.), atmospheric(v.p, xmasLit(m, v.p, v.local, v.id, xmasView(v.p))), laid > .002);
  return zonePixel(vec4f(lit * laid * (1. - dark) / a, a), Z_STONE);
}

// Soft shade where something touches what it lies on.
struct XmasShadeOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) at: vec2f,
  @location(2) @interpolate(flat) form: vec4f,
}

@vertex
fn xmasShadeVS(
  @builtin(vertex_index) index: u32,
  @location(0) at: vec4f,
  @location(1) up: vec4f,
  @location(2) side: vec4f,
  @location(3) form: vec4f,
) -> XmasShadeOut {
  let c =
    array<vec2f, 4>(
      vec2f(-1., -1.),
      vec2f(1., -1.),
      vec2f(1., 1.),
      vec2f(-1., 1.),
    )[index % 4u] * (form.xy + form.z);
  let p = xmas.trees[u32(at.w)].place.xyz + at.xyz + side.xyz * c.x + cross(side.xyz, up.xyz) * c.y;
  return XmasShadeOut(clip(warp(xmasNudge(p, up.w))), p, c, vec4f(form.xyz, side.w));
}

@fragment
fn xmasShadeFS(v: XmasShadeOut) -> ZonePixel {
  let far = length(max(abs(v.at) - v.form.xy + .3 * v.form.z, vec2f(0.))) / (1.3 * v.form.z);
  let dark = v.form.w * pow(sat(1. - far), 2.);
  if (dark < .004 || xmasSunk(v.p)) {
    discard;
  }
  return zonePixel(vec4f(vec3f(0.), dark), Z_STONE);
}
