// Garlands: tinsel, beads and ribbon. All three follow pieces of one line
// around the tree (garlandLine in garlands.ts), and the bow at the top is made
// of the same ribbon.
struct XmasPiece {
  @location(0) a: vec4f, // where it starts, the tree
  @location(1) wayA: vec4f, // direction there times its length, meters along the line
  @location(2) b: vec4f, // where it ends, the width of the whole ribbon or the size of a bead
  @location(3) wayB: vec4f,
  @location(4) outA: vec4f, // which way it faces, how wide it is
  @location(5) outB: vec4f,
  @location(6) more: vec4f, // columns or strips, its own number, notch in the end of a tail, how much light the bow has of its own
  @builtin(vertex_index) index: u32,
}

/** A place on the line and the direction there. */
fn xmasAlong(v: XmasPiece, t: f32) -> array<vec3f, 2> {
  let s = 1. - t;
  let p =
    v.a.xyz * (1. + 2. * t) * s * s
      + v.wayA.xyz * t * s * s
      + v.b.xyz * t * t * (3. - 2. * t)
      - v.wayB.xyz * t * t * s;
  let d = (v.b.xyz - v.a.xyz) * 6. * t * s + v.wayA.xyz * s * (1. - 3. * t) + v.wayB.xyz * t * (3. * t - 2.);
  return array<vec3f, 2>(p, normalize(d + vec3f(0., 1e-6, 0.)));
}

/** How much of the sky and the lamps a side of the garland sees, from the way it
 * faces: the side toward the tree lies in the needles. */
fn xmasFree(n: vec3f, local: vec3f) -> f32 {
  return .3 + .7 * smoothstep(-.8, .5, dot(n, normalize(local * vec3f(1., 0., 1.) + vec3f(1e-4, 0., 0.))));
}

/** The light of all lamps together that fills the air at the boughs. It is
 * bounced about before it gets here, so it is paler than the lamps. */
fn xmasFill(local: vec3f, id: u32) -> vec3f {
  let mean = xmasOwn(XMAS_LIGHTS, 1u).rgb * xmasOwn(XMAS_LIGHTS, 0u).x;
  let h = local.y / xmas.trees[id].place.w;
  return
    mix(mean, vec3f(dot(mean, vec3f(.2126, .7152, .0722))), .3)
      * smoothstep(1.25, .9, h)
      * smoothstep(-.05, .1, h);
}

/** How much of the lamps shows as a mirror image in something small and bright.
 * They stand around it in a few directions of its own, so a slow look around
 * makes them come and go calmly. */
fn xmasSpark(local: vec3f, n: vec3f, view: vec3f, seed: f32, tight: f32) -> f32 {
  let out = normalize(local * vec3f(1., 0., 1.) + vec3f(1e-4, .2, 0.));
  let around = normalize(cross(out, vec3f(0., 1., 0.)));
  let to = reflect(-view, n);
  var sum = 0.;
  for (var i = 0.; i < 4.; i += 1.) {
    let a = 6.283 * hash(seed * 91. + i * 7.3) * .4 + 1.5708 * i;
    let lamp =
      normalize(
        out * (.25 + .5 * hash(seed * 57. + i * 3.1)) + around * cos(a) + cross(around, out) * sin(a),
      );
    sum += pow(sat(dot(to, lamp)), tight);
  }
  return sum;
}

/** What polished metal sees around a tree at night: the lit boughs below it and
 * three broad pools of light, so that every face has a tone of its own. */
fn xmasRoom(to: vec3f) -> f32 {
  return
    .1
      + .5 * smoothstep(.2, -.7, to.y)
      + 1.1 * pow(sat(dot(to, vec3f(.61, .4, .68))), 5.)
      + .8 * pow(sat(dot(to, vec3f(-.86, .2, .47))), 7.)
      + .8 * pow(sat(dot(to, vec3f(.12, .35, -.93))), 5.);
}

/** Satin shines in bands across its threads, where it bends. */
fn xmasSheen(n: vec3f, along: vec3f, view: vec3f) -> f32 {
  var sum = 0.;
  for (var i = 0.; i < 3.; i += 1.) {
    let to = vec3f(.9 * sin(.7 + 2.1 * i), .44, .9 * cos(.7 + 2.1 * i));
    let t = dot(along, normalize(to + view));
    sum += pow(max(0., 1. - t * t), 22.) * sat(.15 + dot(n, to));
  }
  return sum;
}

struct XmasTinselOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) around: vec3f,
  @location(4) up: f32,
  @location(5) @interpolate(flat) id: u32,
  @location(6) @interpolate(flat) seed: f32,
}

/** A strip of foil that stands out from the thread. */
@vertex
fn xmasTinselVS(v: XmasPiece) -> XmasTinselOut {
  let id = u32(v.a.w);
  let k = f32(v.index / 4u);
  let corner = v.index % 4u;
  let seed = hash(k * 1.37 + 811. * v.more.y);
  let t = (k + .5) / v.more.x;
  let line = xmasAlong(v, t);
  let frame = xmasFrame(line[1]);
  let a = 2.39996 * k + 6.283 * v.more.y;
  let around = frame[0] * cos(a) + frame[2] * sin(a);
  let dir = normalize(around + line[1] * (fract(seed * 7.) - .5) * 1.3);
  let turn = 6.283 * fract(seed * 13.);
  let q = normalize(cross(dir, line[1]));
  let side = q * cos(turn) + cross(dir, q) * sin(turn);
  let long = mix(v.outA.w, v.outB.w, t) * (.62 + .42 * seed);
  let pixel = xmasPixelSize(xmas.trees[id].place.xyz + line[0]);
  let up = select(0., 1., corner == 1u || corner == 2u);
  let half = max(.0018, .85 * pixel) * (1. - .45 * up) * select(-1., 1., corner >= 2u);
  // The end of a strip curls over.
  let local = line[0] + dir * long * up + side * half;
  let p = xmasPlace(local, id);
  // Strips finer than a pixel take the light of the whole rope.
  let n = mix(cross(dir, side), around * 1.2, smoothstep(.001, .005, pixel) * .85);
  return XmasTinselOut(clip(p), p, local, n, around, up, id, seed);
}

@fragment
fn xmasTinselFS(v: XmasTinselOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let view = xmasView(v.p);
  var n = normalize(v.n);
  n = select(-n, n, dot(n, view) > 0.);
  let string = xmasOwn(XMAS_GARLANDS, 0u).rgb;
  var m = xmasPlain(string, n);
  m.metal = .7;
  m.rough = .3;
  m.coat = 1.;
  m.open = xmasFree(normalize(v.around), v.local) * mix(.35, 1., v.up);
  // From afar its glints run together into one glow.
  let pixel = xmasPixelSize(v.p);
  let far = smoothstep(.003, .014, pixel);
  let fine = smoothstep(.001, .005, pixel);
  let glint = xmasSpark(v.local, n, view, v.seed, mix(26., 6., fine)) * mix(1., .36, fine);
  m.glow =
    mix(string, vec3f(1.), .3 * sat(glint))
      * xmasFill(v.local, v.id)
      * m.open
      * (mix(.06, .42, far) + .28 * xmasRoom(reflect(-view, n)) + 3.4 * glint);
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}

struct XmasBeadOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) @interpolate(flat) id: u32,
  @location(4) @interpolate(flat) seed: f32,
}

/** Beads on their thread, one large and three small ones in each piece. */
@vertex
fn xmasBeadVS(v: XmasPiece) -> XmasBeadOut {
  let id = u32(v.a.w);
  let columns = u32(v.more.x);
  let rings = columns / 2u + 1u;
  let row = v.index / (columns + 1u);
  let bead = row / rings;
  let large = v.b.w;
  // The middle of each bead, in radii of the large one: 6.1 in all, see beadGroup.
  let middle = array<f32, 4>(1.02, 2.68, 3.88, 5.08)[bead];
  let line = xmasAlong(v, middle / 6.1);
  let frame = xmasFrame(line[1]);
  let a = 6.28318 * f32(v.index % (columns + 1u)) / f32(columns);
  let b = 3.14159 * f32(row % rings) / f32(rings - 1u);
  let n = frame * vec3f(cos(a) * sin(b), -cos(b), sin(a) * sin(b));
  // From afar they close up into one clear line.
  let size =
    max(select(.57, 1., bead == 0u) * large, 1.05 * xmasPixelSize(xmas.trees[id].place.xyz + line[0]));
  // At its poles a bead is as thin as the thread, which goes on to the next one.
  let local = line[0] + n * size + (n - line[1] * dot(n, line[1])) * .1 * large * (1. - sin(b));
  let p = xmasPlace(local, id);
  return XmasBeadOut(clip(p), p, local, n, id, hash(911. * v.more.y + f32(bead)));
}

@fragment
fn xmasBeadFS(v: XmasBeadOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let view = xmasView(v.p);
  let n = normalize(v.n);
  let own = xmasOwn(XMAS_GARLANDS, 0u);
  var m = xmasPlain(own.rgb, n);
  m.metal = .8 * (1. - smoothstep(.2, .4, own.w));
  m.rough = own.w;
  m.coat = 1.;
  m.open = xmasFree(n, v.local);
  // Polished, it is dark with the lamps as bright points in it. From afar all of
  // that runs together into one warm tone.
  let nv = sat(dot(n, view));
  let fill = xmasFill(v.local, v.id) * m.open;
  let matte = max(smoothstep(.002, .009, xmasPixelSize(v.p)), smoothstep(.1, .4, own.w));
  let room = xmasRoom(reflect(-view, n));
  let body =
    mix(
      .05 + .75 * room * room + .5 * pow(1. - nv, 3.),
      .2 + .35 * room + .4 * (1. - nv) * (1. - nv),
      matte,
    ) + .4 * xmasSpark(v.local, n, view, v.seed, 6.);
  m.glow =
    fill * (own.rgb * body + mix(vec3f(1.), own.rgb, .35)
      * 4.
      * xmasSpark(v.local, n, view, v.seed, mix(130., 24., matte)));
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}

struct XmasRibbonOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) along: vec3f,
  @location(4) uv: vec4f,
  @location(5) @interpolate(flat) id: u32,
  @location(6) @interpolate(flat) what: vec2f,
}

struct XmasRibbonPoint {
  local: vec3f,
  n: vec3f,
  along: vec3f,
  uv: vec4f,
}

/** A place on a ribbon: `u` from -1 to 1 across it, `t` along the piece. */
fn xmasRibbonAt(v: XmasPiece, u: f32, t: f32) -> vec3f {
  let line = xmasAlong(v, t);
  let wide = mix(v.outA.w, v.outB.w, t);
  let full = v.b.w;
  let far = mix(v.wayA.w, v.wayB.w, t) / full;
  let out = mix(v.outA.xyz, v.outB.xyz, t);
  let across = normalize(cross(line[1], out));
  let face = cross(across, line[1]);
  // Gathered cloth lies in pleats. Open, it arches a little, and its wires wave.
  let tight = 1. - wide / full;
  let pleat = .17 * tight * cos(8.6 * u + 1.3 * sin(far * 1.7));
  let wave =
    (1. - tight) * (.1 * (1. - u * u)
      + u * abs(u) * .085 * sin(far * 2.3 + 2. * u)
      + .028 * sin(far * 4.1 + 1.9 * u));
  return line[0] + across * u * .5 * wide + face * full * (pleat + wave);
}

fn xmasRibbonPoint(v: XmasPiece) -> XmasRibbonPoint {
  let columns = u32(v.more.x);
  let u = 2. * f32(v.index % (columns + 1u)) / v.more.x - 1.;
  let t = f32(v.index / (columns + 1u)) / (v.more.x + 2.) * (1. - v.more.z * (1. - abs(u)));
  let e = .02;
  let local = xmasRibbonAt(v, u, t);
  let dt = xmasRibbonAt(v, u, t + e) - xmasRibbonAt(v, u, t - e);
  let du = xmasRibbonAt(v, u + e, t) - xmasRibbonAt(v, u - e, t);
  return
    XmasRibbonPoint(
      local,
      normalize(cross(du, dt)),
      normalize(dt),
      vec4f(u, mix(v.wayA.w, v.wayB.w, t), 1. - mix(v.outA.w, v.outB.w, t) / v.b.w, v.b.w),
    );
}

@vertex
fn xmasRibbonVS(v: XmasPiece) -> XmasRibbonOut {
  let id = u32(v.a.w);
  let q = xmasRibbonPoint(v);
  let p = xmasPlace(q.local, id);
  return XmasRibbonOut(clip(p), p, q.local, q.n, q.along, q.uv, id, v.more.yw);
}

@vertex
fn xmasRibbonSun(v: XmasPiece) -> @builtin(position) vec4f {
  return xmasSunPlace(xmasRibbonPoint(v).local, u32(v.a.w));
}

/** Velvet or satin with a woven metal edge over a wire, and foil on its back. */
@fragment
fn xmasRibbonFS(v: XmasRibbonOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let view = xmasView(v.p);
  let along = normalize(v.along);
  let full = v.uv.w;
  let pixel = xmasPixelSize(v.p);
  var n = normalize(v.n);
  let face = dot(n, view) > 0.;
  n = select(-n, n, face);
  let across = cross(n, along);
  let cloth = xmasOwn(XMAS_GARLANDS, 1u);
  let trim = xmasOwn(XMAS_GARLANDS, 2u).rgb;
  let edge = max(.1, 1.6 * pixel / full);
  let u = abs(v.uv.x);
  let band = smoothstep(1. - edge - pixel / full, 1. - edge + pixel / full, u);
  let nv = sat(dot(n, view));
  var m = xmasPlain(cloth.rgb, n);
  // The nap of velvet leans in patches, and it is brightest where it is seen from the side.
  let nap = noise(vec2f(v.uv.x * full * 170., v.uv.y * 130.)) - .5;
  let velvet = cloth.rgb * (.42 + 1.5 * pow(1. - nv, 1.7) + .3 * nap * smoothstep(.004, .001, pixel));
  // Threads of satin run along it and stretch its shine across.
  let thread = (noise(vec2f(v.uv.x * full * 2600., v.uv.y * 90.)) - .5) * smoothstep(.0011, .0003, pixel);
  // A bow is satin on both sides.
  let bow = v.what.y;
  let satin = cloth.w < .5 || bow > 0.;
  m.paint = select(velvet, cloth.rgb * (1. + .25 * thread), satin);
  m.rough = select(.95, .34, satin);
  m.metal = select(0., .6, satin);
  m.coat = select(0., .9, satin);
  m.thin = .2;
  if (satin) {
    m.n = normalize(n + across * thread * .35);
  }
  let weave = sin(v.uv.y * 3900.) * sin(v.uv.x * full * 2300.) * smoothstep(.0008, .0002, pixel);
  let metal = max(band, select(1. - bow, 0., face));
  let bump = select(-1., 1., v.uv.x > 0.) * band * smoothstep(1. - .6 * edge, 1., u) * .9;
  m.paint = mix(m.paint, trim * (1. + .3 * weave), metal);
  m.metal = mix(m.metal, .95, metal);
  m.rough = mix(m.rough, mix(.38, .28, band), metal);
  m.coat = mix(m.coat, 1., metal);
  m.n = normalize(m.n + across * bump + along * .18 * weave * metal);
  m.open = xmasFree(n, v.local) * (1. - .45 * sat(v.uv.z) * (.5 + .5 * cos(8.6 * v.uv.x)));
  let fill = xmasFill(v.local, v.id) + xmasTopLight() * bow * .55;
  let shine = select(0., .75 * xmasSheen(m.n, along, view), satin) * (1. - metal);
  m.glow =
    fill
      * m.open
      * (m.paint * (.1 + .8 * metal * xmasRoom(reflect(-view, m.n))) + mix(vec3f(.4), m.paint, .88) * shine);
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}
