// Project the sixteen corners once per faceplate vertex. Each fragment
// receives four corresponding squares and their eight pairs of connectors.
// This keeps the hot loop free of matrix work and dynamic array indexing.
struct MonitorVertex {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) local: vec3f,
  @location(3) @interpolate(flat) kind: vec3f,
  @location(4) @interpolate(flat) a: vec4f,
  @location(5) @interpolate(flat) b: vec4f,
  @location(6) @interpolate(flat) c: vec4f,
  @location(7) @interpolate(flat) d: vec4f,
  @location(8) @interpolate(flat) e: vec4f,
  @location(9) @interpolate(flat) f: vec4f,
  @location(10) @interpolate(flat) h: vec4f,
  @location(11) @interpolate(flat) k: vec4f,
}

fn crtPair(i: u32, t: f32) -> vec4f {
  let a = projectFour(i, t);
  let b = projectFour(i | 1u, t);
  return vec4f(a.xy / max(5.6, 6.03 - .084 * a.z), b.xy / max(5.6, 6.03 - .084 * b.z));
}

@vertex
fn monitorVS(
  @location(0) point: vec3f,
  @location(1) normal: vec3f,
  @location(2) part: vec2f,
  @builtin(instance_index) index: u32,
) -> MonitorVertex {
  var out: MonitorVertex;
  let i = f32(index);
  let tv = crtReceiver(i);
  let w = g.crt.y;
  let t = (g.eye.w * g.enamel.w - i * g.crtVideo.y);
  var p = point;
  var n = normal;
  if (part.x == 2.) {
    let uv = (p.xy - vec2f(0., .44)) / vec2f(.428, .308);
    let amount = .048 * g.crtStand.w;
    // The faceplate height is proportional to (1-u²)(1-v²). Its negative partial
    // derivatives give the normal's xy components. Divide by the half-sizes from
    // pictureTube in monitor.ts to undo the UV scaling.
    let shape = 1. - uv * uv;
    p.z += amount * shape.x * shape.y;
    n = normalize(vec3f(2. * amount * uv * shape.yx / vec2f(.428, .308), 1.));
    if (g.crtScope.x < 1. && g.crtVideo.x * g.hyper.x > 0.) {
      let phase = t * 2. * PI;
      out.a = crtPair(0u, phase);
      out.b = crtPair(2u, phase);
      out.c = crtPair(4u, phase);
      out.d = crtPair(6u, phase);
      out.e = crtPair(8u, phase);
      out.f = crtPair(10u, phase);
      out.h = crtPair(12u, phase);
      out.k = crtPair(14u, phase);
    }
  }
  let yaw = webTurn(tv.yaw);
  let xz = tv.origin.xz + w * (yaw * p.xz);
  var height = tv.origin.y + w * p.y;
  if (part.y > 0.) {
    height = tv.origin.y + (tv.origin.y + .51) * p.y;
    if (tv.row > 0.) {
      out.pos = vec4f(0., 0., -1., 1.);
      return out;
    }
  }
  let facing = yaw * n.xz;
  out.n = vec3f(facing.x, n.y, facing.y);
  out.p = vec3f(xz.x, height, xz.y);
  out.local = point;
  out.kind = vec3f(part.x, i, t);
  out.pos = clip(warp(out.p));
  return out;
}

fn crtDistance(p: vec2f, a: vec2f, b: vec2f) -> f32 {
  let line = b - a;
  let offset = p - a;
  // Project onto the edge and clamp to its endpoints. Keeping squared distance lets
  // crtImage pick the nearest edge of each colour before paying for a square root. Two
  // corners can project onto the same point.
  let gap = offset - line * sat(dot(offset, line) / max(1e-10, dot(line, line)));
  return dot(gap, gap);
}

fn crtSide(p: vec2f, a: vec4f, b: vec4f) -> f32 {
  return min(crtDistance(p, a.xy, b.xy), crtDistance(p, a.zw, b.zw));
}

fn crtQuad(p: vec2f, a: vec4f, b: vec4f) -> vec2f {
  return vec2f(min(crtDistance(p, a.xy, a.zw), crtDistance(p, b.xy, b.zw)), crtSide(p, a, b));
}

fn crtCross(p: vec2f, a: vec4f, b: vec4f, c: vec4f, d: vec4f) -> f32 {
  return min(crtSide(p, a, c), crtSide(p, b, d));
}

fn crtImage(v: MonitorVertex, px: f32) -> vec3f {
  let i = v.kind.y;
  let t = v.kind.z;
  let uv = (v.local.xy - vec2f(0., .44)) / .308;
  let raster = uv.y * .5 * g.crtRaster.x;
  let roll = uv.y * .5 + t * g.crtRaster.w;
  let sync = sin(2. * PI * roll);
  let shear = smoothstep(.71, .99, sync) * sin(2. * PI * roll * 6.);
  let gate = 1. - .25 * g.crtRaster.z * 50. * sync;
  let p = uv + vec2f(g.crtRaster.z * shear, 0.);
  let beam = g.oscillo.x + g.crtVideo.w * i;
  let hue = terminalInk(beam);
  var color = .024 * hue;
  let sigma = .00575 * g.projection4.w;
  let halo = g.soap.x;
  let aa = sqrt(px * px * .39 + sigma * sigma);
  // The area under exp(−(x/aa)²) is aa√π. Multiplying by σ/aa trades peak
  // brightness for width as the pixel footprint grows, keeping the line integral
  // fixed.
  let gain = sat(sigma / aa);
  if (g.crtScope.x < 1. && g.crtVideo.x * g.hyper.x > 0.) {
    let xy =
      min(min(crtQuad(p, v.a, v.b), crtQuad(p, v.c, v.d)), min(crtQuad(p, v.e, v.f), crtQuad(p, v.h, v.k)));
    let z = min(crtCross(p, v.a, v.b, v.c, v.d), crtCross(p, v.e, v.f, v.h, v.k));
    let w = min(crtCross(p, v.a, v.b, v.e, v.f), crtCross(p, v.c, v.d, v.h, v.k));
    let d = sqrt(vec4f(xy, z, w)) / aa;
    let ink = exp(-d * d) + .092 * halo * exp(-.39 * d);
    let shift = g.oscillo.y * 1.57;
    let frame =
      hue * ink.x
        + terminalInk(beam + shift) * ink.y
        + terminalInk(beam + 2. * shift) * ink.z
        + terminalInk(beam + 3. * shift) * ink.w;
    color += frame * gain * g.hyper.x * g.crtVideo.x * (1. - g.crtScope.x);
  }
  if (g.crtScope.x > 0.) {
    // Screen-space slopes convert vertical error to a perpendicular
    // distance. A low-pass fade suppresses unresolved, tightly packed cycles.
    let omega = PI * .719 * g.crtScope.y * vec2f(1., g.crtScope.z);
    let phase = omega * p.x - 2. * t * vec2f(1., g.crtScope.z - .038) + vec2f(0., 1.21);
    let amplitude = g.crtScope.w * vec2f(1., .74);
    let slope = omega * cos(phase) * amplitude;
    // For the tangent y=mx+b, the unit normal is (−m,1)/√(1+m²). Projecting a
    // vertical error onto it keeps steep traces as thin as level ones.
    let h = (p.y - amplitude * sin(phase)) * inverseSqrt(1. + slope * slope) / aa;
    let band = 1. - smoothstep(vec2f(1.), vec2f(3.1), omega * px);
    let lines = (exp(-h * h) + .14 * halo * exp(-.39 * abs(h))) * band;
    color += g.crtScope.x * gain * (1.74 * lines.x * hue + 1.13 * lines.y * terminalInk(beam + 1.9));
  }
  let mask = 1. - smoothstep(.18, .49, px * g.crtRaster.x * .5);
  let sweep = 1. - .5 * g.crtRaster.y * mask * (1. - cos(2. * PI * raster));
  let vignette = 1. - .27 * dot(uv * vec2f(.72, 1.), uv * vec2f(.72, 1.));
  return color * g.crtVideo.z * gate * sweep * vignette;
}

@fragment
fn monitorFS(v: MonitorVertex) -> ZonePixel {
  let kind = v.kind.x;
  let size = max(length(dpdx(v.local.xy)), length(dpdy(v.local.xy))) * g.sampling.x;
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let n = normalize(v.n);
  let face = kind == 2.;
  let shell = mix(vec3f(.028, .036, .042), vec3f(.66, .612, .506), g.crtStand.z);
  var pigment =
    array<vec3f, 8>(
      shell,
      shell * .25,
      vec3f(.019, .028, .036),
      vec3f(.22, .238, .268),
      vec3f(.012),
      vec3f(.63, .32, .081),
      vec3f(.09, .02, .001),
      vec3f(.24, .231, .212),
    )[u32(kind)];
  if (kind == 7.) {
    let wet = 1. - smoothstep(.021, .21, v.p.y);
    let sand = hash(dot(floor(v.p * 46.), vec3f(81., 3., 121.)));
    pigment *= (1. - .71 * wet) * (.74 + .35 * mix(sand, .5, smoothstep(.01, .047, size)));
  }
  let sun = lightColor() * shadow(v.p + n * .011);
  let rough = select(.42, .17, face || kind == 3.);
  let gloss = select(.044, .19, kind == 3.);
  var lit = pigment * (skyTint() * .44 + sun * sat(dot(n, g.sun.xyz)) * .53);
  lit +=
    sun * ggx(n, view, rough, gloss) * .65 + environment(reflect(-view, n), rough)
      * schlick(gloss, sat(dot(n, view)))
      * .6;
  lit += rig(v.p, n, view, pigment, rough) + fireLight(v.p, n, view, pigment, rough);
  if (face) {
    lit += crtImage(v, max(.0002, size / .308));
  } else if (kind == 6.) {
    lit += g.crtVideo.z * vec3f(2.38, .154, .023);
  } else if (kind == 1. || kind == 3.) {
    let d = length((v.local.xy - vec2f(0., .44)) * vec2f(.7, 1.));
    lit += receiverInk(v.kind.y) * g.crtVideo.z * .018 * (1. - smoothstep(.24, .51, d)) * sat(v.local.z * 3.);
  }
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  return gradeSample(vec4f(atmospheric(v.p, lit), 104.), Z_PROPS, v.p.y, gradeRain(v.p.y), 0., v.pos.xy);
}
