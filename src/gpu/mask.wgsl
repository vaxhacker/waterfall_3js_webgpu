// Filter a thin, incised line at distance. A shallow shoulder catches
// raking light even where the core of the cut is less than a pixel wide.
fn maskLine(d: f32, r: f32, aa: f32) -> f32 {
  return (1. - smoothstep(max(0., r - aa), r + aa, abs(d))) * min(1., 2. * r / (r + aa));
}

fn fossilFinish(p: vec3f, n: vec3f, code: f32, wet: f32, px: f32) -> FoundrySurface {
  let iris = hallTint(g.carving.z, .977);
  let rib = code > 231.5;
  let bed = sat(select(code - 220., code - 232., rib));
  let inside = select(smoothstep(.052, .71, bed), bed, rib);
  let scale = max(.01, g.patina.z);
  let local = (p - g.maskOrigin.xyz) / scale;
  let x = local.x / g.maskOrigin.w;
  let a = abs(x);
  let stretch = g.fossil.x;
  let height = local.y / (.74 + .26 * stretch);
  let rise = 1. + .68 * (stretch - 1.);
  let level = min(2.67, height) + max(0., height - 2.67) / rise;
  let y = level - .056 * g.fossil.y * x * smoothstep(2.67, 3.88, level) / rise;
  let q = vec3f(x, y, local.z);
  let aa = clamp(px / scale, .001, .29);
  let detail = 1. - smoothstep(.015, .069, aa);
  let age = g.patina.y;
  let ink = g.patina.x;
  // Two non-parallel projections keep the bone grain short around
  // the curve of the temple and inside a socket.
  let uv = vec2f(x + .613 * q.z, y - .28 * q.z);
  let tilt = vec2f(.49 * x - .71 * q.z, .37 * x + y + .36 * q.z);
  let stone = fbm(uv * 1.76);
  let grain = noise(tilt * 8.5 + stone * 1.6);
  let pores = mix(.5, noise(uv * 31. + tilt.yx * 4.1), detail);
  let grainEdge =
    vec2f(
      noise(tilt * 8.5 + stone * 1.6 + vec2f(.43, 0.)),
      noise(tilt * 8.5 + stone * 1.6 + vec2f(0., .43)),
    ) - grain;
  let chips = smoothstep(.53, .72, .37 * stone + .41 * grain + .26 * pores);
  let face = smoothstep(-.37, .72, q.z);
  let front = smoothstep(-.5, .31, y) * face;

  // Three fitted joints around the crown, one fork running down to
  // the brow, and hairline fractures from the lower orbital margins.
  let saw = abs(fract(vec2f(3.72, 11.37) * y + vec2f(.17, .46)) - .5) - .25;
  let wander = .184 * saw.x + .106 * saw.y + (grain - .5) * .091 + (pores - .5) * .086;
  let trunk = .132 - 1.103 * max(0., 3.51 - y) + .73 * max(0., y - 3.51) - .224 * abs(y - 3.2);
  let vault = x - .492 + trunk + 2.49 * max(0., 3.213 - y) + wander;
  let branch = x - .419 - 1.638 * (y - 3.464) + .67 * max(0., y - 3.72) + wander;
  let crown = q.z + .33 + .21 * (y - 3.65) + .31 * (a - 1.) + wander;
  let lower = a - 1.331 - .611 * (y - 1.) + .64 * max(0., y - 1.197) + wander * .637;
  let crest = smoothstep(2.62, 3.33, y);
  let fork = maskLine(branch, .014, aa) * smoothstep(3.391, 3.5, y) * (1. - smoothstep(3.92, 4.17, y));
  let joint =
    max(fork, max(maskLine(vault, .024, aa) * smoothstep(-.96, .02, q.z), maskLine(crown, .019, aa)));
  let cheek = maskLine(lower, .014, aa) * (1. - smoothstep(1.51, 1.79, y)) * smoothstep(.32, .83, y);
  let side = smoothstep(1.08, 1.62, a) * (1. - smoothstep(-.54, .12, q.z));
  let temporal = length(vec2f((q.z + .919 + .219 * (y - 2.22)) / 1.118, (y - 2.087 + .106 * q.z) / .89));
  let parietal = maskLine(temporal - 1.189 + .64 * wander, .015, aa) * smoothstep(1.72, 2.21, y);
  let seam = max(max(crest * joint, cheek * front), .74 * side * parietal) * g.fossil.z;
  let furrow = maskLine(vault, .056, aa) * crest * front * sign(vault) * g.fossil.z;

  // Short runs of parallel cuts under the orbit and along the jaw.
  // Slight changes in pressure interrupt the lines at the highlights.
  let asym = g.fossil.y * sign(x);
  let size = g.maskShape.x * (1. + .106 * asym);
  let dx = a - .996 - .05 * asym;
  let eye = vec2f(dx, y - 2.04 - .178 * asym - .096 * dx) / size;
  let distance = length(eye * vec2f(.92, 1.03));
  let lids = smoothstep(.61, .741, distance) * (1. - smoothstep(.913, 1.363, distance)) * front;
  let vaultArc = y - .239 * a * a + .61 * max(0., a - 1.18) + .038 * grain;
  let brows = smoothstep(2.72, 3.01, y) * (1. - smoothstep(3.12, 3.88, y)) * front;
  let ridges = distance + .117 * eye.x * eye.x + .026 * grain + .009 * pores;
  let ruling = maskLine((fract(ridges * 10.4) - .5) / 10.4, .016, aa / size);
  let forehead = maskLine((fract(vaultArc * 9.7) - .5) / 9.7, .012, aa);
  let arc = maskLine((fract((temporal + .019 * grain) * 9.3) - .5) / 9.3, .012, aa);
  let temple = arc * side * smoothstep(.361, .878, temporal) * (1. - smoothstep(.887, 1.308, temporal));
  let jaw = g.maskShape.z;
  let bend = y + .82 * jaw + .926 * (a - 1.393) * (a - 1.393) - .27 * q.z + .047 * grain + .107 * stone;
  let fan = maskLine((fract(bend * 7.9) - .5) / 7.9, .014, aa);
  let angle = smoothstep(1.29, 1.68, a) * smoothstep(-1.6, .27, q.z);
  let strokes =
    angle * fan * (1. - smoothstep(-.53 * jaw, .42, y)) * smoothstep(.22, .78, .63 * pores + .53 * grain);
  let lines = max(max(ruling * lids, .81 * forehead * brows), max(.77 * temple, .69 * strokes));
  let pressure = smoothstep(.21, .74, .47 * grain + .29 * stone + .34 * pores);
  let graving = lines * (1. - smoothstep(.21, .79, n.y)) * (.37 + .74 * pressure) * detail;
  let streak = maskLine(noise(tilt * vec2f(1.84, 4.9) + stone) - .41, .025, aa * 4.);
  let etch = ink * (1.15 * graving + .26 * streak * chips + .34 * chips * detail);
  let poreShade = age * (.39 * stone + .24 * grain + .24 * (1. - sat(n.y + .49)) + .28 * chips);
  let albedo = hallTint(g.carving.x, g.carving.y) * (.96 + .053 * n.y);
  let sockets = g.maskShape.w;
  let pitch = (1. + .853 * asin(min(1., a / 1.402))) * sockets;
  let palate =
    smoothstep(.0, .18, y)
      * (1. - smoothstep(.24, .79, y))
      * smoothstep(.18, .57, q.z)
      * (1. - smoothstep(1.18, 1.36, a));
  let root = maskLine(fract(.5 * pitch + .5) - .5, .102, aa * .47 * sockets) * palate * step(.5, sockets);
  let polished = maskLine(vault - .041, .012, aa) * crest * front * detail * g.fossil.z;
  let carved = 1. - .88 * sat(seam + etch + .63 * root);
  let base = albedo * (1. - .86 * min(1., poreShade)) * (carved + .32 * polished);
  let rim = maskLine(bed - .718, .119, .016 + 1.73 * aa);
  let lamp = rim * (.12 + .71 * pressure + .33 * chips);
  let weather = select(1., .78, rib) * mix(1., .66, smoothstep(.0, 1., -y));
  let color = mix(base * weather * (1. - .24 * wet), vec3f(.002), inside);
  let glimmer = select(seam * (.31 + .83 * grain), smoothstep(.066, .36, bed) * (.11 + .44 * pressure), rib);
  let glow = iris * (g.carving.w * .62 * lamp * select(1., 0., rib) + g.fossil.w * .94 * glimmer);
  let rough = .51 - .28 * wet + .18 * inside + .11 * poreShade;
  let bump =
    vec3f(-.41 * furrow, 0., 0.) + vec3f(grainEdge, .47 * grainEdge.x - .71 * grainEdge.y)
      * (.084 + .23 * chips)
      * age
      * detail;
  return FoundrySurface(max(vec3f(.003), color), normalize(n + bump), rough, .014, glow);
}

// A carved face uses one continuously shaded surface for exposed stone
// (220) and the depths of the orbital and nasal cavities (221).
fn maskFinish(p: vec3f, n: vec3f, code: f32, wet: f32, px: f32) -> FoundrySurface {
  if ((code < 221.5 && g.patina.w == 0.) || (code > 231.5 && code < 232.5)) {
    return fossilFinish(p, n, code, wet, px);
  }
  let finish = select(code, code - 8., code > 232.5);
  let tint = hallTint(g.carving.x, g.carving.y);
  let accent = hallTint(g.carving.z, .96);
  let q = (p - g.maskOrigin.xyz) / max(.01, g.patina.z);
  let uv = q.xy + vec2f(.34, .51) * q.z;
  let footprint = px / max(.01, g.patina.z);
  let fleck = mix(noise(uv * 14.), .5, smoothstep(.022, .082, footprint));
  let mottling = fbm(uv * 1.9);
  let vein = noise(uv * vec2f(1.35, 4.7) + mottling * 3.1) + .12 * fleck;
  let etching = (1. - smoothstep(.006, .069, abs(vein - .557))) * (1. - smoothstep(.01, .068, footprint));
  let stain = g.patina.y * (.4 * mottling + .28 * fleck + .27 * (1. - sat(n.y + .58)));
  let cavity = sat(finish - 220.);
  let inside = smoothstep(.04, .77, cavity);
  let bone = tint * max(.075, .92 - .91 * stain - .39 * g.patina.x * etching) * (.92 + .08 * n.y);
  var color = mix(bone, vec3f(.008, .005, .005), inside);
  var rough = .49 - .23 * wet + .21 * inside + .13 * stain;
  var metal = .03;
  var glow = g.carving.w * accent * .22 * inside * (1. - smoothstep(.66, 1., cavity));
  let armor = select(0., 1., g.patina.w > 0.);
  if (finish > 226.5) {
    // The broad ribs have dark patina. Wear leaves the narrower gold
    // returns burnished, with the same lamp and sky reflections as the gate.
    let tarnish =
      g.patina.y * smoothstep(.43, .72, .68 * mottling + .22 * fleck + .21 * (1. - sat(n.y + .63)));
    let alloy = mix(tint * vec3f(.69, .53, .34), vec3f(.019, .117, .106), tarnish);
    color = alloy * (.79 + .31 * mottling - .21 * g.patina.x * etching);
    metal = .53 - .36 * tarnish;
    rough = .37 + .15 * tarnish - .13 * wet;
    glow = vec3f(0.);
    if (finish > 229.5) {
      color = accent * (.26 + .27 * mottling);
      metal = .12;
      rough = .24;
      glow = accent * g.carving.w * select(.11, .95, finish > 230.5);
    } else if (finish > 228.5) {
      color = mix(tint, vec3f(1., .61, .21), .35) * (.87 - .17 * tarnish);
      metal = .7;
      rough = .29 + .08 * stain;
    } else if (finish > 227.5) {
      color = mix(vec3f(.007, .012, .019), alloy, .049);
      rough = .59;
      metal = .16;
    }
  } else if (finish > 221.5 && finish < 224.5) {
    let iris = smoothstep(.318, .522, finish - 222.);
    let pupil = smoothstep(1.29, 1.52, finish - 222.);
    let shell = vec3f(.95, .877, .692) * mix(.1, 1., smoothstep(221.65, 222., finish));
    color = mix(shell, accent * (.57 + .48 * fleck), iris);
    color = mix(color, accent * (.29 + .4 * fleck), armor);
    color = mix(color, vec3f(.007, .004, .006), pupil * (1. - .84 * armor));
    glow = accent * g.carving.w * mix(iris * (1. - pupil), .58 + .86 * iris, armor);
    rough = .16 + .085 * armor;
  } else if (finish >= 224.5 && finish < 225.5) {
    let neck = smoothstep(.204, .452, finish - 225.);
    let chisel = vec2f(q.x / g.maskOrigin.w * .96 + q.z * .63, q.y) * vec2f(34., 3.2);
    let streak = mix(noise(chisel + vein * .73), .5, smoothstep(.012, .055, footprint));
    // Fine cracks run down from the sockets and take the same
    // ochre deposit as the worn cutting edges.
    let split = fract(.106 * chisel.x + .213 * vein + .173 * q.y + .056 * fleck) - .5;
    let chip = maskLine(split, .042, 4. * footprint) * smoothstep(.234, .694, mottling);
    let age = g.patina.y;
    let shell = mix(tint, vec3f(.97, .873, .63), .69) * (.66 - .61 * stain + .49 * streak);
    let residue = sat(.79 * chip + .91 * smoothstep(.106, .303, finish - 225.));
    let enamel = mix(shell, shell * vec3f(.69, .43, .32), age * residue);
    color = mix(enamel, vec3f(.057, .027, .015), neck) * (1. - .21 * wet);
    rough = .31 - .17 * wet + .13 * age * residue;
  } else if (finish >= 225.5) {
    color = vec3f(1.);
    glow = vec3f(1.4);
  } else {
    color *= 1. - armor * .77;
    metal += armor * .27 * (1. - inside);
    glow *= 1. - armor;
  }
  return FoundrySurface(max(vec3f(.003), color), n, rough, metal, glow);
}
