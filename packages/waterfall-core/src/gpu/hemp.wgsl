// Two array layers prevent the scanned blade from mixing into the
// tileable bract relief at coarse mips. g.living.w gates availability.
@group(1) @binding(15) var fanMaps: texture_2d_array<f32>;

fn fanLocal(code: u32) -> vec3f {
  let t = f32(code >> 18u) / 24.;
  let side = f32((code >> 16u) & 3u) - 1.;
  // The same envelope as bankBlades. Interpolate physical width, rather
  // than stretching a vein all the way across a triangular end section.
  let w = min(1., .092 * (1. - t) + 1.07 * sin(PI * t));
  let seed = hash(f32(code & 64543u) * .827);
  return vec3f(t, side * w, seed);
}

// The short leaves between bracts store one station bit in each of
// the Y and Z offsets. The X parity is the side of the midrib.
fn sugarLocal(code: u32) -> vec3f {
  let t = ((code >> 6u) & 2u) + (code & 1u);
  let edge = select(-1., 1., (code & 16384u) != 0u);
  return vec3f(f32(t) / 3., select(edge, 0., t == 0u || t == 3u), 2.37);
}

fn fanUV(leaf: vec3f, lod: f32) -> vec2f {
  let mirror = select(-1., 1., leaf.z >= .5);
  let u = leaf.x + .29 * (fract(leaf.z) - .5) * leaf.x * (1. - leaf.x);
  let pad = exp2(lod) * vec2f(.5 / 1024., .5 / 256.);
  return clamp(vec2f(u, .5 + .5 * mirror * leaf.y), pad, 1. - pad);
}

fn fanLod(dx: vec2f, dy: vec2f, pixel: f32) -> f32 {
  let extent = vec2f(1024., 128.);
  let footprint = max(length(dx * extent), length(dy * extent)) * pixel;
  return clamp(log2(max(.001, footprint)) - .26, 0., 7.);
}

fn fanThreshold(lod: f32) -> f32 {
  // Keep the thin tips as their coverage is averaged into background.
  return .47 - .29 * smoothstep(4.3, 7., lod);
}

fn fanNormal(code: u32, t: f32) -> vec3f {
  let arm = hempAxis(code);
  let bow = .6 + .32 * arm.x * arm.y;
  let slope = (f32(code & 31u) - 16.) / 15. + bow * (1. - 2. * t);
  let roll = dot(arm, vec2f(.38, -.23)) * t / g.hemp.x;
  let tilt = (arm * slope + vec2f(-arm.y, arm.x) * roll) * g.grove.x / g.grove.y;
  return normalize(vec3f(-tilt.x, 1., -tilt.y));
}

struct FanSurface {
  n: vec3f,
  pigment: vec3f,
  rough: f32,
  translucence: f32,
}

fn fanSurface(
  leaf: vec3f,
  scan: vec4f,
  normal: vec3f,
  across: vec3f,
  face: vec3f,
  view: vec3f,
  wet: f32,
  lod: f32,
) -> FanSurface {
  let t = leaf.x;
  let w = leaf.y;
  let mirror = select(-1., 1., leaf.z >= .5);
  let skyward = select(-face, face, dot(normal, face) > 0.);
  let blade = normalize(mix(normal, skyward, .16));
  let along = cross(blade, across);
  let thickness = .024 + .022 * (1. - t);
  let softness = min(.26, exp2(lod) / 210.);
  let rib = (1. - smoothstep(.004, thickness + softness, abs(w))) * thickness / (thickness + .47 * softness);
  let vein = max(rib, smoothstep(.55, .91, scan.x));
  let fold = clamp(w * 7., -1., 1.) * (.21 + .16 * fract(leaf.z)) * (1. - .56 * t * t);
  let ripple = (scan.yz - .5) * vec2f(1.24, 1.36);
  let wax = normalize(blade + across * (fold + mirror * ripple.y) + along * ripple.x);
  let above = dot(wax, view) > 0.;
  let n = select(-wax, wax, above);
  let fresh = sat(.31 + .22 * t + (fract(leaf.z) - .5) * g.living.z * 1.69);
  var pigment = mix(vec3f(.012, .091, .021), vec3f(.119, .244, .025), fresh);
  let filtered = smoothstep(3., 6., lod);
  let juice = (1. + (scan.x - .48) * 1.93 + .29 * vein) * (.71 + .29 * smoothstep(.012, .34, t));
  pigment *= juice * (1. + .17 * t + .23 * abs(w));
  pigment += vec3f(.119, .096, .019) * vein;
  pigment *= .96 + .047 * sin(t * 17. + 11. * fract(leaf.z));
  pigment *= select(vec3f(1.22, 1.14, 1.32), vec3f(1.), above);
  let rough = .48 - .21 * wet + .12 * filtered + .08 * vein;
  // The thin tissue between ribs and the serrated margins transmit
  // more sunlight. Keep the pale central vein dense when backlit.
  let tissue = (1.13 - .83 * vein) * (.68 + .49 * t + .23 * abs(w));
  return FanSurface(n, pigment, rough, tissue);
}

// Depth-only pass with the leaf sheet in the regular scan texture slot.
// Other vertices in this batch, including flower hairs, remain opaque.
struct HempLight {
  @builtin(position) pos: vec4f,
  @location(0) leaf: vec3f,
}

@vertex
fn hempSun(v: Geometry) -> HempLight {
  var ignore = 0.;
  var leaf = vec3f(0., 0., -1.);
  if (floor(v.kind.x) == 10.) {
    let code = u32(v.kind.y);
    if (code < 8388608u && ((code >> 16u) & 3u) != 3u) {
      leaf = fanLocal(code);
    }
    if ((code >> 21u) == 7u) {
      leaf = sugarLocal(code);
    }
  }
  return HempLight(g.light * vec4f(displace(v, &ignore), 1.), leaf);
}

@fragment
fn fanCutout(v: HempLight) {
  let lod = fanLod(dpdx(v.leaf.xy), dpdy(v.leaf.xy), 1.);
  if (v.leaf.z >= 0.) {
    let coverage = textureSampleLevel(rockMaps, linear, fanUV(v.leaf, lod), 0, lod).a;
    if (coverage < fanThreshold(lod)) {
      discard;
    }
  }
}

// Project in the original shoot space. Blend over a rounded normal
// biased toward each fold to keep the fine threads continuous.
// Keep the coarsest mode to a single tap on the dominant projection.
fn bractTile(p: vec3f, sheet: vec3f, pixel: f32) -> vec3f {
  let weights = sheet * sheet;
  let w = weights / max(dot(weights, vec3f(1.)), 1.e-24);
  let footprint = pixel / (.25 + .75 * g.hemp.y);
  let lod = clamp(log2(max(.01, 2370. * footprint)) - .32, 0., 8.);
  let uv = vec2f(2.47, 9.88);
  if (g.post.w == 0.) {
    let side = select(p.xy, p.zy, w.x > w.z);
    let coords = select(side, p.xz, w.y > max(w.x, w.z));
    return textureSampleLevel(fanMaps, linear, coords * uv, 1, lod).rgb;
  }
  let x = textureSampleLevel(fanMaps, linear, p.zy * uv, 1, lod).rgb;
  let y = textureSampleLevel(fanMaps, linear, p.xz * uv, 1, lod).rgb;
  let z = textureSampleLevel(fanMaps, linear, p.xy * uv, 1, lod).rgb;
  let relief = x * w.x + y * w.y + z * w.z;
  // The same tiny round heads gradually integrate into a satin bloom
  // as soon as their diameter approaches the pixel footprint.
  let visible = 1. - smoothstep(.00046, .0028, footprint);
  if (visible == 0. || g.hemp.z == 0.) {
    return relief;
  }
  let pearls = smoothstep(.61, .91, bractGrain(p * 1140.));
  return vec3f(relief.rg, mix(relief.b, .65 * relief.b + .46 * pearls, visible));
}

fn bloomPigment(skin: vec3f, variation: f32) -> vec4f {
  let ripe = smoothstep(.11, .95, g.hemp.y);
  let dark = vec3f(.027, .072, .013) * g.hempTone.rgb;
  let light = vec3f(.145, .286, .049) * g.hempTone.rgb;
  let violet = sat(1.51 * g.hempTone.w * ripe) * (1. - smoothstep(.37, .77, variation));
  let purple = mix(vec3f(.042, .009, .051), vec3f(.23, .062, .208), skin.r);
  let bract = mix(mix(dark, light, skin.r), purple, violet);
  let gold = mix(vec3f(.64, .53, .28), vec3f(1., .23, .015), ripe);
  let silk = mix(bract, gold, sat(g.hemp.w * 1.45 * skin.g));
  let dew = g.hemp.z * (.31 + .69 * ripe);
  let resin = sat(dew * (.013 + .041 * skin.r + skin.b * (.36 + .72 * skin.b)));
  let flesh = mix(silk, vec3f(.76, .82, .68), resin);
  return vec4f(flesh * (.66 + .52 * skin.r + .21 * variation), resin);
}
