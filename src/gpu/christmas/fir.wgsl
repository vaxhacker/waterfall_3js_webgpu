struct XmasBarkOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) @interpolate(flat) id: u32,
  @location(4) uv: vec3f,
}

fn xmasTrunkPoint(index: u32, id: u32) -> array<vec3f, 2> {
  let tree = xmas.trees[id];
  let h = f32(index / 13u) / 16.;
  let a = 6.28318 * f32(index % 13u) / 12.;
  let out = vec3f(cos(a), 0., sin(a));
  let up = pow(h, 1.3);
  let r = tree.form.y * (1. - .96 * pow(up, .9)) + .0015;
  return array<vec3f, 2>(out * r + vec3f(0., up * tree.place.w, 0.), out);
}

/** `what` is the tree, and the light at the foot, halfway up and at the top. */
@vertex
fn xmasTrunkVS(@builtin(vertex_index) index: u32, @location(0) what: vec4f) -> XmasBarkOut {
  let id = u32(what.x);
  let q = xmasTrunkPoint(index, id);
  let p = xmasPlace(q[0], id);
  let h = q[0].y / xmas.trees[id].place.w;
  return
    XmasBarkOut(
      clip(p),
      p,
      q[0],
      q[1],
      id,
      vec3f(
        f32(index % 13u) / 12.,
        h,
        select(mix(what.z, what.w, 2. * h - 1.), mix(what.y, what.z, 2. * h), h < .5),
      ),
    );
}

@vertex
fn xmasTrunkSun(@builtin(vertex_index) index: u32, @location(0) what: vec4f) -> @builtin(position) vec4f {
  return xmasSunPlace(xmasTrunkPoint(index, u32(what.x))[0], u32(what.x));
}

/** Bark, in meters around the wood and along it: 0 in the cracks, 1 on the scales. */
fn xmasBark(at: vec2f) -> f32 {
  return sat(1.7 * (.62 * noise(at * vec2f(150., 34.)) + .38 * noise(at * vec2f(430., 170.) + 7.)) - .35);
}

@fragment
fn xmasTrunkFS(v: XmasBarkOut) -> ZonePixel {
  let pixel = length(fwidth(v.local)) * g.sampling.x;
  if (xmasSunk(v.p)) {
    discard;
  }
  let at = vec2f(6.28318 * xmas.trees[v.id].form.y * v.uv.x, v.local.y);
  let high = xmasBark(at);
  let slope = vec2f(xmasBark(at + vec2f(.002, 0.)), xmasBark(at + vec2f(0., .002))) - high;
  let out = normalize(v.n);
  let fine = 1. - smoothstep(.002, .008, pixel);
  let n = normalize(out - fine * 1.3 * (vec3f(-out.z, 0., out.x) * slope.x + vec3f(0., slope.y, 0.)));
  var paint =
    mix(
      xmasOwn(XMAS_FIR, 5u).rgb * .4,
      mix(vec3f(.23, .21, .185), xmasOwn(XMAS_FIR, 5u).rgb, .3),
      mix(.6, high, fine),
    );
  // The saw left pale wood at the foot, and the bark chipped at its edge.
  paint =
    mix(
      paint,
      vec3f(.4, .3, .19) * (.8 + .3 * noise(at * vec2f(600., 60.))),
      1. - smoothstep(.012, .016, at.y + .012 * high),
    );
  var m = xmasPlain(paint, n);
  m.rough = .85;
  m.coat = .12;
  m.open = v.uv.z * (.6 + .4 * high);
  return xmasPixel(m, v.p, v.local, v.id, 34., v.pos);
}

struct XmasLimbIn {
  @location(0) root: vec4f,
  @location(1) form: vec4f,
  @location(2) more: vec4f,
  @builtin(vertex_index) index: u32,
}

/** The middle line of a bough, as boughPoint in shape.ts has it. */
fn xmasLimbLine(v: XmasLimbIn, t: f32) -> vec3f {
  let last = max(0., t - .6);
  let up = v.form.y * t - v.form.z * t * t + v.form.w * last * last * 6.25;
  let turn = v.form.x + v.more.x * t;
  return v.root.xyz + v.root.w * vec3f(t * cos(turn), up, t * sin(turn));
}

fn xmasLimbPoint(v: XmasLimbIn) -> array<vec3f, 2> {
  let t = f32(v.index / 6u) / 8.;
  let middle = xmasLimbLine(v, t);
  let frame = xmasFrame(normalize(xmasLimbLine(v, t + .02) - xmasLimbLine(v, t - .02)));
  let a = 6.28318 * f32(v.index % 6u) / 5.;
  let n = frame * vec3f(cos(a), 0., sin(a));
  return array<vec3f, 2>(middle + n * v.more.y * (1. - .93 * pow(t, .5)), n);
}

@vertex
fn xmasLimbVS(v: XmasLimbIn) -> XmasBarkOut {
  let id = u32(v.more.z);
  let q = xmasLimbPoint(v);
  let p = xmasPlace(q[0], id);
  let t = f32(v.index / 6u) / 8.;
  return XmasBarkOut(clip(p), p, q[0], q[1], id, vec3f(f32(v.index % 6u) / 5., t * v.root.w, t));
}

@vertex
fn xmasLimbSun(v: XmasLimbIn) -> @builtin(position) vec4f {
  return xmasSunPlace(xmasLimbPoint(v)[0], u32(v.more.z));
}

@fragment
fn xmasLimbFS(v: XmasBarkOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let grain = noise(vec2f(v.uv.x * 8., v.uv.y * 60.) + v.local.xz * 3.);
  var m =
    xmasPlain(
      mix(vec3f(.115, .095, .078), xmasOwn(XMAS_FIR, 5u).rgb * .8, v.uv.z) * (.55 + .8 * grain),
      normalize(v.n),
    );
  m.open = mix(.15, .8, v.uv.z * v.uv.z);
  return xmasPixel(m, v.p, v.local, v.id, 34., v.pos);
}

struct XmasForkIn {
  @location(0) root: vec4f, // where it starts, length of the shoot in the middle
  @location(1) along: vec4f, // its way, tree
  @location(2) light: vec4f, // its own number, light at both ends, side shoots against the middle one: 4 more at the end of a twig, 8 more on the leader
  @location(3) more: vec4f, // how far it is rolled over, how white it is, radius of the wood, needles
  @builtin(vertex_index) index: u32,
}

struct XmasForkOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) side: vec3f,
  @location(4) paint: vec4f, // color, light that reaches it
  @location(5) uv: vec3f, // across, along, 1 for the underside, 2 for wood
  @location(6) @interpolate(flat) id: u32,
}

/** One shoot of a fork: where it starts, the ways across it, along it and up from it, and its length. */
struct XmasShoot {
  root: vec3f,
  across: vec3f,
  along: vec3f,
  up: vec3f,
  long: f32,
}

/** Pairs of side shoots, as pairsOf in fir.ts has it, and how long they are against the one in the middle. */
fn xmasSides(v: XmasForkIn) -> vec2f {
  let pairs = 1. + min(2., floor(v.root.w / .19));
  return vec2f(pairs, (v.light.w % 4.) * (1.2 - .2 * pairs));
}

/** The young ends turn up to the light. */
fn xmasRise(v: XmasForkIn, t: f32) -> vec3f {
  return vec3f(0., .14 * step(4., v.light.w) * step(v.light.w, 8.) * t * t, 0.);
}

/** `hand` is 0 for the shoot in the middle, -1 and 1 for those at its sides, whose pairs count from the trunk. */
fn xmasShoot(v: XmasForkIn, hand: f32, pair: f32) -> XmasShoot {
  let along = v.along.xyz;
  let level = normalize(cross(along, select(vec3f(0., 1., 0.), vec3f(1., 0., 0.), abs(along.y) > .98)));
  let up = cross(level, along) * cos(v.more.x) + level * sin(v.more.x);
  let across = cross(along, up);
  if (hand == 0.) {
    return XmasShoot(v.root.xyz, across, along, up, v.root.w);
  }
  let sides = xmasSides(v);
  let at = pair / sides.x;
  let own = hash(91. * v.light.x + 7. * hand + 13. * pair);
  let open = .78 + .34 * own;
  let way = normalize(along * cos(open) + across * hand * sin(open) + up * (.55 * fract(17. * own) - .3));
  let top = normalize(up - way * dot(up, way));
  return
    XmasShoot(
      v.root.xyz + v.root.w * (along * at + xmasRise(v, at)),
      cross(way, top),
      way,
      top,
      v.root.w * sides.y * (.75 + .5 * fract(31. * own)),
    );
}

/** The wood of a shoot. */
fn xmasSpine(v: XmasForkIn, shoot: XmasShoot, t: f32) -> vec3f {
  return shoot.root + shoot.long * (shoot.along * t + xmasRise(v, t));
}

struct XmasNeedle {
  p: vec3f,
  n: vec3f,
  side: vec3f,
  uv: vec3f,
  open: f32,
  young: f32,
  snow: f32,
  there: bool,
}

/** One corner of a needle, or of the wood in the middle. `view` is the way to the
 * eye or to the sun, `pixel` the meters that a pixel covers. */
fn xmasNeedle(v: XmasForkIn, view: vec3f, pixel: f32) -> XmasNeedle {
  let own = xmasOwn(XMAS_FIR, 0u);
  let bend = xmasOwn(XMAS_FIR, 1u);
  let corner = v.index % 4u;
  let end = select(0., 1., corner == 1u || corner == 2u);
  let side = select(-1., 1., corner >= 2u);
  let quad = v.index / 4u;
  let sides = xmasSides(v);
  let wood = 1u + 2u * u32(sides.x);
  var o: XmasNeedle;
  if (quad < wood) {
    let hand = select(select(-1., 1., quad % 2u == 0u), 0., quad == 0u);
    let shoot = xmasShoot(v, hand, f32((max(quad, 1u) - 1u) / 2u));
    let real = v.more.z * (1. - .4 * end) * (1. - .3 * abs(hand));
    let wide = max(real, .5 * pixel);
    let face = normalize(cross(shoot.along, view) + vec3f(1e-5));
    // The needles on top grow over it.
    o.p = xmasSpine(v, shoot, end * 1.01 - .02) + face * side * wide - shoot.up * (real + .001);
    o.young = real / wide;
    o.n = normalize(view - shoot.along * dot(view, shoot.along) + vec3f(1e-5));
    o.side = face;
    o.uv = vec3f(side, end, 2.);
    o.open = mix(v.light.y, v.light.z, end) * .6;
    o.there = hand == 0. || sides.y > .05;
    return o;
  }
  let k = f32(quad - wood);
  o.there = k < v.more.w;
  if (!o.there) {
    return o;
  }
  // Every number of needles, taken from the first, is spread evenly over all shoots.
  let bunch = 1. + 2. * sides.x * sides.y;
  let place = fract(k * .8191725 + v.light.x) * bunch;
  let beside = max(0., place - 1.) / max(sides.y, .001);
  let hand = select(select(-1., 1., fract(.5 * beside) >= .5), 0., place < 1.);
  let t = select(fract(beside), place, place < 1.);
  let shoot = xmasShoot(v, hand, floor(.5 * beside));
  let along = shoot.along;
  let up = shoot.up;
  let around = 2. * fract(k * .6710436 + v.light.x * 7.31) - 1.;
  let low = abs(around); // 0 on top of the twig, 1 below
  let r = fract(k * .5497005 + v.light.x * 3.7);
  let r2 = fract(r * 57.31);
  let flat = own.w * step(v.light.w, 8.);
  let last = select(step(4., v.light.w), 1., hand != 0.);
  let tilt = mix(3.1416 * low, .28 + 1.36 * pow(low, .7), flat);
  let out = up * cos(tilt) + shoot.across * sign(around) * sin(tilt);
  // Those on top lie forward, and those at the tip close around the bud.
  let ahead = bend.x * mix(1., .55 + .45 * low, flat) * (1. - .62 * t * t * t * last) + .22 * (r - .5);
  let way = along * cos(ahead) + out * sin(ahead);
  let long = own.x * (.74 + .4 * r2) * mix(1., .72 + .28 * low, flat) * (1. - .3 * pow(abs(2. * t - 1.), 5.));
  // All needles together cover as much as the real ones, however few there are,
  // and none is thinner than a pixel.
  let real = own.z * v.root.w * bunch * own.y / v.more.w;
  let need = 1.1 * pixel;
  let keep = min(1., real / need);
  let shown = select(1., smoothstep(keep, keep - .12, (k + .5) / v.more.w), keep < 1.);
  o.there = shown > 0.;
  let wide = .5 * max(real, need);
  let lifted = up + .5 * out + along * .2;
  let face = normalize(lifted - way * dot(lifted, way));
  let above = dot(face, view);
  let turned = normalize(select(-face, face, above > 0.) + view * .8);
  let across = normalize(cross(way, turned) + vec3f(1e-5));
  o.p =
    xmasSpine(v, shoot, .02 + .98 * t)
      + way * long * shown * end
      + mix(up, along, .4) * long * bend.y * end
      + across * side * wide * mix(.9, 1.1, end);
  // Far away many needles share a pixel, and only the light on the whole spray is left.
  let blur = smoothstep(.0012, .008, pixel);
  let far = smoothstep(.004, .02, pixel);
  o.n =
    normalize(
      mix(
        select(-face, face, above > 0.) + .4 * out,
        up + .35 * (1. - far) * out + .5 * view,
        blur * (.7 + .25 * far),
      ),
    );
  o.side = across * (1. - blur);
  o.uv = vec3f(side, end, select(1., 0., above > 0.));
  o.open = mix(v.light.y, v.light.z, t) * mix(mix(.45, 1., end) * (1. - .45 * low), .58, .8 * far);
  o.young = last * smoothstep(.2, 1., t) * (.35 + .65 * end) * (.6 + .4 * r);
  // Snow is caught between the upper needles, over the wood, in patches. The ends of the needles stay green.
  if (v.more.y > 0.) {
    let q = xmasSpine(v, shoot, t);
    let gap =
      .5
        + .3 * sin(43. * q.x + 13. * q.y) * sin(39. * q.z - 11. * q.y + 3. * q.x)
        + .25 * sin(97. * q.x - 31. * q.z + 60. * v.light.x);
    let each =
      (1. - smoothstep(.2, .45 + .5 * v.more.y, low)) * mix(1., .2 + .6 * v.more.y, end) * (.75 + .25 * r2);
    // From far away it is one pale spray, not white needles between green ones.
    o.snow =
      smoothstep(0., .4, v.more.y + .12 * t - .55 * gap) * mix(
        each,
        (.38 + .35 * v.more.y) * select(.3, 1., above > 0.),
        mix(.85 * blur, 1., far),
      );
    o.n = normalize(mix(o.n, up + vec3f(0., .6, 0.), .6 * o.snow));
  }
  return o;
}

@vertex
fn xmasForkVS(v: XmasForkIn) -> XmasForkOut {
  let id = u32(v.along.w);
  let world = xmas.trees[id].place.xyz + v.root.xyz;
  let q = xmasNeedle(v, xmasView(world), xmasPixelSize(world));
  var o: XmasForkOut;
  if (!q.there) {
    o.pos = vec4f(2., 2., 2., 1.);
    return o;
  }
  o.p = xmasPlace(q.p, id);
  o.pos = clip(o.p);
  o.local = q.p;
  o.n = q.n;
  o.side = q.side;
  o.uv = q.uv;
  o.id = id;
  let tone = .75 + .5 * fract(v.light.x * 13.7);
  var paint = mix(xmasOwn(XMAS_FIR, 2u).rgb, xmasOwn(XMAS_FIR, 3u).rgb, q.young);
  if (q.uv.z == 1.) {
    paint = mix(paint, xmasOwn(XMAS_FIR, 4u).rgb, .6);
  }
  // Wood that is thinner than a pixel takes the color of the needles around it.
  if (q.uv.z == 2.) {
    paint = mix(xmasOwn(XMAS_FIR, 2u).rgb, xmasOwn(XMAS_FIR, 5u).rgb, q.young);
  }
  o.paint = vec4f(mix(paint * tone, .75 * XMAS_SNOW, q.snow), q.open);
  return o;
}

@vertex
fn xmasForkSun(v: XmasForkIn) -> @builtin(position) vec4f {
  let q = xmasNeedle(v, g.sun.xyz, .012);
  if (!q.there) {
    return vec4f(2., 2., 2., 1.);
  }
  return xmasSunPlace(q.p, u32(v.along.w));
}

@fragment
fn xmasForkFS(v: XmasForkOut) -> ZonePixel {
  let line = fwidth(v.uv.x);
  if (xmasSunk(v.p)) {
    discard;
  }
  let look = xmasOwn(XMAS_FIR, 1u);
  let wood = v.uv.z == 2.;
  let n = normalize(v.n + v.side * v.uv.x * .6);
  var m = xmasPlain(v.paint.rgb, n);
  // Close up a needle has a groove along its middle, and two pale stripes below.
  let x = abs(v.uv.x);
  let stripes = smoothstep(.1, .3, x) * (1. - smoothstep(.55, .75, x));
  m.paint *=
    1. + select(1. - smoothstep(.2, .7, line), 0., wood) * select(
      .5 * smoothstep(0., .4, x) - .4,
      1.1 * stripes - .5,
      v.uv.z == 1.,
    );
  m.open = v.paint.a;
  m.thin = select(look.w, 0., wood);
  m.rough = select(mix(.65, .4, length(v.side)), .8, wood);
  m.coat = select(look.z * (.4 + .6 * length(v.side)), .1, wood);
  // Needles pass much light on to each other, and the sun shines through the
  // outer twigs. It comes out yellower than it went in.
  let ahead = sat(dot(-xmasView(v.p), g.sun.xyz));
  let sky = skyTint() * (.3 + .7 * g.ambient.x) * m.open * (.6 + .42 * n.y);
  let sun = lightColor() * shadow(v.p + g.sun.xyz * .16) * m.thin * (.07 + .5 * ahead * ahead * ahead);
  m.glow = gradeTarget(m.paint * (sky + vec3f(1.3, 1.1, .45) * sun), g.plantGrade);
  return xmasPixel(m, v.p, v.local, v.id, 34., v.pos);
}

struct XmasPadIn {
  @location(0) start: vec4f, // where it begins, tree
  @location(1) middle: vec4f, // its own number
  @location(2) end: vec4f, // columns of the mesh
  @location(3) form: vec4f, // half its width, its height, light at both ends
  @builtin(vertex_index) index: u32,
}

struct XmasPadOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) @interpolate(flat) id: u32,
  @location(4) at: vec4f, // along, over, meters along, light
  @location(5) @interpolate(flat) high: f32,
}

/** Where a corner of the mesh is: along the pad, and over it from one hand to the other. */
fn xmasPadAt(v: XmasPadIn) -> vec2f {
  let columns = u32(v.end.w);
  return
    vec2f(
      f32(v.index / (columns + 1u)) / (1.5 * v.end.w),
      3.5 * f32(v.index % (columns + 1u)) / v.end.w - .18,
    );
}

fn xmasPadPoint(v: XmasPadIn, at: vec2f, pixel: f32) -> vec3f {
  let s = at.x;
  let bend = 2. * v.middle.xyz - .5 * (v.start.xyz + v.end.xyz);
  let line = mix(mix(v.start.xyz, bend, s), mix(bend, v.end.xyz, s), s);
  let way = normalize(v.end.xyz - v.start.xyz + vec3f(1e-5, 0., 0.));
  let across = normalize(vec3f(-way.z, 0., way.x) + vec3f(0., 0., 1e-5));
  let own = 40. * v.middle.w;
  let c = cos(at.y);
  // It thins out toward the trunk and lies thick and round on the end, with an
  // uneven edge at each side.
  let round = select(pow(s / .7, .7), sqrt(max(0., 1. - pow((s - .7) / .3, 2.))), s > .7);
  let wide =
    max(v.form.x, .8 * pixel)
      * round
      * (1. + .26 * sin(7. * s + own + 1.4 * c) + .17 * sin(16. * s + 2.7 * own - 2. * c));
  let high =
    max(v.form.y, .5 * pixel)
      * round
      * (1. + .24 * sin(9. * s + 1.7 * own) + .13 * sin(21. * s + .7 * own + 3. * c));
  // Its edges sink in between the needles.
  return
    line
      + across * wide * c
      + vec3f(0., high * (sin(at.y) - .25) - .3 * wide * c * c + .4 * xmasOwn(XMAS_FIR, 0u).x * round, 0.);
}

@vertex
fn xmasPadVS(v: XmasPadIn) -> XmasPadOut {
  let id = u32(v.start.w);
  let pixel = xmasPixelSize(xmas.trees[id].place.xyz + v.end.xyz);
  let at = xmasPadAt(v);
  let q = xmasPadPoint(v, at, pixel);
  // The ends are points, so look at the slopes a little inside them.
  let s = clamp(at.x, .04, .96);
  let along = xmasPadPoint(v, vec2f(s + .02, at.y), pixel) - xmasPadPoint(v, vec2f(s - .02, at.y), pixel);
  let over = xmasPadPoint(v, vec2f(s, at.y + .05), pixel) - xmasPadPoint(v, vec2f(s, at.y - .05), pixel);
  var o: XmasPadOut;
  o.p = xmasPlace(q, id);
  o.pos = clip(o.p);
  o.local = q;
  o.n = normalize(cross(along, over) + vec3f(0., 1e-9, 0.));
  o.id = id;
  o.high = v.form.y;
  o.at =
    vec4f(
      at,
      at.x * distance(v.start.xyz, v.end.xyz) + 9. * v.middle.w,
      mix(v.form.z, v.form.w, at.x) * (.55 + .45 * sat(sin(at.y))),
    );
  return o;
}

@vertex
fn xmasPadSun(v: XmasPadIn) -> @builtin(position) vec4f {
  return xmasSunPlace(xmasPadPoint(v, xmasPadAt(v), .012), u32(v.start.w));
}

@fragment
fn xmasPadFS(v: XmasPadOut) -> ZonePixel {
  // Needles break its edges, and a thin crust all over. What is finer than a pixel fades out.
  let pixel = length(fwidth(v.local)) * g.sampling.x;
  let thin = 1. - smoothstep(.006, .024, v.high);
  let c = cos(v.at.y);
  let edge = min(sat(sin(v.at.y) + .18), 1.6 * (1. - abs(2. * v.at.x - 1.)));
  let ragged =
    (.9 + .7 * thin) * (noise(vec2f(110. * v.at.z, 3. * c)) - .5)
      + .8 * (noise(vec2f(260. * v.at.z, 7. * c + 40.)) - .5) * smoothstep(.012, .003, pixel)
      + (.25 + .25 * thin) * sin(1900. * v.at.z + 16. * abs(c)) * smoothstep(.0016, .0006, pixel);
  let depth = edge - .3 - .25 * thin - ragged;
  if (xmasSunk(v.p) || depth < 0.) {
    discard;
  }
  let view = xmasView(v.p);
  let n = normalize(v.n);
  // At the rim the needles show through.
  let paint =
    mix(1.4 * xmasOwn(XMAS_FIR, 3u).rgb, .8 * XMAS_SNOW, .25 + .75 * smoothstep(0., .3 + .2 * thin, depth));
  var m = xmasPlain(paint, n * select(-1., 1., dot(n, view) > -.2));
  m.open = v.at.w;
  m.rough = .85;
  m.thin = .4;
  m.coat = .1;
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}
