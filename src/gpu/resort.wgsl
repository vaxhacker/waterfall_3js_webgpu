// Inlaid marks use the same linear bed depth as the contact mesh. Small
// enamel plates fade to their average once individual digits disappear.
fn resortDigit(uv: vec2f, index: u32) -> f32 {
  if (any(uv < vec2f(0.)) || any(uv >= vec2f(3., 5.))) {
    return 0.;
  }
  let bits = array<u32, 10>(31599u, 29850u, 29671u, 31207u, 18925u, 31183u, 31695u, 18727u, 31727u, 31215u);
  return f32((bits[min(index, 9u)] >> (u32(uv.x) + 3u * u32(uv.y))) & 1u);
}

fn resortPlate(p: vec3f, px: f32) -> vec2f {
  let run = g.resort.y + 3.26;
  let straight = run - 2. * g.resortShape.x;
  let repeat = straight / max(1., round(straight / 3.4));
  let station = g.resortShape.x + (floor((p.z + 3.26 - g.resortShape.x) / repeat) + .5) * repeat;
  let scale = min(.034, g.resortLines.w * .12);
  let at = (station - p.z - 3.26) * sign(p.x + .72);
  let across = abs(p.x + .72) - g.resort.x - min(.18, g.resortLines.w * .48);
  let edge = max(abs(at) - scale * 6.1, abs(across) - scale * 3.75);
  let plate = g.resortLines.y * (1. - smoothstep(-px, px, edge));
  if (plate <= 0.) {
    return vec2f(0.);
  }
  let reading = u32(round(10. * (g.resort.z - g.resort.w * station / run)));
  let uv = vec2f(at, across) / scale + vec2f(4.5, 2.5);
  let dotMark = select(0., 1., abs(uv.x - 4.5) < .55 && abs(uv.y - 4.5) < .55);
  let ink = dotMark + resortDigit(uv, reading / 10u) + resortDigit(uv - vec2f(6., 0.), reading % 10u);
  return vec2f(plate, mix(ink, .25, smoothstep(.38, .92, px / scale)));
}

// Shallow refracted light on the wet lining. Distort the ridges with
// the same analytic wave slopes used by the water and its shoreline.
// The separate focused-light pass adds its own spectral highlights.
fn poolLight(p: vec3f, px: f32) -> f32 {
  let amount = g.river.y * openWater() * (1. - smoothstep(.045, .22, px));
  if (amount <= 0.) {
    return 1.;
  }
  let bed = p.xz + p.y * (.36 * g.sun.xz + vec2f(.14, .17));
  let flow = poolSwell(bed).yz;
  let q = bed * 6.3 + flow * (2.1 - .42 * p.y);
  let curl = sin(q.yx * .81 + sin(q * .41));
  let trace = abs(sin(q + curl * 1.34) + .6 * curl.yx);
  let d = min(trace.x, trace.y);
  let w = .092 + min(.44, px * 4.2);
  let beam = (1. - smoothstep(.0, w, d)) * (.092 / w);
  let attenuation = smoothstep(.0, .26, -p.y) / (1. + p.y * p.y * .068);
  return 1. + amount * attenuation * (beam * .79 - .047);
}

fn resortMaterial(p: vec3f, n: vec3f, v: vec3f, finish: i32, footprint: f32) -> FoundrySurface {
  let px = max(.0003, footprint);
  let span = g.resort.y + 3.26;
  let abscissa = p.x + .72;
  let run = p.z + 3.26;
  let inside = abs(abscissa) <= g.resort.x + .001 && run >= 0. && run <= span;
  let side = abs(n.x) > abs(n.z);
  let slope = finish == 114 && n.y > .01 && n.z < 0.;
  let upper = abs(n.y) > .79 || slope;
  var u = select(vec3f(1., 0., 0.), vec3f(0., 0., 1.), side && !upper);
  var b = select(vec3f(0., 1., 0.), vec3f(0., 0., 1.), upper);
  var uv = vec2f(dot(p, u), dot(p, b));
  let radius = g.resortShape.x;
  // Lay courses in metres along the sloping bed and around each fillet.
  if (slope) {
    b = vec3f(0., -n.z, n.y);
    uv = vec2f(abscissa, run * g.resortShape.w);
  } else if (finish == 114 && !upper && inside) {
    let turn = radius - min(run, span - run);
    let across = radius + abs(abscissa) - g.resort.x;
    if (turn > 0. && across > 0. && abs(n.x * n.z) > .001) {
      let along = radius * atan2(turn, across);
      uv.x = select(radius - along, span - radius + along, run > span * .5);
      u = vec3f(n.z, 0., -n.x) * sign(abscissa);
    } else if (side) {
      uv.x = run;
    }
  }
  let cement = g.resortTile.w;
  let wear = g.resortGlaze.w;
  let trim = g.resortTrim.rgb;
  let seal = g.resortTile.z;
  let rim = g.resortLines.z;
  var normal = n;
  var glow = vec3f(0.);
  var pigment = vec3f(.48);
  var rough = .62;
  var metal = .02;
  let grit = noise(uv * vec2f(112., 57.));
  let streak = noise(uv * vec2f(5.83, 1.37));
  var stain = wear * (.27 + .57 * streak);
  if (finish >= 117 || (finish == 116 && p.y > rim + .13 && p.z > -3.25)) {
    if (finish == 117) {
      // Tubular steel catches a narrow sky highlight even in the shade.
      let r = reflect(-v, n);
      let shine = .21 + .65 * smoothstep(-.17, .08, r.y) + .37 * smoothstep(.6, .8, r.y);
      pigment = vec3f(.49, .58, .62) * shine;
      metal = .91;
      rough = .125;
      glow = pigment * (.055 + .32 * pow(sat(1. - abs(dot(v, n))), 3.));
    } else if (finish == 118) {
      let groove = fract(uv * vec2f(9.2, 21.));
      let fade = 1. - smoothstep(.009, .055, px);
      let rib = min(abs(groove.x - .5) * .76, abs(groove.y - .5));
      let raised = 1. - smoothstep(.028, .136, rib);
      let grid = mix(.37, raised, fade);
      pigment = vec3f(.172, .21, .236) * (.078 + grid * (.78 + .36 * grit));
      normal = normalize(n + b * fade * raised * sign(groove.y - .5) * .41);
      metal = .83;
      rough = .38;
    } else {
      let cloth = p.y > rim + .11 && p.z > -3.25 && length(n.xz) < .997;
      normal = select(n, -n, cloth && dot(v, n) < 0.);
      pigment = select(vec3f(.96, .91, .78), trim, finish == 119);
      glow = pigment * select(.052, .22, cloth);
      rough = select(.262, .726, cloth);
      stain *= select(.71, .13, cloth);
    }
  } else {
    let deck = finish == 116;
    let lip = finish == 115;
    let pitch = select(g.resortTile.x, max(.55, 2. * g.resortTile.x), deck);
    var tiled = uv / pitch;
    if (lip) {
      let across = abs(abscissa) - g.resort.x + radius;
      let nearEnd = run - span + radius;
      var distance = run;
      if (nearEnd > 0.) {
        let offset = span - radius;
        distance = offset + radius * 1.5707963 - across;
        if (across > 0.) {
          distance = offset + radius * atan2(nearEnd, across);
        }
      } else if (run < radius && across > 0.) {
        distance = radius * (1. - atan2(radius - run, across));
      }
      tiled = vec2f(.5, distance / .67);
    }
    let cell = fract(tiled) - .5;
    let d = .5 - abs(cell);
    let width = clamp(px / select(pitch, .67, lip), .002, 1.);
    let joint = select(.5 * g.resortTile.y, .008, lip);
    let fade = 1. - smoothstep(.127, .54, width);
    // Integrate a narrow mortar seam across a pixel. A subpixel joint
    // cannot darken half a tile just because it passes through its centre.
    let gap = clamp((joint + .5 * width - d) / width, vec2f(0.), vec2f(min(1., 2. * joint / width)));
    let cover = 1. - mix(vec2f(2. * joint), gap, fade);
    let fill = select(cover.x * cover.y, cover.y, lip);
    let edge =
      sign(cell) * (1. - smoothstep(vec2f(joint), vec2f(joint + .045), d)) * fade * min(1., .058 / width);
    normal = normalize(n + .17 * (u * edge.x + b * edge.y));
    let tile = noise(floor(tiled) * 3.714);
    let variation = .91 + .18 * mix(.5, tile, fade);
    let sand = vec3f(.342, .326, .287) * (.73 + .31 * streak + .22 * grit) * variation;
    let porcelain = select(g.resortGlaze.rgb, vec3f(.806, .704, .561), deck || lip) * variation;
    var glaze = porcelain * select(.74, .96, lip);
    if (finish == 114 && inside) {
      if (!upper && g.resortTrim.w > 0.) {
        let distance = abs(p.y + .021) - g.resortTrim.w * .5;
        let band = 1. - smoothstep(-px, px, distance);
        let keyline = 1. - smoothstep(.012 - px, .012 + px, abs(distance - .042));
        glaze = mix(glaze, trim * .72, max(band, keyline * .85));
      }
      let lanes = g.resortLines.x;
      if (lanes > 0. && ((upper && p.y < 0.) || !side)) {
        let period = 2. * g.resort.x / lanes;
        let along = abs(fract(abscissa / period + lanes * .5) - .5) * period;
        let toEnd = select(abs(p.y + .64), min(run, span - run) - min(1.51, span * .17), upper);
        let stem = max(along - min(.117, period * .127), select(-p.y - 1.57, -toEnd, upper));
        let crossbar = max(along - min(.52, period * .366), abs(toEnd) - .101);
        let ink = 1. - smoothstep(-px, px, min(stem, crossbar));
        glaze = mix(glaze, trim * .16, ink);
      }
      if (g.resortLamps.w > 0.) {
        let delta = resortLampDelta(p);
        let d2 = dot(delta, delta);
        let warmth = .097 / (.19 + d2);
        glow = g.resortLamps.rgb * glaze * warmth;
        if (side && !upper) {
          let r = g.resortShape.z;
          let distance = sqrt(d2);
          let bezel = 1. - smoothstep(r - px, r + px, distance);
          let lens = 1. - smoothstep(.71 * r - px, .71 * r + px, distance);
          let rimLight = 1. - smoothstep(.044 * r, .11 * r + px, abs(distance - .83 * r));
          glaze = mix(glaze, vec3f(.108, .139, .144) + .54 * rimLight, bezel);
          glow += g.resortLamps.rgb * (lens * 3.48 + bezel * .029);
        }
      }
    }
    let grout = vec3f(.126, .135, .127) * (.68 + .31 * streak);
    pigment = mix(grout, mix(glaze, sand, cement), fill);
    if (finish == 114 && inside && p.y < 0.) {
      let light = poolLight(p, px);
      pigment *= light;
      glow *= mix(1., light, .41);
    }
    if (lip && upper && run > radius && run < span - radius && g.resortLines.y > 0.) {
      let plate = resortPlate(p, px);
      pigment = mix(pigment, mix(vec3f(.92, .93, .88), vec3f(.012, .035, .044), plate.y), plate.x);
    }
    let wetline = 1. - smoothstep(0., .42, abs(p.y));
    stain *= .24 + .86 * wetline + .54 * (1. - fill) + .25 * cement;
    rough = mix(.72, .128, seal * fill * (1. - .85 * cement));
    metal = .07 * seal * fill;
  }
  if (wear > 0.) {
    let oxide = smoothstep(.14, .81, stain * (.46 + streak + .43 * grit));
    let iron = vec3f(.34, .072, .022) * (.48 + .84 * grit);
    pigment = mix(pigment, iron, oxide);
    rough = mix(rough, .79, oxide);
    metal *= 1. - oxide;
  }
  return FoundrySurface(pigment, normal, rough, metal, glow);
}
