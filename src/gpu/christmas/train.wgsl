// The toy train on its round track. Its measures are widths of a car, and the
// clock of the part counts how many of them it has run.
struct XmasToyIn {
  @location(0) at: vec4f, // middle: forward, up, to the right; how it lies
  @location(1) half: vec4f, // half sizes, what it is made of
  @location(2) more: vec4f, // how far behind the lamp, width of a car in meters, tree, columns of its mesh
  @location(3) a: vec4f,
  @location(4) b: vec4f,
  @location(5) c: vec4f, // see xmasTrackAt
  @builtin(vertex_index) index: u32,
}

struct XmasToyOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) q: vec3f,
  @location(3) n: vec3f,
  @location(4) face: f32,
  @location(5) @interpolate(flat) stuff: f32,
  @location(6) @interpolate(flat) id: u32,
  @location(7) @interpolate(flat) half: vec4f, // half sizes of a box, and the width of a car in meters
}

/** A place on the track, and which way it goes there. */
struct XmasTrackSpot {
  at: vec3f,
  ahead: vec3f,
  up: vec3f,
  side: vec3f,
}

/** `a` begins with the radius and the mean height; then come four waves of the height, and the middle of the circle. */
fn xmasTrackAt(a: vec4f, b: vec4f, c: vec4f, turn: f32) -> XmasTrackSpot {
  let k = vec2f(cos(turn), sin(turn));
  let k2 = vec2f(k.x * k.x - k.y * k.y, 2. * k.x * k.y);
  let k3 = vec2f(k2.x * k.x - k2.y * k.y, k2.x * k.y + k2.y * k.x);
  let k4 = vec2f(k2.x * k2.x - k2.y * k2.y, 2. * k2.x * k2.y);
  let high = a.y + dot(a.zw, k) + dot(b.xy, k2) + dot(b.zw, k3) + dot(c.xy, k4);
  let rise =
    a.w * k.x
      - a.z * k.y
      + 2. * (b.y * k2.x - b.x * k2.y)
      + 3. * (b.w * k3.x - b.z * k3.y)
      + 4. * (c.y * k4.x - c.x * k4.y);
  let ahead = normalize(vec3f(-k.y, rise / a.x, k.x));
  let side = vec3f(-k.x, 0., -k.y);
  return XmasTrackSpot(vec3f(c.z + a.x * k.x, high, c.w + a.x * k.y), ahead, cross(side, ahead), side);
}

/** Its bearing after `far` widths of a car. A track is a whole number of them long. */
fn xmasTrackTurn(far: f32, radius: f32, wide: f32) -> f32 {
  return 6.283185 * fract(far / round(6.283185 * radius / wide));
}

/** Place, normal and the place on the piece itself, which is what its paint goes by. */
fn xmasToyPoint(v: XmasToyIn) -> array<vec3f, 3> {
  let pose = v.at.w;
  let half = v.half.xyz;
  let wide = v.more.y;
  let far = xmasOwn(XMAS_GIFTS, 5u).x;
  let still = pose > 4.5;
  let spot = xmasTrackAt(v.a, v.b, v.c, xmasTrackTurn(select(far - v.more.x, v.more.x, still), v.a.x, wide));
  // Trestles stand upright, whatever the track does.
  let upright = pose > 5.5;
  let axes =
    mat3x3f(
      select(spot.ahead, normalize(vec3f(spot.ahead.x, 0., spot.ahead.z)), upright),
      select(spot.up, vec3f(0., 1., 0.), upright),
      spot.side,
    );
  let round = pose > .5 && pose < 3.5;
  var size = vec3f(half.x, 2. * half.y, half.z);
  if (pose == 1.) {
    size = vec3f(half.y, 2. * half.x, half.y);
  }
  if (pose == 3.) {
    size = vec3f(half.x, 2. * half.z, half.x);
  }
  if (pose > 6.5) {
    size = vec3f(half.x, half.y, half.x);
  }
  let face =
    xmasGiftFace(
      v.index,
      size,
      select(0., 1., round),
      u32(v.more.w),
      min(.022, .4 * min(size.x, min(.5 * size.y, size.z))),
    );
  var q = face[0];
  var n = face[1];
  // The wheels turn by the way they go.
  let roll = far / max(half.x, .05);
  if (pose == 1.) {
    q = vec3f(q.y - half.x, q.x, q.z);
    n = vec3f(n.y, n.x, n.z);
  } else if (pose == 3.) {
    let c = cos(roll);
    let s = sin(roll);
    q = vec3f(q.x * c + q.z * s, q.z * c - q.x * s, q.y - half.z);
    n = vec3f(n.x * c + n.z * s, n.z * c - n.x * s, n.y);
  } else if (pose > 6.5) {
    // It hangs from its head, and leans to the side or along the track.
    q = vec3f(q.x, -q.y, q.z) + half.z * q.y * select(vec3f(0., 0., 1.), vec3f(1., 0., 0.), pose > 7.5);
    n = vec3f(n.x, -n.y, n.z);
  } else {
    q.y -= half.y;
  }
  if (pose == 4.) {
    // The rod goes around with the pins of the large wheels.
    q += vec3f(sin(far / .27), cos(far / .27), 0.) * .14;
  }
  let paint = select(face[0], vec3f(face[0].x / half.x, face[0].y, face[0].z / half.x), pose == 3.);
  return array<vec3f, 3>(spot.at + axes * (v.at.xyz + q) * wide, axes * n, paint);
}

@vertex
fn xmasToyVS(v: XmasToyIn) -> XmasToyOut {
  let id = u32(v.more.z);
  let q = xmasToyPoint(v);
  let p = xmasLie(q[0], id);
  let flat = abs(xmasGiftFace(v.index, vec3f(1., 1., 1.), 1., u32(v.more.w), .05)[1].y);
  return XmasToyOut(xmasLain(p), p, q[0], q[2], q[1], flat, v.half.w, id, vec4f(v.half.xyz, v.more.y));
}

@vertex
fn xmasToySun(v: XmasToyIn) -> @builtin(position) vec4f {
  return xmasSunPlace(xmasToyPoint(v)[0], u32(v.more.z));
}

@fragment
fn xmasToyFS(v: XmasToyOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let stuff = v.stuff;
  let px = xmasPixelSize(v.p);
  // How far a point on the long side of a box is from its edge
  let inner =
    min(v.half.x - abs(v.q.x), v.half.y - abs(v.q.y - v.half.y)) + select(
      9.,
      0.,
      abs(v.q.z) > v.half.z - .01,
    );
  let fine = px / v.half.w;
  // Enamelled tin
  var m = xmasPlain(xmasGiftPaint(min(stuff, 5.)), normalize(v.n));
  m.rough = .24;
  m.coat = .85;
  if (stuff > 5.5 && stuff < 6.5) {
    // iron
    m.paint = vec3f(.03, .032, .037);
    m.rough = .42;
    m.coat = .6;
  } else if (stuff > 6.5 && stuff < 7.5) {
    // brass
    m.paint = vec3f(.8, .5, .17);
    m.metal = .95;
    m.rough = .22;
    m.coat = 1.;
  } else if (stuff > 7.5 && stuff < 8.5) {
    m.glow = vec3f(1., .62, .27) * 5.;
  } else if (stuff > 8.5 && stuff < 9.5) {
    // a wheel: rim, hub and six spokes
    let r = length(v.q.xz);
    let part = abs(fract(atan2(v.q.z, v.q.x) * .954930) - .5) * 1.0472 * r;
    let bar =
      max(smoothstep(.13, .08, .5236 * r - part), max(smoothstep(.72, .78, r), smoothstep(.3, .24, r)));
    let solid = mix(bar, .7, smoothstep(.008, .02, px)) * v.face + 1. - v.face;
    let rim = smoothstep(.86, .9, r) * v.face + 1. - v.face;
    m.paint = mix(m.paint * .05, mix(xmasGiftPaint(0.), vec3f(.5, .5, .52), rim), solid);
    m.metal = .9 * rim * solid;
    m.open = mix(.3, 1., solid);
  } else if (stuff > 9.5 && stuff < 10.5) {
    // sleepers and trestles
    m.paint =
      vec3f(.115, .079, .05) * (.5 + .9 * noise(vec2f(v.q.x + v.q.y, v.q.z * .12) * 160. + v.local.xz * 40.));
    m.rough = .85;
    m.coat = .1;
  } else if (stuff > 10.5 && stuff < 11.5) {
    m.glow = vec3f(1., .5, .15) * .8 * (1. - xmasGiftInk(min(inner, abs(v.q.x)) - .022, fine));
  } else if (stuff > 11.5 && stuff < 12.5) {
    // coal
    let lump = xmasGiftCrease(v.q.xz * 46. + 3.);
    m.paint = vec3f(.02);
    m.n = normalize(m.n + 3. * vec3f(lump.x, 0., lump.y));
    m.rough = .35;
  } else if (stuff < .5 || stuff > 12.5) {
    if (stuff > 12.5) {
      m.paint = xmasOwn(XMAS_GIFTS, 5u).yzw;
    }
    // A line of gold paint around the sides of the cab and the cars
    let line = xmasGiftInk(abs(inner - .055) - .011, fine) * (1. - xmasGiftFar(fine, .05));
    m.paint = mix(m.paint, vec3f(.8, .5, .17), line);
    m.metal = .8 * line;
  }
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}

struct XmasTrackIn {
  @location(0) what: vec4f,
  @location(1) tree: vec4f,
  @location(2) a: vec4f,
  @location(3) b: vec4f,
  @location(4) c: vec4f,
  @builtin(vertex_index) index: u32,
}

struct XmasRailOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) @interpolate(flat) id: u32,
}

/** A piece of a rail: where it begins, how far it turns, its side and the width of a car. */
@vertex
fn xmasRailVS(v: XmasTrackIn) -> XmasRailOut {
  let id = u32(v.tree.x);
  let spot = xmasTrackAt(v.a, v.b, v.c, v.what.x + v.what.y * f32(v.index % 7u) / 6.);
  let row = v.index / 7u;
  let across = select(-1., 1., row > 1u);
  let top = row == 1u || row == 2u;
  let half = max(.026 * v.what.w, .45 * xmasStill(spot.at, id));
  let local =
    spot.at + spot.side * (v.what.z * v.what.w + across * half) - spot.up * select(.07 * v.what.w, 0., top);
  let p = xmasLie(local, id);
  return XmasRailOut(xmasLain(p), p, local, spot.side * across * .7 + spot.up * select(.05, .9, top), id);
}

@fragment
fn xmasRailFS(v: XmasRailOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  var m = xmasPlain(vec3f(.56, .55, .53), normalize(v.n));
  m.metal = .95;
  m.rough = .28;
  m.coat = 1.;
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}

// What goes with the train and has no body: steam, the light of its lamp, and the shade under it.
struct XmasPuffOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) at: vec2f,
  @location(3) @interpolate(flat) look: vec4f,
  @location(4) @interpolate(flat) id: u32,
}

fn xmasCorner(index: u32) -> vec2f {
  return array<vec2f, 4>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., 1.))[index % 4u];
}

/** A round thing that faces the eye. */
fn xmasPuffAt(local: vec3f, id: u32, size: f32, corner: vec2f) -> vec3f {
  let p = xmasLie(local, id);
  let view = xmasView(p);
  let side = normalize(cross(view, vec3f(0., 1., .01)));
  return p + (side * corner.x + cross(side, view) * corner.y) * size;
}

@vertex
fn xmasSteamVS(v: XmasTrackIn) -> XmasPuffOut {
  let id = u32(v.tree.x);
  let wide = v.what.w;
  let far = xmasOwn(XMAS_GIFTS, 5u).x;
  // Each puff stays over the place where it left the chimney, rises and thins out.
  let age = fract(far / 7. + v.what.z);
  let spot = xmasTrackAt(v.a, v.b, v.c, xmasTrackTurn(far - v.what.y - 6.4 * age, v.a.x, wide));
  let local =
    spot.at + (spot.up * (1.42 + 1.5 * age)
      + spot.side * .35 * age * sin(9. * v.what.z)
      + vec3f(.5, 0., .2) * age * age) * wide;
  let at = xmasCorner(v.index);
  let p = xmasPuffAt(local, id, (.1 + .5 * sqrt(age)) * wide, at);
  return
    XmasPuffOut(
      clip(p),
      p,
      local,
      at,
      vec4f(.55 * pow(1. - age, 1.6) * smoothstep(0., .05, age), v.what.z, 0., 0.),
      id,
    );
}

@fragment
fn xmasSteamFS(v: XmasPuffOut) -> ZonePixel {
  let lump = .6 * noise(v.at * 5. + 97. * v.look.y) + .4 * noise(v.at * 13. + 41. * v.look.y);
  let a = v.look.x * smoothstep(1., .15, length(v.at) + .7 * (lump - .5));
  if (a < .004 || xmasSunk(v.p)) {
    discard;
  }
  var m = xmasPlain(vec3f(.8, .8, .82), normalize(xmasView(v.p) * .6 + vec3f(0., .8, 0.)));
  m.coat = 0.;
  m.thin = .8;
  return zonePixel(vec4f(atmospheric(v.p, xmasLit(m, v.p, v.local, v.id, xmasView(v.p))), a), Z_PROPS);
}

const XMAS_LAMP = vec3f(1., .6, .25);

@vertex
fn xmasBeamVS(v: XmasTrackIn) -> XmasPuffOut {
  let id = u32(v.tree.x);
  let wide = v.what.w;
  let far = xmasOwn(XMAS_GIFTS, 5u).x - v.what.y;
  if (v.what.x < .5) {
    let spot = xmasTrackAt(v.a, v.b, v.c, xmasTrackTurn(far, v.a.x, wide));
    let local = spot.at + spot.up * 1.08 * wide;
    let q = xmasLie(local, id);
    let view = xmasView(q);
    let at = vec2f(f32(v.index % 9u) / 4. - 1., f32(v.index / 9u) - 1.);
    let p = xmasPuffAt(local, id, max(.62 * wide, 4. * xmasPixelSize(q)), at) + view * .02;
    return
      XmasPuffOut(
        clip(p),
        p,
        local,
        at,
        vec4f(0., .95 * smoothstep(-.05, .7, dot(spot.ahead, view)), 0., 0.),
        id,
      );
  }
  // Light that lies on the track ahead.
  let along = f32(v.index % 9u) / 8.;
  let side = f32(v.index / 9u) - 1.;
  let spot = xmasTrackAt(v.a, v.b, v.c, xmasTrackTurn(far + .3 + 5.6 * along, v.a.x, wide));
  let local = spot.at + (spot.side * side * mix(.3, 1.5, along) - spot.up * .06) * wide;
  let p = xmas.trees[id].place.xyz + local;
  return XmasPuffOut(clip(warp(xmasNudge(p, .06))), p, local, vec2f(along, side), vec4f(1., .3, 0., 0.), id);
}

@fragment
fn xmasBeamFS(v: XmasPuffOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  var soft = pow(sat(1. - length(v.at)), 2.5);
  if (v.look.x > .5) {
    let across = sat(1. - v.at.y * v.at.y);
    soft = across * across * smoothstep(0., .12, v.at.x) * pow(1. - v.at.x, 1.7);
  }
  return zonePixel(vec4f(XMAS_LAMP * soft * v.look.y, 0.), Z_PROPS);
}

@vertex
fn xmasUnderVS(v: XmasTrackIn) -> XmasPuffOut {
  let id = u32(v.tree.x);
  let wide = v.what.w;
  let spot = xmasTrackAt(v.a, v.b, v.c, xmasTrackTurn(xmasOwn(XMAS_GIFTS, 5u).x - v.what.y, v.a.x, wide));
  let at = xmasCorner(v.index);
  let local =
    spot.at + (spot.ahead * at.x * (v.what.z + .25) + spot.side * at.y * .72 - spot.up * .06) * wide;
  let p = xmas.trees[id].place.xyz + local;
  return XmasPuffOut(clip(warp(xmasNudge(p, .055))), p, local, at, vec4f(0.), id);
}

@fragment
fn xmasUnderFS(v: XmasPuffOut) -> ZonePixel {
  let edge = smoothstep(vec2f(1.), vec2f(.55), abs(v.at));
  let dark = .6 * edge.x * edge.y;
  if (dark < .004 || xmasSunk(v.p)) {
    discard;
  }
  return zonePixel(vec4f(vec3f(0.), dark), Z_STONE);
}
