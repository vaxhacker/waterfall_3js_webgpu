// What a video mixer did to the finished picture, in the order of its signal
// path: tiles, the four knobs of the signal, paint, then the copies.
struct Signal {
  picture: vec4f, // tiles per height, steps of light, what a copy keeps, width over height
  copy: vec4f, // zoom, turn, shift of color
  level: vec4f, // setup, video, chroma, hue
  film: vec4f, // scale and shift from this tile to the whole photo
}

@group(0) @binding(0) var picture: texture_2d<f32>;
@group(0) @binding(1) var copies: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;
@group(0) @binding(3) var<uniform> signal: Signal;

struct Pixel {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn signalVS(@builtin(vertex_index) id: u32) -> Pixel {
  let p = vec2f(f32((id << 1u) & 2u), f32(id & 2u));
  return Pixel(vec4f(p * 2. - 1., 0., 1.), vec2f(p.x, 1. - p.y));
}

fn luma(c: vec3f) -> f32 {
  return dot(c, vec3f(.2126, .7152, .0722));
}

// Turn a color around the gray axis. Light stays about the same.
fn turned(c: vec3f, angle: f32) -> vec3f {
  // Rodrigues' formula leaves the projection on (1,1,1)/√3 fixed. That's R+G+B up
  // to a constant. Luma weights green more heavily, so even at zero chroma a hue
  // turn is visible. Pure red gives grey .213 at 0°, .715 at +120° and .072 at
  // −120°.
  let axis = vec3f(.57735027);
  let s = sin(angle);
  let k = cos(angle);
  return c * k + cross(axis, c) * s + axis * dot(axis, c) * (1. - k);
}

fn at(uv: vec2f) -> vec3f {
  return textureSampleLevel(picture, linear, (uv - signal.film.zw) / signal.film.xy, 0.).rgb;
}

fn source(uv: vec2f) -> vec3f {
  if (signal.picture.x <= 0.) {
    return at(uv);
  }
  // Both axes count tiles in units of picture height. Scaling the column count by
  // aspect keeps tiles square on a wide frame.
  let tiles = signal.picture.x * vec2f(signal.picture.w, 1.);
  let corner = floor(uv * tiles);
  // Sixteen points stand for the tile, so it does not sparkle.
  var sum = vec3f(0.);
  for (var i = 0u; i < 16u; i++) {
    let p = (vec2f(f32(i % 4u), f32(i / 4u)) + .5) / 4.;
    sum += at(min((corner + p) / tiles, vec2f(1.)));
  }
  return sum / 16.;
}

fn processed(uv: vec2f) -> vec3f {
  var c = source(uv);
  let level = signal.level;
  if (level.w != 0.) {
    c = turned(c, level.w);
  }
  c = mix(vec3f(luma(c)), c, level.z);
  c = max(c * level.y + level.x, vec3f(0.));
  if (signal.picture.y > 0.) {
    // Step the light and keep the color. Whatever is brighter than white stays.
    let y = luma(c);
    let steps = signal.picture.y;
    // A common gain preserves RGB ratios. At full Paint, steps=2 means three
    // levels from black to white. Greys .249 and .251 land on 0 and .5, while .749
    // and .751 land on .5 and 1. The select below passes an HDR grey of 1.5
    // through intact.
    let flat = floor(min(y, 1.) * steps + .5) / steps;
    c = select(c * (flat / max(y, .001)), c, y > 1.);
  }
  return c;
}

fn withCopies(uv: vec2f) -> vec3f {
  let now = processed(uv);
  if (signal.picture.z <= 0.) {
    return now;
  }
  let wide = vec2f(signal.picture.w, 1.);
  // Work backwards from this output pixel into the previous image. Undo zoom and
  // rotation in picture-height units, then return to normalized coordinates. Samples
  // outside the old frame contribute nothing.
  let d = (uv - .5) * wide / signal.copy.x;
  let c = cos(signal.copy.y);
  let s = sin(signal.copy.y);
  let origin = vec2f(c * d.x + s * d.y, c * d.y - s * d.x) / wide + .5;
  if (any(origin < vec2f(0.)) || any(origin > vec2f(1.))) {
    return now;
  }
  let past = turned(textureSampleLevel(copies, linear, origin, 0.).rgb, signal.copy.z);
  // The brighter one wins, so the copies can never build up.
  // The maximum is per channel. With 80% return, no tint and one step per frame,
  // red then blue gives (.8, 0, 1). Black next leaves (.64, 0, .8).
  return max(now, past * signal.picture.z);
}

fn whole(uv: vec2f) -> vec2f {
  return uv * signal.film.xy + signal.film.zw;
}

@fragment
fn signalFS(p: Pixel) -> @location(0) vec4f {
  return vec4f(withCopies(whole(p.uv)), 1.);
}

struct Both {
  @location(0) shown: vec4f,
  @location(1) kept: vec4f,
}

@fragment
fn copiesFS(p: Pixel) -> Both {
  let c = vec4f(withCopies(whole(p.uv)), 1.);
  return Both(c, c);
}
