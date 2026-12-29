// The field mesh has one paint per vertex. Interpolate in linear light.
// Use the same light and shadow functions as the other animals on this bank.
struct HorseVertex {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) coat: vec3f,
}

@vertex
fn horseVS(v: Geometry) -> HorseVertex {
  let packed = u32(v.kind.x);
  let rgb = vec3f(f32(packed >> 8u), f32(packed & 255u), v.kind.y) / 255.;
  return HorseVertex(clip(v.p), v.p, v.n, rgb * rgb);
}

@vertex
fn horseSun(v: Geometry) -> @builtin(position) vec4f {
  return g.light * vec4f(v.p, 1.);
}

@fragment
fn horseFS(v: HorseVertex) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let n = normalize(v.n);
  let open = .83 + .17 * n.y;
  deerSunny(v.p);
  let light = deerLight(v.p, n, view, v.coat, .58, open, .15, vec3f(0.));
  let color = light + .42 * deerShine(n, view, .58, .035, open);
  return gradeSample(vec4f(atmospheric(v.p, color), 124.), Z_PROPS, v.p.y, 0., 0., v.pos.xy);
}
