struct Setup {
  shape: vec4f,
  timing: vec4f,
  taps: array<vec4f, 3>,
}

@group(0) @binding(0) var<uniform> s: Setup;
@group(0) @binding(1) var feed: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;
@group(0) @binding(3) var tape: texture_2d_array<f32>;
@group(0) @binding(4) var other: texture_2d<f32>;

struct Pixel {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}

@vertex
fn quad(@builtin(vertex_index) i: u32) -> Pixel {
  let p = vec2f(f32(i & 2u), f32((i << 1u) & 2u));
  return Pixel(vec4f(p * 2. - 1., 0., 1.), vec2f(p.x, 1. - p.y));
}

fn lookup(uv: vec2f, layer: f32) -> vec3f {
  if (layer < 0.) {
    return textureSampleLevel(feed, linear, uv, 0.).rgb;
  }
  return textureSampleLevel(tape, linear, uv, i32(layer), 0.).rgb;
}

@fragment
fn echo(p: Pixel) -> @location(0) vec4f {
  let dry = textureLoad(feed, vec2i(p.pos.xy), 0);
  var uv = p.uv;
  if (s.shape.x > 0. || s.shape.y != 0.) {
    let span = vec2f(s.shape.z, 1.);
    let d = (uv - .5) * span;
    var angle = atan2(d.y, d.x + 1e-8) + s.shape.y;
    if (s.shape.x > 0.) {
      let wedge = 6.2831853 / s.shape.x;
      angle = abs(fract(angle / wedge + .5) - .5) * wedge;
    }
    uv = .5 + vec2f(cos(angle), sin(angle)) * length(d) / span;
  }
  var sum = vec3f(0.);
  var level = 0.;
  for (var i = 0; i < 3; i++) {
    let tap = s.taps[i];
    if (tap.w > 0.) {
      var sample = lookup(uv, tap.x);
      if (tap.y != tap.x) {
        sample.g = lookup(uv, tap.y).g;
      }
      if (tap.z != tap.x) {
        sample.b = lookup(uv, tap.z).b;
      }
      sum += sample * tap.w;
      level += tap.w;
    }
  }
  return vec4f(mix(dry.rgb, sum / max(1., level), s.timing.x), dry.a);
}

// This pass binds only the dry and processed pictures. No subresource of
// the destination tape is sampled while writing a layer.
@fragment
fn record(p: Pixel) -> @location(0) vec4f {
  let dry = textureSampleLevel(feed, linear, p.uv, 0.);
  let wet = textureSampleLevel(other, linear, p.uv, 0.);
  return mix(dry, wet, s.timing.y);
}

fn gray(c: vec4f) -> f32 {
  return dot(c.rgb, vec3f(.2126, .7152, .0722));
}

// Least squares fit of the local brightness gradients to the frame change.
// A small diagonal term prevents flat areas from producing long streaks.
fn velocity(q: vec2f, px: vec2f) -> vec2f {
  var a = vec3f(.001, 0., .001);
  var b = vec2f(0.);
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let uv = q + vec2f(f32(x), f32(y)) * px * 2.;
      let c = gray(textureSampleLevel(feed, linear, uv, 0.));
      let gx = gray(textureSampleLevel(feed, linear, uv + vec2f(px.x, 0.), 0.)) - c;
      let gy = gray(textureSampleLevel(feed, linear, uv + vec2f(0., px.y), 0.)) - c;
      a += vec3f(gx * gx, gx * gy, gy * gy);
      b += vec2f(gx, gy) * (gray(textureSampleLevel(other, linear, uv, 0.)) - c);
    }
  }
  let v = vec2f(a.z * b.x - a.y * b.y, a.x * b.y - a.y * b.x);
  return clamp(v / max(1e-6, a.x * a.z - a.y * a.y), vec2f(-16.), vec2f(16.));
}

@fragment
fn streak(p: Pixel) -> @location(0) vec4f {
  let px = 1. / vec2f(textureDimensions(feed));
  let offset = (p.uv - .5) / px;
  var drag = s.shape.xy;
  if (s.timing.x > 0.) {
    drag += velocity(p.uv, px) * s.timing.x;
  }
  var color = vec3f(0.);
  for (var i = 0; i < 13; i++) {
    let t = f32(i) / 12.;
    let angle = s.shape.w * t;
    let rot = mat2x2f(cos(angle), sin(angle), -sin(angle), cos(angle));
    let uv = .5 + (rot * offset * (1. - s.shape.z * t) - drag * t) * px;
    color += textureSampleLevel(feed, linear, uv, 0.).rgb;
  }
  return vec4f(color / 13., textureLoad(feed, vec2i(p.pos.xy), 0).a);
}

@fragment
fn pickup(p: Pixel) -> @location(0) vec4f {
  return textureSampleLevel(feed, linear, p.uv, 0.);
}

// The camera send precedes film and video damage. Convert its linear light
// to a reference print so the tape uses the same range as the other sends.
@fragment
fn camera(p: Pixel) -> @location(0) vec4f {
  let c = max(textureSampleLevel(feed, linear, p.uv, 0.).rgb, vec3f(0.));
  let mapped = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
  return vec4f(pow(mapped, vec3f(1. / 2.2)), 1.);
}

@fragment
fn dissolve(p: Pixel) -> @location(0) vec4f {
  let pixel = vec2i(p.pos.xy);
  let a = textureLoad(feed, pixel, 0).rgb;
  let b = textureLoad(other, pixel, 0).rgb;
  return vec4f(mix(a, b, s.shape.x), 1.);
}
