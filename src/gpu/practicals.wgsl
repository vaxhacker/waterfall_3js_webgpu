// A visible fluorescent practical follows the same finite line as the
// beam. The two ceramic end caps extend beyond the active phosphor.
struct TubeVertex {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) @interpolate(flat) data: vec3f,
  @location(3) local: f32,
}

@vertex
fn practicalVS(@builtin(instance_index) j: u32, @builtin(vertex_index) id: u32) -> TubeVertex {
  let lamp = g.lamps[3u * j];
  let segment = g.lampAxis[j];
  let size = length(segment.xyz);
  if (size < .001 || segment.w < .001) {
    return TubeVertex(vec4f(0., 0., -1., 1.), vec3f(0.), vec3f(0.), vec3f(0.), 0.);
  }
  let normal = g.lamps[3u * j + 1u].xyz;
  let axis = segment.xyz / size;
  let tangent = cross(axis, normal);
  let k = id % 6u;
  let facet = (id / 6u) % 12u;
  let span = id / 72u;
  let ring = span + select(0u, 1u, k == 1u || k == 2u || k == 4u);
  let angle = 2. * PI * f32(facet + select(0u, 1u, k == 2u || k == 4u || k == 5u)) / 12.;
  let tube = cos(angle) * normal + sin(angle) * tangent;
  let r = min(.45 * size, .009 + .021 * sqrt(g.lamps[3u * j + 2u].z));
  let radius = array<f32, 8>(0., 1.18, 1.18, 1., 1., 1.18, 1.18, 0.)[ring];
  let x = array<f32, 8>(-2., -2., -.26, 0., 0., .26, 2., 2.)[ring];
  let signX = select(-1., 1., ring > 3u);
  let p = lamp.xyz + segment.xyz * signX + (axis * x + tube * radius) * r;
  let n = select(tube, axis * signX, span == 0u || span == 6u);
  return TubeVertex(clip(warp(p)), p, n, vec3f(f32(j), f32(span), size), signX);
}

@fragment
fn practicalFS(v: TubeVertex) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let j = u32(v.data.x);
  let power = g.lamps[j * 3u].w;
  let hue = g.lampWhite[j];
  let n = normalize(v.n);
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let d = abs(v.local);
  let tips = smoothstep(.68, 1., d);
  let porcelain = vec3f(.31, .29, .25);
  let strength = g.lampAxis[j].w * sqrt(max(0., power) / (1. + v.data.z));
  var color =
    porcelain * (.34 * skyTint() + .26 * lightColor() * sat(dot(n, g.sun.xyz))) + environment(
      reflect(-view, n),
      .23,
    ) * .111;
  if (v.data.y == 3.) {
    let edge = .74 + .26 * sat(dot(n, view));
    let filament = vec3f(.9, .19, .038) * hue.w * tips;
    color = (.034 + hue.rgb * edge * (1. - g.tubeBody.x * tips * .82)) * strength + filament;
  } else if (v.data.y == 2. || v.data.y == 4.) {
    color *= .15;
  }
  return
    gradeSample(
      vec4f(atmospheric(v.p, color), 105. + v.data.x),
      Z_PROPS,
      v.p.y,
      gradeRain(v.p.y),
      0.,
      v.pos.xy,
    );
}
