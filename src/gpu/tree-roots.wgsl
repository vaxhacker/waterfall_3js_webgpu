// Mangroves and palm roots. See tree-roots.ts for the packed vertex:
// v.n is the foot of the tree, kind.x its part and number with the bark
// coordinates under the binary point, kind.y a code.
struct Rooted {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) normal: vec3f,
  @location(2) local: vec3f,
  @location(3) uv: vec3f,
  @location(4) @interpolate(flat) id: u32,
  @location(5) motion: f32,
}

// The trunk of palms.wgsl, a little thicker so that it covers the plain
// one. v.p holds an angle, the place along the trunk and the extra radius.
fn trunkPoint(v: Geometry, tree: u32) -> vec3f {
  let root = g.roots[tree];
  let seed = 13.71 * f32(tree) + .7;
  let h = (2.8 + 1.7 * hash(seed)) * g.wild.y;
  let time = g.eye.w * g.frond.w;
  let gust = (sin(time * 1.85 + seed) + .47 * sin(4.3 * time + root.z)) * g.forest.w * g.frond.z;
  let t = v.p.y;
  let radius =
    g.trunk.x * (.146 * (1. - g.trunk.y * t) + .084 * exp(-12. * t)) * (1.025 + .054 * g.trunk.w) + v.p.z;
  var p =
    root.xyz + vec3f(
      -root.w * h * g.wild.z * (t - .65 * g.trunk.z * t * (1. - t)) + .07 * gust * t * t,
      h * t,
      .31 * sin(4. * t + seed) * t,
    );
  p += vec3f(cos(v.p.x), 0., sin(v.p.x)) * radius;
  return p + fanVelocity(p) * .0106 * t;
}

fn treePoint(v: Geometry, speed: ptr<function, f32>) -> vec3f {
  let id = u32(v.kind.x);
  let tree = f32(id & 63u);
  let code = u32(v.kind.y);
  let flex = f32(code & 63u) / 63.;
  // Palm roots grow in with their own trunk, seeded as in palms.wgsl.
  let grown = plantProgress(v.n, 13.71 * tree + .7);
  if (grown <= 0.) {
    return vec3f(0., -80., 0.);
  }
  var p = v.p;
  if ((id >> 6u) == 3u) {
    p = trunkPoint(v, id & 63u);
  }
  p = v.n + (p - v.n) * grown;
  if (flex > 0.) {
    let sample = windSample(p, flex, tree * 1.7);
    p += sample.xyz;
    *speed = sample.w;
  }
  return warp(p);
}

@vertex
fn treeSun(v: Geometry) -> @builtin(position) vec4f {
  var ignore = 0.;
  return g.light * vec4f(treePoint(v, &ignore), 1.);
}

@vertex
fn treeVS(v: Geometry) -> Rooted {
  var speed = 0.;
  let p = treePoint(v, &speed);
  let code = u32(v.kind.y);
  let id = u32(v.kind.x);
  let normal = shootNormal(vec2f(f32((code >> 12u) & 63u), f32(code >> 18u)) / 63.);
  let aux = (code >> 6u) & 63u;
  let bark = u32(fract(v.kind.x) * 65536. + .5);
  var uv = vec3f(f32(aux) / 63., f32(bark & 63u) / 63., f32(bark >> 6u) * .004);
  var local = v.p - v.n;
  if ((id >> 6u) == 1u) {
    uv = vec3f(f32(aux & 15u) / 15., f32(aux >> 4u) - 1., fract(v.kind.x));
  }
  if ((id >> 6u) == 3u) {
    uv =
      vec3f(
        f32(aux) / 63.,
        v.p.x / (2. * PI),
        v.p.y * (2.8 + 1.7 * hash(13.71 * f32(id & 63u) + .7)) * g.wild.y,
      );
    local = p - v.n;
  }
  return Rooted(clip(p), p, normal, local, uv, id, speed);
}

// Value noise around a tube. The last stretch fades into the next turn, so
// the bark closes on itself.
fn ringNoise(a: f32, turns: f32, y: f32) -> f32 {
  let n = noise(vec2f(a * turns, y));
  if (a < .86) {
    return n;
  }
  return mix(n, noise(vec2f((a - 1.) * turns, y)), smoothstep(.86, 1., a));
}

struct Bark {
  height: f32,
  crack: f32,
  flake: f32,
  pore: f32,
}

// Fissures open along the wood where stretched noise runs low. Three scales
// break their edges, so no crack is a drawn line.
fn fissure(a: f32, turns: f32, y: f32, width: f32) -> f32 {
  let n =
    .62 * ringNoise(a, turns, y)
      + .25 * ringNoise(a, turns * 2.3, y * 3.1 + 7.)
      + .13 * ringNoise(a, turns * 4.9, y * 9.7 + 3.);
  return 1. - smoothstep(width - .1, width + .05, n);
}

// Mangrove bark: thin plates that lift and break off, long fissures, short
// cross cracks and scattered corky pores.
fn mangroveBark(a: f32, s: f32, seed: f32) -> Bark {
  let y = s + seed * 3.7;
  let bend = ringNoise(a, 5., y * 9.) - .5;
  let fine = .55 * ringNoise(a, 33., y * 170.) + .45 * ringNoise(a, 71., y * 390.);
  let scale =
    .5 * ringNoise(a, 7., y * 21. + 1.7 * bend) + .28 * ringNoise(a, 17., y * 52. + 3.) + .22 * fine;
  let layer = scale * 5.4;
  let flake = (floor(layer) + smoothstep(0., .3, fract(layer))) / 5.4;
  let long = fissure(a, 19., y * 7. + 1.4 * bend, .36);
  let cross1 = fissure(a, 4., y * 64. + 2. * bend, .31);
  let crack = max(long, .75 * cross1);
  let q = vec2f(a * 11., y * 31. + .5 * bend);
  let id = vec2f(floor(q.x) % 11., floor(q.y));
  let dice = hash(id.x * 7.13 + id.y * 1.37 + 3.);
  let size = .5 + .5 * fract(dice * 23.);
  let d =
    (fract(q) - vec2f(.3 + .4 * fract(dice * 11.), .3 + .4 * fract(dice * 7.))) / (vec2f(.27, .12) * size);
  let pore = (1. - smoothstep(.2, 1.1, length(d) + .7 * (fine - .5))) * smoothstep(.66, .74, dice);
  return Bark(.62 * flake + .46 * (fine - .5) + .12 - .6 * crack + .26 * pore, crack, flake, pore);
}

// Palm trunk: worn leaf scars, split fibers and weathered checks.
fn trunkBark(a: f32, s: f32, seed: f32, foot: f32) -> Bark {
  let y = s + seed * 2.3;
  let wave = ringNoise(a, 4., y * 3.) - .5;
  let rag = ringNoise(a, 37., y * 19.) - .5;
  let phase = y * 10.3 + .5 * wave + .13 * rag + .5 * (noise(vec2f(y * 4., seed * 31.)) - .5);
  let ring = fract(phase);
  // Each scar stands proud at its lower edge and wears away above it.
  let worn = .35 + .65 * smoothstep(.25, .7, ringNoise(a, 6., y * 8. + 50.));
  let scar = (1. - foot) * worn * (smoothstep(.0, .16, ring) * (1. - .8 * smoothstep(.16, 1., ring)) - .4);
  let fiber =
    .42 * ringNoise(a, 53., y * 7. + 3. * wave)
      + .33 * ringNoise(a, 121., y * 19.)
      + .25 * ringNoise(a, 83., y * 140.);
  let check = fissure(a, 31., y * 3.4 + wave, .35);
  let chip = fissure(a, 12., y * 39. + rag, .29);
  let groove = (1. - foot) * worn * (1. - smoothstep(.0, .13, ring + .1 * rag));
  return
    Bark(
      .6 * scar + .75 * (fiber - .5) + .45 - .5 * check - .25 * chip,
      max(.8 * max(check, .6 * chip), .62 * groove),
      fiber,
      chip,
    );
}

fn strandBark(a: f32, s: f32, seed: f32) -> Bark {
  let fiber = ringNoise(a, 9., s * 17. + seed * 5.);
  let knot = smoothstep(.62, .8, ringNoise(a, 2., s * 46. + seed));
  return Bark(.6 * fiber + .4 * knot, 1. - smoothstep(.0, .3, fiber), fiber, knot);
}

fn barkAt(part: u32, uv: vec3f, a: f32, s: f32, seed: f32) -> Bark {
  if (part == 0u) {
    return mangroveBark(a, s, seed);
  }
  if (part == 3u) {
    return trunkBark(a, s, seed, uv.x);
  }
  return strandBark(a, s, seed);
}

@fragment
fn treeFS(v: Rooted) -> ZonePixel {
  let p = v.world;
  let part = v.id >> 6u;
  let dx = dpdx(p);
  let dy = dpdy(p);
  let da = vec2f(dpdx(v.uv.y), dpdy(v.uv.y));
  let ds = vec2f(dpdx(v.uv.z), dpdy(v.uv.z));
  let sheet = cross(dx, dy);
  let footprint = max(length(dx), length(dy)) * g.sampling.x;
  // The shorter pixel edge is the same on every side of a tube, so the
  // bark does not change strength where two flat sides meet.
  let fine = min(length(dx), length(dy)) * g.sampling.x;
  if (g.detail.z > 0. && p.y < poolStage()) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - p);
  let facet = sheet * inverseSqrt(max(1e-20, dot(sheet, sheet)));
  let face = select(facet, -facet, dot(facet, view) < 0.);
  let leaf = part == 1u;
  var n = normalize(v.normal);
  let above = dot(n, face) > 0.;
  let moisture = waterField(p.xz);
  let rain = g.fx.x * max(g.weather.z * .83, .8 * moisture.w * (1. - smoothstep(.4, 2.2, p.y)));
  var wet = rain;
  var color = vec3f(0.);
  var rough = .8;
  var film = 0.;
  var shade = 1.;
  var gloss = .42;
  let height = p.y - poolStage();
  if (leaf) {
    n = select(-n, n, above);
    let t = v.uv.x;
    let w = abs(v.uv.y);
    let seed = v.uv.z;
    let clear = 1. - smoothstep(.002, .016, footprint);
    let young = sat(.25 + .75 * seed + .3 * (noise(p.xz * 2.1 + v.uv.z * 9.) - .5));
    color = mix(vec3f(.018, .066, .014), vec3f(.098, .182, .024), young);
    // A leaf about to drop turns yellow. One in eight is enough.
    color = mix(color, vec3f(.42, .31, .035), step(.8, seed) * .62);
    let rib = (1. - smoothstep(.03, .16, w)) * (1. - .6 * t);
    color *= 1. + clear * (.55 * rib + .12 * w) - .12 * (1. - t);
    color = select(color * vec3f(1.35, 1.24, 1.05) + vec3f(.012, .014, .004), color, above);
    rough = .34 - .12 * wet;
    shade = mix(.62, 1., sat(.35 + .65 * t));
  } else {
    let seed = f32(v.id & 63u) * .37;
    let a = v.uv.y;
    let s = v.uv.z;
    let reach = select(vec2f(.0022, .012), vec2f(.003, .017), part == 3u);
    let clear = (1. - smoothstep(reach.x, reach.y, fine)) * smoothstep(.0, .3, dot(n, view));
    let bark = barkAt(part, v.uv, a, s, seed);
    if (clear > .01) {
      // Tilt the normal by the slope of the bark, measured along the
      // tube's own coordinates.
      let r1 = cross(dy, n);
      let r2 = cross(n, dx);
      let det = dot(dx, r1);
      let scale = sign(det) / max(1e-12, abs(det));
      let toA = (r1 * da.x + r2 * da.y) * scale;
      let toS = (r1 * ds.x + r2 * ds.y) * scale;
      let ha = barkAt(part, v.uv, a + .005, s, seed).height - bark.height;
      let hs = barkAt(part, v.uv, a, s + .0014, seed).height - bark.height;
      let depth = select(select(.0021, .0011, part == 2u), .0052, part == 3u);
      var tilt = depth * (toA * ha / .005 + toS * hs / .0014);
      tilt *= min(1., 1.5 / max(1e-4, length(tilt)));
      n = normalize(n - clear * tilt);
    }
    let blotch = noise(p.xz * 5.3 + p.y * 3.1 + seed * 9.);
    let patchy = noise(vec2f(p.x + p.z, p.y) * 13. + seed * 17.);
    let relief = mix(.5, bark.height, clear);
    if (part == 0u) {
      // Weathered grey plates over a red-brown inner bark.
      let old =
        mix(vec3f(.142, .112, .086), vec3f(.31, .274, .23), sat(.15 + .9 * relief + .5 * (blotch - .5)));
      let fresh = vec3f(.205, .098, .055);
      color = mix(old, fresh * (.7 + .6 * patchy), clear * .42 * (1. - smoothstep(.2, .42, bark.flake)));
      color = mix(color, fresh, .3 * v.uv.x);
      color = mix(color, vec3f(.4, .35, .275), clear * .4 * bark.pore);
      color *= 1. - .6 * clear * bark.crack;
      // Pale crustose lichen on the dry wood.
      color =
        mix(color, vec3f(.3, .325, .265), .42 * smoothstep(.66, .8, patchy) * smoothstep(.35, .7, height));
    } else if (part == 3u) {
      let warm =
        mix(vec3f(.135, .086, .046), vec3f(.29, .198, .112), sat(.1 + .8 * relief + .6 * (blotch - .4)));
      color = mix(warm, vec3f(.22, .2, .17), .4 * smoothstep(.5, .75, patchy));
      color *= 1. - .56 * clear * bark.crack;
      color = mix(color, color * vec3f(.86, .72, .62), v.uv.x);
    } else {
      // Palm roots start as dull straw and redden toward the living tip.
      color = mix(vec3f(.118, .075, .043), vec3f(.225, .152, .09), relief);
      color = mix(color, vec3f(.2, .079, .043), .65 * smoothstep(.35, .95, v.uv.x));
      color *= 1. - .4 * clear * bark.crack;
    }
    shade = mix(1., .58 + .62 * sat(relief), clear);
    // Moss settles on upper sides and in the cracks, thickest near the water.
    let damp = 1. - smoothstep(.1, select(.75, 1.1, part == 3u), height + .35 * (blotch - .5));
    let moss =
      select(1., .35, part == 2u)
        * sat(damp * (.45 + .6 * n.y) + .25 * clear * bark.crack * damp)
        * smoothstep(.3, .58, .6 * patchy + .4 * blotch);
    color =
      mix(
        color,
        mix(vec3f(.036, .058, .012), vec3f(.115, .15, .034), sat(relief + .4 * (patchy - .5))),
        .82 * moss,
      );
    let grain = patchy;
    let fiber = mix(.5, bark.flake, clear);
    // Three bands meet at the water: a fresh film that rides the waves,
    // a dark tide mark above it, and a green coat of algae underneath.
    let wave = moisture.x * g.waves.x;
    let wick = .045 + .09 * blotch + .03 * fiber + .05 * sat(moisture.y * .5) * g.waves.x;
    let liquid = openWater();
    film = g.fx.x * liquid * (1. - smoothstep(wick, wick + .045 + 2. * footprint, height - wave));
    let tide = liquid * (1. - smoothstep(.13 + .13 * blotch, .3 + .17 * grain, height));
    color = mix(color, color * vec3f(.53, .51, .43), .8 * tide);
    let coat =
      liquid
        * (1. - smoothstep(-.03, .12 + .1 * blotch, height))
        * smoothstep(.22, .7, .6 * blotch + .55 * grain);
    color = mix(color, vec3f(.034, .055, .016) * (.7 + .8 * fiber), .72 * coat);
    wet = max(max(wet, film), .35 * tide * g.fx.x);
    color *= 1. - .27 * film;
    // Wet bark glints on its ridges. Dry bark hardly shines at all.
    rough = mix(.96, .34, sat(wet));
    gloss = mix(.1, .2 + .4 * sat(relief), sat(wet)) * (1. - .8 * moss);
    // Clear shallow water throws moving light on the wood.
    if (height < 0.) {
      color *= stoneCaustic(p.xz);
    }
  }
  if (g.style.x == FANTASY) {
    color = patina(color, p, n, true);
  }
  if (g.style.x == GUILD) {
    n = normalize(mix(n, face, g.guild.x));
    color = guildPaint(color, p, true);
  }
  let snow =
    unmelted(p) * g.ice.z * smoothstep(.45, .9, n.y + .2 * noise(p.xz * 9.)) * smoothstep(-.01, .2, height);
  color = mix(color, vec3f(.79, .89, 1.), snow);
  rough = clamp(rough + g.finish.w, .06, 1.);
  let variance = (dot(dpdx(n), dpdx(n)) + dot(dpdy(n), dpdy(n))) * g.sampling.x * g.sampling.x;
  rough = sqrt(rough * rough + min(.12, variance * .14));
  let l = shadow(p + n * mix(.019, .006, g.stability.w));
  let rim = pow(1. - sat(dot(n, view)), 3.);
  let sky =
    select(
      g.ambient.x * skyTint() * (.22 + .17 * n.y) + vec3f(.011, .026, .028),
      skyTint() * (.3 + .16 * n.y),
      leaf,
    );
  let sun = sat(dot(n, g.sun.xyz));
  var lit = color * shade * (sky + lightColor() * l * .36 * sun) + rim * skyTint() * .012 * shade;
  lit += lightColor() * l * ggx(n, view, rough, .04) * gloss;
  if (leaf) {
    // Thin leaves pass some light on to those behind them.
    let through = mix(.22, 1., l);
    lit +=
      color * lightColor() * through * (leafGlint(n, view) + .07 * sat(-dot(n, g.sun.xyz))) * (1. - snow);
  } else {
    let bounce = max(0., dot(n, normalize(vec3f(-.4, .9, .2))));
    lit += color * shade * lightColor() * bounce * .09;
    let dir = reflect(-view, n);
    lit += environment(dir, rough) * max(0., dir.y + .3) * schlick(.04, sat(dot(view, n))) * gloss * sat(wet);
  }
  if (g.style.w == 2.) {
    lit *= .34;
  }
  if (finishShare(5.) > 0.) {
    lit += lavaBounce(p, n, view, color, rough) * finishShare(5.);
  }
  if (g.style.w == 12.) {
    lit += sluiceLight(p, n, view, color, rough, false);
  }
  lit += rig(p, n, view, color, rough) + strike(p, n, view, color) + fireLight(p, n, view, color, rough);
  if (part == 3u && g.neonPalm.x > 0.) {
    // The same silhouette and cross lines as the plain palm trunk.
    let t = v.uv.z / max(.1, (2.8 + 1.7 * hash(13.71 * f32(v.id & 63u) + .7)) * g.wild.y);
    let width = g.neonPalm.w;
    let thread = wireStroke(t * g.frond.y, length(ds) * g.frond.y / 3.6, .5 * width) * g.neonPalm.z;
    let line = sat(1.4 - 3.9 * abs(dot(v.normal, view)) / width) + .32 * thread;
    lit = luminous(lit, phosphor(g.neonPalm.y), .62 * sat(line), g.neonPalm.x);
  }
  if (modelView()) {
    lit = modelSurface(p, n, view, color, lit, vec3f(1.));
  }
  return
    gradeSample(
      vec4f(atmospheric(p, gradeTarget(lit, g.plantGrade)), select(113., 114., leaf)),
      Z_PLANTS,
      p.y,
      wet,
      v.motion,
      v.pos.xy,
    );
}
