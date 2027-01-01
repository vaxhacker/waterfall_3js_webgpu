// The piece at the top of the tree. Everything is placed in its own lengths
// from the tip of the leader, so it stands upright there and moves with it.
/** Its light, 0 when it is not lit. */
fn xmasTopLight() -> vec3f {
  return xmasOwn(XMAS_TOPPER, 1u).rgb * xmasOwn(XMAS_TOPPER, 0u).x;
}

/** How dark the scene is: a lamp that fills the air at night is lost in the sun. */
fn xmasTopNight() -> f32 {
  return 1. - smoothstep(.9, 4.4, dot(lightColor(), vec3f(.2126, .7152, .0722)));
}

/** The lamps shine up at it from all the boughs below, lit or not. */
fn xmasTopFill(local: vec3f, id: u32) -> vec3f {
  return 1.6 * xmasFill(vec3f(local.x, .95 * xmas.trees[id].place.w, local.z), id);
}

fn xmasTopPlace(id: u32, q: vec3f) -> vec3f {
  return q + vec3f(0., xmas.trees[id].place.w, 0.);
}

/** Each piece is turned a little of its own, as a hand leaves it. */
fn xmasTopTurned(q: vec3f, id: u32) -> vec3f {
  let a = .3 * (xmas.trees[id].form.z - .5);
  return vec3f(q.x * cos(a) + q.z * sin(a), q.y, q.z * cos(a) - q.x * sin(a));
}

// The star. `k` is 0 in its middle and 1 on its outline, and every height is a
// function of k alone, so each half of an arm is made of flat faces: the inner
// star, a cut line that lets the light out, and the bevel of the frame.
const XMAS_STAR_K = array<f32, 7>(0., .5, .525, .59, .615, .93, 1.);
const XMAS_STAR_Z = array<f32, 7>(.32, .12, .06, .06, .2, .06, .032);
const XMAS_STAR_LIFT = .52; // its middle above the tip
const XMAS_STAR_NOTCH = .42; // the inner corners

fn xmasStarHigh(k: f32) -> f32 {
  var z = XMAS_STAR_Z[0];
  for (var i = 1u; i < 7u; i++) {
    z = mix(z, XMAS_STAR_Z[i], sat((k - XMAS_STAR_K[i - 1u]) / (XMAS_STAR_K[i] - XMAS_STAR_K[i - 1u])));
  }
  return z;
}

struct XmasStarOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) q: vec3f,
  @location(3) @interpolate(flat) what: vec4f,
}

fn xmasStarPoint(index: u32) -> vec3f {
  let row = index / 11u;
  let back = row > 6u;
  let i = select(row, 13u - row, back);
  let a = .628319 * f32(index % 11u);
  let r = XMAS_STAR_K[i] * select(1., XMAS_STAR_NOTCH, index % 11u % 2u == 1u);
  return vec3f(r * sin(a), r * cos(a), XMAS_STAR_Z[i] * select(1., -1., back));
}

fn xmasStarLocal(q: vec3f, id: u32, size: f32) -> vec3f {
  return xmasTopPlace(id, xmasTopTurned(q + vec3f(0., XMAS_STAR_LIFT, 0.), id) * size);
}

@vertex
fn xmasStarVS(@builtin(vertex_index) index: u32, @location(0) what: vec4f) -> XmasStarOut {
  let id = u32(what.x);
  let q = xmasStarPoint(index);
  let local = xmasStarLocal(q, id, what.y);
  let p = xmasPlace(local, id);
  return XmasStarOut(clip(p), p, local, q, what);
}

@vertex
fn xmasStarSun(@builtin(vertex_index) index: u32, @location(0) what: vec4f) -> @builtin(position) vec4f {
  return xmasSunPlace(xmasStarLocal(xmasStarPoint(index), u32(what.x), what.y), u32(what.x));
}

@fragment
fn xmasStarFS(v: XmasStarOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let id = u32(v.what.x);
  let pixel = max(.004, .7 * xmasPixelSize(v.p) / v.what.y);
  // Fold the star into half an arm.
  let around = atan2(v.q.x, v.q.y);
  let arm = round(around / 1.256637) * 1.256637;
  let r = length(v.q.xy);
  let f = vec2f(sin(around - arm), cos(around - arm)) * r;
  let e = normalize(vec2f(1. - XMAS_STAR_NOTCH * .809017, XMAS_STAR_NOTCH * .587785));
  let k = (abs(f.x) * e.x + f.y * e.y) / e.y;
  // Both slopes are taken over a pixel, which rounds every edge a little.
  let w = pixel / e.y;
  let slope = (xmasStarHigh(k + w) - xmasStarHigh(max(0., k - w))) / (w + min(k, w)) / e.y;
  let half = clamp(f.x / pixel, -1., 1.);
  let away = vec2f(cos(arm), -sin(arm)) * e.x * half + vec2f(sin(arm), cos(arm)) * e.y;
  let side = select(-1., 1., v.q.z > 0.);
  let rim = smoothstep(.985, .999, k) * smoothstep(.034, .03, abs(v.q.z));
  let n = normalize(mix(vec3f(-slope * away, side), vec3f(away, 0.), rim));
  let cut = sat((k - .518) / w + .5) * sat((.597 - k) / w + .5);
  // The inner star is cut along its ridges too, from near the middle outward.
  let ridge =
    sat((.011 - abs(f.x)) / pixel + .5)
      * smoothstep(.09, .15, f.y)
      * smoothstep(.47, .4, k)
      * min(1., .016 / pixel);
  let light = xmasTopLight();
  let gold = xmasOwn(XMAS_TOPPER, 2u).rgb;
  let grain = (noise(vec2f(f.x * 190., k * 2100.)) - .5) * smoothstep(.012, .004, pixel);
  var m = xmasPlain(gold * (1. + .2 * grain), xmasTopTurned(n, id));
  m.rough = mix(.24, .34, step(.6, k)) + .12 * grain;
  m.metal = .96;
  m.coat = 1.;
  m.open = 1. - .75 * cut;
  let open = max(cut, ridge);
  m.paint *= 1. - .7 * open;
  // Light in the cuts, and what of it spills over the faces beside them.
  let spill = .2 * exp(-abs(k - .557) * 13.) + .1 * exp(-abs(f.x) * 26.) * smoothstep(.62, .2, k) + .012;
  m.glow =
    light * (open * mix(vec3f(2.6), vec3f(4.6, 3.9, 3.1), cut) + spill * gold * 2.2) + gold
      * (xmasTopFill(v.local, id) + light * .45)
      * pow(xmasRoom(reflect(-xmasView(v.p), m.n)), 1.5)
      * (1. - open);
  return xmasPixel(m, v.p, v.local, id, 41., v.pos);
}

// Everything that is not the star or a ribbon: shapes over two numbers, `u`
// around or across from 0 to 1, `t` along from 0 to 1. The numbers are the ones
// of `forms` in topper.ts.
const XMAS_COIL = 0;
const XMAS_SPIRE = 1;
const XMAS_GOWN = 2;
const XMAS_SLEEVE = 3;
const XMAS_BALL = 4;
const XMAS_HAIR = 5;
const XMAS_FEATHER = 6;
const XMAS_RING = 7;

struct XmasForm {
  @location(0) what: vec4f, // shape, tree, meters of one length, columns
  @location(1) at: vec4f, // place, rows
  @location(2) a: vec4f,
  @location(3) b: vec4f,
  @builtin(vertex_index) index: u32,
}

/** Half the width of the gown and the body at a height. */
fn xmasGown(y: f32) -> f32 {
  let skirt = .062 + .215 * pow(sat(1. - y / .46), 1.3) + .012 * sat(1. - y / .05);
  let chest = .062 + .026 * smoothstep(.46, .7, y);
  let neck = mix(.088, .018, smoothstep(.7, .8, y));
  return select(select(neck, chest, y < .7), skirt, y < .46);
}

/** A glass bulb around a height on the axis. */
fn xmasSpireBulb(y: f32, middle: f32, high: f32, wide: f32) -> f32 {
  let q = (y - middle) / high;
  return wide * sqrt(max(0., 1. - q * q));
}

fn xmasSpireWide(y: f32) -> f32 {
  let neck = select(.034, 0., y > .08);
  let point = .03 * pow(sat((1. - y) / .52), .8) * step(.46, y) + .0012;
  let bulbs =
    max(
      max(xmasSpireBulb(y, .175, .115, .128), xmasSpireBulb(y, .375, .082, .083)),
      xmasSpireBulb(y, .487, .03, .04),
    );
  let rings =
    max(
      xmasSpireBulb(y, .288, .012, .045),
      max(xmasSpireBulb(y, .452, .009, .034), xmasSpireBulb(y, .062, .012, .046)),
    );
  return max(max(neck, point), max(bulbs, rings));
}

fn xmasFormAt(v: XmasForm, u: f32, t: f32) -> vec3f {
  let a = 6.283185 * u;
  let round = vec3f(sin(a), 0., cos(a));
  switch (i32(v.what.x)) {
    // A wire wound around the leader, wider at its foot.
    case XMAS_COIL: {
      let turn = 6.283185 * 6. * u;
      let r = mix(.17, .055, u);
      let out = vec3f(sin(turn), 0., cos(turn));
      let b = 6.283185 * t;
      return out * (r + .011 * cos(b)) + vec3f(0., mix(-.5, .09, u) + .011 * sin(b), 0.);
    }
    case XMAS_SPIRE: {
      let y = mix(-.07, 1., t);
      return round * xmasSpireWide(y) + vec3f(0., y, 0.);
    }
    case XMAS_GOWN: {
      let y = .8 * t * mix(1., t, .25);
      let fall = sat(1. - y / .46);
      // Pleats open toward the hem, which hangs lower at each fold.
      let fold = 2. * pow(abs(cos(9. * a)), .8) - 1.;
      let r = xmasGown(y) * (1. + fold * (.012 + .1 * pow(fall, .7)));
      let flat = mix(.86, .66, smoothstep(.4, .7, y)) + .34 * smoothstep(.74, .8, y);
      return
        vec3f(sin(a) * r, y - .035 - .01 * fold * smoothstep(.12, 0., y), cos(a) * r * flat - .02 * fall);
    }
    // From the shoulder over the elbow to the wrist, wide and hanging at its end.
    case XMAS_SLEEVE: {
      let s = 1. - t;
      let c = v.at.xyz * s * s + 2. * v.a.xyz * s * t + v.b.xyz * t * t;
      let frame = xmasFrame(normalize(2. * (v.a.xyz - v.at.xyz) * s + 2. * (v.b.xyz - v.a.xyz) * t));
      let ring = frame * vec3f(cos(a), 0., sin(a));
      let r =
        mix(.037, .027, t) * mix(.86, 1., smoothstep(0., .3, t)) * (1. + .06 * cos(7. * a + 9. * t) * t);
      return c + ring * r + vec3f(0., -.05 * t * t * smoothstep(.1, -1., ring.y), 0.);
    }
    case XMAS_BALL: {
      let b = 3.14159 * t;
      let q = vec3f(round.x * sin(b), cos(b), round.z * sin(b)) * v.a.xyz;
      return v.at.xyz + vec3f(q.x, q.y * cos(v.a.w) - q.z * sin(v.a.w), q.z * cos(v.a.w) + q.y * sin(v.a.w));
    }
    // Hair lies around the head, leaves the front open and falls down the back.
    case XMAS_HAIR: {
      let b = 3.14159 * t;
      let d = vec3f(round.x * sin(b), cos(b), round.z * sin(b));
      let face = smoothstep(.5, .72, d.z) * smoothstep(.74, .56, d.y);
      let low = sat(-d.y);
      let wave = 1. + .035 * sin(11. * a) * sin(b);
      return
        v.at.xyz + vec3f(
          d.x * .055 * (1. - .12 * low),
          d.y * .06 * (1. + 1.9 * low),
          d.z * .056 * (1. - .35 * low) - .012 - .012 * low,
        )
          * wave
          * (1. - .42 * face);
    }
    case XMAS_FEATHER: {
      let x = 2. * u - 1.;
      let wide = v.b.w * pow(sat(t * 5.), .6) * sqrt(sat(1. - pow(sat((t - .45) / .55), 2.4)));
      let side = normalize(cross(v.a.xyz, v.b.xyz));
      return
        v.at.xyz
          + v.a.xyz * v.a.w * t
          + side * wide * (x + .35 * t * t)
          - v.b.xyz * (.16 * v.a.w * t * t + .3 * wide * x * x);
    }
    default: {
      let b = 6.283185 * t;
      let q = round * (v.a.x + v.a.y * cos(b)) + vec3f(0., v.a.y * sin(b), 0.);
      return v.at.xyz + vec3f(q.x, q.y * cos(v.a.w) - q.z * sin(v.a.w), q.z * cos(v.a.w) + q.y * sin(v.a.w));
    }
  }
}

/** Relief of the angel's face, seen from the front: brow, nose, closed lids and lips. */
fn xmasFace(d: vec2f) -> f32 {
  let x = abs(d.x);
  let nose = .0075 * exp(-pow(d.x / .0052, 2.)) * smoothstep(-.013, -.008, d.y) * smoothstep(.02, .0, d.y);
  let eye = vec2f((x - .0155) / .0095, (d.y - .006) / .0062);
  let lid = vec2f((x - .0155) / .0065, (d.y - .0045) / .0034);
  let lips = vec2f(d.x / .0085, (d.y + .0225) / .0032);
  return
    nose
      - .0055 * exp(-dot(eye, eye))
      + .003 * exp(-dot(lid, lid))
      + .0022 * exp(-dot(lips, lips)) * (1. - .7 * exp(-pow((d.y + .0225) / .0008, 2.)));
}

/** The leader stands inside it, so it is pushed down over the tip. */
fn xmasFormLocal(q: vec3f, length: f32, id: u32) -> vec3f {
  return xmasTopPlace(id, xmasTopTurned(q - vec3f(0., xmasOwn(XMAS_TOPPER, 0u).y, 0.), id) * length);
}

struct XmasFormOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) local: vec3f,
  @location(2) n: vec3f,
  @location(3) along: vec3f,
  @location(4) q: vec3f,
  @location(5) uv: vec2f,
  @location(6) @interpolate(flat) what: vec4f,
  @location(7) @interpolate(flat) size: vec2f,
}

fn xmasFormUv(v: XmasForm) -> vec2f {
  let columns = u32(v.what.w) + 1u;
  return vec2f(f32(v.index % columns) / v.what.w, f32(v.index / columns) / v.at.w);
}

@vertex
fn xmasFormVS(v: XmasForm) -> XmasFormOut {
  let id = u32(v.what.y);
  let uv = xmasFormUv(v);
  let q = xmasFormAt(v, uv.x, uv.y);
  // Ends that close in a point take their direction from just beside it.
  let e = .004;
  let t = clamp(uv.y, .006, .994);
  let u = select(uv.x, clamp(uv.x, .01, .99), i32(v.what.x) == XMAS_FEATHER);
  let du = xmasFormAt(v, u + e, t) - xmasFormAt(v, u - e, t);
  let dt = xmasFormAt(v, u, t + e) - xmasFormAt(v, u, t - e);
  let local = xmasFormLocal(q, v.what.z, id);
  let p = xmasPlace(local, id);
  return
    XmasFormOut(
      clip(p),
      p,
      local,
      xmasTopTurned(normalize(cross(du, dt)), id),
      xmasTopTurned(normalize(dt), id),
      q,
      uv,
      v.what,
      vec2f(v.a.w, v.b.w),
    );
}

@vertex
fn xmasFormSun(v: XmasForm) -> @builtin(position) vec4f {
  let id = u32(v.what.y);
  let uv = xmasFormUv(v);
  return xmasSunPlace(xmasFormLocal(xmasFormAt(v, uv.x, uv.y), v.what.z, id), id);
}

@fragment
fn xmasFormFS(v: XmasFormOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let id = u32(v.what.y);
  let kind = i32(v.what.x);
  let view = xmasView(v.p);
  let pixel = xmasPixelSize(v.p) / v.what.z;
  var n = normalize(v.n);
  n = select(-n, n, dot(n, view) > 0.);
  let along = normalize(v.along);
  let across = cross(n, along);
  let light = xmasTopLight();
  let metal = xmasOwn(XMAS_TOPPER, 2u).rgb;
  let ivory = vec3f(.84, .75, .6);
  let nv = sat(dot(n, view));
  var m = xmasPlain(metal, n);
  // Most of it is gold.
  m.metal = .96;
  m.rough = .26;
  m.coat = 1.;
  switch (kind) {
    case XMAS_SPIRE: {
      let y = v.q.y;
      let bulb = smoothstep(.284, .292, y);
      let point = smoothstep(.448, .456, y);
      m.paint = mix(mix(xmasOwn(XMAS_TOPPER, 3u).rgb, xmasOwn(XMAS_TOPPER, 4u).rgb, bulb), metal, point);
      let ring =
        smoothstep(.0, .004, .012 - abs(y - .288))
          + smoothstep(.0, .004, .009 - abs(y - .452))
          + smoothstep(.0, .004, .012 - abs(y - .062))
          + step(y, .05);
      m.paint = mix(m.paint, metal, sat(ring));
      // Four fluted hollows are pressed into the large bulb. They mirror upside down.
      let a = atan2(v.q.x, v.q.z);
      let turn = a - 1.570796 * round(a / 1.570796);
      let h = vec2f(turn * .128, (y - .175) * 1.05) / .062;
      let r = length(h);
      let hollow = smoothstep(1., 1. - max(.05, 2. * pixel / .062), r);
      let spoke = atan2(h.y, h.x);
      let level = normalize(cross(vec3f(0., 1., 0.), n));
      let radial = (level * h.x + cross(n, level) * h.y) / max(.05, r);
      m.n =
        normalize(mix(n, n - radial * (.75 * r + .1) + cross(n, radial) * .4 * sin(8. * spoke) * r, hollow));
      m.paint = mix(m.paint, metal, hollow * .8);
      // The long point is twisted while it is soft.
      m.n =
        normalize(
          m.n + level * .5 * point * sin(6. * a + 70. * y) * smoothstep(.22, .08, pixel / xmasSpireWide(y)),
        );
      // Bands of fine white frost beside the bulbs' widest place.
      let frost =
        smoothstep(.004, .001, abs(abs(y - .375) - .034) - .003) + smoothstep(
          .004,
          .001,
          abs(abs(y - .175) - .078) - .004,
        );
      m.metal = mix(.94, .1, sat(frost));
      m.paint = mix(m.paint, vec3f(.9, .88, .84), sat(frost) * .85);
      m.rough = mix(.05, .7, sat(frost));
      // It mirrors the lights of the tree below it and glows a little from inside.
      let clear = 1. - sat(frost);
      let to = reflect(-view, m.n);
      let below = xmasTopFill(v.local, id) * smoothstep(.15, -.7, to.y) * 1.4;
      m.glow =
        m.paint * ((below * .8 + (xmasTopFill(v.local, id) * .6 + light * .4)
          * .45
          * pow(xmasRoom(to), 2.)) * clear + light * (.03
          + .7 * pow(1. - nv, 3.)
          + .35 * point * smoothstep(1.05, .5, y))) + mix(vec3f(1.), m.paint, .4)
          * (light * .7 + below)
          * 2.4
          * xmasSpark(v.local, m.n, view, .61, 90.)
          * clear;
    }
    case XMAS_GOWN: {
      let y = v.q.y + .035;
      let fall = sat(1. - y / .46);
      let fold = pow(abs(cos(9. * atan2(v.q.x, v.q.z / .86))), .8);
      let hem = smoothstep(.016, .012, y);
      let sash = smoothstep(.016, .012, abs(y - .462)) + smoothstep(.0045, .002, abs(y - .034));
      let trim = sat(hem + sash);
      m.paint = mix(ivory, metal, trim);
      m.metal = mix(.12, .95, trim);
      m.rough = mix(.42, .3, trim);
      m.coat = mix(.8, 1., trim);
      m.thin = .35 * (1. - trim);
      m.open = mix(1., .45 + .55 * fold, sat(3. * fall));
      // The lamp is under her skirt, and the cloth glows where it is single.
      let skirt = smoothstep(0., .5, fall);
      // Her sleeves shade what is under them.
      let under = 1. - .6 * smoothstep(.5, .6, y) * smoothstep(.76, .7, y) * smoothstep(-.02, .05, v.q.z);
      m.open *= under;
      m.glow =
        light
          * (1. - trim)
          * vec3f(1., .8, .55)
          * (.95 * fold * fold * skirt * (1. - .45 * fall) + (.12 + .2 * xmasRoom(
            reflect(-view, n),
          )) * under) + light * metal * trim * .45 * xmasRoom(reflect(-view, n));
    }
    case XMAS_SLEEVE: {
      m.paint = mix(ivory, metal, smoothstep(.93, .95, v.uv.y));
      m.metal = mix(.12, .95, smoothstep(.93, .95, v.uv.y));
      m.rough = .42;
      m.coat = .8;
      m.glow =
        light * mix(
          vec3f(1., .8, .55) * (.08 + .2 * xmasRoom(reflect(-view, n))),
          metal * .4,
          smoothstep(.93, .95, v.uv.y),
        );
    }
    case XMAS_BALL: {
      m.paint = vec3f(.86, .66, .5);
      m.metal = 0.;
      m.rough = .45;
      m.coat = .7;
      // The head, the one with a lean of its own, has a calm carved face with closed eyes.
      if (v.size.x > .1 && v.size.x < .2) {
        let d = v.q - vec3f(0., .866, .016);
        let w = max(.0012, pixel);
        let bend =
          vec2f(
            xmasFace(d.xy + vec2f(w, 0.)) - xmasFace(d.xy - vec2f(w, 0.)),
            xmasFace(d.xy + vec2f(0., w)) - xmasFace(d.xy - vec2f(0., w)),
          ) / (2. * w);
        m.n = normalize(m.n - xmasTopTurned(vec3f(bend, 0.), id) * smoothstep(.01, .03, d.z));
      }
      m.glow = light * m.paint * (.05 + .17 * xmasRoom(reflect(-view, m.n)) + .12 * sat(m.n.y));
    }
    case XMAS_HAIR: {
      let strand = (noise(vec2f(v.uv.x * 300., v.uv.y * 14.)) - .5) * smoothstep(.01, .002, pixel);
      m.paint = metal * vec3f(.8, .72, .7) * (1. + .7 * strand);
      m.rough = .38;
      m.metal = .8;
      m.n = normalize(n + across * strand * .8);
      m.glow = light * metal * (.05 + .35 * xmasRoom(reflect(-view, m.n)));
    }
    case XMAS_FEATHER: {
      let x = 2. * v.uv.x - 1.;
      let t = v.uv.y;
      // Barbs run out from the shaft at a slant.
      let barb = sin(t * v.size.x * 520. - abs(x) * v.size.y * 380.) * smoothstep(.006, .002, pixel);
      let shaft = smoothstep(1.4 * pixel / v.size.y + .05, .02, abs(x)) * (1. - t);
      let tip = smoothstep(.5, 1., t);
      m.paint = mix(ivory * (1. + .12 * barb), metal, .75 * shaft + .55 * tip * tip);
      m.metal = .8 * shaft + .5 * tip * tip;
      m.rough = .45;
      m.coat = .8;
      m.thin = .5;
      m.n = normalize(n + along * .16 * barb + across * .35 * x);
      // Each lies partly under the ones above it.
      m.open = mix(.35, 1., smoothstep(.05, .6, t)) * (1. - .2 * abs(x));
      m.glow =
        light * mix(ivory, metal, .4) * (.05 + .2 * t * t + .14 * xmasRoom(reflect(-view, m.n))) * m.open;
    }
    case XMAS_RING: {
      m.glow = light * vec3f(3.4, 3., 2.4) * (.4 + .6 * nv);
    }
    default: {
      m.glow = light * metal * .12 * smoothstep(-.3, .1, v.q.y);
    }
  }
  if (kind != XMAS_SPIRE) {
    m.glow +=
      xmasTopFill(v.local, id)
        * m.paint
        * m.open
        * (.08 + mix(.16, .7, m.metal) * xmasRoom(reflect(-view, m.n)));
  }
  return xmasPixel(m, v.p, v.local, id, 41., v.pos);
}

struct XmasGloryOut {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) uv: vec2f,
  @location(2) @interpolate(flat) what: vec4f,
}

/** The soft light around it, a round card that faces the eye. */
@vertex
fn xmasGloryVS(@builtin(vertex_index) index: u32, @location(0) what: vec4f) -> XmasGloryOut {
  let id = u32(what.x);
  let c = array<vec2f, 4>(vec2f(-1., -1.), vec2f(1., -1.), vec2f(1., 1.), vec2f(-1., 1.))[index % 4u];
  let q = xmasPlace(xmasTopPlace(id, vec3f(0., what.z * what.y, 0.)), id);
  let view = xmasView(q);
  let side = normalize(cross(view, vec3f(0., 1., .01)));
  let p = q + view * what.y * 1.1 + (side * c.x + cross(side, view) * c.y) * what.y * 4.6;
  return XmasGloryOut(clip(p), q, c * 4.6, what);
}

@fragment
fn xmasGloryFS(v: XmasGloryOut) -> ZonePixel {
  if (xmasSunk(v.p)) {
    discard;
  }
  let r = length(v.uv);
  let edge = sat(1. - r / 4.6);
  // Faint rays over the five points.
  let a = atan2(v.uv.x, v.uv.y);
  let ray = pow(.5 + .5 * cos(5. * a), 14.) * v.what.w;
  let soft = .24 * exp(-r * r * .9) + .1 / (1. + r * r * 1.7) + .05 * ray * exp(-r * .95);
  return
    zonePixel(
      vec4f(
        mix(xmasTopLight(), vec3f(.8 * xmasOwn(XMAS_TOPPER, 0u).x), .35)
          * soft
          * edge
          * edge
          * (.35 + .65 * v.what.w)
          * mix(.1, 1., xmasTopNight())
          * .85,
        0.,
      ),
      Z_PROPS,
    );
}
