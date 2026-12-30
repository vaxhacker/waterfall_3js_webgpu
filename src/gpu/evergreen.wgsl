// Eight trunk rings, then an elbow and twelve sprays per bough. Close up, fold each
// spray along its midrib. Keep the outline and the seed at both distances.
struct Pine {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) uv: vec2f,
  @location(2) light: f32,
  @location(3) n: vec3f,
  @location(4) @interpolate(flat) colorSeed: vec2f, // tree tint and spray seed (-1 trunk, -2 limb)
}

// -1 to +1 across the base, 0 to 1 out to the tip. At the higher
// detail level the two triangles share both the midpoint and the tip.
fn pineUV(id: u32, detail: u32) -> vec2f {
  if (id % 3u == 2u) {
    return vec2f(0., 1.);
  }
  let column = id % 3u + (id / 3u) % detail;
  return vec2f(2. * f32(column) / f32(detail) - 1., 0.);
}

fn pinePoint(vertex: u32, idx: u32) -> Pine {
  let id = vertex % 16384u;
  let detail = 1u + vertex / 16384u;
  let reserved = min(16u, u32(g.needles.w));
  let site = reserved + (idx + u32(g.needles.z)) % max(1u, 16u - reserved);
  let root = g.roots[min(15u, site)].xyz;
  let seed = 47.06 * f32(site) + 54.9;
  let variation = g.needles.y;
  let h = g.fir.x * (1. + .58 * (hash(seed) - .5) * variation);
  let tint = sat(g.cone.y + .32 * variation * (hash(seed + 4.) - .5));
  let time = g.eye.w;
  let wind = g.cone.x * g.forest.w;
  var local = vec3f(0.);
  var level = 0.;
  var uv = vec2f(0.);
  var light = 1.;
  var own = -1.;
  var n = vec3f(0.);
  if (id < 384u) {
    let cell = id / 6u;
    uv = (vec2f(f32(cell % 8u), f32(cell / 8u)) + corner(id)) / 8.;
    level = uv.y;
    let a = uv.x * 2. * PI;
    let radius =
      h
        * (.013 * (1. - .95 * level) + .009 * exp(-22. * level))
        * (1. + .16 * cos(5. * a + seed) * exp(-6. * level));
    n = vec3f(cos(a), 0., sin(a));
    local = n * radius + vec3f(0., level * h, 0.);
  } else {
    let triangle = (id - 384u) / 3u;
    let spray = triangle / detail;
    let branch = f32(spray / 16u);
    let count = g.cone.z;
    if (branch >= count) {
      return Pine(vec4f(2., 2., 2., 1.), root, uv, light, n, vec2f(tint, own));
    }
    // Shoots of one year's growth start close together. A fresh turn of the
    // whorl puts most of them over the previous year's gaps.
    let k = seed + branch * 5.387;
    let r = hash(k);
    let whorl = floor(branch * .2);
    let within = branch - whorl * 5.;
    let row = hash(seed + whorl * 13.);
    let offset = (within - 2.) * (.42 + .54 * row) + 2.47 * (hash(k + 1.) - .5);
    let band = whorl * 5. + 2.36 + offset + (row - .5) * 1.4;
    let rung = branch + .64 * hash(k + 5.);
    let crown = sat(mix(rung, band, smoothstep(13., 42., count) * .58) / count);
    level = mix(g.cone.w, .998, crown);
    let a = seed + whorl * 2.399963 + within * 1.256637 + 1.3 * row + .69 * (hash(k + 2.) - .5);
    let axis = vec3f(cos(a), 0., sin(a));
    let side = vec3f(-axis.z, 0., axis.x);
    let up = vec3f(0., 1., 0.);
    let age = hash(seed + 2.) - .5;
    let full = .74 + .26 * smoothstep(0., .21, crown);
    let limb = 1. + (.34 + .45 * variation) * (r - .5) + variation * (.42 * age + .52 * (row - .5));
    let reach = h * g.fir.y * (.009 + .259 * pow(1. - level, .76) * full * limb);
    let slope = .044 + .81 * crown * crown + .38 * (hash(k + 3.) - .5);
    let drop = g.fir.z * (.22 + .35 * hash(k + 4.)) * (1. - .84 * crown);
    let flutter = wind * .035 * sin(2.7 * time + 2.7 * a);
    let turn = side * .28 * (hash(k + 7.) - .5);
    let joint = (axis + up * (slope - drop)) * .49 + turn * .16;
    let end = axis + up * (slope - .48 * drop + flutter) + turn;
    let j = spray % 16u;
    if (j < 4u) {
      // Two tapered sections meet at the elbow. Split across the grain
      // up close. The round normal turns over the full width of the limb.
      let panel = (id - 384u) / 6u;
      let c = corner(id);
      let across = 2. * (f32(panel % detail) + c.x) / f32(detail) - 1.;
      let which = j / 2u;
      let along = (f32(which) + c.y) * .5;
      let stem = mix(select(vec3f(0.), joint, which == 1u), select(joint, end, which == 1u), c.y);
      let facing = g.eye.xyz - (root + up * level * h);
      let crossSection = normalize(cross(axis, facing) + .0001 * up);
      let radius = h * (.00056 + .0039 * (1. - crown)) * (1. - .91 * along);
      local = up * level * h + reach * stem + crossSection * across * radius;
      n = normalize(crossSection * across + cross(crossSection, axis) * .48);
      uv = vec2f(across * .066, along);
      own = -2.;
      light = .47 + along * .38;
    } else {
      // Pairs of side shoots fan out from the limb. A crossed pair at
      // its end continues the leader, even viewed straight down its axis.
      own = hash(k + 17.37 * f32(j + 1u));
      uv = pineUV(id, detail);
      let hand = select(-1., 1., j % 2u == 1u);
      let pair = f32((j - 4u) / 2u);
      let bare = (.038 + .26 * hash(k + 8.) + .025 * variation) * (1. - crown);
      let along = select(mix(bare, .81, pair * .22) + .096 * (own - .5), .72, j >= 14u);
      let stem = mix(vec3f(0.), joint, min(1., along * 2.)) + (end - joint) * max(0., 2. * along - 1.);
      let angle = hand * (.62 + .73 * fract(own * 13.) - .20 * along);
      let sideShoot = cos(angle) * axis + sin(angle) * side;
      let lift = select(0., select(-.45, .41, j == 9u), j == 8u || j == 9u);
      let rise = .008 + .35 * crown + .94 * (own - .5) - drop * .85 + .26 * along + lift;
      let rake = 1.45 * (fract(own * 17.) - .5);
      var shoot = (sideShoot + up * rise) * (.53 - .2 * along) * (.78 + .54 * fract(own * 7.));
      var fan = (side * cos(angle) - axis * sin(angle) + up * rake) * (.35 - .092 * along);
      if (j >= 14u) {
        shoot = end - stem + axis * (.20 + .06 * own) + up * (.064 + .16 * crown);
        fan = (side * hand + up * .81) * .185;
      }
      let face = normalize(cross(fan, shoot));
      let normal = select(-face, face, face.y >= 0.);
      let fold = (1. - abs(uv.x) - uv.y) * (.025 + .02 * own);
      local = up * level * h + reach * (stem + shoot * uv.y + fan * uv.x + normal * fold);
      n = normalize(.69 * normal + axis * .34 + up * .33 + .65 * normalize(fan) * uv.x);
      light = .14 + .28 * crown + .60 * along + .47 * uv.y + .46 * (own - .5);
    }
  }
  let sway = wind * level * level * h * .027;
  let lean = h * variation * level * ((.5 - hash(seed + 8.)) * .13 + .007 * sin(level * 8. + seed));
  local.x += lean + sway * (sin(1.51 * time + root.z) + .42 * sin(time * .78 + seed));
  local.z += sway * .54 * cos(time + root.x);
  local += fanVelocity(root + local) * g.cone.x * level * level * .028;
  let p = warp(root + local * plantProgress(root, seed));
  return Pine(clip(p), p, uv, light, n, vec2f(tint, own));
}

@vertex
fn pineVS(@builtin(vertex_index) vertex: u32, @builtin(instance_index) idx: u32) -> Pine {
  return pinePoint(vertex, idx);
}

// The Plants tint is for the needles. Bark and snow still receive the
// scene lighting and the final zone grade.
fn pineTint(lit: vec3f, seed: f32, snow: f32) -> vec3f {
  if (seed < 0. || snow >= 1.) {
    return lit;
  }
  return mix(gradeTarget(lit, g.plantGrade), lit, snow);
}

@fragment
fn pineFS(v: Pine) -> ZonePixel {
  let view = normalize(g.eye.xyz - v.p);
  let n = normalize(v.n);
  let t = v.uv.y;
  let edge = abs(v.uv.x);
  let own = v.colorSeed.y;
  let pixel = fwidth(v.uv) * g.sampling.x;
  var base: vec3f;
  var dust = 0.;
  if (own < 0.) {
    let grain = v.uv * vec2f(44., 19.);
    let flake = noise(grain * vec2f(2.7, 3.4));
    let bark = .6 * noise(grain + flake * .62) + .4 * flake;
    base = mix(vec3f(.032, .016, .01), vec3f(.16, .102, .057), bark);
    // On the trunk, stagger the scales between furrows. Break the seams
    // with a second, much finer grain and fade them out at a distance.
    let near = 1. - smoothstep(.012, .035, pixel.x);
    if (own > -1.5 && near > 0.) {
      let chip = noise(v.uv * vec2f(190., 510.));
      let split = noise(v.uv * vec2f(74., 103.) + chip * .4);
      let ring = 23. * v.uv.x + .56 * bark + .41 * split + .12 * chip;
      let scale = v.uv.y * 46. + hash(floor(ring)) * 5. + .63 * split + .19 * chip;
      let seam = min(2. * min(fract(ring), 1. - fract(ring)), 3. * min(fract(scale), 1. - fract(scale)));
      let plate = hash(floor(ring) + 37. * floor(scale));
      let relief = smoothstep(.015, .25, seam);
      let wood = mix(vec3f(.038, .015, .009), vec3f(.195, .106, .065), .55 * plate + .45 * chip);
      base = mix(base, wood * (.23 + .77 * relief) * (.58 + .8 * split), near);
    }
    base *= select(1. - .61 * smoothstep(g.cone.w - .08, g.cone.w + .18, t), v.light, own < -1.);
  } else {
    // The rachis carries asymmetric fans of side twigs. Individual needles
    // break the edges when there is room for them on screen.
    let signSide = select(0., .49, v.uv.x < 0.);
    let row = (t - (.22 + .21 * own) * edge) * (5. + 1.9 * own) + 8. * own + signSide;
    let twig = hash(floor(row) + 47. * own);
    let gap = 2. * abs(fract(row) - .5);
    let fine = 1. - smoothstep(.025, .18, pixel.y + .35 * pixel.x);
    let speck = noise(v.uv * vec2f(27., 39.) + 83. * own);
    let fleck = noise(v.uv * vec2f(8., 12.) + own * 58.);
    let width = (1. - t) * smoothstep(-.07, .18, t) * (.54 + .46 * twig + .57 * (fleck - .5));
    let across = edge / max(.025, width);
    let tooth = gap - .40 * (speck - .5) - .25 * (fleck - .5);
    let profile = min(1. - across, 1.02 - .56 * across - tooth);
    let detail = g.needles.x * (.51 + .87 * fine);
    // At arm's length the side twigs divide again into angled needles.
    let close = 1. - smoothstep(.005, .028, pixel.y + .3 * pixel.x);
    let spines = fract((t - .62 * edge) * (44. + 8. * twig) + 3. * own + .65 * speck);
    let cut = close * g.needles.x * smoothstep(.06, .64, across) * smoothstep(.37, .82, spines);
    if (edge > .023 && mix(.77 - across, profile, min(1., detail)) < .34 * cut) {
      discard;
    }
    let tip = sat(.75 * t + .45 * across);
    let light = v.light * (.91 + .70 * (fleck - .5) + fine * (.92 * (speck - gap) + .67 * (twig - .5)));
    let color = mix(vec3f(.073, .118, .032), vec3f(.009, .091, .079), v.colorSeed.x);
    base = color * light * (1. - .42 * cut) * mix(vec3f(.31, .47, .68), vec3f(2.16, 1.82, 1.33), tip);
    base += vec3f(.052, .067, .024) * smoothstep(.58, 1., tip) * twig * light;
    let snow = .46 * noise(v.uv * 3.5 + 37. * own) + .12 * fleck + .25 * n.y + .23 * own - .29 * t;
    dust = smoothstep(.91, 1.14, snow + g.fir.w * (1.08 - .37 * g.fir.w)) * min(1., 4. * g.fir.w);
    base = mix(base, vec3f(.83, .89, .97) * (.30 + .51 * light), dust);
  }
  let soft = select(0., (1. - dust) * .26, own >= 0.);
  let l = shadow(v.p + n * .019);
  let light =
    skyTint() * (.34 + .17 * n.y) + lightColor()
      * l
      * (.61 * sat(dot(n, g.sun.xyz)) + soft * sat(dot(-n, g.sun.xyz)));
  let lit =
    pineTint(base * light, own, dust) + rig(v.p, n, view, base, .74) + fireLight(v.p, n, view, base, .62);
  return gradeSample(vec4f(atmospheric(v.p, lit), 95.), Z_PLANTS, v.p.y, gradeRain(v.p.y), 0., v.pos.xy);
}
