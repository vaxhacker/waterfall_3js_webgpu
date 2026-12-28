// Eight tapered trunk segments and 84 independent branch ribbons per tree.
// The same rooted patch and growth function are used in the mirror pass.
@vertex
fn pineVS(@builtin(vertex_index) vertex: u32, @builtin(instance_index) idx: u32) -> Flora {
  let id = vertex % 16384u;
  let pieces = 8u * (1u + vertex / 16384u);
  let reserved = min(16u, u32(g.needles.w));
  let site = reserved + (idx + u32(g.needles.z)) % max(1u, 16u - reserved);
  let root = g.roots[min(15u, site)].xyz;
  let seed = 47.06 * f32(site) + 54.9;
  let h = g.fir.x * (1. + .58 * (hash(seed) - .5) * g.needles.y);
  let trunk = id < 384u;
  let cell = id / 6u;
  let offset = corner(id);
  let branch = f32((cell - 64u) / pieces);
  let k = seed + branch * 5.387;
  let r = hash(k);
  var uv = (vec2f(f32(cell % 8u), f32(cell / 8u)) + offset) / 8.;
  var local = vec3f(0.);
  var level = uv.y;
  var stain = vec3f(0., level, hash(seed));
  let time = g.eye.w;
  if (trunk) {
    let a = uv.x * 2. * PI;
    let radius = h * (.017 * (1. - .97 * level) + .012 * exp(-14. * level));
    local = vec3f(cos(a) * radius, level * h, sin(a) * radius);
  } else {
    if (branch >= g.cone.z) {
      return Flora(vec4f(2., 2., 2., 1.), root, uv, stain);
    }
    let u = (f32(cell % 2u) + offset.x) - 1.;
    let t = (f32((cell - 64u) % pieces / 2u) + offset.y) * 2. / f32(pieces);
    uv = vec2f(u, t);
    level = mix(g.cone.w, .986, (branch + .29 * r) / g.cone.z);
    let a = seed + branch * 2.399963 + .27 * (r - .5);
    let axis = vec3f(cos(a), 0., sin(a));
    let side = vec3f(-axis.z, 0., axis.x);
    let reach = h * g.fir.y * (.009 + .251 * pow(1. - level, .79)) * (1. + g.needles.y * (r - .5) * .59);
    let spread = reach * (.17 + .28 * sin(PI * t)) * (1. - .91 * t * t);
    let sag = g.fir.z * (.13 + .18 * r) * (t + .58 * sin(t * PI));
    local = axis * (t * reach) + side * (u * spread);
    local.y = level * h + reach * (.18 * t * t + .17 * level * t - sag) - abs(u) * spread * .58;
    local.y += g.cone.x * g.forest.w * reach * .032 * t * t * sin(2.7 * time + 2.7 * a);
    stain = vec3f(1., level, r);
  }
  let sway = g.cone.x * g.forest.w * level * level * h * .027;
  local.x += sway * (sin(1.51 * time + root.z) + .42 * sin(time * .78 + seed));
  local.z += sway * .54 * cos(time + root.x);
  local += fanVelocity(root + local) * g.cone.x * level * level * .028;
  let p = warp(root + local * plantProgress(root, seed));
  return Flora(clip(p), p, uv, stain);
}

@fragment
fn pineFS(v: Flora) -> ZonePixel {
  let normal = normalize(cross(dpdx(v.p), dpdy(v.p)) + vec3f(1e-10));
  let view = normalize(g.eye.xyz - v.p);
  let n = select(-normal, normal, dot(view, normal) > 0.);
  let t = v.uv.y;
  let edge = abs(v.uv.x);
  let tassel = (t + .11 * edge + .067 * v.info.z) * 19.;
  let needles = 1. - smoothstep(.16, .96, fwidth(tassel) * g.sampling.x);
  let pattern = noise(v.uv * vec2f(12., 31.) + v.info.z * 87.);
  let cut = sat(.62 * pattern + .38 * abs(sin(tassel * PI)));
  var base = vec3f(.081, .039, .016) * (.61 + .67 * noise(v.uv * vec2f(76., 23.)));
  var soft = 0.;
  if (v.info.x > .5) {
    if (edge > 1. - g.needles.x * (.17 + needles * (.73 - cut)) - .3 * t * t) {
      discard;
    }
    let snow = noise(v.p.xz * 3.4 + v.info.y * 22.) * .41 + .36 * pattern + .27 * (1. - edge);
    let dust = smoothstep(.86, 1.17, snow + .91 * g.fir.w) * min(1., g.fir.w * 4.);
    let light = .37 + .39 * v.info.y + .46 * t + .23 * pattern + .24 * v.info.z;
    base = mix(vec3f(.077, .134, .013), vec3f(.009, .076, .073), g.cone.y) * light;
    base *= .54 + .65 * cut + .27 * t;
    base = mix(base, vec3f(.87, .91, .96) * (.42 + .52 * cut), dust);
    soft = (1. - dust) * .26;
  }
  let l = shadow(v.p + n * .019);
  let light =
    skyTint() * (.34 + .17 * n.y) + lightColor()
      * l
      * (.61 * sat(dot(n, g.sun.xyz)) + soft * sat(dot(-n, g.sun.xyz)));
  let lit =
    gradeTarget(base * light, g.plantGrade)
      + rig(v.p, n, view, base, .74)
      + fireLight(v.p, n, view, base, .62);
  return gradeSample(vec4f(atmospheric(v.p, lit), 95.), Z_PLANTS, v.p.y, gradeRain(v.p.y), 0., v.pos.xy);
}
