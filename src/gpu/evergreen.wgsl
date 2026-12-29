// Eight trunk rings, then sixteen sprays per bough. Close up, fold each
// spray along its midrib. Keep the outline and the seed at both distances.
struct Pine {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) uv: vec2f,
  @location(2) light: f32,
  @location(3) n: vec3f,
  @location(4) @interpolate(flat) colorSeed: vec2f, // tree tint and spray seed (-1 for bark)
}

fn pineSpine(t: f32, slope: f32, drop: f32) -> f32 {
  let tip = max(0., t - .62);
  return t * (slope - drop * t) + (1. + 1.5 * drop) * tip * tip;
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
    let radius = h * (.013 * (1. - .95 * level) + .01 * exp(-16. * level));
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
    // Stagger the spiral. Older, lower limbs droop while new ones reach up.
    let k = seed + branch * 5.387;
    let r = hash(k);
    let crown = sat((branch + .76 * hash(k + 1.)) / count);
    level = mix(g.cone.w, .995, crown);
    let a = seed + branch * 2.399963 + .95 * (hash(k + 2.) - .5);
    let axis = vec3f(cos(a), 0., sin(a));
    let side = vec3f(-axis.z, 0., axis.x);
    let up = vec3f(0., 1., 0.);
    let full = .81 + .19 * smoothstep(0., .17, crown);
    let lengthScale = 1. + (.33 + .46 * variation) * (r - .5);
    let reach = h * g.fir.y * (.013 + .272 * pow(1. - level, .69) * full * lengthScale);
    let slope = .04 + .48 * crown * crown + .32 * (hash(k + 3.) - .5);
    let drop = g.fir.z * (.22 + .27 * hash(k + 4.)) * (1. - .76 * crown);
    let flutter = wind * .035 * sin(2.7 * time + 2.7 * a);
    // Five pairs to either side, two rising and hanging, then two
    // crossed pairs enclosing the base and the terminal bud.
    let j = spray % 16u;
    own = hash(k + 17.37 * f32(j + 1u));
    uv = pineUV(id, detail);
    let u = uv.x;
    let v = uv.y;
    let hand = select(-1., 1., j % 2u == 1u);
    var along: f32;
    var s: f32;
    var bud: vec3f;
    var direction = side * (own - .5) + up * hand * (.54 + .32 * fract(own * 9.));
    if (j < 12u) {
      let pair = .08 + .157 * f32(j / 2u);
      along = select(pair, .32 + .18 * (f32(j) - 10.), j >= 10u) + .083 * (own - .5);
      let angle = .72 + .76 * fract(own * 13.);
      if (j < 10u) {
        direction = side * hand * sin(angle) + up * (.92 * own - .5 + .27 * crown);
      }
      let spread = (.58 - .32 * along) * (.76 + .54 * fract(own * 17.));
      let width = (.29 - .12 * along) * (.86 + .34 * fract(own * 7.));
      s = select(max(0., along + u * width), along + cos(angle) * spread, v > 0.);
      bud = direction * (spread * v) + side * (.046 * u);
    } else {
      // The inner pair straddles the trunk even on very sparse trees.
      along = select(0., .74, j >= 14u);
      s = mix(along, select(.66, 1.06, j >= 14u), v);
      bud = (side * hand + up) * (.106 * u);
    }
    let ridge = (.018 + .022 * own) * (1. - abs(u) - v) * min(1., 6. * s);
    local = axis * s + up * (pineSpine(s, slope, drop) + flutter * s * s + ridge) + bud;
    local = up * (level * h) + reach * local;
    // A tuft catches light as a whole. Flat triangle normals would give
    // the two halves of the same twig very different brightness.
    n = normalize(.52 * axis + up * .81 + .56 * direction + side * u * .48);
    light = .20 + .27 * crown + .65 * along + .36 * v + .36 * (own - .5);
  }
  let sway = wind * level * level * h * .027;
  let lean = h * variation * level * (.5 - hash(seed + 8.)) * .064;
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
    let bark = .64 * noise(v.uv * vec2f(35., 19.)) + .36 * noise(v.uv * vec2f(87., 57.));
    base = mix(vec3f(.032, .016, .01), vec3f(.16, .102, .057), bark);
    base *= 1. - .74 * smoothstep(g.cone.w - .08, g.cone.w + .18, t);
  } else {
    // Subdivide the spray into uneven forward-pointing twigs. Close gaps
    // smaller than a pixel without smoothing away the whole silhouette.
    let row = (t - (.28 + .16 * own) * edge) * (6. + 2. * own) + 8. * own + select(0., .48, v.uv.x < 0.);
    let twig = hash(floor(row) + 47. * own);
    let gap = 2. * abs(fract(row) - .5);
    let fine = 1. - smoothstep(.17, .94, 6. * (pixel.y + .34 * pixel.x));
    let fleck = noise(v.uv * vec2f(16., 29.) + 83. * own);
    let size = (1. - t) * (.62 + .38 * twig);
    let close = .92 - .51 * edge / max(.05, size) - gap + .68 * (fleck - .5);
    let cut = min(size - edge, close);
    let detail = g.needles.x * (.19 + .98 * fine);
    if (edge > .045 && mix(.80 * (1. - t) - edge, cut, min(1., detail)) < 0.) {
      discard;
    }
    let light = v.light * (.94 + fine * (.73 * (fleck - gap) + .35 * (twig - .5)));
    let color = mix(vec3f(.062, .112, .022), vec3f(.013, .083, .071), v.colorSeed.x);
    base = color * light * mix(vec3f(.57, .66, .71), vec3f(1.86, 1.58, 1.23), t);
    let snow = .48 * noise(v.uv * 3.9 + 37. * own) + .13 * fleck + .24 * n.y + .22 * own - .32 * t;
    dust = smoothstep(.91, 1.14, snow + g.fir.w * (1.08 - .37 * g.fir.w)) * min(1., 4. * g.fir.w);
    base = mix(base, vec3f(.83, .89, .97) * (.23 + .5 * light), dust);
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
