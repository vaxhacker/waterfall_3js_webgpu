// The patient of OPEN WIDE: the carved face of the scene under the lamp of a
// mint green surgery, with water falling from its mouth into a bowl, and the
// same bones on film. mask.wgsl follows this and paints the stone, so it finds
// its numbers under the names they have in the scene.
struct Face {
  carving: vec4f,
  maskOrigin: vec4f,
  fossil: vec4f,
  maskShape: vec4f,
  patina: vec4f,
  view: mat4x4f,
  lamp: mat4x4f,
  film: mat4x4f,
  // Where the picture is seen from, and how wide a pixel is one meter away.
  seat: vec4f,
  // To the lamp, and the clock of the water.
  light: vec4f,
  // To the right of the picture, and the height of the water in the bowl.
  right: vec4f,
  // The middle of the bowl, its radius and the size of the drops.
  bowl: vec4f,
  fangs: array<vec4f, 4>,
}

struct FoundrySurface {
  base: vec3f,
  normal: vec3f,
  rough: f32,
  metalness: f32,
  glow: vec3f,
}

@group(0) @binding(0) var<uniform> g: Face;
@group(0) @binding(1) var shade: texture_depth_2d;
@group(0) @binding(2) var near: sampler_comparison;

fn sat(x: f32) -> f32 {
  return clamp(x, 0., 1.);
}

// The same after 256 cells, so the clock can start over while water falls.
fn cell(p: vec2f) -> f32 {
  let i = vec2u(vec2i(p)) & vec2u(255u);
  var n = (i.x * 0x9E3779B1u) ^ (i.y * 0x85EBCA77u);
  n = (n ^ (n >> 15u)) * 0x2C1B3C6Du;
  n = n ^ (n >> 12u);
  return f32(n & 0xffffffu) / 16777216.;
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  return
    mix(mix(cell(i), cell(i + vec2f(1., 0.)), f.x), mix(cell(i + vec2f(0., 1.)), cell(i + 1.), f.x), f.y);
}

fn fbm(p: vec2f) -> f32 {
  return
    .51 * noise(p)
      + .26 * noise(p * 2.07)
      + .14 * noise(p * 4.19)
      + .065 * noise(p * 8.32)
      + .025 * noise(p * 16.4);
}

fn hallTint(angle: f32, purity: f32) -> vec3f {
  let dye = .5 + .5 * cos(angle + vec3f(0., -2.0944, 2.0944));
  return mix(vec3f(1.), dye * dye, purity);
}

struct Corner {
  @builtin(position) position: vec4f,
  @location(0) place: vec3f,
  @location(1) normal: vec3f,
  @location(2) finish: f32,
}

@vertex
fn faceVS(@location(0) place: vec3f, @location(1) normal: vec3f, @location(2) finish: f32) -> Corner {
  return Corner(g.view * vec4f(place, 1.), place, normal, finish);
}

@vertex
fn lampVS(@location(0) place: vec3f) -> @builtin(position) vec4f {
  return g.lamp * vec4f(place, 1.);
}

@vertex
fn filmVS(@location(0) place: vec3f, @location(1) normal: vec3f, @location(2) finish: f32) -> Corner {
  return Corner(g.film * vec4f(place, 1.), place, normal, finish);
}

// Everything the water does it does by its weight, drawn as on Earth. Under another
// gravity it keeps its path, and this clock goes faster or slower by the root, as
// weightTime of common.wgsl does in the scene.
fn weightTime() -> f32 {
  return g.light.w;
}

// The light of the lamp that reaches a place.
fn lit(p: vec3f, n: vec3f) -> f32 {
  let at = g.lamp * vec4f(p + n * .045, 1.);
  let uv = at.xy * vec2f(.5, -.5) + .5;
  var sum = 0.;
  for (var i = 0; i < 9; i++) {
    let step = vec2f(f32(i % 3) - 1., f32(i / 3) - 1.) * .0022;
    sum += textureSampleCompareLevel(shade, near, uv + step, at.z - .0015);
  }
  return sum / 9.;
}

// The surgery as polished things mirror it: green walls, a pale ceiling, a
// window at the left and the lamp.
fn surgery(d: vec3f, rough: f32) -> vec3f {
  let across = dot(d, g.right.xyz);
  let up = d.y;
  let soft = .05 + .6 * rough;
  var c = mix(vec3f(.10, .17, .145), vec3f(.48, .72, .62), smoothstep(-.6 - soft, .7 + soft, up));
  let pane =
    smoothstep(-.86 - soft, -.72 + soft, across)
      * (1. - smoothstep(-.44 - soft, -.3 + soft, across))
      * smoothstep(-.12 - soft, .02 + soft, up)
      * (1. - smoothstep(.56 - soft, .7 + soft, up));
  c += vec3f(1.25, 1.42, 1.36) * pane * (1. - .55 * rough);
  let sharp = mix(620., 7., sqrt(rough));
  c += vec3f(1., .95, .86) * pow(sat(dot(d, g.light.xyz)), sharp) * mix(9., .5, sqrt(rough));
  return c;
}

fn shine(n: vec3f, v: vec3f, rough: f32, f0: f32) -> f32 {
  let h = normalize(v + g.light.xyz);
  let a = max(.0016, rough * rough * rough * rough);
  let nh = sat(dot(n, h));
  let nl = sat(dot(n, g.light.xyz));
  let nv = max(.001, abs(dot(n, v)));
  let d = nh * nh * (a - 1.) + 1.;
  let k = .125 * (rough + 1.) * (rough + 1.);
  let fresnel = f0 + (1. - f0) * pow(1. - sat(dot(h, v)), 5.);
  return a / (3.1416 * d * d) * fresnel * nl / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k));
}

fn printed(c: vec3f) -> vec3f {
  return
    pow(clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), vec3f(0.), vec3f(1.)), vec3f(1. / 2.2));
}

fn seen(s: FoundrySurface, p: vec3f, flat: vec3f, v: vec3f) -> vec3f {
  let n = s.normal;
  let light = lit(p, flat);
  let up = .5 + .5 * n.y;
  // White tiles and porcelain send light back from below.
  let sky =
    mix(vec3f(.15, .21, .18), vec3f(.41, .56, .5), up) + vec3f(.10, .13, .12) * sat(-dot(n, g.right.xyz));
  let lamp = vec3f(3.1, 2.92, 2.6) * light;
  var c = s.base * (1. - s.metalness) * (sky + lamp * sat(dot(n, g.light.xyz)) * .62);
  let f0 = mix(vec3f(.04), s.base, s.metalness);
  let edge = pow(1. - sat(dot(n, v)), 5.);
  c += lamp * shine(n, v, s.rough, mix(.04, .7, s.metalness)) * mix(vec3f(1.), s.base, s.metalness);
  c +=
    surgery(reflect(-v, n), s.rough)
      * (f0 + (1. - f0) * edge * (1. - s.rough))
      * mix(.35, 1., light)
      * mix(.75, 1.15, s.metalness);
  return c + s.glow;
}

// Rings that run out from where the water lands.
fn rings(p: vec2f) -> vec2f {
  let t = weightTime();
  var slope = vec2f(0.);
  for (var i = 0; i < 5; i++) {
    let k = f32(i);
    let start = vec2f(.62 * sin(k * 2.4), .34 * cos(k * 3.1));
    let d = p - start;
    let r = max(.05, length(d));
    slope += d / r * cos(r * (9. + 2.3 * k) - t * (7. + 1.1 * k) + k * 1.7) * exp(-.75 * r) * .17;
  }
  return slope;
}

// The bowl is built from numbers of its own: 1 porcelain, 2 chrome, 3 water.
fn bowlFinish(c: Corner) -> FoundrySurface {
  let n = normalize(c.normal);
  if (c.finish < 1.5) {
    return FoundrySurface(vec3f(.8, .86, .83), n, .13, .0, vec3f(0.));
  }
  if (c.finish < 2.5) {
    return FoundrySurface(vec3f(.72, .76, .75), n, .14, 1., vec3f(0.));
  }
  let p = c.place.xz - g.bowl.xy;
  let slope = rings(p);
  let r = length(p * vec2f(.78, 1.35));
  let t = weightTime();
  let q = p * 5. + slope * 2.;
  let churn =
    .55 * noise(q + vec2f(0., t * 1.6))
      + .3 * noise(q * 2.1 - vec2f(t * 1.2, 0.))
      + .15 * noise(q * 4.3 + vec2f(t * 2.4));
  let foam = smoothstep(.36, .62, churn + .62 * exp(-1.6 * r * r) - .13 * r);
  let deep = mix(vec3f(.16, .46, .40), vec3f(.40, .72, .64), smoothstep(.3, 1.9, length(p)));
  return
    FoundrySurface(
      mix(deep, vec3f(.93, .98, .96), foam),
      normalize(vec3f(-slope.x, 1., -slope.y)),
      mix(.05, .55, foam),
      0.,
      vec3f(0.),
    );
}

@fragment
fn faceFS(c: Corner) -> @location(0) vec4f {
  let v = normalize(g.seat.xyz - c.place);
  let px = g.seat.w * distance(g.seat.xyz, c.place);
  if (c.finish < 10.) {
    return vec4f(printed(seen(bowlFinish(c), c.place, normalize(c.normal), v)), 1.);
  }
  let n = normalize(c.normal);
  // Spray keeps the teeth and the inside of the jaw wet.
  let wet =
    (1. - smoothstep(-.1, .75, c.place.y)) * (1. - smoothstep(1.35, 1.9, abs(c.place.x) / g.maskOrigin.w));
  var s = maskFinish(c.place, n, c.finish, .75 * wet, px);
  s.rough = max(.07, s.rough - .16 * wet);
  return vec4f(printed(seen(s, c.place, n, v)), 1.);
}

// The sheet of water. Age 0 is the lip behind the teeth and 1 the bowl, so a
// streak stays on its water and stretches as that falls faster.
struct Sheet {
  @builtin(position) position: vec4f,
  @location(0) place: vec3f,
  @location(1) at: vec2f,
}

const across = 22u;
const down = 44u;

fn sheet(u: f32, age: f32) -> vec3f {
  let t = weightTime() - .85 * age;
  let sway = noise(vec2f(u * 2.3 + 40., t * 3.1)) - .5;
  let x = u * (1.1 - .12 * age + .1 * age * age) * g.maskOrigin.w + .2 * age * sway;
  let y = mix(.24, g.right.w, age * age);
  let z =
    .05
      + 1.62 * age
      + (.24 - .1 * age) * sqrt(max(0., 1. - u * u))
      + .22 * age * (noise(vec2f(u * 3.7 + 9., t * 4.3)) - .5);
  return vec3f(x, y, z);
}

@vertex
fn waterVS(@builtin(vertex_index) i: u32) -> Sheet {
  let quad = i / 6u;
  let k = i % 6u;
  let corner =
    vec2u(select(0u, 1u, k == 1u || k == 2u || k == 4u), select(0u, 1u, k == 2u || k == 4u || k == 5u));
  let q = vec2f(vec2u(quad % across, quad / across) + corner) / vec2f(f32(across), f32(down));
  let u = 2. * q.x - 1.;
  let p = sheet(u, q.y);
  return Sheet(g.view * vec4f(p, 1.), p, vec2f(u, q.y));
}

@fragment
fn waterFS(s: Sheet) -> @location(0) vec4f {
  let v = normalize(g.seat.xyz - s.place);
  let u = s.at.x;
  let age = s.at.y;
  let t = weightTime() - .85 * age;
  // A few broad folds hold together. Finer strands tear them into drops.
  let pull = u * (4.2 + 1.3 * age);
  let fold = vec2f(pull + 3., t * 3.1);
  let strand = vec2f(pull * 2.7 + 17., t * 8.);
  let body = .5 * noise(fold) + .31 * noise(strand) + .19 * noise(vec2f(pull * 6.1 + 31., t * 27.));
  let fine = noise(strand);
  let bend = noise(fold + vec2f(.3, 0.)) - noise(fold) + .6 * (noise(strand + vec2f(.4, 0.)) - fine);
  var n = normalize(cross(dpdy(s.place), dpdx(s.place)));
  if (dot(n, v) < 0.) {
    n = -n;
  }
  n = normalize(n + g.right.xyz * bend * -1.9);
  // Air gets in on the way down, and the edges fray.
  let white = smoothstep(.42, .8, body + .2 * age * age);
  let edge = 1. - smoothstep(.74, 1., abs(u) + .3 * (fine - .4) * (.3 + age));
  let gaps = smoothstep(.2, .46, body + .26 * (1. - age));
  let light = .5 + .5 * lit(s.place, n);
  let water = mix(vec3f(.16, .5, .44), vec3f(.86, 1., .96) * 1.15, white * white) * light;
  let glint =
    surgery(reflect(-v, n), .12) * (.05 + .95 * pow(1. - sat(dot(n, v)), 4.)) + vec3f(2.6)
      * shine(n, v, .2, .05)
      * light;
  let a = edge * gaps * mix(.38, .9, white);
  return vec4f(printed(water + glint) * a, a);
}

// Beads that gather on the fangs and let go, and the splash in the bowl.
struct Bead {
  @builtin(position) position: vec4f,
  @location(0) at: vec2f,
  @location(1) clear: f32,
}

@vertex
fn beadVS(@builtin(vertex_index) i: u32, @builtin(instance_index) id: u32) -> Bead {
  let q =
    vec2f(select(-1., 1., i == 1u || i == 2u || i == 4u), select(-1., 1., i == 2u || i == 4u || i == 5u));
  let t = weightTime();
  var p = vec3f(0.);
  var size = vec2f(0.);
  var clear = 1.;
  if (id < 8u) {
    let fang = g.fangs[id % 4u];
    let seed = cell(vec2f(f32(id), 7.));
    let turn = fract(t * (.34 + .16 * seed) + seed);
    // It hangs on the tooth for half of its time.
    let fall = max(0., turn - .52) * 2.1;
    let ripe = smoothstep(0., .5, turn);
    p = fang.xyz - vec3f(0., .03 + .05 * ripe + 4.9 * fall * fall, 0.);
    let r = .078 * sqrt(g.bowl.w) * ripe * step(.001, fang.w);
    size = vec2f(r * (1. - .22 * sat(fall * 3.)), r * (1.12 + 1.1 * sat(fall * 3.)));
    if (p.y < g.right.w) {
      size = vec2f(0.);
    }
  } else {
    let a = cell(vec2f(f32(id), 1.));
    let b = cell(vec2f(f32(id), 2.));
    let c = cell(vec2f(f32(id), 3.));
    let life = fract(t * (1.1 + .7 * b) + a);
    let way = 6.2832 * c;
    let out = vec2f(cos(way) * (.35 + .7 * a), sin(way) * (.2 + .4 * a));
    p =
      vec3f(
        g.bowl.x + (2. * a - 1.) * .72 + out.x * life,
        g.right.w + (1.5 + 1.5 * b) * life - 3.4 * life * life,
        g.bowl.y + out.y * life,
      );
    size = vec2f((.018 + .034 * c) * (1. - .5 * life));
    clear = .5;
    if (p.y < g.right.w) {
      size = vec2f(0.);
    }
  }
  let place = p + g.right.xyz * q.x * size.x + vec3f(0., q.y * size.y, 0.);
  return Bead(g.view * vec4f(place, 1.), q, clear);
}

@fragment
fn beadFS(b: Bead) -> @location(0) vec4f {
  let r = length(b.at);
  let soft = fwidth(r);
  let a = 1. - smoothstep(1. - 1.5 * soft, 1., r);
  let n = vec3f(b.at, sqrt(max(0., 1. - r * r)));
  let spark = smoothstep(.93, .985, dot(n, normalize(vec3f(-.35, .62, .7))));
  let rim = smoothstep(.45, 1., r) * smoothstep(-.9, .7, -n.y);
  let water = mix(vec3f(.2, .45, .4), vec3f(.86, 1., .96), max(rim, 1. - b.clear)) + spark * 3.;
  let whole = a * mix(.92, .5 + .5 * rim, b.clear);
  return vec4f(printed(water) * whole, whole);
}

// The rays pass a thin wall of bone twice, and more of it where they graze it.
@fragment
fn filmFS(c: Corner) -> @location(0) vec4f {
  let facing = max(.09, abs(normalize(c.normal).z));
  var wall = .055;
  if (c.finish > 226.5 && c.finish < 231.5) {
    wall = .5;
  } else if (c.finish > 231.5 && c.finish < 233.) {
    wall = .105;
  } else if ((c.finish > 224.5 && c.finish < 225.6) || c.finish > 232.99) {
    wall = .17;
  } else if (c.finish > 221.5 && c.finish < 227.) {
    wall = .02;
  }
  let bright = 1. - exp(-wall / facing);
  return vec4f(bright * vec3f(.8, .97, .95), bright);
}
