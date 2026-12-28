fn deskCorner(id: u32) -> vec2f {
  return
    array<vec2f, 6>(
      vec2f(0., 0.),
      vec2f(0., 1.),
      vec2f(1., 1.),
      vec2f(0., 0.),
      vec2f(1., 1.),
      vec2f(1., 0.),
    )[id % 6u];
}

// Rows of buildings stand behind the lip. Floor, crown, mast and aircraft
// lamp share a mesh. Only the office windows change as the clock advances.
struct Skyline {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) facade: vec2f,
  @location(2) @interpolate(flat) info: vec4f,
}

@vertex
fn skylineVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Skyline {
  let key = f32(i) * 7.57;
  let row = f32(i / 22u);
  let side = select(-1., 1., i % 2u == 1u);
  let column = f32(i % 22u / 2u);
  let center = BRINK.x + side * (3.34 + 2.18 * column + .85 * row) * g.saver.z;
  let z = -5.91 - 3.1 * row + 1.81 * (hash(key + 11.) - .5);
  let lift = 4.31 + 1.51 * row + (3.72 + row) * hash(key + 1.);
  let width = 1.43 + .94 * hash(key + 2.);
  let part = id / 36u;
  let face = id / 6u % 6u;
  let orient = f32(face % 2u) * 2. - 1.;
  let uv = deskCorner(id);
  let panel = uv * 2. - 1.;
  var q = vec3f(panel.x, panel.y, orient);
  if (face >= 2u) {
    q = select(q.zyx, q.xzy, face >= 4u);
  }
  let mast = select(.145, 1.36, hash(key + 4.) > .61);
  let local =
    array<vec4f, 4>(
      vec4f(.5 * width, .5 * lift, .99, .5 * lift),
      vec4f(.34 * width, .38, .75, lift + .38),
      vec4f(.031, .5 * mast, .031, lift + .76 + .5 * mast),
      vec4f(.046, .054, .046, lift + .76 + mast),
    )[part];
  let point = q * local.xyz * vec3f(g.saver.z, 1., 1.) + vec3f(center, local.w, z);
  let p = warp(point);
  let cells = uv * vec2f(round(4.41 * width), round(4.1 * lift));
  return Skyline(clip(p), p, cells, vec4f(f32(part), f32(face), key, row));
}

@fragment
fn skylineFS(v: Skyline) -> ZonePixel {
  let part = v.info.x;
  let key = v.info.z;
  let time = g.eye.w * g.enamel.w;
  let phase = hash(key + .72);
  var lit = vec3f(.012, .021, .054) * (.47 + .48 * phase);
  let power = g.desktop.z / (1. - .91 * g.desktop.x);
  let aa = clamp(fwidth(v.facade) * g.sampling.x * .5, vec2f(.011), vec2f(.5));
  if (part == 0. && v.info.y < 4.) {
    let s = v.facade;
    let cell = floor(s);
    let id = dot(cell, vec2f(1., 101.)) + key * 67.;
    let t = time * .36 + 23. * hash(id + 14.);
    let prev = hash(id + floor(t));
    let next = hash(id + floor(t) + 1.);
    let lamp = mix(prev, next, smoothstep(.81, .98, fract(t)));
    let floorPower = hash(key + cell.y * 1.73);
    let on = smoothstep(.52, .74, lamp) * (.39 + .67 * floorPower);
    let edge = abs(fract(s) - .5);
    let bounds = vec2f(.337, .221);
    let pane = 1. - smoothstep(bounds - aa, bounds + aa, edge);
    let warm = vec3f(1.64, .78, .24);
    let cool = vec3f(.21, .67, 1.42);
    let ink = mix(warm, cool, smoothstep(.37, .67, phase + .26 * (hash(id + 1.) - .5)));
    let shade = select(1., .52, v.info.y > 1.);
    lit += ink * (.021 + power * on) * pane.x * pane.y * shade;
    lit += ink * .015 * on;
  }
  if (part == 1. && v.info.y < 4.) {
    let strip = exp(-7. * abs(v.facade.y - 3.));
    lit += power * terminalInk(g.oscillo.x + phase * g.oscillo.y * 2.1) * (.017 + .52 * strip);
  }
  if (part == 3.) {
    lit += power * vec3f(4.17, .098, .023) * smoothstep(.23, .76, sin(time * 6.7 + key));
  }
  let fog = .31 * v.info.w;
  return
    gradeSample(
      vec4f(atmospheric(v.p, mix(lit, vec3f(.051, .065, .12), fog)), 102.),
      Z_STONE,
      v.p.y,
      gradeRain(v.p.y),
      0.,
      v.pos.xy,
    );
}
