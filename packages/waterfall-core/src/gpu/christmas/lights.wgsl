/** How bright a lamp is in the show, by its place on the wire. */
fn xmasLampShow(order: f32) -> f32 {
  let own = xmasOwn(XMAS_LIGHTS, 0u);
  let beat = own.w;
  if (own.z == 1.) {
    return
      1. - .8 * pow(
        .5 + .5 * sin(beat * round(700. + 900. * hash(order + 7.)) / 1000. + 6.28 * hash(order)),
        3.,
      );
  }
  if (own.z == 2.) {
    return .74 + .26 * sin(.6 * beat - 2.2 * order / xmasOwn(XMAS_LIGHTS, 1u).w);
  }
  if (own.z == 3.) {
    return .18 + .82 * pow(.5 + .5 * sin(.42 * order - 1.3 * beat), 2.);
  }
  return 1.;
}

fn xmasLampColor(order: f32) -> vec3f {
  let which = u32(order) % u32(xmasOwn(XMAS_LIGHTS, 7u).x);
  return xmasOwn(XMAS_LIGHTS, 2u + which).rgb * xmasLampShow(order) * xmasOwn(XMAS_LIGHTS, 0u).x;
}

/** How much of the lamps' light shows on other things: all of it at night, less
 * by day, and least when gold lamps add to a golden evening, where the needles
 * would lose their green. */
fn xmasLampPart() -> f32 {
  let sun = solarColor();
  let mean = xmasOwn(XMAS_LIGHTS, 1u);
  let evening = mix(.42, .75, smoothstep(.15, .45, mean.b / max(.001, mean.r)));
  return mix(1. - .5 * smoothstep(1.3, 5., sun.g * g.droplet.w), evening, smoothstep(2., 7., sun.r / sun.b));
}

/** Lamps on this tree: trees below 3 m carry fewer, and smaller ones. */
fn xmasLampCount(id: u32) -> f32 {
  return floor(xmasOwn(XMAS_LIGHTS, 1u).w * min(1., xmas.trees[id].place.w / 3.) + .5);
}

fn xmasLampScale(id: u32) -> f32 {
  return pow(min(1., xmas.trees[id].place.w / 3.), .8);
}

/** Meters from one lamp to the next. */
fn xmasLampSpacing(id: u32) -> f32 {
  return
    xmasOwn(XMAS_LIGHTS, 7u).w
      * xmas.trees[id].place.w
      * sqrt(xmasOwn(XMAS_LIGHTS, 1u).w / max(1., xmasLampCount(id)));
}

/** How deep a lamp sits in the tree, and how far off the even climb: stray() in lights.ts. */
fn xmasLampStray(order: f32) -> vec2f {
  return
    vec2f(
      .44 * pow(.5 + .5 * sin(.83 * order + 2. * sin(.19 * order)), 2.),
      .2 * sin(.47 * order + 1.7 * sin(.13 * order)),
    );
}

/** The tree's own lights on one of its pieces. The string climbs evenly, so the
 * height and the bearing tell the two lamps before and after on the turn below
 * and on the one above. Each fades out before another takes its place. All
 * others together give a warm glow from inside. */
fn xmasLampLight(m: XmasMatter, local: vec3f, id: u32, n: vec3f, view: vec3f) -> vec3f {
  let glow = xmasOwn(XMAS_LIGHTS, 0u).x;
  let mean = xmasOwn(XMAS_LIGHTS, 1u);
  let way = xmasOwn(XMAS_LIGHTS, 7u);
  let many = xmasLampCount(id);
  if (glow * many <= 0.) {
    return vec3f(0.);
  }
  let tree = xmas.trees[id];
  let tall = tree.place.w;
  let h = local.y / tall;
  let low = tree.form.w / tall;
  let r = length(local.xz);
  let out = vec3f(local.x, 0., local.z) / max(r, .001);
  let side = vec3f(-out.z, 0., out.x);
  let power = 1. + way.z;
  let whole = pow(1. - low, power);
  let span = whole - pow(.045, power);
  let bearing = atan2(local.z, local.x + 1e-5) / 6.28318 - tree.form.z;
  let turns = way.y * sqrt(many / mean.w);
  let turn = floor(turns * (h - low) - bearing);
  let reach = xmasLampSpacing(id);
  // On a small tree more twigs lie beside each lamp, so each gets less.
  let size = xmasLampScale(id);
  // Snow beside a lamp stays below white.
  let dull = m.paint * (1. - .7 * m.metal) / (1. + 1.2 * m.paint);
  let tint = mix(vec3f(.25), m.paint, m.metal) * m.coat;
  let wrap = .35 + .5 * m.thin;
  var sum = vec3f(0.);
  for (var k = 0.; k < 2.; k += 1.) {
    let at = low + (turn + k + bearing) / turns;
    let thin = pow(max(.001, 1. - at), way.z);
    let place = many * (whole - max(0., 1. - at) * thin) / span - .5;
    let climb = span / (many * power * thin);
    let skin = tree.form.x * thin * min(1., .72 + 2.4 * at);
    for (var j = 0.; j < 2.; j += 1.) {
      let order = floor(place) + j;
      if (order < 0. || order >= many) {
        continue;
      }
      let stray = xmasLampStray(order);
      let up = (order - place) * climb;
      let around = clamp(6.28318 * turns * up, -2., 2.);
      // The foliage ends well inside or outside the outline. Beside a lamp this
      // piece tells where, as the lamp lies on the same twigs.
      let mine = skin * (1. - stray.x);
      let far = mix(clamp(r, .65 * mine, 1.25 * mine), .92 * mine, .2);
      let d =
        out * (far * (1. - .5 * around * around) - r)
          + side * far * around
          + vec3f(0., (at + up + stray.y / turns - h) * tall, 0.);
      let d2 = dot(d, d);
      let near = sat(1. - d2 / (reach * reach));
      if (near <= 0.) {
        continue;
      }
      let l = d / sqrt(d2 + 1e-5);
      let face = sat((dot(n, l) + wrap) / (1. + wrap));
      let shine = pow(sat(dot(n, normalize(l + view))), mix(700., 8., sqrt(m.rough))) * (1. - m.rough);
      sum +=
        xmasLampColor(order)
          * near
          * near
          * (dull * face * .03 * size * size * size / (d2 + .002 * size * size) + tint * shine * 7.);
    }
  }
  let skin = .92 * tree.form.x * pow(sat(1. - h), way.z);
  let inside = 1. - smoothstep(.45, 1.05, r / max(.05, skin));
  // Below the boughs their light comes down on presents and snow.
  let under =
    smoothstep(low + .02, low - .03, h)
      * (.5 + .5 * n.y)
      * tree.form.x
      / (tree.form.x + 3. * max(0., r - .8 * tree.form.x));
  let warm = (.16 + .6 * inside) * smoothstep(1.02, .9, h) * (.4 + .6 * m.open) + .55 * under;
  // Shiny things mirror the lit boughs behind them.
  let behind = sat(.35 - .8 * dot(reflect(-view, n), out)) * (1. - m.rough) * smoothstep(1.05, .95, h);
  return
    xmasLampPart() * (sum * (.5 + .5 * m.open) + (dull * warm + tint * behind * .32)
      * mean.rgb
      * glow
      * sqrt(mean.w / 380.));
}

struct XmasWireOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) @interpolate(flat) id: u32,
}

struct XmasWireIn {
  @location(0) a: vec4f,
  @location(1) b: vec4f,
  @location(2) c: vec4f,
  @location(3) d: vec4f,
  @location(4) e: vec4f,
  @location(5) f: vec4f,
  @builtin(vertex_index) index: u32,
}

/** Two insulated strands, twisted, over three stretches from lamp to lamp. */
@vertex
fn xmasWireVS(v: XmasWireIn) -> XmasWireOut {
  let id = u32(v.a.w);
  let row = v.index / 7u;
  let part = min(row / 12u, 2u);
  let lamps = array<vec3f, 6>(v.a.xyz, v.b.xyz, v.c.xyz, v.d.xyz, v.e.xyz, v.f.xyz);
  let a = lamps[part + 1u];
  let b = lamps[part + 2u];
  let leave = .5 * (b - lamps[part]);
  let arrive = .5 * (lamps[part + 3u] - a);
  let t = f32(row - 12u * part) / 12.;
  let s = 1. - t;
  let long = distance(a, b);
  let way =
    normalize(
      6. * s * t * (b - a) + s * (1. - 3. * t) * leave + t * (3. * t - 2.) * arrive + vec3f(0., .0001, 0.),
    );
  // It hangs a little between the twigs.
  let q =
    a * (1. + 2. * t) * s * s
      + b * (3. - 2. * t) * t * t
      + leave * t * s * s
      - arrive * s * t * t
      - vec3f(0., .4 * long * s * t * (.3 + .7 * hash(v.b.w + f32(part) + 3.)), 0.);
  let angle = 6.28318 * f32(v.index % 7u) / 6.;
  let frame = xmasFrame(way);
  let n = frame * vec3f(cos(angle), 0., sin(angle));
  let twist = abs(cos(angle - long * t * 170.));
  let wide = max(.0011 * (1. + twist) * xmasLampScale(id), .55 * xmasPixelSize(xmas.trees[id].place.xyz + q));
  let p = xmasPlace(q + n * wide, id);
  return XmasWireOut(clip(p), p, q, n, id);
}

@fragment
fn xmasWireFS(v: XmasWireOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  var m = xmasPlain(vec3f(.016, .062, .026), normalize(v.n));
  m.rough = .38;
  m.open = .6;
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}

/** 0 for a clear mini lamp, 1 for a fat painted one. */
fn xmasLampFat() -> f32 {
  return smoothstep(1.15, 2.2, xmasOwn(XMAS_LIGHTS, 0u).y);
}

fn xmasLampSize(id: u32) -> f32 {
  return .0062 * xmasOwn(XMAS_LIGHTS, 0u).y * xmasLampScale(id);
}

/** Outline of socket and glass, from -1 at the wire over 0 at the rim of the
 * socket to 1 at the tip: along and across, in radii of the glass. */
fn xmasLampForm(t: f32, fat: f32) -> vec2f {
  if (t < 0.) {
    let rim = smoothstep(-.22, -.12, t);
    return
      vec2f(
        mix(2.6, 2., fat) * (1. + t),
        mix(.78 + .22 * rim, .7 + .16 * rim, fat) * smoothstep(-1.02, -.9, t),
      );
  }
  let mini = .8 * sqrt(max(0., 1. - t * t * t));
  let old = pow(max(0., 1. - t), .62) * (.6 + 1.3 * sqrt(t));
  return vec2f(mix(2.6 + 3.3 * t, 2. + 4.1 * t, fat), mix(mini, old, fat));
}

struct XmasBulbOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) @interpolate(flat) id: u32,
  @location(4) t: f32,
  @location(5) @interpolate(flat) light: vec3f,
  @location(6) @interpolate(flat) along: vec3f,
}

@vertex
fn xmasBulbVS(
  @builtin(vertex_index) index: u32,
  @location(0) at: vec4f,
  @location(1) what: vec4f,
) -> XmasBulbOut {
  let id = u32(at.w);
  let fat = xmasLampFat();
  let row = f32(index / 13u);
  // Five rows for the socket. The rest lie closer together at the tip.
  let k = (row - 5.) / 9.;
  let t = select(k * (1.6 - .6 * k), row / 5. - 1., row < 5.);
  let a = 6.28318 * f32(index % 13u) / 12.;
  let form = xmasLampForm(t, fat);
  let slope = xmasLampForm(min(1., t + .01), fat) - xmasLampForm(t - .01, fat);
  let frame = xmasFrame(what.xyz);
  let across = frame * vec3f(cos(a), 0., sin(a));
  let n = normalize(across * max(.0001, slope.x) - what.xyz * slope.y);
  let size = max(xmasLampSize(id), .6 * xmasPixelSize(xmas.trees[id].place.xyz + at.xyz));
  let q = at.xyz + (what.xyz * form.x + across * form.y) * size;
  let p = warp(xmasWorld(at.xyz, id) + q - at.xyz);
  return XmasBulbOut(clip(p), p, q, n, id, t, xmasLampColor(what.w), what.xyz);
}

@fragment
fn xmasBulbFS(v: XmasBulbOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let n = normalize(v.n);
  let view = xmasView(v.p);
  let fat = xmasLampFat();
  if (v.t < 0.) {
    var m = xmasPlain(vec3f(.01, .042, .018), n);
    m.rough = .42;
    m.glow = v.light * .12 * smoothstep(-.3, 0., v.t);
    return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
  }
  let hue = v.light / max(.001, max(v.light.r, max(v.light.g, v.light.b)));
  let power = max(v.light.r, max(v.light.g, v.light.b));
  // How near the line of sight passes the filament.
  let middle = sat(dot(n, normalize(view - v.along * dot(view, v.along) + vec3f(0., .0001, 0.))));
  var m = xmasPlain(mix(vec3f(.05), vec3f(.16), fat) * (.15 + hue), n);
  m.rough = .06;
  m.coat = 1.;
  let wire = exp(-pow((v.t - .4) / .24, 2.)) * pow(middle, 22.);
  let clear =
    hue * (.35 + 1.5 * middle * middle) * (1. - .45 * v.t) + mix(hue, vec3f(1., .9, .74), .55) * 9. * wire;
  let painted =
    hue * (.16 + 1.25 * pow(middle, 1.6) * (1. - .6 * v.t * v.t)) + mix(hue, vec3f(1., .9, .74), .2)
      * 1.7
      * exp(-pow((v.t - .34) / .2, 2.))
      * pow(middle, 9.);
  m.glow = power * mix(clear, painted, fat);
  return xmasPixel(m, v.p, v.local, v.id, 41., v.pos);
}

struct XmasHaloOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) light: vec3f,
  @location(2) @interpolate(flat) heart: vec3f,
}

struct XmasHaloIn {
  @location(0) a: vec4f,
  @location(1) alongA: vec4f,
  @location(2) b: vec4f,
  @location(3) alongB: vec4f,
  @location(4) c: vec4f,
  @location(5) alongC: vec4f,
  @location(6) d: vec4f,
  @location(7) alongD: vec4f,
  @builtin(vertex_index) index: u32,
}

/** The glow in the eye around each lamp. A few pixels wide at the least, and
 * dimmer where that is more than the lamp covers. */
@vertex
fn xmasHaloVS(v: XmasHaloIn) -> XmasHaloOut {
  let index = v.index;
  let at = array<vec4f, 4>(v.a, v.b, v.c, v.d)[index / 4u];
  let what = array<vec4f, 4>(v.alongA, v.alongB, v.alongC, v.alongD)[index / 4u];
  if (at.w < 0.) {
    return XmasHaloOut(vec4f(0.), vec2f(0.), vec3f(0.), vec3f(0.));
  }
  let id = u32(at.w);
  let c = array<vec2f, 4>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., 1.))[index % 4u];
  let size = xmasLampSize(id);
  let fat = xmasLampFat();
  let q = xmasPlace(at.xyz + what.xyz * size * 3.8, id);
  let pixel = xmasPixelSize(q);
  let view = xmasView(q);
  let side = normalize(cross(view, vec3f(0., 1., .01)));
  // The heart is the lamp itself, once it is too small to be drawn as a thing.
  let heart = max(1.5 * size, .95 * pixel);
  let wide = max(.045 * xmasLampScale(id) + 4. * size, 5.5 * pixel);
  let small = smoothstep(1.6, .8, size / pixel);
  let shown = pow(min(1., size / (.5 * pixel)), 1.4);
  let p = q + view * (2. * size + .01) + (side * c.x + cross(side, view) * c.y) * wide;
  // What the haze leaves of it.
  let clear = max(vec3f(0.), atmospheric(q, vec3f(1.)) - atmospheric(q, vec3f(0.)));
  let light = xmasLampColor(what.w) * clear * shown;
  // Halos that would run into each other are fainter, so that each lamp stays a point.
  let room = .5 * xmasLampSpacing(id) / wide;
  let part = xmasLampPart();
  let soft = mix(.3, .17, fat) * min(1., room * room) * part;
  return
    XmasHaloOut(
      select(clip(p), vec4f(0.), xmasSunk(q)),
      c,
      light,
      vec3f(wide / heart, mix(mix(.8, .12, fat), 5.5, small) * sqrt(part), soft),
    );
}

@fragment
fn xmasHaloFS(v: XmasHaloOut) -> ZonePixel {
  let r = length(v.uv);
  let soft = pow(sat(1. - r), 2.6) * v.heart.z;
  let core = exp(-pow(r * v.heart.x, 2.)) * sat(4. - 4. * r);
  let power = max(v.light.r, max(v.light.g, v.light.b));
  return
    zonePixel(
      vec4f(
        v.light * (soft + core * v.heart.y) + power
          * vec3f(1., .86, .66)
          * core
          * core
          * core
          * .3
          * v.heart.y,
        0.,
      ),
      Z_PROPS,
    );
}
