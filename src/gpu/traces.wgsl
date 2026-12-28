// Every tube is a sequence of world-space lines. Extrude each one in
// projected pixels, retaining the depth at both ends for the rocks, the
// appliances and their mirror pass. Clip at the waterline before projection.
struct TraceLine {
  @builtin(position) pos: vec4f,
  @location(0) @interpolate(linear) local: vec2f,
  @location(1) @interpolate(flat) ink: vec4f,
  @location(2) @interpolate(flat) shape: vec3f,
  @location(3) height: f32,
}

fn stroke(
  id: u32,
  startPoint: vec3f,
  endPoint: vec3f,
  rgb: vec3f,
  strength: f32,
  width: f32,
  halo: f32,
) -> TraceLine {
  var a = startPoint;
  var b = endPoint;
  let waterline = poolStage();
  if (a.y < waterline && b.y >= waterline) {
    a = mix(a, b, (waterline - a.y) / (b.y - a.y));
  }
  if (b.y < waterline && a.y >= waterline) {
    b = mix(b, a, (waterline - b.y) / (a.y - b.y));
  }
  let start = clip(warp(a));
  let end = clip(warp(b));
  if (max(a.y, b.y) < waterline || min(start.w, end.w) < .09) {
    return TraceLine(vec4f(0., 0., -1., 1.), vec2f(0.), vec4f(0.), vec3f(0.), 0.);
  }
  let uv = deskCorner(id);
  let delta = .5 * g.screen.xy * (end.xy / end.w - start.xy / start.w);
  let size = length(delta);
  let tangent = delta / max(.0001, size);
  let normal = vec2f(-tangent.y, tangent.x);
  let px = max(.64, width * g.screen.y / 1080.);
  let cap = .81 + .5 * px;
  let outward = (uv * 2. - 1.) * vec2f(cap, cap + 3.2 * px * halo);
  let local = vec2f(uv.x * size + outward.x, outward.y);
  let pos = mix(start, end, uv.x);
  let xy = pos.xy + 2. * pos.w * (tangent * outward.x + normal * outward.y) / g.screen.xy;
  return
    TraceLine(vec4f(xy, pos.zw), local, vec4f(rgb, strength), vec3f(size, px, halo), mix(a.y, b.y, uv.x));
}

@fragment
fn traceFS(v: TraceLine) -> ZonePixel {
  let px = v.shape.y;
  let d = length(vec2f(v.local.x - clamp(v.local.x, 0., v.shape.x), v.local.y));
  let core = 1. - smoothstep(max(0., .5 * px - .54), .5 * px + .54, d);
  let glow = v.shape.z * .32 * exp(-1.19 * d / px);
  let alpha = sat((core + glow) * min(1., v.ink.w));
  let color = (v.ink.rgb + .028 + .084 * core) * max(1., v.ink.w);
  return gradeSample(vec4f(color / (1. - .91 * g.desktop.x), alpha), Z_PROPS, v.height, 0., 0., v.pos.xy);
}

fn beamPoint(p: vec3f) -> vec3f {
  let rotation = turnDish(g.oscillo.z * g.enamel.w * g.eye.w);
  return vec3f(-.7, 3.41 - 10. * g.oscillo.w, .51) + vec3f(rotation * p.xy * g.saver.z, p.z);
}

fn rotatePair(a: vec2f, theta: f32) -> vec2f {
  return turnDish(theta) * a;
}

fn projectFour(i: u32, phase: f32) -> vec3f {
  let bits = vec4u(i, i >> 1u, i >> 2u, i >> 3u) & vec4u(1u);
  let q = vec4f(bits) * 2. - 1.;
  let xw = rotatePair(q.xw, phase * g.hyper.z);
  let yz = rotatePair(q.yz, phase * g.hyper.w);
  let wy = rotatePair(vec2f(xw.y, yz.x), phase * g.projection4.x);
  let xz = rotatePair(vec2f(xw.x, yz.y), g.projection4.z);
  let eye = g.projection4.y;
  let scale = g.hyper.y * eye / max(.38, eye - wy.x);
  return vec3f(xz.x, wy.y, xz.y) * scale * 11.;
}

@vertex
fn hyperVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> TraceLine {
  let t = g.eye.w * g.enamel.w;
  // Choose the eight edges parallel to each of four axes.
  let axis = i / 8u;
  let bit = 1u << axis;
  let k = i % 8u;
  let corner = (k & (bit - 1u)) | ((k >> axis) << (axis + 1u));
  let p = projectFour(corner, t * 2. * PI);
  let q = projectFour(corner | bit, t * 2. * PI);
  let color = terminalInk(g.oscillo.x + (f32(axis) * 1.57 + t * .4) * g.oscillo.y);
  let power =
    g.hyper.x * select(1., 1. - g.crtVideo.x, g.crt.x > 0.) * clamp(.83 + .06 * (p.z + q.z), .33, 1.71);
  return stroke(id, beamPoint(p), beamPoint(q), color, power, g.projection4.w, g.soap.x);
}

fn portal(angle: f32, depth: f32) -> vec3f {
  let radius = 3.84 + depth * 2.26;
  let a = angle + g.tunnel.w * (depth - .5) * 3.21;
  return beamPoint(vec3f(radius * cos(a), radius * sin(a), 9.6 * depth - 1.46));
}

fn portalColor(t: f32, depth: f32) -> vec3f {
  return terminalInk(g.oscillo.x + g.oscillo.y * (.49 * t + depth * 5.91));
}

@vertex
fn ringVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> TraceLine {
  let t = g.eye.w * g.enamel.w;
  let depth = fract((f32(i) + t * 2.93) / g.tunnel.y);
  let fade = smoothstep(0., .09, depth) * (1. - smoothstep(.83, 1., depth));
  let angle = 2. * PI / 112.;
  let a = f32(id / 6u) * angle;
  let strength = g.tunnel.x * (.72 + depth) * fade;
  return
    stroke(
      id,
      portal(a, depth),
      portal(a + angle, depth),
      portalColor(t, depth),
      strength,
      1.67 + 2.56 * depth,
      1.52,
    );
}

@vertex
fn spokeVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> TraceLine {
  let t = g.eye.w * g.enamel.w;
  let angle = 2. * PI * f32(i) / g.tunnel.z + t * .21;
  let d = f32(id / 6u) / 48.;
  let fade = 1. - smoothstep(.7, 1., d);
  let strength = .67 * g.tunnel.x * fade;
  return
    stroke(
      id,
      portal(angle, d),
      portal(angle, d + 1. / 48.),
      portalColor(t, d),
      strength,
      1.36 + 2. * d,
      1.23,
    );
}

fn ribbonPoint(x: f32, phase: f32) -> vec3f {
  let y =
    2.21 * sin(.57 * x + 1.16 * phase) + .93 * sin(1.09 * x - phase * 2.06) + .56 * cos(1.5 * x + phase);
  return beamPoint(vec3f(x, y, 1.54 + 1.12 * cos(phase + x * .45)));
}

@vertex
fn ribbonVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> TraceLine {
  let t = g.eye.w * g.enamel.w;
  let trail = f32(i) / g.ribbons.y;
  let phase = t * 1.31 - trail * g.ribbons.z * 4.;
  let x = (f32(id / 6u) - 96.) * .16;
  let tint = terminalInk(g.oscillo.x + g.oscillo.y * (.58 * t + trail * 6. + x * .21));
  let fade = (1. - .72 * trail) * smoothstep(1.08, 3.83, abs(x));
  return
    stroke(
      id,
      ribbonPoint(x, phase),
      ribbonPoint(x + .16, phase),
      tint,
      g.ribbons.x * fade,
      3.18 * g.ribbons.w,
      1.17,
    );
}

fn rosePoint(angle: f32, t: f32, lane: f32) -> vec3f {
  let arch = cos(g.saver.x * angle + t * .74 + lane * .16);
  let bend = sin(3. * (t * 1.71 + angle) - lane * .32);
  let radius = 4.35 + 1.65 * arch + .57 * bend;
  return beamPoint(vec3f(radius * cos(angle), radius * sin(angle), .72 + 1.04 * bend - .98 * arch));
}

@vertex
fn roseVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> TraceLine {
  let t = g.eye.w * g.enamel.w;
  let lane = f32(i);
  let step = 2. * PI / 384.;
  let a = f32(id / 6u) * step;
  let tint = terminalInk(g.oscillo.x + g.oscillo.y * (lane * .57 + a + t * 1.71));
  return
    stroke(
      id,
      rosePoint(a, t, lane),
      rosePoint(a + step, t, lane),
      tint,
      g.desktop.w * (1.41 - .1 * lane),
      2.16,
      1.06,
    );
}

@vertex
fn starVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> TraceLine {
  let key = f32(i) + 13.;
  let t = g.eye.w * g.enamel.w;
  let theta = hash(key) * 2. * PI;
  let speed = .14 + .29 * hash(key + 7.);
  let phase = fract(hash(key + 11.) + t * speed);
  let star = hash(key + .5);
  let radial = vec2f(cos(theta), sin(theta)) * (2.67 + 10.42 * hash(key + .72));
  let p = vec3f(radial, phase * 18. - 8.);
  let trail = (.19 + .93 * star * star) * (.27 + speed * 2.3);
  let bright = smoothstep(.03, .31, phase) * (1. - smoothstep(.8, 1., phase));
  let color = mix(vec3f(.24, .63, 1.54), vec3f(1.55, 1.18, .91), hash(key + 1.41));
  return
    stroke(
      id,
      beamPoint(p),
      beamPoint(p - vec3f(0., 0., trail)),
      color,
      g.desktop.y * bright * (.27 + star * 1.73),
      .64 + star * 1.17,
      .53,
    );
}
