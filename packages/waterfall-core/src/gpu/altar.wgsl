// Stone, foil and cut light use the same world coordinates in both passes.
// Basalt inherits the local bed. Clouds and veins run through the block,
// including the angled faces, and fade as the grain goes below a pixel.
struct AltarSurface {
  base: vec3f,
  normal: vec3f,
  rough: f32,
  metal: f32,
  glow: vec3f,
}

fn slabColor(h: f32) -> vec3f {
  return clamp(abs(fract(h + vec3f(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., vec3f(0.), vec3f(1.));
}

// Unrotate the world sample into the slab. The second-smallest face
// distance traces its twelve edges, including the short sides and lid.
fn monolithSurface(p: vec3f, face: vec3f, pixel: f32) -> AltarSurface {
  let size = g.slab[0];
  let tint = g.slab[1];
  let finish = g.slab[2];
  let trim = g.slab[3];
  let scan = g.slab[4];
  let beat = g.slab[5];
  let center = p.xz - vec2f(-.52, 3.14);
  let axis = vec2f(cos(tint.x), sin(tint.x));
  let q = vec3f(dot(center, axis), p.y - size.w, dot(center, vec2f(-axis.y, axis.x)));
  let edges = max(vec3f(0.), vec3f(size.x - abs(q.x), min(q.y, size.y - q.y), size.z - abs(q.z)));
  let edge = max(min(edges.x, edges.z), min(edges.y, max(edges.x, edges.z)));
  let aa = max(.0005, pixel * .55);
  let rim = trim.x * exp(-edge / max(aa, trim.y)) * min(1., trim.y / aa);
  let u = q.x / (size.x * 2.) + .5;
  let slot = abs(fract(u * trim.z) - .5) * size.x * 2. / trim.z;
  let slit =
    trim.w
      * (1. - smoothstep(scan.x * .5 - aa, scan.x * .5 + aa, slot))
      * min(1., scan.x / aa)
      * smoothstep(.7, .98, abs(dot(face.xz, vec2f(-axis.y, axis.x))));
  let phase = fract(q.y / size.y * scan.w - scan.z) - .5;
  let band = scan.y * exp(-phase * phase / (beat.x * beat.x)) * (1. - abs(face.y));
  let light = slabColor(finish.w) + .045;
  let pulse = 1. - beat.y * (.5 - .5 * cos(2. * PI * beat.z));
  let glow = light * (rim + slit + band) * pulse;
  let grain = noise((q.xy + q.z * vec2f(.83, .45)) * 162.) - .5;
  let body = mix(vec3f(1.), slabColor(tint.z), tint.w) * (.001 + .68 * tint.y * tint.y);
  let base = body * (1. + grain * finish.z * (1. - smoothstep(.003, .018, pixel)));
  return AltarSurface(base, face, mix(.94, .048, finish.x), finish.y, glow);
}

fn altarSurface(
  p: vec3f,
  face: vec3f,
  shade: f32,
  pixel: f32,
  fine: f32,
  blotch: f32,
  snow: f32,
  base: vec3f,
  n: vec3f,
  rough: f32,
  metal: f32,
) -> AltarSurface {
  if (g.slab[5].w > .5) {
    return monolithSurface(p, face, pixel);
  }
  var s = AltarSurface(base, n, rough, metal, vec3f(0.));
  let stone = i32(g.altarFinish.w);
  let clear = 1. - snow;
  let detail = 1. - smoothstep(.009, .041, pixel);
  // Sculpted forms pack the stone value in the fractional part. The
  // only separate material is the water held in the Chac Mool's bowl.
  let hewn = shade >= 2.;
  let level = select(shade, fract(shade), hewn);
  if (shade >= 3.) {
    return AltarSurface(vec3f(.025, .15, .14), face, .09, .18, vec3f(0.));
  }
  if (hewn && stone <= 1) {
    let rock = select(vec3f(.232, .228, .218), vec3f(.59, .513, .398), stone == 1);
    let foot = .66 + .34 * smoothstep(.07, .55, p.y + .09 * blotch);
    let seam = 1. - .32 * exp(-28. * min(abs(p.y - 1.56), abs(p.y - .375)));
    let slab =
      dressedStone(
        p,
        face,
        normalize(mix(face, n, .22)),
        rock * foot * seam,
        pixel,
        .86 * (1. - smoothstep(.009, .032, pixel)),
        false,
        false,
        0.,
      );
    s.base = mix(base, slab.base, clear);
    s.normal = normalize(mix(n, slab.normal, clear));
    s.rough = mix(rough, .76, clear);
    s.metal = metal * snow;
  } else if (stone > 0) {
    let uv = p.xy + vec2f(.61, -.39) * p.z;
    let cloud = noise(uv * 3.1) + .32 * noise(uv * 9. + blotch);
    let seam = sin(dot(p, vec3f(8., 7., 6.)) + 7. * cloud + fine);
    let thread = (1. - smoothstep(.03, .31, abs(seam))) * detail;
    var tint = vec3f(.016, .014, .037) + vec3f(.064, .05, .097) * thread;
    var gloss = .13;
    var alloy = .05;
    if (stone == 1) {
      tint = mix(vec3f(.97, .90, .76), vec3f(.63, .41, .235), .66 * cloud + .32 * thread);
      gloss = .38;
    } else if (stone == 2) {
      // Concentric, dark and pale growth bands in the copper ore.
      let bands = .5 + .5 * sin(36. * cloud + 4. * seam);
      let jade = mix(.44, bands * bands, detail);
      tint = mix(vec3f(.014, .14, .092), vec3f(.044, .331, .191), jade) + vec3f(.043, .094, .053) * thread;
      gloss = .24;
    } else if (stone == 3) {
      let oxide = smoothstep(.75, 1.08, cloud + .19 * blotch - .21 * step(.845, level));
      tint = mix(vec3f(.57, .248, .079), vec3f(.026, .168, .133), oxide);
      gloss = .29 + .32 * oxide;
      alloy = .72 - .59 * oxide;
    }
    s.base = mix(base, tint * (.74 + .22 * blotch + .24 * fine), .97 * clear);
    s.normal = normalize(mix(n, face, .68 * clear));
    s.rough = mix(rough, gloss, clear);
    s.metal = mix(metal, alloy, clear);
  }

  // Cut a linked lozenge frieze into the vertical plinth and coping.
  // The outer shoulder catches the light even on ungilded stone.
  let q = p.xy - vec2f(-.52, .88);
  let belt = min(abs(p.y - 1.465), abs(p.y - .183));
  let run = select(p.z - 3.14, q.x, abs(face.z) > .5);
  let tooth = abs(fract(6. * run + .5) - .5);
  let edge = abs(belt + .076 * tooth - .038);
  let border = select(detail, 0., hewn) * (1. - step(.1, abs(face.y)));
  let cut = border * (1. - smoothstep(.003, .010, edge));
  let lip = border * (1. - smoothstep(.008, .016, edge));
  let line = min(abs(p.y - 1.372), abs(p.y - .393));
  let band = 1. - smoothstep(.022, .038 + min(.036, pixel), line);
  let leaf = max(max(step(.845, level), band), lip) * g.altarFinish.z * clear;
  s.base = mix(s.base, vec3f(.925, .541, .139) * (.7 + .4 * fine), leaf);
  s.base *= 1. + clear * (.44 * lip - .99 * cut);
  s.rough = mix(s.rough, .206, leaf);
  s.metal = mix(s.metal, .76, leaf);

  // Keep the seal on the tablet. A projecting lip can receive a wash
  // of its light but must never carry a second copy of the inscription.
  var light = 0.;
  var core = 0.;
  let reach = length(q) - ALTAR_RADIUS * g.altarCut.z;
  if (reach < .58 && p.z > 3.1) {
    var d = abs(reach);
    // The plain pentagram has no enclosing circle, even in the light spill.
    if (reach < 0. || i32(g.altarCut.x) == ALTAR_PENTAGRAM) {
      d = altarDistance(q / g.altarCut.z) * g.altarCut.z;
    }
    light = .063 * exp(-d * 4.5 - abs(p.z - 3.74) * 3.);
    if (abs(p.z - 3.74) < .001 && face.z > .99) {
      // Broaden subpixel strokes without increasing their energy.
      let stroke = g.altarCut.y / 68.;
      let width = max(stroke, .42 * pixel);
      let channel = exp(-d / width) * stroke / width;
      light += channel;
      core = channel * channel;
      // The groove remains in the stone when the light goes out.
      let aa = clamp(pixel * .54, .002, .025);
      let groove = 1. - smoothstep(1.4 * stroke - aa, 1.4 * stroke + aa, d);
      let rim = detail * (1. - smoothstep(.003, .011, abs(d - 1.9 * stroke)));
      s.base *= 1. - .82 * clear * groove * min(1., 1.4 * stroke / aa);
      s.base += vec3f(.19, .17, .13) * clear * rim;
      s.rough = mix(s.rough, .2, clear * rim);
    }
  }
  if (g.nocturne.z > 0.) {
    let trim = exp(-abs(p.y - 1.424) * 50.) + .7 * exp(-abs(p.y - .35) * 54.);
    light += (.19 * trim + .032 * cut) * g.altarFinish.y;
    let hue = abs(fract(g.altarFinish.x + vec3f(0., 2. / 3., 1. / 3.)) * 6. - 3.);
    let ink = 1.65 * clamp(hue - 1., vec3f(0.), vec3f(1.)) + vec3f(0., .034, .004);
    let pulse = 1. - g.altarCut.w + g.altarCut.w * sin(g.eye.w * 2.4);
    s.glow = g.nocturne.z * (ink * light + vec3f(.34, .26, .18) * core) * pulse;
  }
  return s;
}
