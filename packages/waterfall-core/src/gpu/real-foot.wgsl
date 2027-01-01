// The landing of a small fall. Where the water meets the pool, splash and
// fresh foam draw a thin, broken white line with darker water in front.

// Strength of the landing, 0 to 1. Only photographic, liquid, moving water
// has one. Taller falls hide theirs in mist.
fn footLine() -> f32 {
  if (!realFalls || g.realLand.x <= 0. || (g.style.x != 3. && g.style.x != 4.)) {
    return 0.;
  }
  return
    g.realLand.x
      * (1. - smoothstep(9., 24., g.realLand.y))
      * openWater()
      * sat(1. - 5. * g.ice.x)
      * sat(5. * abs(g.cascadePhase.z));
}

fn footLuma(c: vec3f) -> f32 {
  return dot(c, vec3f(.21, .72, .07));
}

// Fresh foam faces the whole sky, where the sheet behind it sees half. It is
// paler than the water around it, but keeps the blue of a night sky. Grit is
// the shading of its lumps, 0 to 1.
fn footLight(around: vec3f, n: vec3f, visibility: f32, grit: f32) -> vec3f {
  let sky = footLuma(skyTint()) * (1.12 + .4 * max(0., n.y));
  let beam = footLuma(lightColor()) * visibility * (.1 + .2 * sat(dot(n, g.sun.xyz)));
  let keep = select(.6, .85, g.scene.y > 1.5);
  let hue = mix(vec3f(1.), around / max(.001, footLuma(around)), keep);
  return hue * (sky + beam) * (.36 + 1.24 * grit);
}

// Colour and cover of the foam on the pool. At is the place in front of the
// landing: -1 to 1 across the falls, then metres. Roller is its height and
// the distance in front of it in its own widths.
fn footPool(
  white: vec3f,
  foam: f32,
  line: f32,
  at: vec2f,
  roller: vec2f,
  lane: f32,
  froth: vec3f,
  rafts: f32,
  n: vec3f,
  visibility: f32,
) -> vec4f {
  // Solid where the water strikes, then lace, then loose flecks.
  let lace =
    1.1
      - 1.3 * max(0., roller.y)
      + 1.5 * (froth.x - .5)
      + .6 * (froth.y - .5)
      + .8 * froth.z
      + .4 * (rafts - .5);
  let fresh =
    line * lane * smoothstep(0., .5, lace) * smoothstep(-.8, -.35, roller.y) * smoothstep(.02, .2, roller.x);
  // Older foam drifts out over the darker water in rafts.
  let open =
    smoothstep(.35, .9, at.y + .25 * (rafts - .5))
      * (1. - smoothstep(2.4, 5., at.y))
      * (1. - smoothstep(1.05, 1.6, abs(at.x)));
  let old = foam * (1. - .8 * line * open * (1. - .8 * smoothstep(.52, .74, rafts)));
  let grit = sat(.42 + 1.3 * (froth.x - .5) + 1.1 * (froth.y - .5) + .5 * froth.z);
  return vec4f(mix(white, footLight(white, n, visibility, grit), fresh), max(old, fresh));
}

// The foot of the sheet. Splash stands up out of the foam in small clumps, up
// to half a metre high, and jumps with the water that arrives.
// The broad froth above it gives way to the strands.
fn footSheet(
  bare: vec3f,
  frothed: vec3f,
  line: f32,
  p: vec3f,
  froth: vec3f,
  n: vec3f,
  visibility: f32,
  power: f32,
) -> vec3f {
  let along = dot(p.xz, g.impactAxis.xy);
  let landed = splashFlight(1.);
  let height = max(0., p.y - poolStage());
  let crown =
    .55 * smoothCell(vec2f(4.3 * along + 3., clockCells(landed, 8., 0.))) + .45 * smoothCell(
      vec2f(13. * along, clockCells(landed, 15., 5.)),
    );
  let clump =
    .6 * smoothCell(vec2f(23. * along, clockCells(landed, 24., 17. * height))) + .4 * smoothCell(
      vec2f(51. * along, clockCells(landed, 41., 39. * height)),
    );
  let rise = (.1 + .5 * crown * crown) * sqrt(sat(power));
  let splash = sat(1.1 * (1. - height / rise) + .9 * (clump - .5) * smoothstep(0., .1, height));
  let grit = sat(.62 + .7 * (froth.y - .5) + .3 * (clump - .5));
  let foot = mix(mix(bare, frothed, .3), footLight(frothed, n, visibility, grit), splash * (2. - splash));
  return mix(frothed, foot, line);
}
