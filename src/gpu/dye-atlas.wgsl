// Each instance deposits one finite segment, clipped to its half of the
// atlas. A smooth longitudinal integral telescopes for consecutive
// segments. Joins do not darken or break into beads as speed changes.
struct Stroke {
  @builtin(position) pos: vec4f,
  @location(0) local: vec2f,
  @location(1) @interpolate(flat) extent: vec4f,
  @location(2) @interpolate(flat) stain: vec4f,
  @location(3) @interpolate(flat) cutoff: vec2f,
}

@vertex
fn dyeVS(
  @builtin(vertex_index) i: u32,
  @location(0) tips: vec4f, // start and end in physical coordinates
  @location(1) load: vec4f, // radius and concentration at each end
  @location(2) marks: vec4f, // phase at each end, pigment, pool flag
  @location(3) frame: vec4f, // width, length, origin, atlas height
) -> Stroke {
  let pool = marks.w > .5;
  let pixel = max(frame.x * select(2., 1., pool), frame.y) / frame.w;
  let radius = max(load.xy, vec2f(pixel * 1.24));
  let dose = load.zw * load.xy / radius;
  let delta = tips.zw - tips.xy;
  let len = length(delta);
  let cap = len < .00001;
  let along = select(delta / max(.00001, len), vec2f(0., 1.), cap);
  let r = max(radius.x, radius.y);
  let span = select(len, 2. * r, cap);
  let start = tips.xy - select(0., r, cap) * along;
  let local = vec2f(select(-r, span + r, (i & 1u) != 0u), select(-r, r, i >= 2u));
  let p = start + local.x * along + local.y * vec2f(-along.y, along.x);
  let xy = (p + vec2f(.5 * frame.x, frame.z)) / frame.xy;
  let uv = vec2f(select(xy.x, 1. + 2. * xy.x, pool) / 3., xy.y);
  return
    Stroke(
      vec4f(2. * uv.x - 1., 1. - 2. * uv.y, 0., 1.),
      local,
      vec4f(radius, span, marks.z),
      vec4f(dose, marks.xy),
      vec2f(.5 * frame.w, marks.w),
    );
}

@fragment
fn dyeFS(v: Stroke) -> @location(0) vec4f {
  if ((v.pos.x >= v.cutoff.x) != (v.cutoff.y > .5)) {
    discard;
  }
  let t = clamp(v.local.x / v.extent.z, 0., 1.);
  let r = mix(v.extent.x, v.extent.y, t);
  let start = smoothstep(-v.extent.x, v.extent.x, v.local.x);
  let end = smoothstep(-v.extent.y, v.extent.y, v.local.x - v.extent.z);
  let y = v.local.y / r;
  let radial = max(0., 1. - y * y);
  let weight = max(0., start - end) * radial * radial * mix(v.stain.x, v.stain.y, t);
  let lane = select(vec3f(0.), vec3f(1.), vec3f(0., 1., 2.) == vec3f(v.extent.w));
  return weight * vec4f(lane, mix(v.stain.z, v.stain.w, t));
}
