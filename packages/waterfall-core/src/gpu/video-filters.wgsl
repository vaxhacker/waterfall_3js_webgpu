// Display formats operate on the composited film in display space. All
// coordinates are full exposure pixels, including interleaved stills.
// The pipeline is omitted entirely when format or strength is off.

fn ordered4(cell: vec2f) -> f32 {
  // The sixteen thresholds average 7.5. Subtract that mean to avoid a brightness bias,
  // then scale to less than half a quantization step in either direction.
  let bayer = array<f32, 16>(0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
  let ij = vec2u(cell) % 4u;
  return (bayer[ij.y * 4u + ij.x] - 7.5) / 16.;
}

// Four bilinear taps over the footprint. A single sharp sample at the
// centre of a large cell sparkles on ripples and thin bright branches.
fn rasterCell(center: vec2f, pitch: vec2f) -> vec3f {
  let offset = .247 * pitch / g.screen.xy;
  let uv = center / g.screen.xy;
  let diagonal = offset * vec2f(1., -1.);
  return
    .25 * (satColor(sampleHDR(uv - offset))
      + satColor(sampleHDR(uv + offset))
      + satColor(sampleHDR(uv - diagonal))
      + satColor(sampleHDR(uv + diagonal)));
}

fn egaInk(value: vec3f) -> vec3f {
  // The low-intensity yellow entry is brown.
  var best = 9.;
  var result = vec3f(0.);
  for (var j = 0u; j < 16u; j++) {
    let bit = vec3f(f32((j >> 2u) & 1u), f32((j >> 1u) & 1u), f32(j & 1u));
    let palette = select(bit * (2. / 3.) + f32(j >> 3u) / 3., vec3f(2. / 3., 1. / 3., 0.), j == 6u);
    let delta = palette - value;
    let dist = dot(delta * delta, vec3f(.90, 1.21, .71));
    if (dist < best) {
      best = dist;
      result = palette;
    }
  }
  return result;
}

fn ansiInk(color: vec3f, local: vec2f) -> vec3f {
  // A 5 × 7 text cell with packed rows. In the brighter cells the
  // background takes a second terminal colour to carry the highlights.
  let glyphs =
    array<vec2u, 10>(
      vec2u(0u, 0u),
      vec2u(0u, 128u),
      vec2u(4096u, 128u),
      vec2u(1015808u, 0u),
      vec2u(1020032u, 132u),
      vec2u(1030816u, 686u),
      vec2u(359754u, 10591u),
      vec2u(349525u, 21845u),
      vec2u(720767u, 32639u),
      vec2u(1048575u, 32767u),
    );
  let energy = sat(luma(color) * .75 + .25 * max(color.r, max(color.g, color.b)));
  let glyph = glyphs[u32(min(9., floor(energy * 10.6)))];
  let xy = vec2u(local * vec2f(5., 7.));
  // Each 35-bit glyph spans two words. The first holds four rows and the second holds
  // three. Within a row the least significant bit is the leftmost pixel.
  let bits = select(glyph.x, glyph.y, xy.y >= 4u);
  let ink = f32((bits >> (xy.x + 5u * (xy.y % 4u))) & 1u);
  let paper = egaInk(color * .50);
  let letters = egaInk(satColor(color * 1.37 + .09));
  return mix(paper, letters, ink);
}

fn jpegPrint(c: vec3f, p: vec2f, size: f32) -> vec3f {
  // Coarse Y'CbCr quantisation with two first-order cosine terms.
  // Quantise shared chroma separately from luminance detail.
  let side = max(2., size * 2.);
  let origin = floor(p / side) * side;
  let local = (p - origin) / side;
  let uv = (origin + .5 * side) / g.screen.xy;
  let dx = vec2f(.265 * side / g.screen.x, 0.);
  let dy = vec2f(0., .265 * side / g.screen.y);
  let a = satColor(sampleHDR(uv - dx - dy));
  let b = satColor(sampleHDR(uv + dx - dy));
  let d = satColor(sampleHDR(uv - dx + dy));
  let e = satColor(sampleHDR(uv + dx + dy));
  let block = .25 * (a + b + d + e);
  let lumaWeights = vec3f(.299, .587, .114);
  let mean = dot(block, lumaWeights);
  let chroma = round((block.br - mean) * vec2f(11., 13.)) / vec2f(11., 13.);
  // Chroma stores B−Y and R−Y. Solving Y=.299R+.587G+.114B for G gives
  // G−Y=−(.114/.587)(B−Y)−(.299/.587)(R−Y), hence the two green coefficients.
  let uvMix = vec3f(chroma.y, -dot(chroma, vec2f(.1942, .5094)), chroma.x);
  // Differences between the left and right halves and the top and bottom halves
  // estimate the first two spatial modes. Their signs match cos(πx) and cos(πy), each
  // positive at the start of a block.
  let gradients = .25 * vec2f(dot(a - b + d - e, lumaWeights), dot(a + b - d - e, lumaWeights));
  let cosine = cos(PI * local);
  let base = round(mean * 32.) / 32. + dot(round(gradients * 16.) / 13., cosine);
  let detail = dot(c, lumaWeights) - base;
  // The fifth harmonic deliberately adds ringing near high-contrast edges. These are
  // display artifacts synthesized from four taps, so no encoded JPEG data is involved.
  let ringing = dot(gradients, cos(PI * local * 5.)) * .12;
  return
    vec3f(base + round(detail * 19.) / 24. + ringing) + uvMix + .18 * ((c - dot(c, lumaWeights)) - uvMix);
}

fn crtSignal(c: vec3f, p: vec2f, size: f32) -> vec3f {
  let frequency = max(1., g.game.x) / g.screen.y;
  let lines = frequency * p.y;
  // Resolve scanlines towards their mean before they fall below Nyquist.
  let contrast = .42 * (1. - smoothstep(.29, .505, frequency));
  let pitch = max(3., size);
  let row = floor(lines);
  let phase = .14 * step(.5, fract(.5 * row)) * (1. - smoothstep(.3, .49, frequency));
  let mask = cos(2. * PI * (p.x / pitch + phase + vec3f(0., 1. / 3., 2. / 3.)));
  let stripe = .5 + .5 * cos(2. * PI * lines);
  let px = vec2f(max(1., .39 * pitch) / g.screen.x, 0.);
  let uv = p / g.screen.xy;
  let neighbours = .5 * (sampleHDR(uv - px) + sampleHDR(uv + px));
  let beam = mix(c, neighbours, .15) + max(neighbours - c, vec3f(0.)) * .07;
  let signal = beam * (1.05 + .175 * mask) * (1. - contrast * stripe * (1. - .65 * sat(luma(c))));
  let edge = uv * (1. - uv);
  return signal * mix(.86, 1., smoothstep(.0, .045, edge.x * edge.y));
}

fn tapeSignal(p: vec2f, size: f32) -> vec3f {
  let tick = floor(g.eye.w * 29.97) + g.signal.y;
  let uv = p / g.screen.xy;
  let line = floor(p.y / max(1., g.screen.y / 486.));
  let flutter = noise(vec2f(line * .18, tick)) - .5;
  let bending = noise(vec2f(line * .018, tick * .33)) - .5;
  // The short tracking defect near the head switch stays near the bottom.
  let band = 1. - smoothstep(.003, .024, abs(uv.y - .958 - .012 * sin(tick * .44)));
  let track = band * (noise(vec2f(line, tick)) - .5);
  let stepX = vec2f(size / g.screen.x, 0.);
  let source = uv + stepX * (flutter * .32 + bending * .5 + track * 3.);
  let center = sampleHDR(source);
  let shadow = sampleHDR(source - stepX * .62);
  // The four weights sum to one but favour samples to the left. Recombine their colour
  // difference with sharper luma below to smear colour without equally blurring edges.
  let bleed =
    shadow * .39
      + .21 * sampleHDR(source - stepX * 1.65)
      + .17 * sampleHDR(source - stepX * 2.64)
      + .23 * sampleHDR(source + stepX * .24);
  let noiseTime = noise(floor(p / vec2f(1.65, 1.)) + vec2f(13., 47.) * tick) - .5;
  let carrier = .013 * sin(PI * (line + tick));
  let y = mix(luma(center), luma(shadow), .12) + noiseTime * (.044 + .36 * band) + flutter * .04;
  return vec3f(y) + (bleed - luma(bleed)) * .93 + vec3f(carrier, 0., -carrier);
}

fn displayFormat(c: vec3f, p: vec2f) -> vec3f {
  let mode = g.filterFx.x;
  let size = max(1., g.filterFx.z);
  let uv = p / g.screen.xy;
  var result = c;
  if (mode == 1.) {
    result = jpegPrint(c, p, size);
  } else if (mode == 2.) {
    let pitch = vec2f(size);
    let block = floor(p / pitch);
    let tile = rasterCell((block + .5) * pitch, pitch);
    // Three bits each for red and green, two for blue. The multipliers are the largest
    // integer codes, giving 8 × 8 × 4 colours including zero.
    let palette = vec3f(7., 7., 3.);
    // At grey .5, eight of the sixteen blocks round down to (3/7, 3/7, 1/3) and
    // eight round up to (4/7, 4/7, 2/3). Only the average is grey.
    result = round(tile * palette + ordered4(block) * .86) / palette;
  } else if (mode == 3.) {
    // Row parity flips at 59.94 fields per second. Approximate the missing field with
    // neighbours from this frame, which also makes a paused redraw independent of
    // playback history.
    let field = floor(g.eye.w * 59.94);
    let stride = max(1., floor(size * .5));
    let row = floor(p.y / stride);
    let alternate = step(.5, fract((row + field) * .5));
    let direction = alternate * 2. - 1.;
    let adjacent = sampleHDR(uv + vec2f(0., direction * stride / g.screen.y));
    let delayed = sampleHDR(uv - vec2f(size * .40 / g.screen.x, 0.));
    result = mix(c, adjacent * .65 + delayed * .35, .52 * alternate) * (1. - .34 * alternate);
  } else if (mode == 4.) {
    let pitch = vec2f(4. + size * .86, 7. + size * 1.34);
    let block = floor(p / pitch);
    let tile = rasterCell((block + .5) * pitch, pitch);
    result = ansiInk(tile, fract(p / pitch));
  } else if (mode == 5.) {
    result = crtSignal(c, p, size);
  } else if (mode == 6.) {
    let pitch = vec2f(size);
    let block = floor(p / pitch);
    let tile = rasterCell((block + .5) * pitch, pitch);
    let tone = sat((luma(tile) - .48) * 1.08 + .5 + ordered4(block) * .21);
    let ink =
      array<vec3f, 4>(
        vec3f(.046, .18, .127),
        vec3f(.197, .382, .197),
        vec3f(.537, .676, .129),
        vec3f(.776, .874, .319),
      );
    result = ink[u32(round(tone * 3.))];
  } else if (mode == 7.) {
    result = tapeSignal(p, size);
  } else if (mode == 8.) {
    // A rotated screen avoids a visible page-aligned grid in vertical
    // waterfalls. Approximate ink coverage on the circumference in pixels.
    let rotation = mat2x2f(.8660254, .5, -.5, .8660254);
    let pitch = 1.12 * size + 1.;
    let screen = rotation * p / pitch;
    // A rotation's transpose undoes the turn, putting the dot centre back in image
    // pixels for sampling. The ±.5/pitch band below spans one pixel across the ink
    // edge.
    let center = transpose(rotation) * ((floor(screen) + .5) * pitch);
    let tile = rasterCell(center, vec2f(pitch));
    let radius = .735 - pow(sat(luma(tile)), .81) * .735;
    let edge = length(fract(screen) - .5);
    let coverage = 1. - smoothstep(radius - .5 / pitch, radius + .5 / pitch, edge);
    result = mix(vec3f(.976, .936, .819), vec3f(.057, .033, .038), coverage);
  } else if (mode == 9. || mode == 10.) {
    // At the default four pixels, a 320 × 200 raster. Permit both
    // finer and coarser grids instead of clamping half the dial to 320.
    let cells = min(g.screen.xy, round(vec2f(1280., 800.) / size));
    let block = floor(uv * cells);
    let pitch = g.screen.xy / cells;
    let source = rasterCell((block + .5) * pitch, pitch);
    let dither = ordered4(block);
    if (mode == 9.) {
      result = egaInk(satColor(source + .25 * dither));
    } else {
      let corrected = satColor(source + .145 * dither);
      result = round(corrected * 5.) / 5.;
      let gray = vec3f(round(luma(source) * 39.) / 39.);
      if (distance(gray, source) < distance(result, source)) {
        result = gray;
      }
    }
  }
  return mix(c, satColor(result), g.filterFx.y);
}
