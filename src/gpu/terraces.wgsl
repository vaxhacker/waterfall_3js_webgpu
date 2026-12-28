// The near shaft and the tilt hammer are stored in world coordinates,
// including in the CPU terrain mesh. Transform points and normals through
// the same wheel frame as the buckets, in all three camera passes.
fn forgeMotion(v: vec3f, code: f32, point: bool) -> vec3f {
  let hub = g.wheelHub;
  let yaw = g.isleTurn.x;
  let a = g.forgeGear.x;
  let axle = select(vec3f(0.), hub.xyz, point);
  let size = select(1., max(.001, hub.w), point);
  let q = (v - axle) / size;
  let xz = isleTurn(q.xz, -yaw);
  var xy = vec2f(xz.x, q.y);
  if (code == 6. + 17. / 256.) {
    xy = isleTurn(xy, -a);
  } else {
    let center = select(vec2f(0.), g.forgeFrame.xy, point);
    xy = center + isleTurn(xy - center, g.forgeGear.y);
  }
  let bearing = isleTurn(vec2f(xy.x, xz.y), yaw);
  return axle + size * vec3f(bearing.x, xy.y, bearing.y);
}

// Fractional IDs keep terrace finishes in the ordinary stone draw. Reuse
// its grain, wetness, normals and footprint in both camera passes.
fn terraceFinish(
  p: vec3f,
  face: vec3f,
  bump: vec3f,
  kind: vec2f,
  fine: f32,
  blotch: f32,
  wet: f32,
  footprint: f32,
) -> FoundrySurface {
  let id = i32(round((kind.x - 6.) * 256.));
  let wear = g.masonry.y;
  let grit = .45 * blotch + .55 * fine;
  let pits = wear * smoothstep(.61, .805, grit);
  let lime = mix(vec3f(.26, .194, .127), vec3f(.68, .607, .466), smoothstep(.18, .76, grit));
  var stone = lime;
  var n = normalize(mix(face, bump, .21 + .24 * pits));
  var metal = 0.;
  var rough = .78 - .4 * wet;
  var glow = vec3f(0.);
  if (id == 4 || id == 9) {
    // Stagger the bed joints. Vary header lengths one course at a
    // time so adjacent blocks share a single worn, bevelled seam.
    let flat = abs(face.y) > .74;
    let u = select(vec3f(1., 0., 0.), vec3f(0., 0., 1.), abs(face.x) > abs(face.z) && !flat);
    let v = select(vec3f(0., 1., 0.), vec3f(0., 0., 1.), flat);
    let size = g.masonry.x * select(1., 1.36, id == 9);
    let tile =
      vec2f(dot(u, p), dot(v, p)) / (size * vec2f(.82, .37)) + wear * (fine - .5) * vec2f(.069, .146);
    let row = floor(tile.y);
    let block = vec2f(tile.x * (.86 + .33 * hash(row + 74.)) + .5 * row + .17 * hash(row), tile.y);
    let tone = hash(dot(floor(block), vec2f(8.87, 71.3)));
    let edge = fract(block) - .5;
    let seam = (.5 - abs(edge)) * vec2f(.82, .37);
    let bond = min(seam.x, seam.y);
    let aa = clamp(.5 * footprint / size, .002, .065);
    let width = .006 + wear * (.014 * blotch + .024 * pits);
    let coverage = 1. - smoothstep(.034, .19, footprint / size);
    let joint = 1. - smoothstep(width - aa, width + aa, bond);
    let slope = select(v * sign(edge.y), u * sign(edge.x), seam.x < seam.y);
    let bevel = coverage * (1. - smoothstep(width, width + .018 + aa, bond)) * (1. - .77 * joint);
    n = normalize(n + bevel * (slope - face * dot(slope, face)) * .67);
    let mortar = select(.69, .82, id == 9);
    if (id == 9) {
      stone = mix(vec3f(.043, .046, .056), vec3f(.18, .145, .11), grit);
    }
    stone *= (.78 + .41 * tone) * (1. - mortar * joint * coverage - .27 * bevel);
  } else if (id == 5) {
    // A fine-grained monolith for faces and hands. Keep the broad
    // chisel planes visible even in cool, raking moonlight.
    let gritUV = vec2f(p.x + .3 * p.y + .81 * p.z, p.y - .18 * p.x + .56 * p.z);
    let crystal = noise(gritUV * 91. + blotch);
    let grain = 1. - smoothstep(.008, .036, footprint);
    stone = mix(vec3f(.486, .402, .289), lime, .59) * (1. + (crystal - .5) * grain * .38);
    rough = .655 - .34 * wet;
    n = normalize(mix(face, bump, .114 + .19 * pits));
  } else if (id == 6) {
    stone = vec3f(.806, .736, .566);
    rough = .31;
  } else if (id == 7) {
    let jitter = vec2f(noise(p.xz * 16. + g.eye.w * .91), noise(p.zx * 14. - g.eye.w * .73)) - .5;
    n = normalize(face + vec3f(jitter.x, 0., jitter.y) * .16);
    stone = vec3f(.024, .118, .125);
    rough = .102;
    metal = .36;
  } else if (id == 8 || id == 12 || id == 16) {
    let oxide = select(vec3f(.527, .052, .023), vec3f(.008, .24, .187), id == 12);
    let paint = select(oxide, vec3f(.71, .326, .033), id == 16);
    let loss = wear * smoothstep(.45, .765, .76 * fine + .39 * blotch);
    stone = mix(lime, paint, g.masonry.w * (1. - loss));
    rough -= .074;
  } else if (id == 10 || id == 11 || id == 17 || id == 18) {
    let rust = wear * smoothstep(.55, .74, grit);
    let grain = mix(vec3f(.055, .063, .077), vec3f(.138, .147, .161), grit);
    let temper = select(grain, grain * 1.82, id == 18 || id == 17);
    let iron = mix(temper, vec3f(.256, .075, .012), rust);
    stone = select(iron, mix(vec3f(.49, .218, .058), vec3f(.014, .106, .093), rust), id == 11);
    rough = .41 - .14 * wet + .22 * rust;
    n = normalize(mix(face, bump, .107 + .16 * rust));
    metal = .81 - .56 * rust;
  } else if (id == 13 || id == 19) {
    let grain = noise(vec2f(dot(p.xz, vec2f(.67, .49)), p.y * 24. + fine));
    stone = mix(vec3f(.052, .018, .007), vec3f(.276, .108, .037), grain);
  } else if (id == 14) {
    let embers = noise(vec2f(p.x * 4. + p.z * 3., p.y * 5. - g.eye.w * .61) + fine);
    let core = smoothstep(.18, .9, embers + .18 * blotch);
    glow = g.forgeHeat.x * mix(vec3f(2.6, .044, .001), vec3f(12.6, 2.09, .071), core * core);
    stone = vec3f(.096, .019, .004);
  } else if (id == 15) {
    // Kind.y falls from one at the grate to zero at the crown. The
    // updraft and the narrower tongues share a stable bed of coals.
    let f = (p - warp(g.forgeBase.xyz)) / g.forgeBase.w;
    let x = dot(f.xz, vec2f(g.forgeFrame.w, -g.forgeFrame.z));
    let flow = vec2f(x, f.y * .57 - g.eye.w * 1.14);
    let curl = fbm(flow * 3.1);
    let fire = fbm(flow * vec2f(8.5, 3.2) + curl * 3.97);
    let heat =
      smoothstep(.13, 1.02, kind.y + .63 * fire + .62 * curl + .18 * g.forgeHeat.y - .68 - .25 * x * x);
    glow = g.forgeHeat.x * heat * mix(vec3f(2.7, .047, .003), vec3f(24., 6.25, .29), heat * heat * heat);
    stone = vec3f(.054, .017, .008);
  } else if (id == 20) {
    stone = vec3f(.024, .025, .02);
  } else if (id == 21) {
    let d = distance(p, warp(g.forgeDie.xyz)) / max(.001, g.forgeDie.w);
    let skin = fbm(p.xy * 21. + vec2f(0., .26 * g.eye.w));
    let heat = smoothstep(.07, .85, 1.21 - 2.46 * d + .49 * (skin - .5));
    glow = g.forgeFeed.w * mix(vec3f(.72, .009, .001), vec3f(13., 2.17, .091), heat);
    stone = vec3f(.061, .026, .019);
  } else if (id == 22) {
    let lit = .23 + .73 * noise(p.xy * vec2f(4., 1.3) - vec2f(0., g.eye.w * .73));
    glow = g.forgeHeat.w * lit * vec3f(3.89, .521, .013);
    stone = vec3f(.013, .02, .026);
  } else if (id == 23) {
    let eddy = fbm(p.xz * 7. + g.eye.w * .77 + fine * 1.83);
    glow = g.forgeHeat.x * vec3f(14.2, 2.88, .117) * (.51 + 1.2 * eddy);
    stone = vec3f(.092, .032, .016);
  } else if (id == 25) {
    stone = mix(vec3f(.043, .042, .047), vec3f(.196, .177, .133), grit);
    rough = .59 - .32 * wet;
  } else if (id == 26) {
    // Raised rims polish first. In the tide band, green salts collect in pits.
    let gold = g.relic.w * step(.7, kind.y);
    let age = 1.42 * g.relic.z + .27 * wet * (1. - smoothstep(.06, 1.62, p.y)) - .21 * gold;
    let oxide = smoothstep(.78, 1.29, age + .61 * grit) * smoothstep(0., .18, g.relic.z);
    let brass = mix(vec3f(.45, .179, .049), vec3f(.95, .596, .161), gold);
    stone = mix(brass, vec3f(.023, .252, .183) * (.69 + .88 * grit), oxide);
    rough = .32 - .14 * gold + .31 * oxide - .056 * wet;
    n = normalize(mix(face, bump, .067 + .18 * oxide));
    metal = .88 - .61 * oxide;
  } else if (id == 27) {
    let amber = kind.y > .7;
    stone = select(vec3f(.008, .205, .223), vec3f(.64, .142, .013), amber);
    glow = select(g.relic.x * vec3f(.019, 2.13, 1.77), g.relic.y * vec3f(4.9, 1.13, .109), amber);
    let facet = abs(dot(face, normalize(g.eye.xyz - p)));
    glow *= (.69 + .44 * grit) * (.49 + .51 * facet);
    rough = .147;
    n = face;
  }
  let tide = wet * wear * (1. - smoothstep(.06, .8 + .69 * blotch, p.y));
  stone = mix(stone, stone * vec3f(.43, .68, .53), tide);
  var finish = stone * (1. - .38 * wet) * (1. - .44 * pits);
  if (g.style.x == 7.) {
    finish = floor(finish * 13. + .5) / 13.;
  }
  return FoundrySurface(finish, n, rough, metal, glow);
}
