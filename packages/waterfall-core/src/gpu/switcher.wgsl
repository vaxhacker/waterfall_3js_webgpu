// Two finished pictures in, one out. `one` is the scene that leaves, or the one
// below a layer. `two` arrives, or lies on top. Both ends show one scene alone.
struct Desk {
  way: vec4f, // switch, progress, softness, picture width over height
  border: vec4f, // color, width
  shape: vec4f, // middle x and y, size of the inset, key level
  key: vec4f, // direction of the key color, inverted
  film: vec4f, // scale and shift from this tile to the whole photo
}

@group(0) @binding(0) var one: texture_2d<f32>;
@group(0) @binding(1) var two: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;
@group(0) @binding(3) var<uniform> desk: Desk;

const TAU = 6.2831853;

struct Pixel {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn deskVS(@builtin(vertex_index) id: u32) -> Pixel {
  let p = vec2f(f32((id << 1u) & 2u), f32(id & 2u));
  return Pixel(vec4f(p * 2. - 1., 0., 1.), vec2f(p.x, 1. - p.y));
}

// Every uv here belongs to the whole picture. A tile of a photo holds only some
// of its pixels, a little apart, so look there for the nearest of them.
fn tile(uv: vec2f) -> vec2f {
  return (uv - desk.film.zw) / desk.film.xy;
}

fn first(uv: vec2f) -> vec3f {
  return textureSampleLevel(one, linear, tile(uv), 0.).rgb;
}

fn second(uv: vec2f) -> vec3f {
  return textureSampleLevel(two, linear, tile(uv), 0.).rgb;
}

fn inside(uv: vec2f) -> bool {
  return all(uv >= vec2f(0.)) && all(uv <= vec2f(1.));
}

fn blend(a: vec3f, b: vec3f, k: f32) -> vec3f {
  let x = max(a, vec3f(0.));
  let y = max(b, vec3f(0.));
  // With a gamma of 2 the displayed mix is √((1−k)x² + ky²). Halfway from black to
  // white that's √.5, about 180/255. The photo integrator uses the sRGB curve and
  // gets 188/255 for the same pair.
  return sqrt(mix(x * x, y * y, k));
}

fn hash(n: f32) -> f32 {
  return fract(sin(n * 127.1 + 31.7) * 43758.547);
}

// When the edge of a wipe reaches a point, from 0 for first to 1 for last.
fn wipeOrder(kind: u32, uv: vec2f) -> f32 {
  let wide = vec2f(desk.way.w, 1.);
  let middle = desk.shape.xy;
  let d = (uv - middle) * wide;
  let corner = max(middle, 1. - middle) * wide;
  let far = length(corner);
  let angle = atan2(d.x, -d.y); // from the top, clockwise
  switch kind {
    case 1u: {
      return uv.x;
    }
    case 2u: {
      return uv.y;
    }
    case 3u: {
      return .5 * (uv.x + uv.y);
    }
    case 4u: {
      return abs(d.x) / corner.x;
    }
    case 5u: {
      return fract(uv.y * 8.);
    }
    case 6u: {
      let cell = uv * vec2f(round(6. * wide.x), 6.);
      let odd = fract(.5 * (floor(cell.x) + floor(cell.y))) * 2.;
      return .5 * (fract(cell.x) + odd);
    }
    case 7u: {
      return (uv.x + .09 * abs(2. * fract(uv.y * 5.) - 1.)) / 1.09;
    }
    case 8u: {
      return max(abs(d.x) / corner.x, abs(d.y) / corner.y);
    }
    // Half progress puts the edge halfway to the farthest corner. On a centred
    // unit square the radius is √2/4, covering π/8 ≈ 39.3% of the picture. At 16:9
    // the circle just clips the top and bottom and covers about 45.8%.
    case 9u: {
      return length(d) / far;
    }
    case 10u: {
      return (abs(d.x) + abs(d.y)) / (corner.x + corner.y);
    }
    case 11u: {
      let point = abs(fract(angle * 5. / TAU + .5) * 2. - 1.); // 0 at a tip, 1 between two
      return length(d) / (far * mix(1., .45, point)) * .45;
    }
    case 12u: {
      // A heart drawn around its middle. The notch at the top fills in last.
      let side = abs(sin(angle));
      let up = cos(angle);
      // Two lobes above, and straight lines down to the tip.
      let reach = select(1.08 / (side - 1.08 * up), (.62 + .38 * side) * (.78 + .3 * side), up > 0.);
      return length(d) / (far * reach) * .62 * .78;
    }
    case 13u: {
      return fract(angle / TAU + 1.);
    }
    default: {
      // Drips: each run of water has its own speed, and a round tip.
      let lane = uv.x * 24.;
      let at = floor(lane);
      let tip = 1. - pow(abs(2. * fract(lane) - 1.), 2.);
      let slow = .5 * hash(at) + .25 * hash(floor(at / 3.));
      return (uv.y + .45 * (slow + .22 * (1. - tip))) / 1.45;
    }
  }
}

// Half the width of a clean edge, in picture heights.
const WIPE_EDGE = .0015;

// A slice of bread, negative inside: a square with two round shoulders.
fn slice(p: vec2f) -> f32 {
  let box = abs(p - vec2f(0., .12)) - vec2f(.36, .38);
  let crumb = length(max(box, vec2f(0.))) + min(max(box.x, box.y), 0.) - .05;
  let shoulders = length(vec2f(abs(p.x) - .2, p.y + .27)) - .26;
  // Fills most of the dip between the shoulders.
  let top = abs(p - vec2f(0., -.2)) - vec2f(.2, .27);
  let filling = length(max(top, vec2f(0.))) + min(max(top.x, top.y), 0.);
  return min(crumb, min(shoulders, filling));
}

fn moved(kind: u32, uv: vec2f, p: f32) -> vec3f {
  let wide = vec2f(desk.way.w, 1.);
  // The derivative 6p(1−p) is zero at both ends. A push starts and stops at rest
  // even if the fader moves at constant speed.
  let ease = p * p * (3. - 2. * p);
  let shade = sat(12. * p) * sat(12. * (1. - p)); // shadows come and go with the move
  switch kind {
    case 14u: {
      // Push
      if (uv.x > 1. - ease) {
        return second(vec2f(uv.x - 1. + ease, uv.y));
      }
      return first(vec2f(uv.x + ease, uv.y));
    }
    case 15u: {
      // Slide
      if (uv.y < ease) {
        return second(vec2f(uv.x, uv.y + 1. - ease));
      }
      return first(uv) * (1. - .45 * shade * exp(-14. * (uv.y - ease)));
    }
    case 16u: {
      // Squeeze
      if (uv.x > 1. - ease) {
        return second(vec2f((uv.x - 1. + ease) / max(ease, 1e-4), uv.y));
      }
      return first(vec2f(uv.x / max(1. - ease, 1e-4), uv.y));
    }
    case 17u: {
      // Spin
      let turn = (1. - ease) * TAU;
      let c = cos(turn);
      let s = sin(turn);
      let d = (uv - .5) * wide;
      let q = vec2f(c * d.x + s * d.y, c * d.y - s * d.x) / (wide * max(ease, 1e-4)) + .5;
      let gap = length(max(abs(q - .5) - .5, vec2f(0.))) * ease;
      let below = first(uv) * (1. - .5 * shade * exp(-24. * gap));
      let rim = (.5 - abs(q - .5)) * wide * ease;
      return
        blend(
          below,
          second(clamp(q, vec2f(0.), vec2f(1.))),
          smoothstep(-WIPE_EDGE, WIPE_EDGE, min(rim.x, rim.y)),
        );
    }
    case 18u: {
      // Page peel, from the lower right corner around a roll
      let away = normalize(vec2f(-1., -1.));
      let radius = .085;
      let at = dot((uv - 1.) * wide, away);
      let whole = dot(wide, -away);
      let fold = ease * (whole + 2. * radius);
      let reach = fold - at;
      var back = -1.; // where on the page its back side was
      var front = at; // and its front
      if (reach > radius) {
        front = -1.;
      } else if (reach > 0.) {
        // The projected distance on the roll is radius * sin(angle). Two angles project
        // to this pixel, one on each side of the cylinder. Arc length gives their
        // source positions on the unrolled page.
        let lift = asin(reach / radius);
        back = fold - radius * (.5 * TAU - lift);
        front = fold - radius * lift;
      } else {
        back = fold - .5 * TAU * radius - (at - fold);
      }
      let behind = uv + away * (back - at) / wide;
      let below = second(uv) * (1. - .5 * shade * exp(-9. * max(reach - radius, 0.)));
      if (back >= 0. && inside(behind)) {
        let round = sat(reach / radius);
        let shine = .72 + .28 * sqrt(1. - round * round);
        return
          blend(
            below,
            blend(first(behind), vec3f(.93), .72) * shine,
            sat((radius - reach) / (2. * WIPE_EDGE)),
          );
      }
      let page = uv + away * (front - at) / wide;
      if (front >= 0. && inside(page)) {
        return first(page) * (1. - .35 * shade * exp(-18. * max(-reach, 0.)));
      }
      return below;
    }
    case 19u: {
      // Tiles, turning over one after the other
      let grid = vec2f(max(2., round(5. * wide.x)), 5.);
      let cell = floor(uv * grid);
      let wait = (cell.x / (grid.x - 1.) + cell.y / 4.) * .3;
      let turn = sat((p - wait * .999) / .4);
      let narrow = abs(cos(.5 * TAU * turn));
      let local = (fract(uv.x * grid.x) - .5) / max(narrow, 1e-4) + .5;
      if (local < 0. || local > 1.) {
        return vec3f(.015);
      }
      let q = vec2f((cell.x + local) / grid.x, uv.y);
      return select(first(q), second(q), turn >= .5) * mix(.45, 1., narrow);
    }
    default: {
      // Toast: a slice pops up, then comes closer until it fills the picture
      let pop = smoothstep(0., .42, p);
      let hop = .12 * sin(.5 * TAU * pop);
      let scale = .52 + 22. * pow(sat((p - .42) / .58), 3.);
      let place = vec2f(.5, mix(1.5, .5, pop) - hop);
      let d = slice((uv - place) * wide / scale);
      if (d < -.045) {
        return second(uv);
      }
      let crust = mix(vec3f(.86, .6, .29), vec3f(.42, .21, .08), sat((d + .045) / .045));
      let below = first(uv) * (1. - .5 * shade * exp(-26. * max(d, 0.) * scale));
      return blend(crust, below, smoothstep(-WIPE_EDGE, WIPE_EDGE, d * scale));
    }
  }
}

fn sat(x: f32) -> f32 {
  return clamp(x, 0., 1.);
}

// How much of the second picture a key lets through.
fn keyed(kind: u32, color: vec3f) -> f32 {
  let c = clamp(color, vec3f(0.), vec3f(1.));
  let blur = .01 + .5 * desk.way.z;
  var k = 0.;
  if (kind == 22u) {
    let light = dot(c, vec3f(.2126, .7152, .0722));
    k = smoothstep(desk.shape.w - blur, desk.shape.w + blur, light);
  } else {
    // The color wheel seen from its middle, red to the right.
    let wheel = vec2f(c.r - .5 * (c.g + c.b), .8660254 * (c.g - c.b));
    // The dot product rewards colour along the key hue. The cross product
    // penalizes colour across it. Adding the same grey to R, G and B cancels in
    // wheel. With a red key, level 40% and zero softness, (.12,0,0) and
    // (.92,.8,.8) both key out, while (.09,0,0) stays visible.
    let near = dot(wheel, desk.key.xy) - .6 * abs(wheel.x * desk.key.y - wheel.y * desk.key.x);
    k = 1. - smoothstep(.5 * desk.shape.w * .5, .5 * desk.shape.w * .5 + blur, near);
  }
  return mix(k, 1. - k, desk.key.z);
}

@fragment
fn deskFS(pixel: Pixel) -> @location(0) vec4f {
  let uv = pixel.uv * desk.film.xy + desk.film.zw;
  let kind = u32(desk.way.x);
  let p = sat(desk.way.y);
  if (p <= 0.) {
    return vec4f(first(uv), 1.);
  }
  // Indices come from switches in sim/switcher.ts. A completed transition replaces the
  // background. Keys and insets (22–24) still need the background at full progress.
  if (kind <= 21u && p >= 1.) {
    return vec4f(second(uv), 1.);
  }
  if (kind == 0u) {
    return vec4f(blend(first(uv), second(uv), p), 1.);
  }
  if (kind == 22u || kind == 23u) {
    let over = second(uv);
    return vec4f(blend(first(uv), over, p * keyed(kind, over)), 1.);
  }
  if (kind == 24u) {
    let scale = desk.shape.z * p;
    // The inset stays inside the picture wherever it is put.
    let corner = desk.shape.xy * (1. - scale);
    let q = (uv - corner) / max(scale, 1e-4);
    if (inside(q)) {
      return vec4f(second(q), 1.);
    }
    let frame = max(abs(uv - corner - .5 * scale) - .5 * scale, vec2f(0.)) * vec2f(desk.way.w, 1.);
    let on = desk.border.w > 0. && max(frame.x, frame.y) < .04 * desk.border.w;
    return vec4f(select(first(uv), desk.border.rgb, on), 1.);
  }
  if (kind >= 14u && kind != 20u) {
    return vec4f(moved(kind, uv, p), 1.);
  }
  let soft = WIPE_EDGE + .25 * desk.way.z * desk.way.z;
  let line = .06 * desk.border.w;
  // The edge starts and ends outside the picture, with its border.
  let edge = mix(-soft - line, 1. + soft + line, p);
  let order = wipeOrder(kind, uv);
  var k = 1. - smoothstep(edge - soft, edge + soft, order);
  var color = blend(first(uv), second(uv), k);
  if (line > 0.) {
    let near = 1. - smoothstep(line, line + soft, abs(order - edge));
    color = mix(color, desk.border.rgb, near);
  }
  return vec4f(color, 1.);
}
