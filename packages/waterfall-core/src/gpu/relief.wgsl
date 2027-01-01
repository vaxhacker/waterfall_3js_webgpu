// Depth and glow for the finished scene, still in linear light and before
// the print. Contact shade comes from the depth buffer. Glow and local
// contrast share one chain of ever smaller pictures.
struct Lens {
  vp: mat4x4f,
  inv: mat4x4f,
  light: mat4x4f,
  eye: vec4f,
}

@group(0) @binding(0) var<uniform> lens: Lens;
@group(0) @binding(1) var blend: sampler;
@group(0) @binding(2) var<uniform> amount: vec4f; // contact, local, reach, share of the widest step

// The level of Bloom on each of seven materials, then how far they follow the matte.
@group(0) @binding(3) var<uniform> levels: array<vec4f, 2>;

@group(1) @binding(0) var source: texture_2d<f32>;
@group(1) @binding(1) var finer: texture_2d<f32>;
@group(1) @binding(2) var distances: texture_depth_2d;

struct Pixel {
  @builtin(position) at: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) level: u32,
}

@vertex
fn reliefVS(@builtin(vertex_index) id: u32, @builtin(instance_index) level: u32) -> Pixel {
  let p = vec2f(f32((id << 1u) & 2u), f32(id & 2u));
  return Pixel(vec4f(p * 2. - 1., 0., 1.), vec2f(p.x, 1. - p.y), level);
}

fn sat(x: f32) -> f32 {
  return clamp(x, 0., 1.);
}

fn luma(c: vec3f) -> f32 {
  return dot(c, vec3f(.2126, .7152, .0722));
}

fn read(uv: vec2f) -> vec4f {
  return textureSampleLevel(source, blend, uv, 0.);
}

// rgb is light above diffuse white. Alpha is the brightness in stops.
fn lit(uv: vec2f) -> vec4f {
  let c = min(max(textureSampleLevel(source, blend, uv, 0.).rgb, vec3f(0.)), vec3f(64.));
  let y = luma(c);
  // One glint smaller than a pixel must not flash the whole glow.
  let peak = max(c.r, max(c.g, c.b));
  return vec4f(c * smoothstep(.42, 1.5, peak) / (1. + .16 * peak), log2(y + .012));
}

@fragment
fn gatherFS(q: Pixel) -> @location(0) vec4f {
  let px = .5 / vec2f(textureDimensions(source));
  if (q.level == 0u) {
    return
      .25 * (lit(q.uv - px)
        + lit(q.uv + px)
        + lit(q.uv + vec2f(px.x, -px.y))
        + lit(q.uv + vec2f(-px.x, px.y)));
  }
  let d = 2. * px;
  return
    .5 * read(q.uv) + .125 * (read(q.uv - d)
      + read(q.uv + d)
      + read(q.uv + vec2f(d.x, -d.y))
      + read(q.uv + vec2f(-d.x, d.y)));
}

// The first step of the glow when Bloom has a level for each material.
@group(1) @binding(5) var dry: texture_2d<f32>;
@group(1) @binding(6) var wet: texture_2d<f32>;
@group(1) @binding(7) var matte: texture_2d<f32>;

fn sent(uv: vec2f) -> vec4f {
  let d = textureSampleLevel(dry, blend, uv, 0.).rgb;
  let w = textureSampleLevel(wet, blend, uv, 0.).rgb;
  // As in post.wgsl: what no material covers belongs to props.
  let total = dot(d + w, vec3f(1.));
  let part = 1. / max(1., total);
  let level =
    dot(levels[0], vec4f(d, w.x) * part) + dot(levels[1].xyz, vec3f(w.yz * part, max(0., 1. - total)));
  let follow = mix(1., textureSampleLevel(matte, blend, uv, 0.).r, levels[1].w);
  let light = lit(uv);
  return vec4f(light.rgb * sat(level) * follow, light.a);
}

@fragment
fn gatherZonesFS(q: Pixel) -> @location(0) vec4f {
  let px = .5 / vec2f(textureDimensions(source));
  return
    .25 * (sent(q.uv - px)
      + sent(q.uv + px)
      + sent(q.uv + vec2f(px.x, -px.y))
      + sent(q.uv + vec2f(-px.x, px.y)));
}

@fragment
fn spreadFS(q: Pixel) -> @location(0) vec4f {
  let d = 1. / vec2f(textureDimensions(source));
  let wide =
    (read(q.uv + vec2f(-d.x, 0.))
      + read(q.uv + vec2f(d.x, 0.))
      + read(q.uv + vec2f(0., -d.y))
      + read(q.uv + vec2f(0., d.y))) / 12. + (read(q.uv - .5 * d)
      + read(q.uv + .5 * d)
      + read(q.uv + .5 * vec2f(d.x, -d.y))
      + read(q.uv + .5 * vec2f(-d.x, d.y))) / 6.;
  let near = textureSampleLevel(finer, blend, q.uv, 0.);
  // The mean brightness keeps only the broad levels, so it follows large
  // shapes. The glow keeps every level, for a bright core and a long tail.
  // Here level counts down from the widest step. That one comes in by its
  // share, so a growing picture never jumps from one number of steps to the next.
  let share = amount.w;
  let keep = select(select(0., .5 - .5 * share, q.level == 1u), 1. - .5 * share, q.level == 0u);
  return vec4f(near.rgb + wide.rgb * .82 * select(1., share, q.level == 0u), mix(wide.a, near.a, keep));
}

fn depthAt(uv: vec2f) -> f32 {
  let size = vec2i(textureDimensions(distances));
  return textureLoad(distances, clamp(vec2i(uv * vec2f(size)), vec2i(0), size - 1), 0);
}

fn place(uv: vec2f, z: f32) -> vec3f {
  let p = lens.inv * vec4f(uv.x * 2. - 1., 1. - uv.y * 2., z, 1.);
  return p.xyz / p.w;
}

fn solid(uv: vec2f) -> vec3f {
  return place(uv, depthAt(uv));
}

@fragment
fn contactFS(q: Pixel) -> @location(0) vec4f {
  let z = depthAt(q.uv);
  if (z >= .99995) {
    return vec4f(1., 1., 0., 1.);
  }
  let p = place(q.uv, z);
  let away = distance(p, lens.eye.xyz);
  let px = 1.5 / vec2f(textureDimensions(distances));
  let l = p - solid(q.uv - vec2f(px.x, 0.));
  let r = solid(q.uv + vec2f(px.x, 0.)) - p;
  let u = p - solid(q.uv - vec2f(0., px.y));
  let d = solid(q.uv + vec2f(0., px.y)) - p;
  let across = select(r, l, dot(l, l) < dot(r, r));
  let down = select(d, u, dot(u, u) < dot(d, d));
  var n = normalize(cross(down, across));
  if (dot(n, lens.eye.xyz - p) < 0.) {
    n = -n;
  }
  let aspect = f32(textureDimensions(distances).y) / f32(textureDimensions(distances).x);
  let reach = clamp(.085 * away, .12, 1.9);
  let turn = 6.2832 * fract(52.9829189 * fract(dot(floor(q.at.xy), vec2f(.06711056, .00583715))));
  var shade = 0.;
  for (var i = 0; i < 16; i++) {
    let k = (f32(i) + .5) / 16.;
    let a = f32(i) * 2.39996 + turn;
    let uv = q.uv + vec2f(cos(a) * aspect, sin(a)) * (.003 + .105 * k * k);
    if (any(uv < vec2f(0.)) || any(uv > vec2f(1.))) {
      continue;
    }
    let v = solid(uv) - p;
    let far = length(v);
    shade += max(0., dot(v, n) / max(far, .0001) - .11) * max(0., 1. - far * far / (reach * reach));
  }
  // Air in front of distant land hides the shade there as well.
  let open = mix(1., sat(1. - shade * .16), 1. - smoothstep(16., 55., away));
  return vec4f(open, away, 0., 1.);
}

@group(1) @binding(3) var glow: texture_2d<f32>;
@group(1) @binding(4) var contact: texture_2d<f32>;

fn contactShade(uv: vec2f, at: vec2f) -> f32 {
  let size = vec2f(textureDimensions(contact));
  let z = depthAt(uv);
  if (z >= .99995) {
    return 1.;
  }
  let away = distance(place(uv, z), lens.eye.xyz);
  let base = vec2i(floor(uv * size - .5));
  var sum = 0.;
  var weight = .0001;
  for (var y = -1; y <= 2; y++) {
    for (var x = -1; x <= 2; x++) {
      let s = textureLoad(contact, clamp(base + vec2i(x, y), vec2i(0), vec2i(size) - 1), 0).xy;
      let w = exp(-abs(s.y - away) / max(.02, .025 * away));
      sum += w * s.x;
      weight += w;
    }
  }
  return select(1., sum / weight, weight > .02);
}

@fragment
fn reliefFS(q: Pixel) -> @location(0) vec4f {
  let scene = textureLoad(source, vec2i(q.at.xy), 0);
  let halo = textureSampleLevel(glow, blend, q.uv, 0.);
  var c = max(scene.rgb, vec3f(0.));
  let y = luma(c);
  // Lamps, fire and white water light themselves.
  if (amount.x > 0.) {
    let shade = mix(contactShade(q.uv, q.at.xy), 1., smoothstep(.45, 1.5, y));
    c *= pow(vec3f(shade), amount.x * vec3f(.8, .82, .78));
  }
  // Lift each part away from its surroundings, never by more than half a stop.
  let apart = clamp(log2(y + .012) - halo.a, -1.8, 1.8);
  // Shade gives way sooner than light, so dark places keep their detail.
  c *= exp2(select(.27, .17, apart < 0.) * amount.y * apart * (1. - .22 * abs(apart)));
  // Shade takes light away overall. Give that much back.
  c = c * exp2(.07 * (amount.x + amount.y)) + halo.rgb * amount.z * .16;
  return vec4f(c, scene.a);
}
