// One fitted, unmirrored museum photograph per fragment. The tonal gradient
// approximates a small change of normal, not a measured depth map.
const RELIEF_SETTING = 6. + 2. / 256.;
const RELIEF = 6. + 3. / 256.;

@group(1) @binding(14) var reliefMaps: texture_2d_array<f32>;

fn reliefTone(uv: vec2f, layer: i32, lod: f32) -> f32 {
  let rgb = textureSampleLevel(reliefMaps, linear, uv, layer, lod).rgb;
  return dot(rgb, vec3f(.24, .66, .10));
}

fn reliefFinish(
  local: vec3f,
  layer: i32,
  face: vec3f,
  down: vec3f,
  span: f32,
  wet: f32,
  fine: f32,
  blotch: f32,
) -> FoundrySurface {
  let side = f32(textureDimensions(reliefMaps).x);
  let pitch = max(.001, span * side * g.sampling.x);
  let lod = clamp(log2(pitch), 0., 3.2);
  let uv = local.xy;
  let chip = smoothstep(.54, .82, .61 * fine + .39 * blotch);
  let rim = smoothstep(.0, .84, local.z - .28 * g.masonry.y * chip);
  let amount = g.museum.x * rim * (1. - smoothstep(8., 24., pitch));
  let rgb = textureSampleLevel(reliefMaps, linear, uv, layer, lod).rgb;
  let value = dot(rgb, vec3f(.24, .66, .10));
  let mean = reliefTone(uv, layer, min(lod + 2.1, 3.8));
  // Remove some of the low-frequency studio shading. Keep the visible
  // traces of color without painting a guessed reconstruction.
  let limestone = mix(vec3f(.29, .213, .14), vec3f(.62, .548, .418), blotch);
  let mineral = clamp(rgb * (.66 + .24 / max(.23, mean)), vec3f(.09), vec3f(1.));
  let grain = mix(.87, 1.06, fine);
  let stain = g.museum.y * sat(.56 * chip + .8 * (mean - value) + .49 * (1. - rim) + .29 * wet);
  let egypt = layer == 3;
  let stone = select(vec3f(1.), vec3f(1.14, 1.06, 1.22), layer == 4);
  let tint = select(stone, vec3f(1.09, .88, .61), egypt);
  var color = mix(limestone, mineral * mineral * tint, amount);
  let occlusion = select(.74 + .26 * rim, .4 + .6 * rim, egypt);
  color *= grain * occlusion * (1. - .39 * wet);
  color = mix(color, color * mix(vec3f(.44, .364, .21), vec3f(.19, .39, .27), wet), stain);
  let v = down * inverseSqrt(max(1e-36, dot(down, down)));
  let u = cross(face, v);
  let stepUV = exp2(lod) / side;
  var slope = vec2f(0.);
  if (amount > .01) {
    // Preview and Low only need two extra taps. Use the symmetric kernel
    // on a close view to avoid shifting the highlight by half a texel.
    let dx = vec2f(stepUV, 0.);
    let dy = dx.yx;
    let right = reliefTone(uv + dx, layer, lod);
    let bottom = reliefTone(uv + dy, layer, lod);
    slope = vec2f(value - right, value - bottom) * 1.45;
    if (g.post.w > 0.) {
      slope = vec2f(reliefTone(uv - dx, layer, lod) - right, reliefTone(uv - dy, layer, lod) - bottom);
    }
  }
  let gain = amount * 1.72 * (1. - smoothstep(1.6, 4., lod));
  let n = normalize(face + gain * (slope.x * u + slope.y * v));
  let rough = clamp(.68 + .08 * stain - .37 * wet + .24 * (mean - value), .21, .89);
  let grazing = normalize(.32 * face - .85 * u - .42 * v);
  let light = select(vec3f(1., .81, .62), vec3f(.84, .54, .29), egypt);
  let intensity = select(1., 3.1, layer == 1);
  let lamp = g.museum.z * amount * intensity * light * (.09 + sat(dot(n, grazing)));
  return FoundrySurface(color, n, rough, 0., color * lamp);
}

// The existing seamless rock maps supply mineral variation and pores.
// Sample the dominant plane, including the undersides of the lintels.
fn dressedStone(
  p: vec3f,
  face: vec3f,
  n: vec3f,
  color: vec3f,
  pixel: f32,
  amount: f32,
  picture: bool,
  bank: bool,
  wet: f32,
) -> FoundrySurface {
  let flat = abs(face.y) > .76;
  let u = select(vec3f(1., 0., 0.), vec3f(0., 0., 1.), abs(face.x) > abs(face.z) && !flat);
  let v = select(vec3f(0., 1., 0.), vec3f(0., 0., 1.), flat);
  let q = vec2f(dot(p, u), -dot(p, v)) * .81;
  let lod = max(0., log2(max(.0001, pixel * 1659.)));
  let stone = material(q, 0, lod).rgb;
  let spot = dot(stone, vec3f(.43, .36, .21)) - .39;
  let sand = textureSampleLevel(grain, linear, q * 1.03, 0.).r - .5;
  let teeth = sand * (1. - smoothstep(.001, .005, pixel));
  let strength = amount * select(1., .31, picture);
  var c = color;
  if (bank && !picture) {
    let desert = g.style.w == 11.;
    let site = select(vec3f(.74, .655, .54), vec3f(.56, .372, .204), desert);
    c = mix(color, site * (1. - .41 * wet), strength * select(.6, .41, desert));
  }
  c *= max(.31, 1. + strength * (1.39 * spot + .4 * teeth));
  var normal = n;
  if (g.post.w > 0.) {
    let bump = material(q, 1, lod).xy * 2. - 1.;
    normal = normalize(n + strength * .37 * (u * bump.x + v * bump.y));
  }
  return FoundrySurface(c, normal, .74, 0., vec3f(0.));
}
