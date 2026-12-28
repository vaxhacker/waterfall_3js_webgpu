struct Light {
  vp: mat4x4f,
  eye: vec4f,
  right: vec4f,
  up: vec4f,
  pen: vec4f,
  travel: vec4f,
  nozzle: vec4f,
  shape: vec4f,
  physics: vec4f,
  knots: array<vec4f, 6>,
}

@group(0) @binding(0) var<uniform> l: Light;

const tau = 6.2831853;

fn curve(t: f32) -> vec3f {
  let u = fract(t) * 6.;
  let n = u32(u);
  let k = fract(u);
  let a = l.knots[(n + 5u) % 6u].xyz;
  let b = l.knots[n % 6u].xyz;
  let c = l.knots[(n + 1u) % 6u].xyz;
  let d = l.knots[(n + 2u) % 6u].xyz;
  let p = b + .5 * k * (c - a + k * (2. * a - 5. * b + 4. * c - d + k * (3. * (b - c) + d - a)));
  return p + vec3f(0., l.travel.z * sin(tau * (t * 3. - l.travel.x)), 0.);
}

fn random(id: f32) -> f32 {
  let a = fract(id * .1031);
  return fract(a * (a + 33.33) * (2. * a + .31));
}

fn ink(h: f32) -> vec3f {
  return .08 + .92 * clamp(abs(fract(h + vec3f(0., .66667, .33333)) * 6. - 3.) - 1., vec3f(0.), vec3f(1.));
}

struct Mark {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
  @location(1) rgb: vec3f,
  @location(2) @interpolate(flat) kind: u32,
}

@vertex
fn draw(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> Mark {
  let q =
    array<vec2f, 6>(
      vec2f(-1., -1.),
      vec2f(1., -1.),
      vec2f(-1., 1.),
      vec2f(-1., 1.),
      vec2f(1., -1.),
      vec2f(1., 1.),
    )[v];
  let id = f32(i) + .5;
  let time = l.eye.w;
  if (i < 240u) {
    let trail = (id + .5 * q.x) / 240.;
    let t = l.travel.x - select(1., -1., l.travel.y < 0.) * l.pen.w * trail;
    let p = curve(t);
    let axis = cross(curve(t + .001) - curve(t - .001), p - l.eye.xyz);
    let side = axis * inverseSqrt(max(dot(axis, axis), 1e-9));
    let edge = p + side * l.pen.z * q.y * (1. - .65 * trail);
    return
      Mark(l.vp * vec4f(edge, 1.), vec2f(0., q.y), ink(l.pen.y + .15 * trail) * l.pen.x * (1. - trail), 0u);
  }

  let seed = random(id);
  let dir = tau * random(id + 17.);
  let speed = sqrt(random(id + 1.));
  let ray = vec3f(cos(dir), 0., sin(dir)) * speed;
  let sparks = i < 1040u;
  let life = select(l.shape.w, .85, sparks);
  let age = fract(time / life + seed);
  let t = age * life;
  var pos: vec3f;
  var rgb: vec3f;
  var radius: f32;
  if (sparks) {
    pos = curve(l.travel.x - l.travel.y * t) + ray * t + vec3f(0., t * (speed - 1.7 * t), 0.);
    rgb = ink(l.pen.y + seed * .12) * l.pen.x * 1.4;
    radius = .012 + l.pen.z * .24 * speed;
  } else {
    let velocity = ray * l.physics.y + vec3f(0., l.physics.x * (.7 + .3 * seed), 0.);
    let omega = l.physics.w * tau;
    // Analytic solution of a spring returning to the emitter under gravity.
    let w = max(.001, omega);
    let flight = select(t, sin(w * t) / w, omega > .001);
    let fall = select(.5 * t * t, 2. * pow(abs(sin(.5 * w * t) / w), 2.), omega > .001);
    let noise = vec3f(sin(dir + t * 4.), cos(dir + t * 3.), cos(dir - t * 3.5));
    pos =
      l.nozzle.xyz
        + velocity * flight
        - vec3f(0., fall * l.physics.z, 0.)
        + noise * l.travel.w * sin(3.14159 * age);
    rgb = ink(l.shape.z + seed * .07) * .9;
    radius = l.nozzle.w * (.5 + .5 * seed);
  }
  pos += radius * (q.x * l.right.xyz + q.y * l.up.xyz);
  return Mark(l.vp * vec4f(pos, 1.), q, rgb * (1. - age * age), select(2u, 1u, sparks));
}

@fragment
fn glow(m: Mark) -> @location(0) vec4f {
  var r = length(m.uv);
  if (m.kind == 2u && l.shape.x > 0. && r > .001) {
    let a = atan2(m.uv.y, m.uv.x);
    r /= mix(l.shape.y, 1., .5 + .5 * cos(a * l.shape.x));
  }
  let edge = max(0., 1. - r);
  return vec4f(m.rgb * (edge + .65 * edge * edge * edge), 0.);
}
