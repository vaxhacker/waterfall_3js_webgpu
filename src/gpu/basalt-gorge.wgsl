// The stone of the Basalt gorge formation, with the moss, the snow and the ice
// on it. src/sim/basalt-gorge.ts holds its shape and src/gpu/basalt-gorge.ts
// what each vertex carries in its shade and in the length of its normal. Only
// land with the gorge is compiled with this, see inGorge().
//
// Every pattern here fills space and is not laid on a plane or a slope, so
// nothing smears where the ground turns. Broken stone shows in the lean of its
// faces and has no outlines. What grows has no pieces at all, only grain. Each
// size fades into its mean before it is smaller than a pixel.
struct GorgeStone {
  base: vec3f,
  normal: vec3f,
  rough: f32,
  snow: f32,
  wet: f32,
}

// Uneven grain in four sizes: about 60, 15, 3 and 1 cm. Three numbers of each.
struct GorgeGrain {
  broad: vec3f,
  mid: vec3f,
  fine: vec3f,
  tiny: vec3f,
}

// The piece of broken rock around a point: numbers of its own, the way to the
// next one, and where in it the point lies.
struct GorgePiece {
  id: vec3f,
  gap: f32,
  at: vec3f,
}

fn gorgeDice(cell: vec3f) -> vec3f {
  let h = vec3u(vec3i(cell) + 4096) * vec3u(1597334673u, 3812015801u, 2798796415u);
  let m = (h.x ^ h.y ^ h.z) * vec3u(1597334673u, 3812015801u, 2798796415u);
  return vec3f(m >> vec3u(9u)) / 8388608.;
}

fn gorgePiece(p: vec3f) -> GorgePiece {
  let corner = floor(p - .5);
  var near = 9.;
  var next = 9.;
  var found = GorgePiece(vec3f(.5), 0., vec3f(0.));
  for (var i = 0u; i < 8u; i++) {
    let cell = corner + vec3f(vec3u(i & 1u, (i >> 1u) & 1u, i >> 2u));
    let id = gorgeDice(cell);
    let at = p - cell - .5 - .75 * (id.zxy - .5);
    let d = dot(at, at) * (.7 + .6 * id.x);
    if (d < near) {
      next = near;
      near = d;
      found = GorgePiece(id, 0., at);
    } else if (d < next) {
      next = d;
    }
  }
  found.gap = sqrt(next) - sqrt(near);
  return found;
}

// Grain in space: a new part of the texture for each metre of depth.
fn gorgeTex(p: vec3f) -> vec3f {
  let i = floor(p.z);
  let a = p.xy + vec2f(37., 17.) * i;
  return
    mix(
      textureSampleLevel(grain, linear, a / 512., 0.).rgb,
      textureSampleLevel(grain, linear, (a + vec2f(37., 17.)) / 512., 0.).rgb,
      smoothstep(0., 1., p.z - i),
    );
}

// Three sizes of it, each turned against the last, so that no grid shows.
const GORGE_TURN = mat3x3f(0., -1.704, -1.278, 1.704, .767, -1.022, 1.278, -1.022, 1.363);
// Reuse the rotation without the change of frequency for surface detail.
const GORGE_DETAIL_TURN = GORGE_TURN * (1. / 2.13);

fn gorgeFold(p: vec3f) -> vec3f {
  let q = GORGE_TURN * p;
  return .625 * gorgeTex(p) + .375 * gorgeTex(q) + .25 * gorgeTex(GORGE_TURN * q) - .125;
}

fn gorgeWet(shade: f32) -> f32 {
  return sat((fract(2. * shade) - .05) / .9);
}

// One color to the other, over the middle of a grain.
fn gorgeTint(a: vec3f, b: vec3f, x: f32) -> vec3f {
  return mix(a, b, smoothstep(.3, .7, x));
}

// Metres to the side of the falls, which lean across the scene as they come nearer.
fn gorgeAside(p: vec3f) -> f32 {
  return p.x + .72 - .0389 * (p.z + 3.26);
}

// How far the winter has come. A column of ice keeps the water itself liquid.
fn gorgeCold() -> f32 {
  return smoothstep(0., .35, max(g.ice.x, .8 * g.lavaFire.w));
}

// Ice on the stone that the spray reaches, on both sides of both falls: how
// much there is of it, and how far it stands out, in metres. It hangs in
// curtains of columns, over smooth bulges at the foot.
fn gorgeIce(p: vec3f, shade: f32) -> vec2f {
  let run = 1.45 * gorgeAside(p);
  let aside = abs(gorgeAside(p) + .04);
  let above = p.z < 1.;
  let down = 6.5 - p.y;
  let water = select(.2, .07 + .0185 * down * down, above);
  let wide = select(.08 + .4 * smoothstep(1.7, .1, p.y), .08 + .17 * down, above);
  let grown = gorgeCold();
  let edge =
    (water + wide * (.4 + 1.1 * noise(vec2f(run * 3.6 + 9., p.y * 1.5))) - aside) / .16
      + 1.1 * noise(vec2f(run * 21., p.y * 4.))
      - 1.75
      + 1.2 * grown;
  let cover =
    sat(edge)
      * smoothstep(water - .03, water + .05, aside)
      * grown
      * step(.5, shade)
      * max(f32(above), smoothstep(1.95, 1.6, p.y));
  let ridge = 1. - abs(2. * noise(vec2f(run * 8., p.y * .9 + 7.)) - 1.);
  let hung =
    (.3 + ridge) * smoothstep(
      .25,
      .75,
      noise(vec2f(run * 5. + 3., 2.6 * p.y + 1.3 * noise(vec2f(run * 8. + 20.)))),
    );
  let bulge =
    smoothstep(.35, .7, noise(vec2f(run * 5., p.y * 4. + 31.))) * smoothstep(
      1.,
      .1,
      p.y - select(.2, 2.1, above),
    );
  return vec2f(cover, .11 * sqrt(cover) * (.12 + hung + .6 * bulge));
}

// Where a vertex under the ice comes to lie, and which way it faces there.
struct GorgeGrown {
  p: vec3f,
  n: vec3f,
}

fn gorgeGrown(p: vec3f, n: vec3f, shade: f32) -> GorgeGrown {
  let out = normalize(n);
  let rise = gorgeIce(p, shade).y;
  let a = normalize(cross(vec3f(0., 1., .01), out));
  let b = cross(out, a);
  let e = .018;
  let lean =
    clamp(
      (vec2f(gorgeIce(p + a * e, shade).y, gorgeIce(p + b * e, shade).y) - rise) / e,
      vec2f(-1.4),
      vec2f(1.4),
    );
  return
    GorgeGrown(
      p + out * rise,
      normalize(out - a * lean.x - b * lean.y) * max(length(n), .6 * step(.001, rise)),
    );
}

// The high wall: gray and tan rubble above, smooth dark slabs below. Iron comes
// through where pieces broke off lately.
fn gorgeHigh(p: vec3f, face: vec3f, s: GorgeGrain, tone: f32, dark: f32, wet: f32, loose: f32) -> vec4f {
  var base = mix(vec3f(.15, .12, .1), vec3f(.5, .375, .265), tone);
  let ochre =
    smoothstep(.62, .2, length(vec2f(1.1, .8) * (vec2f(p.x + 1.24, p.y - 5.17) + .5 * (s.broad.xy - .5))));
  base =
    mix(
      base,
      vec3f(.53, .31, .155) * (.65 + .7 * s.fine.x),
      max(.8 * ochre, .7 * smoothstep(.45, .75, .8 * gorgeTex(.8 * p + 7.).x + .2 * s.mid.z)),
    );
  // Water that seeps out of the joints leaves dark lines on the way down.
  let drip = gorgeFold(vec3f(5. * p.x + 3. * p.z, .5 * p.y, 0.));
  base *= (1. - .4 * smoothstep(.55, .7, drip.x)) * dark;
  let slab =
    gorgeTint(vec3f(.06, .054, .047), vec3f(.17, .152, .13), .45 * drip.z + .3 * s.mid.y + .25 * s.fine.y);
  base = mix(slab, base, loose);
  // Moss on ledges and to the right of the water, and in runs down the slabs.
  let side = smoothstep(.1, .8, gorgeAside(p)) * smoothstep(5.7, 4.6, p.y);
  let score =
    mix(
      .5 * drip.y + .3 * s.broad.y + .2 * s.mid.x,
      .45 * s.broad.y + .3 * s.mid.x + .25 * s.fine.x + .2 * face.y,
      loose,
    ) + .1 * side;
  let green = sat(g.carpet.x * smoothstep(.57, .71, score) * (1. - .6 * wet));
  base =
    mix(
      base,
      gorgeTint(vec3f(.025, .033, .007), vec3f(.11, .13, .025), .6 * s.fine.x + .4 * s.mid.z),
      .92 * green,
    );
  return vec4f(base * mix(1., .5, wet), green);
}

// The lower wall and the shoulders: a tangle of moss, dead grass and litter
// with rubble showing through, pale crusts where the stone stays dry, and
// black stone beside the water. The last number is how much grows on it.
fn gorgeLow(p: vec3f, face: vec3f, s: GorgeGrain, tone: f32, dark: f32, wet: f32) -> vec4f {
  var base = mix(vec3f(.058, .051, .045), vec3f(.17, .145, .125), tone) * dark;
  let along = gorgeAside(p) - .72 + .25 * (s.mid.y - .5);
  let bed =
    smoothstep(.1, .3, p.y + .3 * (s.broad.z - .5))
      * smoothstep(1.1, .8, p.y + .4 * (s.mid.z - .5))
      * smoothstep(.75, .35, face.y);
  let dry =
    bed * max(
      smoothstep(-.14, .05, along) * smoothstep(.95, .72, along),
      .6 * smoothstep(.45, .15, abs(along + 1.5)),
    );
  // Little light comes down to the pool and into the gap.
  let gloom = mix(.62, 1., smoothstep(.2, 1.6, abs(gorgeAside(p))) * smoothstep(-.4, 1.4, p.y));
  base *= gloom;
  let crust = smoothstep(0., .09, .25 * s.mid.y + .4 * s.fine.z + .35 * s.tiny.y - .67 + .19 * dry);
  // Pale colonies follow the shared Lichen control. A wet face retains
  // exposed mineral grain even with the living crust turned off.
  let pale = mix(vec3f(.105, .098, .091), vec3f(.25, .24, .225), sat(g.lichens.x));
  base = mix(base, pale * (.68 + .64 * s.tiny.x), crust * mix(.24, 1., sat(g.lichens.x)));
  // Moss from green to olive, dead stems over it, and needles.
  let live =
    mix(
      vec3f(.115, .13, .022),
      vec3f(.135, .108, .032),
      smoothstep(.42, .58, .6 * s.mid.z + .4 * s.fine.z) * (1. - wet),
    );
  var growth = gorgeTint(vec3f(.017, .021, .005), live, .3 * s.broad.y + .35 * s.mid.y + .35 * s.fine.y);
  let dead = smoothstep(.48, .59, .6 * s.broad.z + .4 * s.mid.x);
  growth =
    mix(
      growth,
      gorgeTint(vec3f(.03, .018, .01), vec3f(.175, .105, .05), .5 * (s.fine.z + s.tiny.x)),
      .85 * dead * (1. - wet),
    );
  growth *=
    gloom
      * (1. - .65 * smoothstep(.42, .25, .45 * s.fine.y + .35 * s.tiny.z + .2 * s.mid.y))
      * (.7 + .6 * s.tiny.x);
  // It holds where it can lie, and lets go of dry and of dripping stone.
  let film =
    min(1., g.carpet.x) * smoothstep(
      .43,
      .58,
      .45 * s.broad.x + .35 * s.mid.x + .2 * s.fine.x + .05 + .1 * face.y - .32 * dry - .1 * wet,
    );
  return vec4f(mix(base * mix(1., .4, wet), growth * mix(1., .6, wet), film), film);
}

// Gravel, its wet edge, and grass farther up. The bed of the pool is black silt.
fn gorgeShore(p: vec3f, s: GorgeGrain, stone: GorgePiece) -> vec3f {
  let gravel =
    mix(
      vec3f(.04, .037, .039),
      vec3f(.17, .155, .15),
      .7 * stone.id.x + .4 * s.fine.x - .08,
    ) * (.5 + .5 * smoothstep(0., .25, stone.gap));
  let turf = smoothstep(.2, .34, p.y + .5 * (s.broad.x - .5));
  let grass =
    gorgeTint(vec3f(.014, .013, .006), vec3f(.05, .06, .015), .5 * (s.fine.x + s.tiny.y)) * mix(
      1.,
      .4 * s.broad.y,
      smoothstep(10.5, 14., p.z),
    );
  return mix(gravel, grass, turf) * mix(1., .25, smoothstep(.05, -.1, p.y));
}

// Triplanar projection in rest space. Reflect the edges of each photo so
// small, non-periodic patches join without a seam. Inset by a texel of the
// coarser mip to keep the other three photographs outside the filter.
fn gorgePatch(uv: vec2f, quadrant: vec2f, lod: f32, inset: f32) -> vec3f {
  let local = abs(fract(.5 * uv) * 2. - 1.);
  // Only the filter footprint near an edge needs to move. Scaling the
  // whole tile with the mip level makes the grain swim during a dolly.
  let bounded = clamp(local, vec2f(inset), vec2f(1. - inset));
  return textureSampleLevel(geologyMap, linear, .5 * (quadrant + bounded), lod).rgb;
}

fn gorgeSample(p: vec3f, n: vec3f, quadrant: vec2f, scale: f32, pixel: f32) -> vec3f {
  if (g.geometry.w >= 0.) {
    return vec3f(.5);
  }
  let side = .5 * f32(textureDimensions(geologyMap).x);
  let pitch = scale * g.style.z;
  let lod = clamp(log2(max(1., pixel * side * pitch)), 0., log2(side) - 2.);
  let inset = exp2(lod) / side;
  let q = p * pitch + vec3f(.23, .61, .47);
  let a = n * n;
  let w = a * a / max(.001, dot(a, a));
  return
    w.x * gorgePatch(q.zy, quadrant, lod, inset)
      + w.y * gorgePatch(q.xz, quadrant, lod, inset)
      + w.z * gorgePatch(q.xy, quadrant, lod, inset);
}

// Fine detail controls the close grain and its slope. Surface relief scales
// just the slope. Keep the grain at 1× in looks without a Fine detail dial.
fn gorgeDetail() -> f32 {
  return select(1., g.finishDetail.y, g.style.x == 4. || g.style.x == FANTASY);
}

// Relief from local luminance differences in the tangent plane. The map
// contains reflected light, so constrain the slope and fade at a distance.
fn gorgeRelief(p: vec3f, n: vec3f, quadrant: vec2f, scale: f32, pixel: f32, rgb: vec3f) -> vec3f {
  // One texel at the active material scale, or a pixel when minified.
  let pitch = scale * g.style.z;
  let stepSize = max(2. / (f32(textureDimensions(geologyMap).x) * pitch), pixel);
  let axis = select(vec3f(0., 1., 0.), vec3f(1., 0., 0.), abs(n.y) > .9);
  let u = normalize(cross(n, axis));
  let v = cross(n, u);
  let luma = vec3f(.24, .66, .1);
  let dx = dot(rgb - gorgeSample(p + u * stepSize, n, quadrant, scale, pixel), luma);
  let dy = dot(rgb - gorgeSample(p + v * stepSize, n, quadrant, scale, pixel), luma);
  return (u * dx + v * dy) * min(2.6, .018 / (pitch * stepSize));
}

fn gorgeStone(p: vec3f, rest: vec3f, shade: f32, surface: vec3f, rain: f32, pixel: f32) -> GorgeStone {
  let part = i32(floor(2. * shade));
  let wet = gorgeWet(shade);
  let face = normalize(surface);
  let seen = smoothstep(vec3f(.2, .05, .02), vec3f(.06, .014, .006), vec3f(pixel));
  let mean = vec3f(.5);
  let s =
    GorgeGrain(
      gorgeFold(1.6 * rest / max(.25, g.carpet.y)),
      mix(mean, gorgeFold(6. * rest), seen.x),
      mix(mean, gorgeFold(30. * rest), seen.y),
      mix(mean, gorgeFold(75. * rest + 3.), seen.z),
    );
  // The high wall is broken smaller than the rock at the pool.
  let grit = select(s.mid, s.fine, part == 2);
  let soft = 1.3 * grit + 1.7 * (s.fine + s.tiny) - 2.35;
  var damp = max(wet, .6 * rain * step(.5, g.weather.z));
  var base: vec3f;
  var lean = soft;
  var cover = 0.;
  var jointDepth = 0.;
  if (part == 0) {
    let stone = gorgePiece(27. * p + s.mid);
    base = gorgeShore(p, s, stone);
    lean = stone.at * seen.y * smoothstep(.4, .15, p.y) + .6 * soft;
    damp = max(damp, smoothstep(.05, 0., p.y));
  } else {
    // Faces of very different size, and holes.
    let q = (p * vec3f(1., .62, 1.) + .16 * (s.mid - .5) + .3 * (s.broad - .5)) * select(1., 1.8, part == 2);
    let block = gorgePiece(q * 5.);
    let big = block.id - .5;
    let small = (gorgePiece((q + .05 * (s.fine - .5)) * 15.).id - .5) * seen.y;
    let dark = (1. - .5 * smoothstep(.41, .28, .6 * grit.x + .4 * s.fine.y)) * (.55 + .9 * s.fine.z);
    let tone = smoothstep(.25, .95, .34 * big.x + .2 * small.x + .17 + .5 * s.broad.y + .35 * grit.y);
    let broken = big + .7 * small + soft;
    // Only short stretches of the existing block boundaries open into
    // cracks. Damp pockets along the join retain a darker mineral edge.
    let exposed = smoothstep(.34, .68, .6 * s.mid.z + .4 * s.fine.x);
    jointDepth = exposed * (1. - smoothstep(.0, .105 + pixel * 4., block.gap));
    if (part == 1) {
      let ground = gorgeLow(p, face, s, tone, dark, wet);
      base = ground.rgb;
      cover = ground.a;
      lean = mix(broken, soft, ground.a);
    } else {
      let loose = smoothstep(3.9, 4.4, p.y + 1.2 * (s.broad.x - .5));
      let wall = gorgeHigh(p, face, s, tone, dark, wet, loose);
      // Dark earth and needles under the trees behind the rim.
      let forest = smoothstep(.2, .7, wet) * smoothstep(.35, .6, face.y) * smoothstep(6.2, 6.45, p.y);
      cover = wall.a * (1. - forest);
      damp *= 1. - forest;
      base =
        mix(
          wall.rgb,
          gorgeTint(vec3f(.008, .007, .004), vec3f(.03, .032, .01), .4 * s.mid.x + .6 * s.fine.x),
          forest,
        );
      lean = mix(mix(.35 * soft, broken, loose), soft, max(wall.a, forest));
    }
  }
  damp *= sat(1.12 * g.fx.x);
  var rough = mix(.92, .38, damp);
  if (g.geometry.w < 0.) {
    // Let the grain follow the undistorted rock. Warping every frequency
    // with the moss pattern smears small cracks across the wet ledges.
    let cliff = gorgeSample(rest, face, vec2f(0.), .56, pixel * .7);
    let slick = gorgeSample(rest, face, vec2f(1.), 1.25, pixel * .7);
    let mat = gorgeSample(rest, face, vec2f(1., 0.), 2.1, pixel * .7);
    // Let the shoots interrupt the moss boundary. A distant mip should
    // preserve the authored cover even as its finest detail fades.
    let resolved = 1. - smoothstep(.002, .012, pixel);
    cover = sat(cover + cover * (1. - cover) * 3.1 * (mat.g - .46) * resolved);
    let stone = mix(cliff, slick, damp);
    let grainRGB = mix(stone, mat, cover);
    // Preserve large-scale shade and the transitions between dry stone,
    // spray and moss. Blend in chroma as well as the fine grain.
    let mid = mix(mix(.422, .396, damp), .425, cover);
    let chroma = grainRGB - vec3f(dot(grainRGB, vec3f(.24, .66, .1)));
    let gain =
      clamp(exp2((4.1 + 1.35 * resolved) * (grainRGB - mid - .45 * chroma)), vec3f(.22), vec3f(2.45));
    base = mix(base, vec3f(dot(base, vec3f(.24, .66, .1))), .27) * gain;
    lean *= .59;
    let detail = gorgeDetail();
    if (resolved > 0. && detail > 0.) {
      // A second orientation of the wet rock sample breaks the mirror
      // pattern. Keep the chips and pore shadows at close range only.
      let chips =
        gorgeSample(GORGE_DETAIL_TURN * rest, GORGE_DETAIL_TURN * face, vec2f(1.), 1.55, pixel * .75);
      let speck = clamp(dot(chips, vec3f(.24, .66, .1)) - .396, -.21, .22);
      let mineral = 1. - cover;
      let cuts = 1. - .68 * jointDepth * mineral * sat(detail);
      base *= mix(1., exp2(3.35 * speck * detail) * cuts, resolved);
      base *=
        mix(vec3f(1.), vec3f(.82, .92, 1.), mineral * resolved * sat(detail) * smoothstep(.28, .57, cliff.g));
      // Match the relief to the visible material. Fade the less visible
      // layers out before skipping their texture reads.
      let weights = smoothstep(vec3f(.06), vec3f(.94), vec3f((1. - cover) * vec2f(1. - damp, damp), cover));
      var relief = vec3f(0.);
      if (weights.x > 0.) {
        relief += weights.x * gorgeRelief(rest, face, vec2f(0.), .56, pixel * .7, cliff);
      }
      if (weights.y > 0.) {
        relief += weights.y * gorgeRelief(rest, face, vec2f(1.), 1.25, pixel * .7, slick);
      }
      if (weights.z > 0.) {
        relief += weights.z * gorgeRelief(rest, face, vec2f(1., 0.), 2.1, pixel * .7, mat);
      }
      lean += relief * g.finishDetail.x * detail * resolved * (1. + cover * g.carpet.w);
    }
    if (part == 2) {
      // Dark fractured flow tops and the thin ledges left by softer beds.
      // Leave uninterrupted runs for the water on the polished slabs below.
      let line = rest.y * 7. + .35 * rest.x + .37 * (s.broad.x - .5) + .24 * (cliff.g - .5);
      let joint = 1. - smoothstep(.0, .12 + 3. * pixel, abs(fract(line) - .5));
      base *= 1. - .48 * joint * smoothstep(3.4, 4.6, p.y) * (1. - smoothstep(.02, .05, pixel));
    }
    rough = clamp(rough + .24 * (.5 - grainRGB.g) + .12 * cover, .19, .96);
  }
  if (part == 1 && abs(rest.y - 2.42) < .18) {
    let along = rest.x + .459459;
    let past = max(0., abs(along) - select(1.14, .81, along < 0.));
    let side = abs(rest.z - 2.15 + .58 * past * past) + .023 * (s.fine.x - .5);
    let path =
      smoothstep(.6, .78, abs(along))
        * (1. - smoothstep(1.57, 1.9, abs(along)))
        * (1. - smoothstep(.07, .11, side));
    cover *= 1. - path;
    base = mix(base, vec3f(.14, .115, .085) * (.51 + .32 * s.mid.x + .66 * s.fine.y), path);
  }
  if (g.geometry.w > 0.) {
    base = mineral(rest, face, pixel, base);
    lean += mineralNormal(rest, face, face, pixel, damp) - face;
  }
  base *= mix(vec3f(1.), .79 + .38 * leafPigment(g.carpet.z), cover);
  var n = normalize(face + lean);
  // Snow stays on what looks up, in crumbs at first.
  var snow = 0.;
  if (g.ice.z > 0.) {
    // The green fades in the cold.
    base *= mix(vec3f(1.), vec3f(.7, .55, .7), min(1., 2. * g.ice.z));
    snow =
      smoothstep(
        0.,
        .16,
        n.y * .4 + face.y * .5 + .5 * (s.mid.x - .5) + .3 * (s.fine.x - .5) + .75 * g.ice.z - .93,
      )
        * smoothstep(0., .06, p.y)
        * min(1., 2.5 * g.ice.z);
    base = mix(base, vec3f(.8, .86, .93), snow);
    rough = mix(rough, .9, snow);
    n = normalize(mix(n, face, .6 * snow));
  }
  if (gorgeCold() > 0. && part > 0) {
    let ice = gorgeIce(rest, shade);
    // White with trapped air, blue where light goes deep into the hollows. The
    // stone around it is crusted with frozen spray.
    let runs = gorgeFold(vec3f(gorgeAside(rest) * 46., rest.y * 3., 0.));
    let spray =
      smoothstep(0., .05, .5 * s.fine.y + .3 * s.mid.z + .2 * s.tiny.x - .6)
        * smoothstep(1.4, .4, abs(gorgeAside(rest)))
        * gorgeCold();
    let milk =
      mix(
        vec3f(.2, .35, .49),
        vec3f(.58, .68, .77),
        smoothstep(0., .16, ice.y + .05 * (runs.x - .5)),
      ) * (.85 + .3 * runs.y);
    let cover = max(smoothstep(.02, .3, ice.x), .75 * spray);
    base = mix(base, milk, cover);
    rough = mix(rough, .34, cover);
    n = normalize(mix(n, normalize(face + (runs - .5) * vec3f(1.3, .2, .5)), cover));
    snow = max(snow, cover);
  }
  // The scene multiplies every stone by its shade, which means something else here.
  return GorgeStone(base / max(.02, shade), n, rough, snow, damp * (1. - snow));
}

// The gorge lies in its own shade most of the day. Light comes down from the
// strip of sky and is thrown to and fro between the walls, and little of it
// finds the way into a hollow.
fn gorgeLight(lit: vec3f, base: vec3f, n: vec3f, open: f32) -> vec3f {
  let hollow = pow(sat(open), 1.35);
  // What comes off the walls is warmer than the sky.
  let sky =
    skyTint() * vec3f(1.22, .95, .78) * g.ambient.x * (.3 + .2 * n.y) + lightColor() * (.06 + .03 * n.y);
  return lit * mix(.57, .86, hollow) + base * sky * mix(.29, .86, hollow);
}
