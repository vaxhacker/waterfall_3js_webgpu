fn leafPigment(angle: f32) -> vec3f {
  let hue = .5 + .5 * cos(angle + vec3f(0., -2.0944, 2.0944));
  return hue * hue;
}

// Detailed hemp shares the original root, material and 32-byte stride.
// Flower offsets shrink around each branch tip before the wind bends it.
fn bractOffset(code: u32) -> vec3f {
  let packed = vec3u(code >> 14u, code >> 7u, code) & vec3u(127u);
  return (vec3f(packed) - vec3f(64., 35., 64.)) / vec3f(288., 240., 288.);
}

fn hempAxis(code: u32) -> vec2f {
  let turn = f32((code >> 10u) & 63u) * PI / 32.;
  return vec2f(cos(turn), sin(turn));
}

// Sample adjacent, offset slices of the grain atlas in object space so
// that the markings wrap around the flower even on an edge-on fold.
fn bractGrain(p: vec3f) -> f32 {
  let cell = floor(p);
  let f = fract(p);
  let q = f * f * (3. - 2. * f);
  let stride = vec2f(113., 67.);
  let uv = cell.xy + stride * cell.z + q.xy + .5;
  return mix(noise(uv), noise(uv + stride), q.z);
}

// Fine pale grains converge to a broad, rough sheen with distance.
fn flowerPigment(part: f32, fine: f32, blotch: f32, span: f32, photo: bool) -> vec4f {
  let ripe = smoothstep(.14, .93, g.hemp.y);
  let sage = vec3f(.087, .198, .042) * g.hempTone.rgb;
  if (part == 2.) {
    let gold = mix(vec3f(.64, .44, .19), vec3f(.56, .129, .017), ripe);
    let copper = mix(sage, gold, sat(g.hemp.w * .91));
    return vec4f(copper * (.85 + g.hemp.w * .61 * (fine - .32)), 0.);
  }
  let leaf = part == 3.;
  let pearl = 1. - smoothstep(.0007, .0038, span);
  let crystals = mix(.115, smoothstep(.59, .83, fine), pearl);
  let pale = g.hemp.z * (.25 + .75 * ripe) * select(1., .22, leaf);
  let resin = sat(pale * (.065 + .41 * crystals + .097 * smoothstep(.48, .91, blotch)));
  let purple = sat(g.hempTone.w * 1.47) * ripe * (1. - smoothstep(.26, .59, blotch));
  let pigment = mix(sage, vec3f(.128, .019, .132), purple);
  let base = select(pigment, sage * .76, leaf) * (.17 + 1.03 * blotch + .59 * fine);
  let color = mix(base, vec3f(.49, .58, .455), resin * select(.39, 1., photo));
  return vec4f(color, select(0., resin, photo));
}

fn shootNormal(uv: vec2f) -> vec3f {
  let xy = uv * 2. - 1.;
  let z = 1. - abs(xy.x) - abs(xy.y);
  return normalize(vec3f(xy - sign(xy) * max(0., -z), z));
}

// A pale midrib feeds the smaller oblique veins of a fan leaf. Rushes
// and bamboo have parallel veins. Remove each set of marks independently
// as the pixel footprint grows, retaining the lighter tip and edges.
fn bankPigment(uv: vec3f, kind: i32, px: vec2f, fine: f32, blotch: f32) -> vec3f {
  let t = uv.x;
  let w = abs(uv.y);
  let seed = uv.z;
  if (seed < 0.) {
    let joint = (1. - smoothstep(.0, .05 + px.x, min(t, 1. - t))) * (1. - smoothstep(.06, .26, px.x));
    let grain = (1. - smoothstep(.06, .28, px.y)) * (.39 * (fine - .5) + .25 * (blotch - .5));
    return mix(vec3f(.138, .207, .035), vec3f(.29, .26, .079), joint * .71) * (.98 + grain);
  }
  let young =
    sat(
      .4 + ((seed - .8) * 1.74 + .72 * (hash(round(seed * 32768.)) - .5)) * g.living.z + .29 * (blotch - .5),
    );
  let warmth = smoothstep(.21, 1., t);
  var base = mix(vec3f(.023, .142, .038), vec3f(.144, .272, .041), young);
  if (kind == 8) {
    base = mix(vec3f(.088, .193, .036), vec3f(.215, .314, .073), young);
    base = mix(base, vec3f(.45, .261, .076), g.grove.z);
  }
  if (kind == 9) {
    base = vec3f(.43, .33, .18);
  }
  if (kind == 11) {
    base *= vec3f(.64, .93, 1.29);
  }
  let resolved = 1. - smoothstep(.15, .93, px.y);
  let rib = (1. - smoothstep(.012, .087 + px.y * .48, w)) * (1. - .71 * t);
  let margin = smoothstep(.73, .98, w);
  let fan = kind == 10;
  let phase =
    select(4.7 * w + .08 * blotch, (t - .09 * w - .03 * w * w) * 10. + .12 * blotch + .17 * sign(uv.y), fan);
  let period = select(px.y * 4.7, px.x * 10. + 1.5 * px.y, fan);
  let side =
    (1. - smoothstep(.012, .072 + period * .24, abs(fract(phase) - .5))) * (1. - smoothstep(
      .13,
      .65,
      period,
    ));
  let detail = resolved * (.39 * (fine - .5) + .28 * (blotch - .5) + .12 * margin);
  let fibers = resolved * (.74 * rib + .25 * side + .17 * margin);
  return base * (.81 + .26 * warmth + detail) + fibers * (base * .58 + vec3f(.085, .078, .015));
}

// Each axis votes for the plane perpendicular to it. Squaring twice
// keeps the strongest plane sharp on a tilted face. Dividing by the
// sum also removes the length of an interpolated normal.
fn rockWeights(n: vec3f) -> vec3f {
  let a = n * n;
  return a * a / max(.0001, dot(a, a));
}

fn triplanar(p: vec3f, w: vec3f, layer: i32, lod: f32) -> vec3f {
  return
    material(p.zy, layer, lod).rgb * w.x
      + material(p.xz, layer, lod).rgb * w.y
      + material(p.xy, layer, lod).rgb * w.z;
}

// The otherwise unused metal channel of basalt stores Moss 001. Its
// natural scale stays fixed across the slide, loose rocks and PELT preview.
fn mossGrain(p: vec3f, w: vec3f, pixel: f32) -> f32 {
  // Until both checks pass, zero is neutral grain. The small startup
  // map has ordinary rock data in the channel we need.
  if ((u32(g.materials.x) & 4u) == 0u || textureDimensions(rockMaps).x <= 256u) {
    return 0.;
  }
  // At 2048 texels per repeat, 1.18 repeats per metre give 2417 texels
  // per metre. Subtract the scan mean so a distant mip adds little tint.
  let uv = p * vec3f(1.18, -1.18, 1.18);
  let lod = log2(max(1., 2417. * pixel));
  return triplanar(uv, w, 2, lod).b - .51;
}

fn photoLook() -> bool {
  return g.style.x == 3. || g.style.x == 4.;
}

fn carpetTint() -> vec3f {
  return leafPigment(g.carpet.z) * vec3f(.34, .17, .17) + vec3f(.018, .017, .021);
}

// Two scales of the same moss scan. The larger clumps cast shade between
// tufts. The small leaves break up their rims and catch light on the crown.
// Alpha is relief in metres for wetNormal, including the roll down to stone.
fn carpetPile(p: vec3f, w: vec3f, px: f32, broad: f32, fine: f32) -> vec4f {
  let leaf = mossGrain(p, w, px);
  // Scale the pixel footprint along with the coordinates. Otherwise the
  // coarse layer blurs out just as it should take over from the leaf layer.
  let tuft = mossGrain(p * .31 + .37, w, px * .31);
  let crown = smoothstep(-.22, .24, tuft + .39 * (fine - .5) + .43 * leaf);
  let tip = sat(.48 * crown + .4 * broad + 1.98 * leaf);
  let color = carpetTint() * mix(vec3f(.81, .63, 1.24), vec3f(1.31, 1., 1.6), tip);
  return vec4f(color * (.42 + tip * 1.25), (.004 + .013 * crown + .01 * leaf) * g.carpet.w);
}

// This is the first sheet of growth. Cover beyond one feeds the
// extra cushions in colonize, so it must not amplify this layer too.
fn carpetSite(p: vec3f, n: vec3f) -> f32 {
  return peltSite(p, n) * plantProgress(p, 7.38) * sat(bankMoss());
}

struct Colonies {
  base: vec3f,
  normal: vec3f,
  rough: f32,
  glow: vec3f,
}

// A shared limit for the film, cushions, crust and hanging strands. Keep the
// sample stone in MOSS independent of where it would sit in the real scene.
fn peltSite(p: vec3f, n: vec3f) -> f32 {
  let site = g.support.w;
  if (site == 0.) {
    return 1.;
  }
  let height = p.y - poolStage();
  let dry = smoothstep(.015, .12, height);
  if (site == 1.) {
    return dry * (1. - smoothstep(.4, 1.25, height));
  }
  if (site == 2.) {
    return dry * (1. - smoothstep(.7, 2.65, fallsAway(p, .55)));
  }
  if (site == 3.) {
    return dry * smoothstep(.42, .85, n.y);
  }
  return dry * (1. - smoothstep(.22, .67, abs(n.y)));
}

// `crust` is the lichen on this surface. Built things keep it where stone wears a new kind.
fn colonize(
  p: vec3f,
  n: vec3f,
  v: vec3f,
  wet: f32,
  footprint: f32,
  prop: bool,
  crust: f32,
  c: vec3f,
  rough: f32,
) -> Colonies {
  var layer = Colonies(c, n, rough, vec3f(0.));
  let extra = select(max(0., bankMoss() - 1.), bankMoss(), prop);
  let cover = select(1., g.lichens.w, prop);
  if (cover <= 0. || g.season.x <= 0. || extra + crust + g.spores.x + g.spores.w == 0.) {
    return layer;
  }
  let uv = p.xy + vec2f(.53, .74) * p.z + vec2f(.4 * p.y, -.13 * p.x);
  let moisture = mix(.55, sat(.13 + wet + .42 * n.y - .18 * dot(g.sun.xyz, n)), g.season.w);
  // Turbulent, regularly scoured spillways do not carry a continuous carpet.
  let underFall =
    smoothstep(1.55, 3.15, abs(p.x)) + smoothstep(5.92, 6.64, p.y) + smoothstep(.85, 3.1, abs(p.z + 3.4));
  let sheltered = mix(.065, 1., sat(underFall));
  let coat = cover * sheltered * smoothstep(-.14, .32, p.y) * plantProgress(p, 2.38);
  let planted = coat * peltSite(p, n);
  let clump = fbm(uv / g.carpet.y);
  let grit = textureSampleLevel(grain, linear, uv * .123, 0.).rgb;
  let small = 1. - smoothstep(.004, .054, footprint);
  let rim = pow(1. - sat(dot(n, v)), 3.);
  if (extra > 0.) {
    let cushion =
      planted
        * sat(extra * 3.)
        * smoothstep(
          .72,
          .94,
          clump + .44 * moisture + .19 * n.y + .16 * (grit.z - .5) + .36 * (extra - .45),
        );
    let pile = small * g.carpet.w;
    var velvet = vec3f(.024, .028, .008) + leafPigment(g.carpet.z) * (.115 + .087 * clump);
    if (photoLook() && cushion > 0.) {
      velvet = carpetPile(p, n * n, footprint, clump, grit.y).rgb;
    }
    layer.base =
      mix(layer.base, velvet * (.68 + .36 * clump + pile * (.76 * (grit.y - .5) + rim * .73)), cushion);
    layer.normal = normalize(n + (grit - .5) * .74 * pile * cushion);
    layer.rough = mix(rough, .84, cushion);
  }
  if (crust > 0.) {
    let cell = uv / g.lichens.y;
    let stripe = fbm(cell + vec2f(clump, -clump) * 2.);
    let cut = stripe + .19 * clump + .083 * (grit.x - .5) * small + .41 * crust - .92;
    let aa = .016 + min(.19, footprint * .38 / g.lichens.y);
    let cap = planted * smoothstep(-aa, aa, cut) * sat(crust * 4.);
    let chalk = 1. - smoothstep(.0, aa + .024, abs(cut));
    let pigment = leafPigment(g.lichens.z) * .35 + .027;
    layer.base =
      mix(layer.base, pigment * (.51 + .41 * stripe + .36 * small * (grit.g - .5)) + .11 * chalk, cap);
    layer.rough = mix(layer.rough, .89, cap);
  }
  if (g.spores.x > 0.) {
    let spores = fbm(uv * 5.43 - clump * .85) + .31 * moisture + .22 * small * (grit.r - .5);
    let stain = coat * smoothstep(.89, 1.1, spores + .47 * g.spores.x) * sat(4. * g.spores.x);
    let fuzz = g.spores.z * (.085 * rim + .052 * small * grit.y);
    layer.base = mix(layer.base, layer.base * .12 + (.027 + fuzz) * leafPigment(g.spores.y), stain);
    layer.rough = mix(layer.rough, .73, stain);
  }
  if (g.spores.w > 0.) {
    let field = uv / g.hypha.x;
    let warp = field + vec2f(clump, .5 * noise(field * .44)) * 1.86;
    let branch = abs(fbm(warp) - .5);
    let filaments = abs(noise(warp * 3.6) + .48 * branch - .58);
    let band = clamp(footprint / g.hypha.x, .001, .22);
    let vein = (1. - smoothstep(.002, .017 + band, branch)) * .017 / (.017 + band);
    let fiber =
      (1. - smoothstep(.006, .043 + band * 2., filaments))
        * (1. - smoothstep(.022, .113, branch))
        * .043
        / (.043 + band * 2.);
    let mycelium =
      coat
        * sat(3. * g.spores.w)
        * sat(vein + .8 * fiber)
        * smoothstep(.45, .7, clump + .14 * moisture + .56 * (g.spores.w - .59));
    let glow = leafPigment(g.hypha.z);
    layer.base = mix(layer.base, vec3f(.38, .32, .23) + glow * .23, mycelium);
    layer.glow = glow * g.hypha.y * mycelium * (.28 + .46 * grit.z);
  }
  return layer;
}

// Sample in world space in both the rock and scan passes. The field is
// shared with the reflection. Surface moisture still gates each fragment.
@group(0) @binding(11) var wetField: texture_2d<f32>;

struct WetCoat {
  base: vec3f,
  rough: f32,
  glow: vec3f,
  height: f32,
}

fn wetCoat(
  p: vec3f,
  face: vec3f,
  wet: f32,
  footprint: f32,
  wall: bool,
  broad: f32,
  fine: f32,
  c: vec3f,
  rough: f32,
) -> WetCoat {
  var coat = WetCoat(c, rough, vec3f(0.), 0.);
  let mask = select(g.wetMask.x, g.wetMask.y, wall);
  let floor = max(0., g.wetPattern.z - .12);
  let damp = smoothstep(floor, min(1., g.wetPattern.z + .12), wet);
  let edge = .06 + .08 * g.wetPattern.w;
  let level =
    smoothstep(-.28, .1, p.y) * (1. - smoothstep(g.wetPattern.w - edge, g.wetPattern.w + edge, p.y));
  let span = footprint * g.wetPattern.y / g.wetPigments.z;
  let strength = mask * g.wetPattern.x * damp * level * (1. - smoothstep(2., 5., span));
  if (strength <= 0.) {
    return coat;
  }

  // Cross-fade projections on convex faces. Vary the film slightly with
  // the underlying rock to leave the cells lodged in its pits.
  let q = (p + vec3f(.058 * (broad - .5), .024 * (fine - .5), 0.)) * g.wetPattern.y;
  let w = face * face;
  let weights = w * w / (dot(w, w) + .000001);
  let a = textureSampleLevel(wetField, linear, q.zy + vec2f(.19, .61), 0.).yz;
  let b = textureSampleLevel(wetField, linear, q.xz + vec2f(.5, .5 + 1.7 * g.wetPattern.y), 0.).yz;
  let d = textureSampleLevel(wetField, linear, q.xy + vec2f(.5, .17), 0.).yz;
  let cells = weights.x * a + weights.y * b + weights.z * d;

  let v = cells.x;
  let aa = .008 + min(.09, span * .038);
  let fill = smoothstep(.09 - aa, .16 + aa, v);
  let rim = (1. - smoothstep(.003, .042 + aa, abs(v - .162))) * .056 / (.048 + aa);
  let vein = (1. - smoothstep(.002, .024 + aa, abs(v - .314))) * .04 / (.032 + aa);
  let contours = sat(rim + vein + .08 * fill);
  let opacity = strength * mix(fill, contours, g.wetMask.z);
  let ink = mix(leafPigment(g.wetPigments.x), leafPigment(g.wetPigments.y), sat(rim + .17 * vein));
  let texture = .5 + .6 * fine + .28 * broad;
  coat.base = mix(c, c * .16 + (ink * .38 + .017) * texture, opacity);
  coat.rough = mix(rough, .23 + .14 * rim, opacity);
  coat.glow = ink * opacity * g.wetMask.w * texture * (.23 + .25 * rim + .5 * cells.y);
  coat.height = g.wetPigments.w * opacity * smoothstep(.03, .38, v) * (1. - smoothstep(.9, 3., span));
  return coat;
}

// Recover the surface gradient from the same filtered height in both
// camera passes. Evaluate all derivatives before masking out a dry pixel.
// Bound the slope across silhouettes, tiny triangles and grazing angles.
fn wetNormal(p: vec3f, n: vec3f, h: f32) -> vec3f {
  let dx = dpdx(p);
  let dy = dpdy(p);
  let slope = vec2f(dpdx(h), dpdy(h));
  if (h <= 0.) {
    return n;
  }
  let x = cross(dy, n);
  let y = cross(n, dx);
  let det = dot(dx, x);
  let gradient = x * slope.x + y * slope.y;
  let scale = max(max(abs(det), length(gradient) * 3.), 1e-9);
  return normalize(n - gradient * (sign(det) / scale));
}
