// World-space sky layers are sampled by the camera, mirror and the wet
// surfaces. Hue is in radians, converted to linear light before shading.
fn veilColor(h: f32) -> vec3f {
  let tint =
    clamp(abs(fract(h / (2. * PI) + vec3f(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., vec3f(0.), vec3f(1.));
  return tint * tint;
}

fn canopyTint(base: vec3f) -> vec3f {
  if (g.veilSky.x <= 0.) {
    return base;
  }
  let scattered = mix(vec3f(.46), veilColor(g.veilLight.x), .75) * (.35 + .7 * g.veilLight.y);
  return mix(base, scattered, g.veilLight.w * sat(g.veilSky.x));
}

fn lunarAxis() -> vec3f {
  let az = g.lunarDisc.y;
  let el = g.lunarDisc.z;
  return vec3f(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
}

fn lunarTint() -> vec3f {
  return .24 + .76 * veilColor(g.lunarLight.x);
}

// A depressed floor, a narrow ridge and a spray of lighter ejecta. Each
// impact stays inside its cell so there's no neighbour search at the rim.
fn lunarBowl(p: vec2f, side: vec2f) -> f32 {
  let seed = textureSampleLevel(grain, linear, (floor(p) + .5) / 512., 0.);
  let d = (fract(p) - .5 - (seed.xy - .5) * .42) / (.043 + .172 * seed.z * seed.z);
  let r = length(d);
  let slope = dot(d, side) / max(.01, r);
  let wall = exp(-abs(r - .82) * 8.);
  let rim = exp(-abs(r - 1.) * 23.);
  let floorShade = 1. - smoothstep(.42, .96, r);
  return (.29 + .76 * seed.w) * (.38 * rim - .19 * floorShade + .87 * slope * (wall - .81 * rim));
}

fn lunarSoil(n: vec3f, sun: vec3f, footprint: f32, contrast: f32) -> f32 {
  // Stereographic coordinates keep the impact rims circular and let the
  // plains recede into the horizon without a seam along the meridian.
  let q = 2. * n.xy / (1. + n.z);
  let p = vec2f(41.73, 87.24) + q;
  let detail = 1. - smoothstep(.014, .062, footprint);
  let drift = vec2f(fbm(p * 1.94), fbm(p * 3.79 + 12.7));
  let ridged = fbm(p * 5.1 + drift * 1.16);
  let basalt = fbm(p * 2.3 + drift * 1.04);
  let dust = fbm(p * 26. + 1.32 * ridged);
  let sea = smoothstep(.42, .55, basalt * .71 + .29 * ridged + .094 * (dust - .5));
  let side = sun.xy - n.xy * dot(n, sun);
  var soil = .36 + .57 * sea + .43 * (ridged - .5) + .48 * (dust - .5);
  if (detail > 0.) {
    let grainFine = noise(p * 177.5);
    let high = fbm(p * 53.6 + .85 * dust);
    let boulders = lunarBowl(p * 3.6, side) + lunarBowl(p * 8.57, side) + .69 * lunarBowl(p * 26.2, side);
    // Fine radial rays from one young impact cross the older dark plains.
    let point = q - vec2f(.18, -.41);
    let r = length(point);
    let rays = noise(point / max(.01, r) * 54.6 + .73 * dust);
    let ejecta = exp(-r * 5.) * (.16 + 1.48 * rays * rays);
    let relief = .73 * boulders + .54 * (high - .5) + .21 * (grainFine - .5) + ejecta;
    soil += detail * relief * (.52 + sea * .48);
  }
  return max(.09, .71 + (soil - .71) * contrast);
}

fn moonDisc(dir: vec3f, rough: f32, background: vec3f) -> vec3f {
  let axis = lunarAxis();
  let z = dot(dir, axis);
  if (z <= 0.) {
    return background;
  }
  let radius = max(.0001, sin(g.lunarDisc.x));
  let right = vec3f(cos(g.lunarDisc.y), 0., sin(g.lunarDisc.y));
  let up = cross(right, axis);
  let projection = vec2f(dot(right, dir), dot(up, dir)) / radius;
  let co = cos(g.lunarFace.x);
  let si = sin(g.lunarFace.x);
  let q = mat2x2f(co, -si, si, co) * projection;
  let r = length(q);
  let px = 1. / max(1., radius * g.screen.y);
  let width = min(.3, px * .74 + rough * .64);
  let sun = vec3f(sin(g.lunarDisc.w), 0., cos(g.lunarDisc.w));
  let tint = lunarTint();
  let scatter = veilColor(g.lunarLight.x) + .064;
  let power = g.lunarLight.y / (1. + rough * rough * 11.);
  let lit = sat(.52 + .54 * dot(q / max(1., r), sun.xy) + .49 * sun.z);
  let corona = power * g.lunarLight.z * (.09 + .91 * lit);
  let outer = max(0., r - 1.);
  let halo = .113 * exp(-outer * 2.74) + .17 * exp(-outer * 14.);
  var c = background + scatter * corona * halo;
  if (r < 1. + width) {
    let normal = normalize(vec3f(q, sqrt(max(0., 1. - r * r))));
    let angle = dot(normal, sun);
    let day = smoothstep(-.035, .17, angle) * (.33 + .67 * sqrt(sat(angle)));
    let soil = lunarSoil(normal, sun, (px + rough * .37) / max(.19, normal.z), g.lunarFace.y);
    let limb = .68 + .32 * sqrt(normal.z);
    let night = g.lunarFace.z * .27 * (1. - day);
    let face = soil * power * limb * (day * (.26 + .74 * tint) + night * tint);
    let rim = pow(1. - normal.z, 2.6) * (.04 + .77 * lit);
    let inward = corona * scatter * (.54 * rim + .062);
    c = mix(c, face + inward, 1. - smoothstep(1. - width, 1. + width, r));
  }
  // Thin, wind-stretched stratus lies between the observer and the disc.
  // Sky yaw and drift move the bank in the same frame as the panorama.
  if (g.lunarFace.w > 0. && r < 3. && rough < .24) {
    let st = vec2f(dot(right, dir) + g.horizon.y, dir.y) * vec2f(3.8, 22.);
    let a = fbm(st * .78 + 1.5 * fbm(st * .39));
    let b = fbm(st * 2. + a * .84);
    let amount = smoothstep(.38, .74, .71 * a + .29 * b) * g.lunarFace.w * (1. - smoothstep(1.3, 3., r));
    let source = min(background, vec3f(.086)) * .56 + scatter * (.046 + .088 * lit) * corona;
    c = mix(c, source, 1. - exp(-amount * 1.62));
  }
  return c;
}

// Two hanging sheets seen from below. Elevation follows the sagging lower
// edge of each sheet. A changing warp stretches the folds toward the knot,
// with much higher frequency along the rippling hem than across it.
fn silkSky(dir: vec3f, rough: f32, background: vec3f) -> vec3f {
  let clock = g.eye.w * g.veilFold.w;
  let a = g.veilSky.y;
  let side = dot(dir, vec3f(cos(a), 0., sin(a)));
  let forward = dot(dir, vec3f(sin(a), 0., -cos(a)));
  let x = atan2(side, forward + .000001);
  let elevation = asin(clamp(dir.y, -1., 1.));
  let span = g.veilSky.w;
  let tone = veilColor(g.veilLight.x);
  let density = g.veilSky.x;
  let billow = g.veilFold.y;
  let tint = vec3f(.039) + tone;
  let feather = max(.0012, 1.45 / g.screen.y + rough * .075);
  let fine = 1. - smoothstep(.028, .19, rough);
  var c = background;
  for (var j = 0; j < 2; j++) {
    let layer = f32(j);
    let b = 3.76 + layer * 92.7;
    let offset = layer * (.087 + .042 * sin(clock * .23 + .5));
    let u = (x + offset) / span;
    let travel = clock * (.14 + .085 * layer);
    let s = sqrt(u * u + .003);
    let cover =
      (1. - smoothstep(1.28, 2.55, s))
        * (1. - smoothstep(2.68, PI, abs(x)))
        * (1. - smoothstep(.98, 1., abs(dir.y)));
    if (cover == 0.) {
      continue;
    }
    let curve = s * (2. - s);
    let fall = g.veilFold.x * (1. - layer * .37);
    let arc = g.veilSky.z + layer * .048 - fall * curve;
    let drift = travel + u * 3.13 + b;
    let ripples = noise(vec2f(drift, clock * .07 + b)) - .5;
    let wave = billow * s * (.036 * sin(drift * 2.4) + .044 * ripples + .056 * sin(drift * .62));
    let hem = arc + wave;
    let thickness = .022 + (.16 + .54 * fall) * s;
    let v = (elevation - hem) / thickness;
    if (v > 1.36 || v * thickness < -(.06 + feather + g.veilLight.z * (.042 + .24 * s))) {
      continue;
    }
    let coordinate = vec2f(3.1 * u + b + travel * .58, 1.54 * v + .17 * clock);
    let weave = fbm(coordinate);
    let fold = v + billow * (.091 * sin(drift + 2.3 * v) + .24 * (weave - .5));
    let pleat = fold * g.veilFold.z;
    // Unequal spacing, varying thickness and a line of grazing light
    // along each ridge keep the long folds from reading as opaque stripes.
    let st = vec2f(u * 2.1 + b + travel * .46, pleat * 1.73 + weave);
    let silk = fbm(st);
    let slope = noise(st + vec2f(0., .22)) - noise(st);
    let hemSt = vec2f(24. * u + travel + weave, b + v * 3.);
    var fringe = .5;
    var threads = .5;
    if (v < .47 && fine > 0.) {
      fringe = fbm(hemSt);
      threads = fbm(hemSt * vec2f(5., .41));
    }
    let tail = g.veilLight.z * sat(.66 * fringe + .34 * threads - .28) * (.042 + .24 * s);
    let margin = (v + .22 * (weave - .5)) * thickness + tail;
    let trim = smoothstep(-feather - .035, feather + .004, margin);
    let reach = cover * smoothstep(.0, .11, s) * (1. - smoothstep(.51, 1.36, v));
    let weight = reach * density * (1.28 - .37 * layer) * trim;
    let fiber = mix(.5, silk, fine);
    let knots = .071 + 1.64 * smoothstep(.24, .84, fiber);
    let extinction = exp(-weight * knots * (.41 + 1.21 * weave));
    let glint = pow(sat(.43 + 3.24 * slope), 4.);
    let scatter = .015 + .048 * glint + .083 * pow(1. - fiber, 2.);
    let strands = exp(-abs(v + .026) * 9.) * (.023 + .15 * threads * threads);
    let shade = (.31 + weave) * (.46 + fiber);
    let luminous = tint * g.veilLight.y * (scatter + strands) * shade;
    c = c * extinction + luminous * (1. - extinction);
  }
  return c;
}

fn moonfallSky(dir: vec3f, rough: f32, background: vec3f) -> vec3f {
  var c = background;
  if (g.lunarDisc.x > 0.) {
    c = moonDisc(dir, rough, c);
  }
  if (g.veilSky.x > 0.) {
    c = silkSky(dir, rough, c);
  }
  return c;
}

// Up to six representative crystals carry the light of the whole ring. The orbit,
// size, and light variation use the same seeds as the rendered prisms.
fn shardOrbit(i: f32) -> vec4f {
  let n = max(1., g.shardField.x);
  let spin = g.eye.w * g.shardOrbit.w;
  let a = 2. * PI * i / n + g.shardOrbit.z + spin;
  let random = fract(i * vec3f(.381966, .754878, .56984) + vec3f(.592, .477, .037));
  let variation = g.shardShape.w;
  let theta = a + variation * (random.x - .5) * .41;
  let path = g.shardOrbit.x * (1. + (random.y - .5) * variation * .93);
  let height = g.shardOrbit.y * (1.62 * (random.x - .5) + .19 * sin(spin * 3.1 + i * 1.72));
  let size = g.shardShape.x * (1. - variation * random.z * .94);
  let center = g.shardField.yzw + vec3f(cos(theta) * path, height, sin(theta) * path);
  return vec4f(center.x, max(.5 * size + .054, center.y), center.z, size);
}

fn shardFire(i: f32) -> f32 {
  return .84 + .16 * sin(2.91 * i + g.eye.w * abs(g.shardOrbit.w) * 9.);
}

fn shardSpill(p: vec3f, n: vec3f, v: vec3f, c: vec3f, rough: f32) -> vec3f {
  var result = vec3f(0.);
  if (g.lunarDisc.x > 0. && g.lunarLight.w > 0.) {
    let source = lunarAxis();
    let area = min(2., 4.8 * sin(g.lunarDisc.x));
    let phase = .5 + .5 * cos(g.lunarDisc.w);
    let intensity = area * phase * g.lunarLight.w * g.lunarLight.y * smoothstep(-.09, .22, source.y);
    let direction = normalize(v + source + vec3f(.00001));
    let shine = pow(sat(dot(n, direction)), mix(75., 4., rough));
    result += intensity * lunarTint() * (c * (.041 + .43 * sat(dot(n, source))) + .15 * shine * (1. - rough));
  }
  let count = g.shardField.x;
  if (count <= 0. || g.shardLight.w <= 0. || g.shardLight.y <= 0.) {
    return result;
  }
  let countLit = min(6., count);
  let tint = .009 + veilColor(g.shardLight.x);
  let flux = g.shardLight.y * g.shardLight.w * min(2.3, sqrt(count / countLit));
  var radiance = vec3f(0.);
  for (var j = 0.; j < countLit; j += 1.) {
    let i = floor(j * count / countLit);
    let orb = shardOrbit(i);
    let d = warp(orb.xyz) - p;
    let d2 = max(.00001, dot(d, d));
    let l = d * inverseSqrt(d2);
    let halfDir = normalize(l + v + vec3f(.00001));
    let spec = pow(sat(dot(n, halfDir)), mix(119., 5., rough));
    let power = orb.w * orb.w * shardFire(i) / (.71 + d2);
    radiance += power * (c * (.086 + .52 * sat(dot(n, l))) + .45 * spec * (1. - rough));
  }
  return result + radiance * tint * flux;
}

// A spindle has two shoulders and two points. Its six sides each use
// four triangles, with a small bevel at one end and a long taper at the
// other. Keep the local coordinates for internal reflections and growth lines.
struct Prism {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) local: vec3f,
  @location(2) facet: vec2f,
  @location(3) @interpolate(flat) index: f32,
}

fn shardAxis(i: f32) -> vec3f {
  let spin = g.eye.w * g.shardOrbit.w;
  let a = 2. * PI * i / max(1., g.shardField.x) + g.shardOrbit.z + spin;
  let tilt =
    g.shardShape.z + g.shardShape.w * (.81 * (fract(.461 * i + .37) - .5) + .11 * sin(spin * 4.4 + i));
  return vec3f(cos(a) * sin(tilt), cos(tilt), sin(a) * sin(tilt));
}

@vertex
fn shardVS(@builtin(vertex_index) id: u32, @builtin(instance_index) index: u32) -> Prism {
  let i = f32(index);
  let orb = shardOrbit(i);
  let axis = shardAxis(i);
  let a = 2. * PI * i / max(1., g.shardField.x) + g.shardOrbit.z + g.eye.w * g.shardOrbit.w;
  let right = vec3f(cos(a + PI * .5), 0., sin(a + PI * .5));
  let front = cross(right, axis);
  // Indices on a single side. The second component of the local edge
  // coordinate is linear along the length of the prism.
  let point = array<u32, 12>(0u, 1u, 2u, 1u, 3u, 2u, 2u, 3u, 4u, 3u, 5u, 4u)[id % 12u];
  let angle = f32(id / 12u) * PI / 3. + i * 5.17 + g.eye.w * g.shardOrbit.w * 1.84;
  let phi = angle + select(0., PI / 3., point == 2u || point == 4u);
  let radial = cos(phi) * right + sin(phi) * front;
  let u = select(0., 1., point == 2u || point == 4u);
  let y = array<f32, 6>(-.5, -.33, -.33, .18, .18, .5)[point];
  let radius = array<f32, 6>(0., .86, .86, 1., 1., 0.)[point];
  let q = vec3f(radius * cos(phi), y, radius * sin(phi));
  let local = axis * y + .5 * radius * g.shardShape.y * radial;
  let p = warp(orb.xyz + orb.w * local);
  return Prism(clip(p), p, q, vec2f(radius * u, radius * (1. - u)), i);
}

@fragment
fn shardFS(v: Prism) -> ZonePixel {
  let eye = scenePoint(g.eye.xyz);
  let view = normalize(eye - v.world);
  let norm = cross(dpdx(v.world), dpdy(v.world));
  let face = norm * inverseSqrt(max(1e-17, dot(norm, norm)));
  let n = select(face, -face, dot(view, face) < 0.);
  let cosine = sat(dot(n, view));
  let rim = schlick(.052, cosine);
  let tip = abs(v.local.y);
  let edge = min(v.facet.x, v.facet.y);
  let pixel = length(fwidth(v.facet.xy)) * g.sampling.x;
  let line = 1. - smoothstep(.003, .038 + .48 * pixel, edge);
  let shoulder = min(abs(v.local.y - .18), abs(v.local.y + .33));
  let joint = exp(-shoulder * 180.);
  let tint = veilColor(g.shardLight.x);
  let heart = veilColor(g.shardLight.x - .37);
  let strength = shardFire(v.index) * g.shardLight.y;
  // Follow a refracted ray to the nearest point on the luminous core.
  // Stone inclusions stay attached as the crystal turns in the light.
  let axis = shardAxis(v.index);
  let radian = 2. * PI * v.index / max(1., g.shardField.x) + g.shardOrbit.z + g.eye.w * g.shardOrbit.w;
  let right = vec3f(-sin(radian), 0., cos(radian));
  let rayIn = refract(-view, n, 1. / 1.54);
  let path = vec2f(dot(rayIn, right), dot(rayIn, cross(right, axis)));
  let travel = clamp(-dot(path, v.local.xz) / max(.001, dot(path, path)), 0., 2.);
  let core = v.local.xz + path * travel;
  let depth = v.local.y + dot(rayIn, axis) * travel * .5 * g.shardShape.y;
  let facets = vec2f(core.x + .42 * core.y, depth);
  let grain = fbm(facets * vec2f(4.72, 13.) + v.index * 13.);
  let crack = exp(-abs(grain - .49) * 64.);
  let filament = exp(-dot(core, core) * 34.) * (1. - smoothstep(.18, .5, abs(depth)));
  let light = sat(dot(n, g.sun.xyz));
  let spec = pow(sat(dot(n, normalize(view + g.sun.xyz))), 43.);
  let internal = reflect(-view, n);
  let inside = pow(sat(dot(internal, normalize(vec3f(-.6, .7, .2))) * .5 + .5), 4.);
  let facet = .019 + .38 * inside + .38 * pow(cosine, 5.) + .19 * light;
  let streaks = .25 + 1.25 * grain + .08 * sin(v.local.y * 134. + v.local.z * 17.);
  let sheen = (.014 + .21 * line + .18 * joint) * (.12 + .88 * grain);
  let gleam = pow(sat(tip * 2.), 4.);
  let bands = mix(tint, heart, .63 * gleam + .31 * inside);
  let shine = .18 + .82 * heart;
  let lit =
    strength * ((bands + .003) * streaks * facet + shine * (sheen
      + .31 * gleam
      + filament * (.13 + .37 * crack)));
  let reflected = environment(internal, .09) * (.086 + .55 * rim) + lightColor() * spec;
  return
    gradeSample(vec4f(atmospheric(v.world, reflected + lit), 108.), Z_PROPS, v.world.y, 0., 0., v.pos.xy);
}

struct Aura {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) @interpolate(flat) energy: f32,
  @location(2) height: f32,
}

@vertex
fn shardGlowVS(@builtin(vertex_index) id: u32, @builtin(instance_index) index: u32) -> Aura {
  let i = f32(index);
  let orb = shardOrbit(i);
  let axis = shardAxis(i);
  let eye = scenePoint(g.eye.xyz);
  let normal = normalize(eye - orb.xyz);
  let right = normalize(cross(axis, normal) + vec3f(.00001, 0., 0.));
  let uv =
    array<vec2f, 6>(
      vec2f(-1., -1.),
      vec2f(1., -1.),
      vec2f(1., 1.),
      vec2f(-1., -1.),
      vec2f(1., 1.),
      vec2f(-1., 1.),
    )[id];
  let p = orb.xyz + orb.w * (right * uv.x * .76 + axis * uv.y);
  return Aura(clip(warp(p)), uv, shardFire(i) * g.shardLight.y * g.shardLight.z, p.y);
}

@fragment
fn shardGlowFS(v: Aura) -> ZonePixel {
  let q = v.uv;
  let radial = dot(q, q);
  let spread = exp(-radial * 5.) * (1. - smoothstep(.59, 1., radial));
  let core = exp(-abs(q.x) * 13. - q.y * q.y * 4.84);
  let point = q - vec2f(0., .49);
  let highlight = exp(-dot(point, point) * 436.);
  let streak = exp(-abs(point.x) * 9. - abs(point.y) * 167.);
  let haze = veilColor(g.shardLight.x);
  let spark = .28 + .72 * veilColor(g.shardLight.x - .41);
  let light = haze * (.042 * spread + .37 * core) + spark * (.36 * highlight + .11 * streak);
  return gradeSample(vec4f(light * v.energy, 0.), Z_PROPS, v.height, 0., 0., v.pos.xy);
}
