@vertex
fn checkerVS(@builtin(vertex_index) id: u32) -> Breakfast {
  let ij = vec2f(f32(id / 6u % 64u), f32(id / 384u));
  let uv =
    (ij + array<vec2f, 6>(
      vec2f(0.),
      vec2f(0., 1.),
      vec2f(1.),
      vec2f(0.),
      vec2f(1.),
      vec2f(1., 0.),
    )[id % 6u]) / vec2f(64., 32.);
  let a = 2. * PI * uv.x + g.checkInk.w;
  let b = PI * (uv.y - .5);
  let point = vec3f(cos(a) * cos(b), sin(b), sin(a) * cos(b));
  let axis = vec3f(turnDish(g.checkInk.z) * point.xy, point.z);
  let stretch = vec3f(inverseSqrt(g.checkArc.x), g.checkArc.x, inverseSqrt(g.checkArc.x));
  let world = warp(g.checkBall.xyz + axis * stretch * g.checkBall.w);
  return Breakfast(clip(world), world, axis / stretch, vec3f(uv, 63.), point);
}

@fragment
fn checkerFS(v: Breakfast) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let n = normalize(v.n);
  let eye = normalize(scenePoint(g.eye.xyz) - v.p);
  let cell = v.kind.xy * g.checkInk.y * vec2f(1., .5);
  let parity = checkerValue(cell);
  let red = mix(vec3f(.015), checkerTint(g.checkInk.x), .87);
  let base = mix(red, vec3f(.96, .964, 1.), parity);
  let l = shadow(v.p + n * .02);
  let sun = lightColor() * l;
  let lit = base * (.22 + .26 * skyTint() + sun * .68 * sat(dot(n, g.sun.xyz)));
  let gloss = g.checkArc.z;
  let rough = .52 - .42 * gloss;
  let shine = environment(reflect(-eye, n), rough) * schlick(.052, sat(dot(eye, n)));
  let color =
    lit
      + gloss * (sun * ggx(n, eye, rough, .062) + shine)
      + rig(v.p, n, eye, base, rough)
      + fireLight(v.p, n, eye, base, rough);
  return gradeSample(vec4f(atmospheric(v.p, color), 63.), Z_PROPS, v.p.y, gradeRain(v.p.y), 0., v.pos.xy);
}
