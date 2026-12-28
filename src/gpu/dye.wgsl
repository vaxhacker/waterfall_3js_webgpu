@group(0) @binding(12) var dyeMap: texture_2d<f32>;

// The left third is the unrolled river and jet. Flight time has the same
// interpolation as the mesh, even at the shared release row. The remaining
// square covers the pool in world XZ. Keep the bilinear taps inside each.
// Twenty more rows of texels below them list and map the landing eddies.
fn dyeSample(uv: vec2f, pool: bool) -> vec4f {
  let size = vec2f(textureDimensions(dyeMap));
  let pixel = .5 / size;
  let foot = 1. - 20. / size.y;
  let start = select(0., 1. / 3., pool);
  let end = select(1. / 3., 1., pool);
  let p = vec2f(mix(start, end, uv.x), uv.y * foot);
  return textureSampleLevel(dyeMap, linear, clamp(p, vec2f(start, 0.) + pixel, vec2f(end, foot) - pixel), 0.);
}

// Smooth each component of the repeatable random texture before bending
// the finer filaments. All octave frequencies are integers so the three
// signed travel clocks can wrap without a seam.
fn dyeNoise(p: vec2f) -> vec4f {
  let t = fract(p);
  let q = floor(p) + .5 + t * t * (3. - 2. * t);
  return textureSampleLevel(grain, linear, q / 512., 0.) - .5;
}

fn dyeEddy(p: vec2f, detail: f32) -> vec4f {
  let a = dyeNoise(p);
  let b = dyeNoise(2. * p + 2.47 * a.yx + 31.);
  let c = dyeNoise(5. * p + 4.13 * a.wz + 2.11 * b.xy - 17.);
  return a + .51 * b + (.09 + .15 * detail) * c;
}

// Unwind each landing eddy in turn. Its center turns furthest and its rim
// stays put. A round one rolls the edge of a filament into a spiral. A long
// one with less turn lays it in a fold. Carry the pixel's footprint through
// every twist along two directions, to soften what a winding squeezes.
// A map of 16 by 16 cells names the eddies near each place, in their order.
// Each twist moves the point, so go on from there in the cell it lands in.
struct DyeRoll {
  q: vec2f,
  across: vec2f,
  along: vec2f,
}

fn dyeBank(start: DyeRoll, row: i32) -> DyeRoll {
  var roll = start;
  let area = textureLoad(dyeMap, vec2i(0, row), 0);
  let scale = 16. / max(area.zw - area.xy, vec2f(1e-4));
  var cell = -1;
  var place = 0;
  var last = 0;
  var names = vec4f(0.);
  var full = false;
  for (var step = 0; step < 900; step++) {
    if (place == 0) {
      if (any(roll.q <= area.xy) || any(roll.q >= area.zw)) {
        break;
      }
      let c = clamp(vec2i((roll.q - area.xy) * scale), vec2i(0), vec2i(15));
      cell = c.y * 16 + c.x;
    }
    var i = last + 1;
    if (!full) {
      if (place >= 32) {
        break;
      }
      if ((place & 3) == 0) {
        names = textureLoad(dyeMap, vec2i(cell, row + 2 + (place >> 2u)), 0);
      }
      let name = i32(names[place & 3]);
      place++;
      if (name == 0) {
        break;
      }
      if (name < 0) {
        full = true;
      } else {
        if (name <= last) {
          continue;
        }
        i = name;
      }
    }
    if (i > 240) {
      break;
    }
    last = i;
    let eddy = textureLoad(dyeMap, vec2i(i, row), 0);
    if (eddy.z <= 0.) {
      break;
    }
    let far = roll.q - eddy.xy;
    if (dot(far, far) >= eddy.z * eddy.z) {
      continue;
    }
    let shape = textureLoad(dyeMap, vec2i(i, row + 1), 0); // stretch, axis, rest of xz
    let center = eddy.xy + shape.zw;
    let u = vec2f(cos(shape.y), sin(shape.y));
    let long = vec2f(1. / shape.x, shape.x);
    let frame = mat2x2f(u.x * long.x, -u.y * long.y, u.y * long.x, u.x * long.y);
    let back = mat2x2f(u.x * long.y, u.y * long.y, -u.y * long.x, u.x * long.x);
    let e = frame * (roll.q - center);
    let radius = eddy.z / shape.x;
    let rim = 1. - dot(e, e) / (radius * radius);
    if (rim <= 0.) {
      continue;
    }
    let turn = eddy.w * rim * rim;
    let c = cos(turn);
    let s = sin(turn);
    let spin = mat2x2f(c, s, -s, c);
    let shear = -4. * eddy.w * rim / (radius * radius) * vec2f(-e.y, e.x);
    let a = frame * roll.across;
    let b = frame * roll.along;
    roll.across = clamp(back * (spin * (a + dot(e, a) * shear)), vec2f(-32.), vec2f(32.));
    roll.along = clamp(back * (spin * (b + dot(e, b) * shear)), vec2f(-32.), vec2f(32.));
    roll.q = center + back * (spin * e);
    place = 0;
    full = false;
  }
  return roll;
}

// The pool's eddies first, then the smaller ones at the splash.
fn dyeCurl(p: vec2f, span: f32) -> DyeRoll {
  let row = i32(textureDimensions(dyeMap).y) - 20;
  let first = DyeRoll(p, vec2f(span, 0.), vec2f(0., span));
  return dyeBank(dyeBank(first, row), row + 10);
}

// The material lines carry the path, concentration and large folds.
// Resolve finer eddies in metres, moving with each part of the stream.
// Pin the source and carry its upstream phase over the lip.
fn dyeStain(track: vec2f, pool: bool, span: f32, tap: vec2f, strain: f32) -> vec4f {
  let distance = select(vec2f(g.dyeScale.y, max(0., g.channel.x) + g.dyeB.w), vec2f(g.dyeA.w), pool);
  let at =
    select(vec2f(track.x * g.dyeScale.y, track.y + max(0., g.channel.x)), track + vec2f(0., 12.), pool);
  let uv = vec2f(.5, 0.) + at / distance;
  let detail = 1. - smoothstep(.012, .097, span);
  let stir = g.dyeTravel.w * min(1., 1.63 * g.dyeScale.z);
  if (stir < .001 && strain == 0.) {
    return dyeSample(uv, pool);
  }
  var curl = vec4f(0.);
  var scale = vec2f(0.);
  if (pool) {
    let p = vec2f(1.68, 1.16) * track + vec2f(0., -g.dyeTravel.z);
    // Stretch the incoming water into the spaces between dense strands.
    // The second scale is carried by the same wrapping dye clock.
    let shear = dyeNoise(vec2f(2.2, 1.) * p);
    curl = dyeEddy(p + shear.yx * (.48 * stir), detail);
    curl = vec4f(curl.xy + .57 * shear.zw * (1. - g.dye.w), curl.zw);
    scale = vec2f(.82, 1.16) * (.47 + .21 * min(2., g.raft.y));
  } else {
    let turn = smoothstep(0., 1.35, track.y);
    if (turn < 1.) {
      curl = dyeEddy(vec2f(2.8 * at.x, 2. * (track.y - g.dyeTravel.x)), detail);
    }
    if (turn > 0.) {
      let jet = dyeEddy(vec2f(5.7 * at.x, track.y - g.dyeTravel.y), detail);
      curl = mix(curl, jet, turn);
    }
    let lifted = smoothstep(.015, .58, abs(track.y + g.dyeScale.x));
    let turbulence = min(1.6, mix(g.upstream.x, g.fallMotion.y, turn));
    scale = mix(vec2f(.38, .34), vec2f(.21, .64), turn) * lifted * turbulence;
  }
  let drift = stir * scale / distance;
  let here = uv + drift * curl.xy;
  let core = dyeSample(here, pool);
  let wisp = dyeSample(here + vec2f(.47, .84) * drift * curl.zw, pool);
  var sample = mix(core, wisp, .15 + .27 * g.dyeScale.w);
  if (strain > 0.) {
    // Average pigment and phase together across a compressed fold.
    // Offset in the atlas so all taps share the same turbulent motion.
    let d = tap / distance;
    let sides = dyeSample(here - d, pool) + dyeSample(here + d, pool);
    sample = mix(sample, .5 * sides, .58 * strain);
  }
  return sample;
}

// A folded cord can cross the water several times in a single release.
// Integrate its incoming colour over the last part of the fall.
// Keep concentration and phase together so the veins do not pulse as
// a short piece crosses the end of the atlas.
fn dyeArrival(x: f32) -> vec4f {
  if (g.sugar.w <= 0.) {
    return dyeSample(vec2f(x, .987), false);
  }
  let near = dyeSample(vec2f(x, .989), false);
  let mid = dyeSample(vec2f(x, .962), false);
  let far = dyeSample(vec2f(x, .931), false);
  return mix(near, .36 * near + .42 * mid + .22 * far, g.sugar.w);
}

// Project the arriving jet onto the pool, inside the
// twists. The contact strip feeds the two tight rolls immediately, even
// between deposition steps. Only the part actually dyed above can feed it.
fn dyeImpact(at: vec2f, span: f32, pigment: vec4f, strength: f32) -> vec4f {
  let row = i32(textureDimensions(dyeMap).y) - 20;
  let line = textureLoad(dyeMap, vec2i(241, row), 0);
  let across = line.zw - line.xy;
  let width = max(.001, length(across));
  let u = across / width;
  let ahead = vec2f(-u.y, u.x);
  let center = .5 * (line.xy + line.zw);
  let relative = at - center;
  if (abs(dot(relative, ahead)) > 1.2 || abs(dot(relative, u)) > .5 * max(width, g.dyeScale.y) + .65) {
    return pigment;
  }
  let swing = textureLoad(dyeMap, vec2i(242, row), 0);
  let radius = textureLoad(dyeMap, vec2i(243, row), 0).x;
  var delta = relative;
  // Invert the same pitch and swing as syrupFoot on the stored landing.
  for (var i = 0; i < 2; i++) {
    let pitch = swing.x * clamp(dot(delta, u) / width, -.5, .5);
    let turn = swing.w + pitch;
    delta =
      relative - vec2f(.21, .12) * swing.z * sin(swing.y + pitch) - radius * vec2f(cos(turn), sin(turn));
  }
  let downstream = dot(delta, ahead);
  // The cords broaden at the foot and fan out into the pool.
  let spread = .24 + clamp(downstream + .18, 0., .45) * .96;
  let x = dot(delta, u) / (width + spread);
  let reach = clamp(.37 * g.dyeScale.z, .13, .58);
  let film =
    (1. - smoothstep(.18, reach + .17 + span, abs(downstream + .105))) * (1. - smoothstep(
      .42,
      .56 + span / width,
      abs(x),
    ));
  var blend = pigment;
  if (film > 0.) {
    let jet = dyeArrival(.5 + clamp(x, -.48, .48));
    let wet = strength * film * smoothstep(.0, .21, dot(jet.rgb, vec3f(1.)));
    blend = mix(blend, jet, wet);
  }
  // The small outlets touch outside the drawn-in main sheet. A short
  // fan widens on contact and bends back into the common outflow.
  let side = textureLoad(dyeMap, vec2i(244, row + select(0, 10, dot(relative, u) > 0.)), 0);
  if (side.w > 0.) {
    let d = at - side.xy;
    let z = dot(d, ahead);
    let along = (z - .13) / select(.49, .59, z > .13);
    let lateral = dot(d, u) + side.z * clamp(z, 0., .6);
    let local = lateral / (side.w + .21 + .44 * clamp(z, 0., .5));
    let fan = 1. - smoothstep(.26, 1., along * along + 2.75 * local * local);
    if (fan > 0.) {
      // A swinging filament can be fed by the inner side of the
      // outlet. Carry that pigment across the turn of the small jet.
      let edge = dyeArrival(.5 + side.z + .16 * clamp(local, -.5, .5));
      let inner = dyeArrival(.5 + .84 * side.z);
      let jet = mix(edge, inner, .65 * (1. - smoothstep(.0, .55, dot(edge.rgb, vec3f(1.)))));
      let wet = strength * fan * smoothstep(.0, .21, dot(jet.rgb, vec3f(1.)));
      blend = mix(blend, jet, wet);
    }
  }
  return blend;
}

// RGB carries three independent concentrations. Alpha is their first
// moment in source phase. Both survive folding and mixing. The vein print
// follows contours of that field and softens below a pixel.
fn dyeLayer(
  base: vec3f,
  zone: u32,
  p: vec3f,
  wet: f32,
  speed: f32,
  pixel: vec2f,
  track: vec2f,
  span: f32,
  pool: bool,
  froth: f32,
) -> vec3f {
  let coat = dyeCoat(base, p.xz, track, span, pool, froth);
  return gradeCoverage(atmospheric(p, coat.rgb), zone, p.y, wet, speed, pixel, coat.a);
}

// The dyed water, and how much of it a color grade reaches.
fn dyeCoat(base: vec3f, world: vec2f, track: vec2f, span: f32, pool: bool, froth: f32) -> vec4f {
  if (g.dyeC.w == 0.) {
    return vec4f(base, 1.);
  }
  let style = textureLoad(dyeMap, vec2i(0, i32(textureDimensions(dyeMap).y) - 19), 0);
  let paper = g.dye.w;
  var point = track;
  var fine = span;
  var tap = vec2f(0.);
  var strained = 0.;
  if (pool && style.y > 0.) {
    // Bend the sampling frame with the advancing pigment. Keep the
    // displacement local to each eddy and use the held print’s clock.
    let drift = dyeNoise(3.7 * track - vec2f(0., g.dyeTravel.z));
    let offset = drift.xy * style.y * (.034 + .048 * g.dyeTravel.w);
    let roll = dyeCurl(track + offset, span);
    point = track + (roll.q - (track + offset));
    // Principal axis of the transformed pixel footprint. Switching
    // between its two columns at equal lengths flickers on a moving curl.
    let x = vec2f(roll.across.x, roll.along.x);
    let y = vec2f(roll.across.y, roll.along.y);
    let xx = dot(x, x);
    let yy = dot(y, y);
    let diff = vec2f(xx - yy, 2. * dot(x, y));
    let size = length(diff);
    fine = sqrt(.5 * (xx + yy + size));
    strained = smoothstep(1.3, 5., fine / max(.00001, span));
    if (strained > 0. && size > 0.) {
      let direction = select(vec2f(size + diff.x, diff.y), vec2f(diff.y, size - diff.x), xx < yy);
      tap = normalize(direction) * min(.085, .32 * fine + .024 * g.dyeScale.w);
    }
  }
  var sample = dyeStain(point, pool, fine, tap, strained);
  var contact = 0.;
  let feed = style.y * sqrt(style.z);
  if (pool && feed > 0.) {
    // Limit the very fine print only where it moves through the contact
    // line. Measure before the twists so the filter stays put as they turn.
    let line = textureLoad(dyeMap, vec2i(241, i32(textureDimensions(dyeMap).y) - 20), 0);
    let axis = line.zw - line.xy;
    let width = max(.001, length(axis));
    let delta = track - .5 * (line.xy + line.zw);
    let along = dot(delta, axis / width);
    let edge = max(0., abs(along) - .5 * max(width, g.dyeScale.y));
    let depth = dot(delta, vec2f(-axis.y, axis.x) / width);
    contact = feed * g.sugar.w * (1. - smoothstep(.33, 1.15, length(vec2f(edge, depth - .09))));
    sample = dyeImpact(point, span, sample, feed);
  }
  if (!pool && style.y > 0. && track.y > .9 * g.dyeB.w) {
    // The cord can swing sideways over the pool. Pick up the actual
    // landed color at its wet end, without staining a dry gap in the feed.
    let landed = dyeStain(world, true, span, vec2f(0.), 0.);
    let join = smoothstep(.90, 1., track.y / g.dyeB.w) * style.y;
    contact = join * sqrt(style.z) * g.sugar.w;
    if (contact > 0.) {
      sample = mix(sample, dyeArrival(.5 + track.x), .86 * contact);
    }
    let both = min(dot(sample.rgb, vec3f(1.)), dot(landed.rgb, vec3f(1.)));
    sample = mix(sample, landed, (.83 - .48 * contact) * join * smoothstep(.0, .28, both));
  }
  let crisp = style.x * (1. - .48 * strained) * (1. - .66 * contact);
  let mass = dot(sample.rgb, vec3f(1.));
  let cover = (1. - exp(-2.48 * mass)) * mix(1., smoothstep(.1, .5, mass), crisp);
  // A subpixel glint from the moving syrup can otherwise blow out a
  // whole curl. Compress only the brightest reflections at the join.
  let excess = max(base - .72, vec3f(0.));
  let surface = base - contact * excess * (excess / (excess + .26));
  var body = mix(surface, vec3f(.89, .808, .67), paper);
  if (cover > .0001 && g.dye.x > 0.) {
    var ratio = sample.rgb / mass;
    if (crisp > 0.) {
      let sharp = pow(ratio, vec3f(1. + 6. * crisp));
      ratio = sharp / dot(sharp, vec3f(1.));
    }
    let colors = mat3x3f(g.dyeA.rgb, g.dyeB.rgb, g.dyeC.rgb);
    let concentrate = ratio * ratio / dot(ratio, ratio);
    var ink = colors * mix(ratio, concentrate, .62 * g.dye.y);
    let detail = 1. - smoothstep(.006, .056, fine);
    let veins =
      detail * g.dye.y * (1. - .9 * contact) * (1. - .68 * strained) * (1. - .54 * style.y * (1. - paper));
    if (veins > 0.) {
      let turns = 2.15 * log2(1. + 2.41 * mass) + .83 * ratio.y + 1.39 * ratio.z + .79 * sample.w / mass;
      let phase = 2. * PI * turns;
      let wave = cos(phase);
      let line = smoothstep(.79, .997, wave);
      let white = smoothstep(.77, 1., -wave);
      let accent = colors * concentrate.yzx;
      ink = mix(ink, accent, .71 * veins * line);
      ink = mix(ink, vec3f(1., .89, .72), veins * white * .55);
      ink *= 1. - .49 * veins * smoothstep(.49, .99, sin(phase));
    }
    // Pigment sits below the moving surface. Keep glints and the pale
    // aerated crest above the stain, fading both out on matte paper.
    let air = sat(froth);
    let light = .27 + 1.03 * sqrt(clamp(gradeLuma(surface), 0., 2.));
    let glint = .65 * max(surface - .54, vec3f(0.));
    let water = mix(ink * light + glint, surface, .13 + .55 * air + .12 * strained);
    let lit = mix(water, ink, paper);
    body = mix(body, lit, cover * g.dye.x);
  }
  if (paper > 0. && span < .012) {
    let fibre = select(vec2f(track.x * g.dyeScale.y, track.y), track, pool);
    body *= 1. + .12 * paper * (noise(fibre * 166.) - .5) * (1. - smoothstep(.002, .012, span));
  }
  return vec4f(body, mix(1., select(cover, 1. - cover, g.dye.z < 0.), abs(g.dye.z)));
}
