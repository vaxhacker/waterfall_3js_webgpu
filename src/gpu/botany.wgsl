// Parameter patches use terrain samples gathered after the scan collision pass.
// Stalks and caps share the same tessellation and lighting pass.
struct Flora {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) uv: vec2f,
  @location(2) info: vec3f,
}

fn pigment(h: f32) -> vec3f {
  return .52 + .48 * cos(h + vec3f(0., -2.0944, 2.0944));
}

fn species(r: f32) -> u32 {
  return patchSpecies(r, u32(g.caps.x));
}

fn patchSpecies(r: f32, chosen: u32) -> u32 {
  if (chosen != 7u) {
    return chosen;
  }
  // Mixed grove draws from the seven natural species, skipping the mix itself.
  let pick = 1u + u32(floor(7. * r));
  return select(pick, 8u, pick == 7u);
}

// The radial section runs from the planted foot to the collar (.30), the
// stem joint (.40), the lip (.55) and the pole (1). No separate floating cap.
fn mushroomSurface(t: f32, a: f32, k: u32, r: f32, seed: f32) -> vec3f {
  let stem = g.shroomStem;
  let crown = g.shroomCrown;
  let dance = g.shroomDance;
  let beat = paceCome(dance.z, PACE_DANCE) + 2. * PI * (r - .5) * (1. - dance.w);
  let breath = dance.y * sin(beat);
  var along = min(1., t / .40);
  // Reserve two closely spaced rings for the thin veil, one for each face.
  if (k == 1u || k == 3u) {
    if (t < .30) {
      along = t * 2.61;
    } else if (t < .33) {
      along = .783 + (t - .30) * .32;
    } else {
      along = mix(.7926, 1., sat((t - .33) / .07));
    }
  }
  let cap = smoothstep(.40, .55, t);
  let u = sat((t - .55) / .45);
  let rim = max(0., cos(.5 * PI * u));
  let arch = sin(.5 * PI * u);
  let age = sin(seed * 3.7);
  let fold = sin(3. * a + seed) + .48 * cos(5. * a - seed);
  let collar = smoothstep(.224, .30, t) * (1. - smoothstep(.30, .32, t));
  var stalk = .60;
  var girth = .043;
  var width = .36 * rim;
  var rise = .18 * arch;
  var underside = .048 * cap;
  var spread = cap;
  var bend = .045;
  var lean = .04 * age;
  var uneven = .023;
  switch k {
    case 1u: {
      // A torn veil fans out under a broad crown with a small raised centre.
      stalk = .665 + .039 * age;
      girth = .041 + .043 * collar * (1. + .21 * fold);
      width = (.30 + .023 * age) * rim * (.963 + .037 * smoothstep(0., .13, u));
      rise = (.154 - .022 * age) * arch + .046 * smoothstep(.635, 1., u);
      underside =
        .015 * cap - .013 * sin(PI * cap) + .008 * fold * collar + .005 * collar * sin(11. * a - seed);
      lean = .096 * age;
    }
    case 2u: {
      // The margin rolls back in. The shoulders narrow into a short nipple.
      stalk = .69 + .044 * age;
      girth = .020;
      width =
        (.157 + .012 * age)
          * (.877 + .123 * smoothstep(0., .18, u))
          * sqrt(max(0., 1. - u * u))
          * (1. - .24 * u)
          * (1. - .48 * smoothstep(.72, 1., u));
      rise = (.277 + .029 * age) * u + (.022 - .008 * age) * smoothstep(.83, 1., u);
      underside = .008 * cap - .019 * sin(PI * cap) + .012 * fold * cap * rim;
      bend = .04 + .017 * age;
      lean = .12 * age;
      uneven = .044;
    }
    case 3u: {
      stalk = .59;
      girth = .072 + .066 * exp(-11. * t) + .051 * collar;
      width = (.421 + .048 * age) * rim;
      rise = (.255 - .068 * age) * arch;
      underside = .036 * cap + .006 * fold * collar - .055 * collar;
    }
    case 4u: {
      // Forked folds flow down from the rolled edge of the funnel.
      // Use the same radial wave on both faces. The hollow of the cup is
      // above the folds even at its narrow waist, as the cap opens and closes.
      let radial = rim * cap;
      stalk = .409;
      girth = .064 + .020 * along * along;
      width = .431 * rim;
      rise = .224 * radial - .042 * sin(PI * radial) + .072 * arch;
      underside = (.052 * fold + .015 * sin(9. * a + seed)) * radial;
      uneven = .066;
    }
    case 5u: {
      stalk = .44;
      girth = .026;
      width = .197 * rim * (1. - .19 * u);
      rise = .41 * arch;
      underside = .017 * cap + (.016 * fold + .009 * sin(8. * a + seed)) * rim * cap;
    }
    case 6u: {
      stalk = .48;
      girth = .039;
      width = (.226 + .035 * age) * rim;
      rise = .125 * arch - .052 * pow(u, 3.);
      underside = .055 * cap + .023 * fold * rim * cap;
      bend = .093;
      lean = .11 * age;
    }
    case 8u: {
      // Short, fluted foot. A rolled lower edge and an off-centre, blunt apex.
      let q = sat((t - .45) / .55);
      spread = smoothstep(.40, .48, t);
      stalk = .301 + .05 * age;
      girth = .095 + .008 * sin(4. * a + seed);
      width =
        (.209 + .03 * age)
          * sqrt(max(0., 1. - q * q))
          * (1. - (.18 + .16 * age) * q)
          * (.85 + .15 * smoothstep(0., .25, q))
          * (1. + .062 * sin(4. * a + 13. * q + seed) + .036 * cos(7. * a - 18. * q));
      rise = (.57 - .06 * age) * q;
      underside = spread * (.023 + .011 * fold * (1. - q));
      lean = .109 * age;
      uneven = .036;
    }
    default: {}
  }
  // The pivot follows the stem, even for a dancing, tilted or flattened cap.
  let height = stalk * g.caps.z;
  let turn = 2. * PI * along;
  let curl = vec2f(1. - cos(turn), sin(turn) * sign(stem.z)) * .14 * abs(stem.z);
  let bow = .55 * stem.y + .29 * dance.x * sin(1.37 * beat);
  var shift = stalk * min(g.caps.z, 1.4) * (vec2f(bow * along * along, 0.) + curl);
  shift += along * bend * vec2f(sin(seed + 4.4 * along), .54 * cos(seed - 3.7 * along));
  let brim = width * g.caps.y * (1. + .22 * breath) * (1. + .24 * crown.w * cos(3. * a + seed));
  let tube = girth * (1.17 - .23 * along) * stem.x * (1. + 1.3 * stem.w * (1. - smoothstep(0., .22, t)));
  // Even a wide stem fits into the smallest, breathing bell at its throat.
  let throat = mix(tube, min(tube, .80 * brim), smoothstep(.315, .4, t));
  let radius = mix(throat, brim, spread) * (1. + uneven * fold);
  let x = cos(a) * radius;
  let wave = .043 * g.mycelium.y * sin(5. * a + seed + 1.34 * g.eye.w) * width * spread;
  let lift = underside + rise * crown.x * (1. - .18 * breath) + wave + .46 * crown.y * brim * spread;
  let tilt = (crown.z + lean) * spread;
  let y = height * along + max(x * sin(tilt) + lift * cos(tilt), -.84 * height);
  return vec3f(shift.x + x * cos(tilt) - lift * sin(tilt), y, shift.y + sin(a) * radius);
}

// The nearest two pits define a wall. Space the rows along the curve
// and fit fewer pits around each ring as it narrows to one at the crown.
// Neighbour IDs wrap at the seam. A single Ridges step changes row spacing.
fn morelWall(uv: vec2f, seed: f32) -> f32 {
  let density = 10. + .285 * g.caps.w;
  let a = 2. * PI * uv.x;
  let t = sat((uv.y - .43) / .57);
  let dome = sqrt(max(0., 1. - t * t));
  let warp =
    smoothstep(0., .63, dome) * (vec2f(.24, .18) * sin(vec2f(36. * uv.y + 3. * a, 6. * a - 9. * uv.y) + seed)
      + .104 * sin(vec2f(7. * a - 51. * uv.y, 11. * a + 28. * uv.y) - seed)
      + .052 * cos(vec2f(14. * a + 74. * uv.y, 9. * a - 59. * uv.y) + seed));
  let h = density * (.345 * (1. - t) + .094 * dome) + warp.y;
  var nearest = vec2f(h * h, 99.);
  for (var j = -1; j <= 1; j++) {
    let row = max(2., round(h)) + f32(j);
    let circumference = 6. * row;
    let count =
      round(density * circumference * inverseSqrt(density * density + .85 * circumference * circumference));
    let x = uv.x * count + warp.x + hash(row + seed);
    for (var i = -1; i <= 1; i++) {
      let cell = floor(x) + f32(i);
      let key = cell - count * floor(cell / count) + 31. * row + seed;
      let offset = vec2f(hash(key), hash(key + 53.31)) * .84 - .42;
      let delta = (vec2f(cell + .5 - x, row - h) + offset) * vec2f(min(1., 1.25 * h), 1.);
      let dist = dot(delta, delta);
      nearest = vec2f(min(nearest.x, dist), min(nearest.y, max(nearest.x, dist)));
    }
  }
  return sqrt(nearest.y) - sqrt(nearest.x);
}

fn gillPhase(uv: vec2f, seed: f32) -> f32 {
  return 2. * PI * uv.x * round(g.caps.w) + .29 * sin(uv.x * 6. * PI + seed + 17. * uv.y);
}

struct CapSample {
  point: vec3f,
  direction: vec3f,
}

fn mushroomSample(uv: vec2f, k: u32, r: f32, seed: f32, scale: f32) -> CapSample {
  let t = uv.y;
  let a = 2. * PI * fract(uv.x);
  var normal = vec3f(0., 1., 0.);
  var point = mushroomSurface(t, a, k, r, seed);
  // Take the normal on the curved surface before adding the tiny ridges.
  // At the pole all longitudes coincide, so use the tilted axis there.
  if (g.mycelium.w > 1.5 && t == 0.) {
    // The soil normally covers the base. Close it on the turntable so a
    // view from underneath cannot see through the hollow stem.
    point = vec3f(0.);
    normal = vec3f(0., -1., 0.);
  } else if (t < 1.) {
    let tangent = mushroomSurface(t, a + .004, k, r, seed) - point;
    let along = mushroomSurface(t + .001, a, k, r, seed) - point;
    normal = normalize(cross(along, tangent) + vec3f(0., 1.e-12, 0.));
  } else {
    normal = vec3f(-sin(g.shroomCrown.z), cos(g.shroomCrown.z), 0.);
  }
  var relief = 0.;
  if (k == 8u && t > .4 && t < 1.) {
    let depth = select(.005, select(.010, .019, g.mycelium.w > 1.5), g.mycelium.w > .5);
    // A wider shoulder on the mesh keeps the silhouette soft. The material
    // picks out a thinner crest above the same valley.
    let wall = morelWall(vec2f(fract(uv.x), t), seed);
    relief =
      depth * (.57 - smoothstep(0., .60, wall)) * smoothstep(.4, .49, t) * (1. - smoothstep(.96, 1., t));
  } else if (g.mycelium.w > 1.5 && t > .4 && t < .55) {
    relief = .005 * sin(PI * (t - .4) / .15) * cos(gillPhase(vec2f(fract(uv.x), t), seed));
  }
  // planting.ts sinks the root 68 mm below the bank. Leave the foot
  // there, then grow the visible stem from the surface. Otherwise the
  // smallest mushrooms can disappear entirely beneath their own patch.
  let soil = select(.068 * smoothstep(0., .10, t), 0., g.mycelium.w > .5);
  return CapSample((point + normal * relief) * scale + vec3f(0., soil, 0.), normal);
}

struct Mushroom {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) uv: vec2f,
  @location(2) @interpolate(flat) info: vec4f,
  @location(3) surfaceNormal: vec3f,
}

@vertex
fn floraVS(@builtin(vertex_index) id: u32, @builtin(instance_index) idx: u32) -> Mushroom {
  // shroom-grid.ts subsamples this lattice for the scene and the grove.
  let uv = vec2f(f32(id % 241u) / 240., f32(id / 241u) / 120.);
  let t = uv.y;
  let a = 2. * PI * fract(uv.x);
  let seed = 13.71 * f32(idx) + .7;
  let r = hash(seed);
  let root = g.roots[16u + idx % 16u];
  // Manual roots use an exact integer (placed-patches.ts). Ordinary
  // signed room values, including the specimen window, keep their old path.
  let custom = root.w > 1.;
  let bits = u32(max(0., root.w));
  let size = select(1., f32((bits >> 16u) & 15u) / 8., custom);
  let scale = (.52 + .84 * r) * g.alien.y * size;
  let room = select(abs(root.w), f32(bits & 511u) * .001, custom);
  let offset = hash(seed + 7.) * 6.28;
  var p = root.xyz + min(.064 * floor(f32(idx) / 16.), room) * vec3f(cos(offset), 0., sin(offset));
  var kind = 2.;
  var normal = vec3f(0., 1., 0.);
  if (f32(idx) < g.alien.x) {
    if (custom && idx / 16u >= ((bits >> 9u) & 7u)) {
      return Mushroom(vec4f(2., 2., 2., 1.), p, uv, vec4f(0.), normal);
    }
    let localKind = (bits >> 12u) & 15u;
    let k = select(species(r), patchSpecies(r, localKind - 1u), localKind != 0u);
    let sample = mushroomSample(uv, k, r, seed, scale);
    normal = sample.direction;
    p += sample.point;
  } else {
    kind = 3.;
    let phase = seed + 5. * t + g.eye.w * 1.1;
    let bulb = smoothstep(.76, .94, t) * (1. - smoothstep(.94, 1., t));
    let ring = vec3f(cos(a), 0., sin(a));
    p +=
      scale * (ring * (.046 - .027 * t + .111 * bulb) + vec3f(
        .39 * t * sin(phase),
        t * (1.32 + r),
        .42 * t * cos(phase),
      ));
  }
  p += fanVelocity(p) * .028 * t * .38;
  p = warp(root.xyz + (p - root.xyz) * plantProgress(root.xyz, seed));
  return Mushroom(clip(p), p, uv, vec4f(kind, r, seed, f32(bits)), normal);
}

// Rotate about the gray axis so the underlying species markings survive.
fn capColor(rgb: vec3f, angle: f32, saturation: f32) -> vec3f {
  if (angle == 0. && saturation == 1.) {
    return rgb;
  }
  let gray = vec3f(dot(rgb, vec3f(1. / 3.)));
  let rotated = (rgb - gray) * cos(angle) + cross(vec3f(.57735), rgb) * sin(angle);
  return clamp(gray + rotated * saturation, vec3f(0.), vec3f(1.));
}

// Fade the thinnest bands away as they approach a pixel in width.
fn capBand(phase: f32, span: f32) -> f32 {
  return smoothstep(-.18, .72, cos(phase)) * (1. - smoothstep(1.5, 6.28, span));
}

// Perturb the interpolated normal in the surface's own tangent plane. Use
// the world gradients so the relief follows tilted caps and bent stems.
fn mushroomBump(n: vec3f, dx: vec3f, dy: vec3f, slope: vec2f) -> vec3f {
  let u = cross(dy, n);
  let v = cross(n, dx);
  let determinant = dot(dx, u);
  let gradient = (slope.x * u + slope.y * v) * sign(determinant) / max(1.e-12, abs(determinant));
  return normalize(n - gradient * min(1., 1.8 * inverseSqrt(max(1.e-8, dot(gradient, gradient)))));
}

@fragment
fn floraFS(v: Mushroom) -> ZonePixel {
  let view = normalize(g.eye.xyz - v.p);
  let dx = dpdx(v.p);
  let dy = dpdy(v.p);
  let pixel = fwidth(v.uv);
  let t = v.uv.y;
  let a = 2. * PI * v.uv.x;
  let kind = v.info.x;
  let r = v.info.y;
  let seed = v.info.z;
  let bits = u32(v.info.w);
  let localGlow = select(1., f32(bits >> 20u) / 8., bits > 1u);
  let hue = g.alien.z + .64 * (r - .5) + t * .84;
  let pulse = .79 + .21 * sin(1.84 * paceCome(g.mycelium.z, PACE_GLOW) + seed);
  var shine = pigment(hue + .37);
  var mark = .15 + smoothstep(.79, .91, t) * 1.4;
  var cap = smoothstep(.51, .66, t);
  var albedo = mix(vec3f(.19, .14, .124), pigment(hue) * .48, cap);
  var normal = cross(dx, dy);
  var relief = 0.;
  var rough = .42;
  var occlusion = 1.;
  if (kind == 2.) {
    // In a kaleidoscope or gravity warp the geometric plane has itself
    // moved. Outside that effect the continuous profile gives softer light.
    if (g.pattern.x <= 0. || g.cycle.w == 0.) {
      normal = v.surfaceNormal;
    }
    let localKind = (bits >> 12u) & 15u;
    let k = select(species(r), patchSpecies(r, localKind - 1u), localKind != 0u);
    let face = smoothstep(.535, .56, t);
    let u = sat((t - .55) / .45);
    let circle = vec2f(cos(a), sin(a));
    // Circular samples meet at the seam and contract to a point at the crown.
    let disk = circle * (1. - u);
    let height = min(t, .55);
    let grain = noise(disk * 26. + vec2f(seed, 116. * height));
    let fleck = noise(disk * 12. + vec2f(seed, 7. * t));
    let pores = noise(disk * 54. + vec2f(251. * height, seed));
    let blemish = noise(disk * 5. + vec2f(19. * height, seed));
    let fiber = noise(circle * 19. + vec2f(6. * t, seed + 1.6 * t));
    let dots = sat(smoothstep(.675, .821, fleck) * g.mycelium.x);
    let age = .5 + .5 * sin(seed * 3.7);
    let phase = gillPhase(v.uv, seed);
    let fine = 1. - smoothstep(.20, .75, pixel.x * g.caps.w);
    let ridge = pow(.5 + .5 * cos(phase), 3.);
    let split = smoothstep(.432 + .042 * fleck, .515, t) * pow(.5 - .5 * cos(phase), 5.) * .84;
    let gill = mix(.36, ridge + split, fine);
    let folds = smoothstep(.383, .44, t) * (1. - face);
    cap = smoothstep(.394, .44, t);
    var stem = vec3f(.54, .454, .35);
    var paint = pigment(hue) * .43;
    var under = vec3f(.48, .36, .25);
    var rib = .0045;
    var finish = .45;
    var tooth = 0.;
    mark = .084 + .68 * gill * folds + .69 * dots + exp(-abs(t - .55) * 93.);
    switch k {
      case 1u: {
        let collar = smoothstep(.253, .31, t) * (1. - smoothstep(.32, .34, t));
        stem = mix(vec3f(.63, .546, .422), vec3f(.076, .044, .041), collar);
        // A pale edge catches the light above the purple-brown spore print.
        let crest = smoothstep(.60, .98, gill);
        under = mix(vec3f(.046, .023, .045), vec3f(.126, .080, .139), gill);
        under = (under + vec3f(.13, .116, .125) * crest) * (.73 + .42 * fiber);
        occlusion = 1. - (.54 - .39 * crest) * folds;
        let amber = smoothstep(-.06, .88, u + .18 * (fleck - .5) + .09 * (grain - .5));
        paint = mix(vec3f(.734, .654, .52), vec3f(.373, .096, .008), amber);
        paint *= (1.01 - .4 * age) * (.86 + .23 * blemish);
        let margin = 1. - smoothstep(.04, .27, u);
        paint += .17 * pow(pores, 6.);
        paint *= 1. + margin * (.31 * (fiber - .5) + .075 * (gill - .5));
        tooth = .00047 * (grain - .5) + margin * .00026 * (fiber - .5);
        finish = .40 + .13 * blemish;
      }
      case 2u: {
        stem = mix(vec3f(.245, .105, .028), vec3f(.61, .449, .24), smoothstep(.02, .39, t));
        under = vec3f(.073, .036, .023);
        let dry = smoothstep(.06, 1., u + .35 * age + .13 * (grain - .5) + .12 * (blemish - .5));
        paint = mix(vec3f(.029, .009, .003), mix(vec3f(.268, .075, .012), vec3f(.597, .445, .276), age), dry);
        let grooves = (1. - smoothstep(.05, .58, u)) * fine;
        paint *= .82 + .32 * (gill - .45) * grooves + .19 * (blemish - .5) + .15 * fiber;
        let margin = 1. - smoothstep(.035, .23, u + .055 * (grain - .5));
        paint = mix(paint, vec3f(.043, .019, .009), .69 * margin);
        paint = mix(paint, vec3f(.535, .258, .058), (.57 - .40 * age) * smoothstep(.7, .98, u));
        tooth = .00058 * grooves * gill;
        rib = .003;
        finish = .356 + .116 * age;
      }
      case 3u: {
        // Broken veil fragments are round flecks of chalk sitting on the cap.
        let flakePoint = disk * 10.5 + seed + .54 * vec2f(blemish, fleck);
        let key = dot(floor(flakePoint), vec2f(17., 39.));
        let size = (.397 * hash(key) - .043) * min(1.34, g.mycelium.x);
        let center = .5 + .49 * (vec2f(hash(key + 1.2), hash(key + 3.8)) - .5);
        let distance = length(fract(flakePoint) - center) + .234 * (grain - .5) + .085 * (pores - .5);
        let scale = (1. - smoothstep(size - .074, size + .077, distance)) * min(1., g.mycelium.x * 2.);
        mark += .32 * scale;
        paint = mix(vec3f(.51, .012, .002) * (.85 + .28 * blemish - .29 * u), vec3f(.88, .766, .54), scale);
        tooth = .003 * scale;
        stem = vec3f(.65, .591, .49);
        under = vec3f(.435, .337, .227);
        finish = .37 + .22 * scale;
      }
      case 4u: {
        stem = vec3f(.628, .264, .026);
        under = vec3f(.86, .385, .041);
        paint = vec3f(.905, .373, .008) * (1. - .39 * u * u);
        rib = .008;
      }
      case 5u: {
        let veil = smoothstep(.01, .52, u + .065 * (grain - .5) + .061 * gill);
        paint = mix(vec3f(.017, .011, .025), vec3f(.653, .613, .631), veil);
        under = vec3f(.031, .019, .035);
        tooth = .002 * smoothstep(.53, .79, grain) * veil;
      }
      case 6u: {
        stem = vec3f(.269, .135, .296);
        under = vec3f(.222, .057, .273);
        paint = vec3f(.307, .077, .381) * (.86 + .25 * age);
      }
      case 8u: {
        let visible = 1. - smoothstep(.014, .055, pixel.x);
        var wall = .38;
        if (t > .4 && visible > 0.) {
          wall = mix(.38, 1. - smoothstep(.006, .454, morelWall(v.uv, seed)), visible);
        }
        cap = smoothstep(.40, .478, t);
        stem = vec3f(.61, .539, .39);
        let floorColor = mix(vec3f(.044, .019, .009), vec3f(.154, .081, .033), age * age);
        let crest = mix(vec3f(.467, .323, .204), vec3f(.79, .621, .390), age);
        paint = mix(floorColor, crest, wall) * (.55 + .55 * blemish + .22 * pores + .19 * grain);
        rib = 0.;
        mark = .046 + .94 * wall + .18 * dots;
        occlusion = .46 + .54 * wall;
        tooth = (.014 * wall + .0023 * (grain - .5)) * cap;
        finish = .63;
      }
      default: {
        under = .65 * paint;
      }
    }
    // Alternate full and short gills. Light falls off under the cap and
    // directly below the veil. Pale, longitudinal fibres run up the stalk.
    let soil = 1. - smoothstep(.014, .18, t + .034 * (grain - .5));
    let striae = .85 + .24 * (fiber - .5) + .12 * (grain - .5) + .14 * (pores - .5);
    stem *= 1. - soil * (.39 + .51 * pow(pores, 2.));
    if (k != 8u) {
      paint = mix(under * (.66 + .83 * gill), paint, face);
      tooth *= face;
    }
    let dye = g.shroomDye;
    let pattern = g.shroomPattern;
    let flow = g.shroomFlow;
    let shift = dye.x + dye.z * sin(seed) + paceCome(flow.z, PACE_CYCLE);
    paint = capColor(paint, shift, dye.y);
    shine = capColor(shine, shift, dye.y);
    let stalk = mix(stem, paint, dye.w) * striae;
    if (pattern.x > 0. || pattern.y > 0.) {
      let count = round(pattern.z);
      let climb = (t - .4) / .6;
      let drift = paceCome(flow.y, PACE_DRIFT);
      let rings = capBand(PI * count * climb - drift * 4., PI * count * pixel.y / .6);
      let stripes =
        capBand(
          count * (2. * PI * v.uv.x + flow.x * climb - drift),
          count * (2. * PI * pixel.x + abs(flow.x) * pixel.y / .6),
        );
      let ink = max(pattern.x * rings, pattern.y * stripes);
      let accent = pigment(pattern.w);
      paint = mix(paint, accent, ink);
      shine = mix(shine, accent, ink);
      mark += .74 * ink;
    }
    if (flow.w != 0.) {
      let band = cos((t - .4) * 12. - paceCome(sign(flow.w), PACE_BAND) * 1.7);
      mark += abs(flow.w) * smoothstep(-.3, .95, band);
    }
    let cover = 1. - .68 * smoothstep(.224, .41, t) * (1. - cap);
    occlusion = mix(cover, occlusion, cap);
    rough = mix(.68, finish, face);
    albedo = mix(stalk, paint, cap) * (.805 + .195 * grain + .083 * fleck + .077 * pores);
    relief =
      (.52 + .84 * r)
        * g.alien.y
        * (tooth + rib * (1. + .25 * g.geometry.y) * folds * gill + .00025 * (fiber - .5) * (1. - cap));
  }
  var n = normalize(normal + vec3f(1.e-10));
  n *= select(-1., 1., dot(n, view) > 0.);
  let slope = vec2f(dpdx(relief), dpdy(relief));
  if (kind == 2.) {
    n = mushroomBump(n, dx, dy, slope);
  }
  let glow = localGlow * g.alien.w * shine * pow(max(.001, mark), g.living.x) * cap * pulse;
  let light = shadow(v.p + n * .02);
  let sky = skyTint() * select(.24 + .16 * n.y, .238 + .12 * n.y, kind == 2.);
  let sun = lightColor() * light;
  let spec = select(vec2f(.37, .036), vec2f(rough, .029), kind == 2.);
  let lit =
    occlusion * (albedo * (sky + sun * (.34 * sat(dot(g.sun.xyz, n)) + leafGlint(n, view))) + sun * ggx(
      n,
      view,
      spec.x,
      spec.y,
    ));
  return
    gradeSample(
      vec4f(
        atmospheric(
          v.p,
          gradeTarget(lit + glow, g.plantGrade)
            + rig(v.p, n, view, albedo, rough)
            + fireLight(v.p, n, view, albedo, rough),
        ),
        34. + kind,
      ),
      Z_PLANTS,
      v.p.y,
      gradeRain(v.p.y),
      0.,
      v.pos.xy,
    );
}

@vertex
fn sporeVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Particle {
  let k = f32(i) * 13.39;
  let t = fract(g.eye.w * (.12 + .14 * hash(k)) + hash(k + .37));
  let p =
    g.roots[16u + i % 16u].xyz + vec3f(
      sin(k + 4. * t) * .52 + t * g.physics.y,
      .42 + 2.3 * t,
      cos(k + 5. * t) * .72,
    );
  return billboard(id, warp(p), vec2f(.014 + .017 * hash(k + 3.)), 0., sin(PI * t), k);
}

@fragment
fn sporeFS(p: Particle) -> ZonePixel {
  return
    gradeSample(
      vec4f(pigment(g.alien.z + sin(p.attrs.z)) * g.alien.w * 3.4, p.attrs.y * exp(-dot(p.uv, p.uv) * 4.)),
      Z_PLANTS,
      p.world.y,
      0.,
      0.,
      p.pos.xy,
    );
}

// Two swept membranes meet a spindle body. Each trailing lobe scallops
// between finger bones and lags the shoulder through a wingbeat.
@vertex
fn batVS(@builtin(vertex_index) id: u32, @builtin(instance_index) bird: u32) -> Flora {
  let seed = 17.31 * f32(bird) + .4;
  let clock = g.eye.w * g.nocturne.x;
  let t = seed + clock * (.48 + .54 * hash(seed));
  let c =
    vec3f(-.4 + sin(t) * 5.8, 2.1 + hash(seed + 2.) * 3.2 + .51 * sin(t * 3. + seed), 3.2 + cos(t) * 3.4);
  let forward = normalize(vec3f(5.8 * cos(t), 1.5 * cos(t * 3. + seed), -3.4 * sin(t)));
  let transverse = normalize(cross(forward, vec3f(0., 1., 0.)));
  let up = cross(transverse, forward);
  let batPart = id / 144u;
  let uv = (vec2f(f32(id / 6u % 12u), f32((id % 144u) / 72u)) + corner(id)) / vec2f(12., 2.);
  var offset = vec3f(0.);
  if (batPart < 2u) {
    let x = uv.x;
    let sign = select(-1., 1., batPart == 1u);
    let flap = sin(clock * (24. + hash(seed) * 11.) + seed - 1.37 * x);
    let span = x * (.87 + .13 * flap);
    let edge = .12 + .28 * sin(x * 3.5) - .27 * x * x;
    let chord = (.51 + .13 * sin(x * PI) - .21 * abs(sin(x * 4. * PI))) * sqrt(1. - x);
    offset =
      sign * transverse * span
        + up * (.63 * flap * x + .17 * sin(PI * x) - .06 * uv.y)
        + forward * (edge - uv.y * chord);
  } else {
    let angle = uv.x * 2. * PI;
    offset =
      forward * (uv.y - .5) * .68 + (.025 + .102 * sin(PI * uv.y)) * (up * sin(angle) + transverse * cos(
        angle,
      ));
  }
  let pos = warp(c + offset * g.nocturne.y * (.24 + .18 * hash(seed + 5.)));
  return Flora(clip(pos), pos, uv, vec3f(f32(batPart), seed, 0.));
}

@fragment
fn batFS(v: Flora) -> ZonePixel {
  let n = normalize(cross(dpdx(v.p), dpdy(v.p)) + vec3f(.0000001));
  let view = normalize(g.eye.xyz - v.p);
  let skin = vec3f(.036, .013, .019) * (.43 + .45 * abs(sin(PI * 4. * v.uv.x)));
  let edge = pow(1. - abs(dot(n, view)), 3.);
  let c =
    skin * (.31 + abs(dot(n, g.sun.xyz)) * lightColor() * .27)
      + rig(v.p, n, view, skin, .52)
      + fireLight(v.p, n, view, skin, .5);
  return
    gradeSample(
      vec4f(atmospheric(v.p, c + edge * vec3f(.19, .073, .026)), 42.),
      Z_PROPS,
      v.p.y,
      0.,
      0.,
      v.pos.xy,
    );
}
