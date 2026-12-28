// The sky, pool reflection and specular surfaces share this angular model.
// Globe coordinates are in radii, with +z toward the observer. The spin
// and pole controls use the same convention as the mapped planets.
fn globeRotate(n: vec3f, spin: f32) -> vec3f {
  let s = sin(spin);
  let c = cos(spin);
  return vec3f(n.x * c + n.z * s, n.y, n.z * c - n.x * s);
}

fn globePoint(n: vec3f) -> vec3f {
  let s = sin(g.globe.w);
  let c = cos(g.globe.w);
  return globeRotate(vec3f(n.x, n.y * c + n.z * s, n.z * c - n.y * s), g.orbit.x + g.globe.z);
}

// Interpolate adjacent slices of the shared RGBA noise texture. Sampling
// the sphere in 3D keeps even a fast wind seamless at the poles and date line.
fn globeNoise(p: vec3f) -> vec3f {
  let layer = floor(p.z);
  let f = fract(p);
  let w = f * f * (3. - 2. * f);
  let tile = vec2f(67., 151.);
  let uv = floor(p.xy) + w.xy + .5 + layer * tile;
  return
    mix(
      textureSampleLevel(grain, linear, uv / 512., 0.).rgb,
      textureSampleLevel(grain, linear, (uv + tile) / 512., 0.).rgb,
      w.z,
    );
}

fn globeTurbulence(coord: vec3f) -> vec3f {
  var p = coord;
  var field = vec3f(0.);
  var weight = .52;
  for (var i = 0; i < 5; i++) {
    field += weight * globeNoise(p);
    p = p.yzx * 2.07 + vec3f(14.1, 18.6, 8.2);
    weight *= .49;
  }
  return field;
}

// Mercury. Blend the impact relief over three projections. Bright radial
// streaks lead back to two younger impact sites fixed in surface coordinates.
fn mercuryRays(p: vec3f, rim: f32) -> f32 {
  let d = max(.0001, length(p));
  let rays = pow(noise(p.xy * 19. / d + rim), 3.);
  return (.16 + 5.7 * rays) * exp(-d * 6.8) + .64 * exp(-abs(d - .043) * 160.);
}

fn mercuryRock(p: vec3f, sun: vec3f, detail: f32) -> vec3f {
  let terrain = globeTurbulence(p * 3.7);
  let dust = globeTurbulence(p * 34. + 1.86 * terrain);
  let lava = smoothstep(.37, .64, .36 * terrain.r + .44 * terrain.b + .2 * dust.g);
  let plain = mix(vec3f(.18, .174, .163), vec3f(.59, .49, .37), lava);
  var relief = .72 * terrain.g + .71 * dust.r + .43 * dust.b;
  if (detail > 0.) {
    let side = sun - p * dot(p, sun);
    var weights = p * p;
    weights *= weights;
    weights /= dot(weights, vec3f(1.));
    var scale = 2.9;
    for (var i = 0; i < 3; i++) {
      let q = p * scale + vec3f(75.2, 11.33, 37.9);
      let bowls = vec3f(lunarBowl(q.yz, side.yz), lunarBowl(q.xz, side.xz), lunarBowl(q.xy, side.xy));
      relief += detail * 1.26 * dot(weights, bowls) * g.celestial.z;
      scale *= 2.74;
    }
    let rays =
      mercuryRays(p - normalize(vec3f(.15, .47, 1.)), dust.r) + .51 * mercuryRays(
        p - normalize(vec3f(-.32, -.53, 1.)),
        dust.b,
      );
    relief += detail * (rays + .42 * (globeNoise(p * 195.).x - .5));
  }
  return plain * max(.06, relief);
}

// Venus has a continuous cloud deck. The latitude-dependent shear draws
// long, dark streaks through it. The giants have successively cooler belts.
fn globeGases(p: vec3f, kind: f32, detail: f32) -> vec3f {
  let y = p.y;
  if (kind == 9.) {
    // Swept cloud filaments converge into a broad Y near the equator.
    // The pale polar hoods are more nearly uniform.
    let front = globeRotate(p, 1.63 * abs(y) + .12 * sin(7.6 * y));
    let curl = globeTurbulence(front * 2.84);
    let streak = globeTurbulence(front * vec3f(3., 17., 3.) + curl * 2.24);
    let chevron = exp(-abs(front.x - .52 + .16 * (streak.g - .5)) * 7.) * sat(front.z);
    let cream = smoothstep(.18, .76, streak.r * .57 + curl.g * .43 - .24 * chevron);
    let deck = mix(vec3f(.46, .259, .088), vec3f(1.13, .94, .68), cream) * (.86 + .24 * streak.b);
    return mix(deck, vec3f(1.04, .91, .71), .84 * smoothstep(.57, .95, abs(y)));
  }
  let wave = globeNoise(p * 6.);
  let v = y + .019 * (wave.y - .5) + .006 * sin(42. * y + wave.x * 4.);
  let jets = noise(vec2f(v * 17., 23.1));
  let zone = .62 * jets + .38 * noise(vec2f(v * 48., 17.2));
  let fine = detail * (noise(vec2f(v * 112., 14.7)) - .5);
  if (kind == 10.) {
    let temperate = mix(vec3f(1., .79, .53), vec3f(.57, .404, .252), smoothstep(.04, .75, abs(y)));
    let bands = temperate * (.67 + zone * .58 + .16 * fine);
    return mix(bands, vec3f(.19, .23, .29), smoothstep(.58, 1., abs(y)) * .79);
  }
  if (kind == 11.) {
    let cap = smoothstep(.47, .84, y + .016 * wave.x);
    let blue = mix(vec3f(.039, .36, .46), vec3f(.27, .82, .84), zone * .46 + .16);
    return mix(blue, vec3f(.64, .87, .86), cap * .92) * (.94 + .1 * wave.y + .036 * fine);
  }
  let sea = mix(vec3f(.016, .082, .276), vec3f(.056, .35, .65), zone);
  return sea * (.86 + wave.z * .21 + .14 * fine + .2 * cos(7. * y));
}

// Rotate the sampling point around an axis fixed to the spinning globe.
// The angle decays away from the eye so the outer filaments join the
// surrounding belts continuously.
fn globeClouds(p: vec3f, source: vec3f, light: vec3f, detail: f32) -> vec3f {
  let setting = g.worldCloud;
  let bands = g.worldStorm.x;
  let wind = g.eye.w * setting.w;
  var samplePoint = p;
  var eye = 0.;
  var wall = 0.;
  if (g.worldStorm.y > 0.) {
    let lon = g.worldStorm.z;
    let lat = g.worldStorm.w;
    let axis = vec3f(sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat));
    let along = dot(axis, p);
    let north = vec3f(-sin(lon) * sin(lat), cos(lat), -cos(lon) * sin(lat));
    let vertical = dot(p, north);
    let radius = max(.001, 2. * sin(.5 * g.worldStorm.y));
    let shear = globeNoise(p * 12.);
    let r = length(vec2f(distance(p, axis), 1.26 * vertical)) * (.9 + .2 * shear.x) / radius;
    let twist = sign(lat + .0001) * (3.85 * exp(-r * r * .84) + .72 * sin(wind * 2.) * exp(-r * r * .8));
    let center = axis * along;
    samplePoint = center + (p - center) * cos(twist) + cross(axis, p) * sin(twist);
    eye = 1. - smoothstep(.28, .91, r);
    wall = (.31 + .7 * shear.y) * exp(-abs(r - .91) * 5.);
  }
  let drift = wind + .062 * bands * sin(samplePoint.y * 18. + wind * 2.1);
  let field = globeRotate(samplePoint, drift) / setting.z;
  let curl = globeTurbulence(field * 4.43);
  let offset = (curl - .5) * vec3f(1.86, 1.37, 1.86);
  let streaks = globeTurbulence(field * vec3f(9., 10. + 23. * bands, 9.) + offset);
  let billow = mix(curl.g, .28 * curl.g + .72 * streaks.r, detail);
  let vapor = smoothstep(.78 - .53 * setting.x, 1.02 - .53 * setting.x, billow + .14 * wall);
  let opacity = sat(1.9 * setting.x) * vapor;
  let shadow = sat(.88 + 1.6 * (billow - .56) + .29 * (streaks.b - .5));
  let tops = (.56 + .59 * veilColor(setting.y)) * light * (.43 + .87 * shadow);
  let deck = mix(source, tops, opacity * (1. - eye));
  return deck * (1. - eye * sat(setting.x * 2.) * .78);
}

// A smooth integral over the pixel footprint preserves the area of a
// division narrower than a pixel. Drawing each hard boundary separately
// makes the gaps and shadows flash as they pass through the pixel grid.
fn ringBand(t: f32, start: f32, end: f32, w: f32) -> f32 {
  return smoothstep(start - w, start + w, t) - smoothstep(end - w, end + w, t);
}

fn ringDensity(radius: f32, pixel: f32) -> f32 {
  let t = (radius - 1.14) / g.worldRings.y;
  let w = clamp(.78 * pixel / g.worldRings.y, .001, .42);
  if (t < -w || t > 1.08 + w) {
    return 0.;
  }
  // The upright Uranian rings are slender, separated strands.
  if (g.planet.w == 11.) {
    let width = w + .008;
    return
      .63 * ringBand(t, .31, .33, width)
        + .42 * ringBand(t, .48, .50, width)
        + .49 * ringBand(t, .55, .57, width)
        + .51 * ringBand(t, .84, .86, width)
        + .92 * ringBand(t, .914, .946, width);
  }
  // C, B, the Cassini Division, A and the faint F ring. Suppress
  // frequencies the local view cannot resolve, including in reflections.
  let fine = 1. - smoothstep(.0015, .008, w);
  let wide = 1. - smoothstep(.009, .042, w);
  let grainB = wide * (noise(vec2f(t * 26., 71.4)) - .5);
  let grainA = fine * (noise(vec2f(t * 126., 41.61)) - .5);
  let belts = .94 + .32 * grainB + .48 * grainA;
  let c = .19 * ringBand(t, .09, .35, w + .026);
  let b = .93 * ringBand(t, .35, .70, w + .006);
  let a = .73 * ringBand(t, .768, 1., w) - .39 * ringBand(t, .913, .923, w);
  return sat((c + b + a) * belts + .38 * ringBand(t, 1.035, 1.045, w + .003));
}

// The ring plane and the globe share a tilted coordinate frame. The
// ellipsoid becomes a unit sphere by stretching just its polar axis.
fn worldStretch(p: vec3f, pole: vec3f, stretch: f32) -> vec3f {
  return p + pole * (stretch * dot(p, pole));
}

fn ringShadow(p: vec3f, n: vec3f, sun: vec3f, pole: vec3f, px: f32) -> f32 {
  let height = dot(pole, sun);
  if (abs(height) < .0001) {
    return 1.;
  }
  let t = -dot(p, pole) / height;
  if (t <= 0.) {
    return 1.;
  }
  let hit = p + t * sun;
  let radius = length(hit);
  // Differentiate the projected radial coordinate on the curved
  // surface. A grazing sun can compress many rings into one pixel.
  let radial = hit / max(radius, .001);
  let gradient = radial - pole * (dot(radial, sun) / height);
  let slope = gradient.xy - n.xy * gradient.z / max(.05, n.z);
  let width = px * length(slope);
  let weight = smoothstep(.0001, max(.002, px), abs(height));
  let depth = ringDensity(radius, width) * weight;
  return 1. - .89 * g.orbit.y * g.worldRings.w * depth;
}

fn globeRay(local: mat3x3f, dir: vec3f) -> vec3f {
  // +z in the projection points away from us, +z on the face toward us.
  let ray = local * dir;
  return vec3f(ray.xy, -ray.z);
}

fn ringExposure(start: vec3f, sun: vec3f, axis: vec3f, pole: vec3f, stretch: f32, width: f32) -> f32 {
  // Shadow rays intersect the same ellipsoid as the cloud tops.
  let ray = normalize(worldStretch(sun, pole, stretch));
  let clearance = length(start - min(0., dot(start, ray)) * ray);
  let edge = .009 + .64 * min(.12, width);
  let shade = 1. - .94 * g.worldRings.w * (1. - smoothstep(1. - edge, 1. + edge, clearance));
  return (.49 + .81 * abs(dot(axis, sun))) * shade;
}

fn ringSystem(
  q: vec2f,
  sun: vec3f,
  pole: vec3f,
  stretch: f32,
  coverage: f32,
  px: f32,
  source: vec3f,
  local: mat3x3f,
) -> vec3f {
  let axis = vec3f(0., cos(g.worldRings.x), sin(g.worldRings.x));
  if (abs(axis.z) < .001) {
    return source;
  }
  let point = vec3f(q, -q.y * axis.y / axis.z);
  let visible = select(1., 1. - coverage, point.z < 0.);
  if (visible <= 0.) {
    return source;
  }
  let radius = length(point);
  let width = px * length(vec2f(q.x, q.y / (axis.z * axis.z))) / max(.01, radius);
  let depth = ringDensity(radius, width);
  if (depth <= 0.) {
    return source;
  }
  let start = worldStretch(point, pole, stretch);
  var lit = vec3f(ringExposure(start, sun, axis, pole, stretch, width));
  if (g.orrery.x > 0. && g.stars[2].z + g.stars[5].z > 0.) {
    for (var i = 0u; i < 6u; i += 3u) {
      let power = g.stars[i + 2u].z;
      if (power <= 0.) {
        continue;
      }
      let beam = globeRay(local, g.stars[i].xyz);
      lit += g.stars[i + 1u].rgb * (.76 * power) * ringExposure(start, beam, axis, pole, stretch, width);
    }
  }
  let tint = .41 + .48 * veilColor(g.worldRings.z);
  let albedo = tint * lit * (.56 + .44 * depth) * g.worldLight.x;
  return mix(source, albedo, visible * depth * g.orbit.y * smoothstep(.001, .031, abs(axis.z)));
}

fn globeUV(p: vec3f) -> vec2f {
  let z = select(p.z, .000001, abs(p.x) + abs(p.z) < .000001);
  return vec2f(fract(.5 + atan2(p.x, z) / (2. * PI)), .5 - asin(clamp(p.y, -1., 1.)) / PI);
}

fn mappedWorld(geo: vec3f, kind: f32, pixel: f32) -> vec3f {
  let uv = globeUV(geo);
  let lod = clamp(log2(652. * pixel), 0., 5.);
  let west = select(21, 19, kind == 6.);
  let hemisphere = i32(uv.x * 2.);
  let ready = (u32(g.materials.x) & (3u << u32(west))) == (3u << u32(west));
  // Each hemisphere occupies its own repeating atlas layer. Neighbouring
  // layers share a meridian, so blend their last footprint as it turns.
  let edge = exp2(max(lod, select(3., 0., ready))) / 2048.;
  let cap = select(edge, .062, kind == 6.);
  let u = fract(2. * uv.x);
  let coord = vec2f(clamp(u, edge, 1. - edge), clamp(uv.y, cap, 1. - cap));
  var texel = material(coord, west + hemisphere, lod).rgb;
  let seam = min(u, 1. - u);
  if (seam < edge) {
    let next = material(vec2f(1. - coord.x, coord.y), west + 1 - hemisphere, lod).rgb;
    texel = mix(next, texel, .5 + .5 * seam / edge);
  }
  return pow(texel, vec3f(2.2));
}

fn earthWeather(uv: vec2f, lod: f32) -> f32 {
  let cloud = vec2f(fract(uv.x + g.eye.w * .00061), clamp(uv.y * .5, .008, .492));
  return material(cloud, 23, lod).r;
}

fn earthFace(geo: vec3f, n: vec3f, sun: vec3f, lighting: vec3f, shade: vec3f, pixel: f32) -> vec3f {
  // Blue Marble surface, MODIS weather and VIIRS emission. Cloud
  // shadows run along the local solar tangent, including at high tilt.
  let uv = globeUV(geo);
  let lod = clamp(log2(326. * pixel), 0., 4.6);
  let ground = material(vec2f(uv.x, clamp(uv.y, .008, .992)), 12, lod).rgb;
  let ocean = smoothstep(.022, .108, ground.b - ground.r);
  let water = vec3f(.003, .018, .052) + ground.b * vec3f(.007, .047, .24);
  let albedo = mix(pow(ground, vec3f(1.94)), water, ocean);
  let incidence = dot(n, sun);
  let mask = earthWeather(uv, lod);
  let cover = 1. - exp(-pow(mask, 1.18) * g.globe.y * 3.75);
  let shift = globePoint(sun - n * incidence) * (.004 / max(.15, incidence));
  let shadow = earthWeather(globeUV(normalize(geo + shift)), lod + .32);
  // Reflect sunlight in a small patch of rough ocean. At new phase
  // the half-vector can vanish, so keep the normalization bounded.
  let halfVector = sun + vec3f(0., 0., 1.);
  let highlight = sat(dot(n, halfVector) / max(.0001, length(halfVector)));
  let glitter = (.29 * pow(highlight, 46.) + 1.32 * pow(highlight, 205.)) * ocean;
  let surface = (albedo + vec3f(1., .94, .81) * glitter) * exp(-shadow * g.globe.y * 2.4);
  let path = pow(sat(1. - n.z), 1.75);
  let scatter = vec3f(.044, .16, .38) * (.103 + path);
  let clouds = vec3f(.89, .94, 1.) * (.5 + .69 * mask);
  let daylight = mix(surface, clouds, cover) + scatter;
  let lights = material(vec2f(uv.x, .5 + clamp(uv.y, .02, .98) * .5), 23, lod).r;
  let night = (1. - smoothstep(-.2, -.02, incidence)) * (1. - .93 * cover);
  let cities = pow(lights, 1.47) * vec3f(1.59, .76, .24) * night * g.worldShape.z;
  let sunset = exp(-abs(incidence + .026) * 21.);
  let dusk = vec3f(.31, .082, .012) * sunset * (.041 + cover);
  return daylight * lighting + (dusk + cities) * shade;
}

// Curved fracture families cross a shell of clean and stained ice.
// Distances live on the globe, so turning the pole never opens a seam.
// Filter the trough and its two raised shoulders as they merge into
// one fine line in the water or at a grazing angle near the limb.
fn iceShell(p: vec3f, pixel: f32, detail: f32) -> vec3f {
  let field = globeTurbulence(p * 2.16);
  let floe = globeTurbulence(p * 8.52 + 1.36 * field);
  let q = p + .18 * (field - .5) + .034 * (floe - .5);
  let old =
    abs(
      vec3f(
        dot(q, vec3f(.31, .87, -.38)) - .14,
        dot(q, vec3f(.82, -.27, .50)) + .19,
        dot(q, vec3f(.69, .61, .39)) - .53,
      ),
    );
  let young =
    abs(
      vec3f(
        dot(q, vec3f(-.12, .78, .61)) + .03,
        dot(q, vec3f(.39, -.11, .91)) - .58,
        dot(q, vec3f(.84, .52, .15)) + .32,
      ),
    );
  let d = min(min(old.x, old.y), old.z);
  let gap = min(min(young.x, young.y), young.z);
  let sheet = smoothstep(.21, .74, field.y + .64 * (floe.x - .5));
  var ice = mix(vec3f(.042, .19, .32), vec3f(.75, .91, .96), sheet);
  let stain = exp(-d * 29.) * smoothstep(.21, .68, field.x);
  ice = mix(ice, vec3f(.49, .165, .079), stain * .85);
  let width = .005 + .011 * floe.g;
  let footprint = length(vec2f(width, .62 * pixel));
  let crack = min(d, 1.7 * gap) / footprint;
  let trough = exp(-crack * crack) * (width / footprint);
  let shoulder = exp(-3. * (crack - 1.8) * (crack - 1.8)) * detail;
  return ice * (.81 + .32 * floe.b - .67 * trough) + vec3f(.24, .31, .32) * shoulder;
}

// Fictional worlds share the same disc, atmosphere and shadow model.
fn imaginedWorld(n: vec3f, sun: vec3f, kind: f32, pixel: f32) -> vec3f {
  let z = select(n.z, .000001, abs(n.x) + abs(n.z) < .000001);
  let map = vec2f(atan2(n.x, z) + g.orbit.x, asin(clamp(n.y, -1., 1.)));
  if (kind == 2.) {
    return vec3f(.072, .027, .014) + magma(map * 2.) * .41;
  }
  if (kind == 4.) {
    let soil = lunarSoil(n, sun, pixel, g.celestial.z);
    return vec3f(.8, .76, .67) * soil;
  }
  let cloud = fbm(map * vec2f(8., 13.) + fbm(map * 5.) * 2.8);
  let eddy = fbm(map * vec2f(3., 34.) + cloud * 3.);
  if (kind == 1.) {
    let land = mix(vec3f(.009, .077, .22), vec3f(.13, .22, .088), smoothstep(.44, .47, fbm(map * 4. + eddy)));
    return mix(land, vec3f(.88), smoothstep(.5, .76, cloud + abs(n.y) * .095));
  }
  return mix(vec3f(.24, .058, .023), vec3f(1.24, .88, .48), smoothstep(.21, .76, eddy));
}

fn globeAxis(body: vec4f) -> vec3f {
  return vec3f(sin(body.y) * cos(body.z), sin(body.z), -cos(body.y) * cos(body.z));
}

// Orthographic transit in the disc's radius units. Moon clearance is
// measured between the near limb of the planet and the far limb of the
// moon. The shadow follows the moving moon through the same projection.
fn transitShadow(p: vec3f, n: vec3f, sun: vec3f, local: mat3x3f, radius: f32, px: f32) -> f32 {
  let delta = local * globeAxis(g.moon);
  if (delta.z <= 0.) {
    return 1.;
  }
  let size = sin(g.moon.x) / radius;
  let center = vec3f(delta.xy / radius, 1. + size + g.worldShape.w);
  let toMoon = center - p;
  let along = dot(toMoon, sun);
  if (along <= 0.) {
    return 1.;
  }
  let miss = length(toMoon - sun * along);
  let width = px / max(.23, n.z) + along * .004;
  let eclipse = 1. - smoothstep(size - width, size + width, miss);
  let visible = smoothstep(0., sin(g.moon.x) + px * radius, delta.z);
  return 1. - .93 * visible * eclipse * smoothstep(0., .03, g.worldShape.w) * sat(size / width);
}

// The viewer's horizon and eclipses do not apply at a moon or planet.
// Trace each of the incident beams through the local masks independently.
fn globeShade(
  p: vec3f,
  n: vec3f,
  sun: vec3f,
  sourceRadius: f32,
  primary: bool,
  local: mat3x3f,
  radius: f32,
  px: f32,
) -> vec3f {
  if (primary) {
    var shade = 1.;
    if (g.orbit.y > 0. && g.worldRings.w > 0.) {
      let plane = vec3f(0., cos(g.worldRings.x), sin(g.worldRings.x));
      shade *= ringShadow(p, n, sun, plane, px);
    }
    if (g.moon.x > 0. && g.worldShape.w > 0.) {
      shade *= transitShadow(p, n, sun, local, radius, px);
    }
    return vec3f(shade);
  }
  if (g.moonSun.w > 0. && sun.z > 0.) {
    // The host covers the star progressively across its diameter.
    let offset = length(sun.xy + p.xy * radius);
    // The first term is the star’s projected radius. Widen the transition by half
    // a pixel on the disc. At zero pixel width the CPU hostShade curve gives the
    // same shadow.
    let width = sin(sourceRadius) + px * radius * .5;
    let depth = sat(g.moonSun.w / sourceRadius);
    let shade = depth * depth * smoothstep(-width, width, sin(g.moonSun.w) - offset);
    return mix(vec3f(1.), vec3f(.118, .023, .009), shade);
  }
  return vec3f(1.);
}

fn companionExposure(p: vec3f, n: vec3f, primary: bool, local: mat3x3f, radius: f32, px: f32) -> vec3f {
  var light = vec3f(0.);
  if (g.orrery.x <= 0. || g.stars[2].z + g.stars[5].z <= 0.) {
    return light;
  }
  for (var i = 0u; i < 6u; i += 3u) {
    let flux = g.stars[i + 2u].z;
    if (flux <= 0.) {
      continue;
    }
    let beam = globeRay(local, g.stars[i].xyz);
    let incidence = dot(n, beam);
    if (incidence <= 0.) {
      continue;
    }
    let source = g.stars[i + 1u];
    let visible = globeShade(p, n, beam, source.w, primary, local, radius, px);
    light += visible * source.rgb * (.76 * 1.26 * flux * incidence);
  }
  return light;
}

fn planetDisc(dir: vec3f, body: vec4f, phase: f32, primary: bool, pixel: f32, bg: vec3f) -> vec3f {
  let axis = globeAxis(body);
  if (dot(axis, dir) <= 0.) {
    return bg;
  }
  let right = vec3f(cos(body.y), 0., sin(body.y));
  let up = cross(right, axis);
  let co = cos(g.orbit.z);
  let si = sin(g.orbit.z);
  let local = transpose(mat3x3f(right * co + up * si, up * co - right * si, axis));
  let radius = max(.00001, sin(body.x));
  let q = (local * dir).xy / radius;
  let px = clamp(pixel / radius, .00001, .25);
  let pole = vec3f(0., cos(g.globe.w), sin(g.globe.w));
  let stretch = select(0., 1. / (1. - g.worldShape.x) - 1., primary);
  // Intersect x²+y²+z² + h·(p·pole)² = 1 along +z. The projected
  // ellipse tilts with the surface and rings, even when the two poles
  // are deliberately decoupled by the artist.
  let h = stretch * (2. + stretch);
  let k = 1. + h * pole.z * pole.z;
  let r = length(q * vec2f(1., sqrt((1. + h) / k)));
  let aa = px * .73;
  let coverage = 1. - smoothstep(1. - aa, 1. + aa, r);
  let sunHeight = g.worldShape.y;
  var sun = vec3f(sin(phase) * cos(sunHeight), sin(sunHeight), cos(phase) * cos(sunHeight));
  if (g.orrery.x > 0. && dot(g.planetSun.xyz, g.planetSun.xyz) > .5) {
    sun = globeRay(local, select(g.moonSun.xyz, g.planetSun.xyz, primary));
  }
  let power = select(1., g.worldLight.x, primary);
  let air = g.worldAir;
  let scatter = .027 + veilColor(air.x);
  let rimLight = sat(.35 + .91 * dot(q / max(r, 1.), sun.xy) + .28 * sun.z);
  let kind = body.w;
  let rings = primary && g.orbit.y > 0.;
  var color = bg;
  if (coverage > 0.) {
    let z = sqrt(max(0., 1. - r * r) / k) - q.y * h * pole.y * pole.z / k;
    let p = vec3f(q, z);
    let n = normalize(worldStretch(p, pole, h));
    let geo = globePoint(normalize(worldStretch(p, pole, stretch)));
    let incidence = dot(n, sun);
    let day = smoothstep(-.085, .1, incidence) * sqrt(sat(incidence * .91 + .09));
    let night = select(0., g.worldLight.w * (1. - day) * .29, primary);
    let shade = globeShade(p, n, sun, g.orrery.x, primary, local, radius, px);
    let falloff = .67 + .33 * sqrt(sat(n.z));
    let companions = companionExposure(p, n, primary, local, radius, px);
    let lighting = (shade * (day * 1.26 + .012 + night) + companions) * falloff;
    let footprint = px / max(.13, n.z);
    let detail = 1. - smoothstep(.009, .067, footprint);
    var face = vec3f(0.);
    if (kind == 3.) {
      face = iceShell(geo, footprint, detail) * lighting;
    } else if (kind == 5.) {
      face = earthFace(geo, n, sun, lighting, shade, footprint);
    } else if (kind == 6. || kind == 7.) {
      face = mappedWorld(geo, kind, footprint) * lighting;
    } else if (kind == 8.) {
      face = mercuryRock(geo, globePoint(sun), detail) * lighting;
    } else if (kind >= 9.) {
      face = globeGases(geo, kind, detail) * lighting;
    } else {
      face = imaginedWorld(n, sun, kind, footprint) * lighting;
    }
    if (primary) {
      if (g.worldLight.z > 0.) {
        let value = dot(face, vec3f(.21, .72, .07));
        face = mix(face, value * (.084 + 1.67 * veilColor(g.worldLight.y)), g.worldLight.z);
      }
      if (g.worldCloud.x > 0.) {
        face = globeClouds(geo, face, lighting, detail);
      }
      let edge = exp(-n.z * 4.81 / sqrt(air.z));
      let dusk = air.w * exp(-abs(incidence + .02) * 18. / sqrt(air.z));
      face += scatter * (air.y * edge * (.016 + .5 * rimLight) + .19 * dusk);
    }
    if (kind < 5. && kind != 4.) {
      let rim = select(vec3f(.46, .72, 1.), vec3f(1., .14, .036), kind == 2.);
      face += rim * pow(sat(1. - n.z), 3.6) * (.024 + .61 * day) * select(shade, vec3f(1.), primary);
    }
    color = mix(bg, face * power, coverage);
  }
  if (kind < 8. && kind != 4.) {
    let tone = select(vec3f(.08, .21, .43), vec3f(.25, .099, .041), kind >= 6.);
    let strength = select(.34, .16, kind >= 5.);
    color += power * tone * strength * exp(-abs(1. - r) * 76.) * (.06 + .94 * rimLight);
  }
  if (primary && air.y > 0.) {
    let height = abs(1. - r) / air.z;
    let glow = .29 * exp(-height * 77.) + .054 * exp(-height * 16.);
    color += scatter * glow * (.016 + .984 * rimLight) * air.y * power;
  }
  if (rings) {
    color = ringSystem(q, sun, pole, stretch, coverage, px, color, local);
  }
  return color;
}

// Place the photosphere at its actual depth in the sky stack. Foreground
// bodies cover the bright source per pixel. Only atmospheric glare and
// light reaching the water use the area-averaged eclipse attenuation.
fn orreryStar(dir: vec3f, rough: f32, pixel: f32, bg: vec3f) -> vec3f {
  let r = 2. * sin(.5 * g.orrery.x);
  let d = distance(dir, g.sun.xyz);
  let aa = max(.000001, pixel * .68);
  let limb = (1. - smoothstep(r - aa, r + aa, d)) * sat(r / aa);
  let halo = pow(sat(dot(dir, g.sun.xyz)), 8.);
  let scatter = (.17 * halo + 1.21 * pow(halo, 21.25)) * g.droplet.w * g.airOptics.w;
  let corona = .14 * exp(-abs(d - r) / max(.0001, .29 * r));
  let photosphere = limb * (14. + 3. * sat(1. - d / r)) + corona;
  return bg + solarColor() * (scatter + g.orrery.y * photosphere * exp(-rough * 32.));
}

fn planetariumLight(dir: vec3f, rough: f32, bg: vec3f) -> vec3f {
  if (g.planet.x + g.moon.x + g.orrery.x <= 0.) {
    return bg;
  }
  // One angular footprint in both the camera and reflection atlas. The
  // on-screen framebuffer height does not predict the atlas resolution.
  let pixel = max(length(dpdx(dir)), length(dpdy(dir))) + rough * .29;
  var color = bg;
  if (g.orrery.x > 0. && g.planetSun.w == 0.) {
    color = orreryStar(dir, rough, pixel, color);
  }
  if (g.planet.x > 0.) {
    color = planetDisc(dir, g.planet, g.orbit.w, true, pixel, color);
  }
  if (g.orrery.x > 0. && g.planetSun.w > 0.) {
    color = orreryStar(dir, rough, pixel, color);
  }
  if (g.moon.x > 0.) {
    color = planetDisc(dir, g.moon, g.celestial.x, false, pixel, color);
  }
  if (g.orrery.x > 0.) {
    let edge = max(.00001, pixel * .5);
    return mix(bg, color, smoothstep(-edge, edge, dir.y));
  }
  return color;
}

// A lower atmosphere in the observer's frame, in front of both globes.
// The horizon absorbs starlight. Local cloud banks catch the low sun.
fn planetariumSky(dir: vec3f, rough: f32, bg: vec3f) -> vec3f {
  let air = g.worldHaze;
  if (air.x <= 0.) {
    return bg;
  }
  let elevation = asin(clamp(dir.y, -1., 1.));
  let depth = air.x * exp(-max(0., elevation) / air.z);
  let alignment = sat(dot(dir, g.sun.xyz));
  let sun = pow(alignment, 8.) * sat(g.droplet.w * 2.);
  var cloud = 0.;
  if (air.w > 0. && depth > .012 && rough < .4) {
    let sky = globeRotate(dir, g.horizon.y);
    let p = sky * vec3f(6., 22., 6.);
    let drift = globeNoise(p * .63);
    let folds = globeTurbulence(p + drift * 1.42);
    cloud =
      air.w
        * smoothstep(.012, .055, depth)
        * smoothstep(.32, .72, .75 * folds.x + .25 * folds.y)
        * (1. - smoothstep(.12, .4, rough));
  }
  let tint = .069 + veilColor(air.y);
  // Fine particles leave a narrower forward lobe in the colour of
  // the source, separate from the broad wash of dust along the horizon.
  let forward = normalize(solarColor()) * sun * (.25 + .78 * pow(alignment, 37.));
  var light = tint * (.29 + .41 * cloud + sun * .46) + forward;
  if (g.stars[2].y + g.stars[5].y > 0.) {
    for (var i = 0u; i < 6u; i += 3u) {
      let spill = g.stars[i + 2u].y;
      if (spill <= 0.) {
        continue;
      }
      let mu = sat(dot(dir, g.stars[i].xyz));
      let beam = pow(mu, 8.) * sat(spill * 2.);
      light += g.stars[i + 1u].rgb * beam * (.46 * tint + .18 + .61 * pow(mu, 37.));
    }
  }
  return mix(bg, light, 1. - exp(-depth * (.72 + cloud)));
}
