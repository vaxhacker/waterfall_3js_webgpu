// A grade belongs to the fragment that supplies the light. Leave the
// source alpha (coverage, material ID or foam hint) to its existing pass.
const Z_SKY = 0u;
const Z_STONE = 1u;
const Z_PLANTS = 2u;
const Z_POOL = 3u;
const Z_SHEET = 4u;
const Z_SPRAY = 5u;
const Z_PROPS = 6u;

fn gradeRGB(hue: f32, chroma: f32, peak: f32, luma: f32) -> vec3f {
  let ramp = abs(6. * fract(hue + vec3f(0., 2. / 3., 1. / 3.)) - 3.);
  let c = peak * mix(vec3f(1.), clamp(ramp - 1., vec3f(0.), vec3f(1.)), sat(chroma));
  let rgb = select(pow((c + .055) / 1.055, vec3f(2.4)), c / 12.92, c <= vec3f(.04045));
  // Scaling all channels by Y_old/Y_new restores linear luminance. Moving pure
  // green to blue needs B = .7152/.0722 ≈ 9.906 to carry the same light. Clamping
  // here would darken that change of hue.
  return rgb * (luma / max(.0000001, gradeLuma(rgb)));
}

// Angular response with a flat top, feathered edges and variable Q.
// CPU bandWeight uses the same curve for the editable display.
fn gradeWeight(hue: f32, band: vec4f) -> f32 {
  let distance = abs(fract(hue - band.x + .5) - .5);
  // At zero feather, even the small difference between turns in f32 and degrees in
  // the editor can span the entire ramp. For a 2° band at 359.5°, a software GPU
  // gave 1 at 358.5° where the editor gave 0.
  let w = smoothstep(0., band.z, 1. - distance * band.y);
  return w / (w + (1. - w) * band.w);
}

fn gradeGate(signal: f32, span: vec4f) -> f32 {
  let outside = max(span.x - signal, signal - span.y);
  return 1. - smoothstep(0., span.z, outside);
}

fn gradeMask(height: f32, wet: f32, speed: f32) -> f32 {
  let h = gradeGate(clamp(height, -8., 24.), g.gradeRange[0]);
  let w = gradeGate(sat(wet), g.gradeRange[1]);
  let v = gradeGate(clamp(speed, 0., 30.), g.gradeRange[2]);
  // Three half-open gates pass 1/2 × 1/2 × 1/2 = 1/8. Inverting the combined mask
  // passes 7/8, including pixels rejected by any one gate.
  return select(h * w * v, 1. - h * w * v, g.gradeNeutral.w > 0.);
}

fn gradeAxis(signal: f32, span: vec4f) -> f32 {
  return sat((signal - span.x) / max(.00001, span.y - span.x));
}

// Stops are sorted, preserving the original stop numbers in the editor.
// Coincident stops form an intentional hard cut. The right stop wins.
fn gradePalette(t: f32) -> vec3f {
  var a = g.gradeStops[0];
  for (var i = 1u; i < 5u; i++) {
    let b = g.gradeStops[i];
    if (t < b.w) {
      return mix(a.rgb, b.rgb, sat((t - a.w) / max(.000001, b.w - a.w)));
    }
    a = b;
  }
  return a.rgb;
}

fn gradeRain(height: f32) -> f32 {
  return g.fx.x * max(g.weather.z, 1. - smoothstep(.08, 1.94, height));
}

// The fader is applied at each light source, before alpha compositing.
// A shaded sheet and the rock behind it have independent amounts. Camera
// frames, film subpasses and the smaller partner target share the same UVs.
fn zoneStrength(zone: u32, h: f32, wet: f32, speed: f32) -> f32 {
  if (g.detail.z > 0.) {
    return 0.;
  }
  var w = g.revealWeights[zone / 4u][zone % 4u];
  if (g.revealOptics.y > 0.) {
    w *= mix(1., gradeMask(h, wet, speed), g.revealOptics.y);
  }
  return w;
}

fn windowUV(pixel: vec2f) -> vec2f {
  return pixel * g.photoUV.xy / (g.sampling.x * g.screen.xy);
}

// Resolve dither in film coordinates. Each Photo subpass writes one
// residue class of the full image, including the view's sub-pixel shift.
fn gradeThreshold(pixel: vec2f) -> f32 {
  let film = (windowUV(pixel) - g.photoUV.zw) / g.photoUV.xy;
  let p = vec2u(floor(max(film * g.screen.xy, vec2f(0.)) / g.inkScreen.w));
  switch u32(g.inkStyle.x) {
    case 1u: {
      return .25 + .5 * f32((p.x ^ p.y) & 1u);
    }
    case 2u: {
      return (.5 + f32((p.x + p.y) & 7u)) * .125;
    }
    case 3u: {
      // A small stable integer hash. No temporal cycling of the specks.
      var n = p.x * 2654435761u + p.y * 2246822519u;
      n = (n ^ (n >> 16u)) * 3266489917u;
      return (f32((n ^ (n >> 13u)) & 4095u) + .5) / 4096.;
    }
    default: {
      // 4x4 Bayer rank, most significant bit at the shortest period.
      let v = p.x ^ p.y;
      let rank = ((v & 1u) << 3u) | ((p.y & 1u) << 2u) | (v & 2u) | ((p.y & 2u) >> 1u);
      // The 16 thresholds sit halfway between successive sixteenths. With two inks
      // and full dither, a flat value of 5/16 selects the upper ink in exactly 5
      // cells per tile. Averaging the 4 × 4 tile restores that fraction.
      return (f32(rank) + .5) * .0625;
    }
  }
}

fn gradeInkPair(index: f32) -> vec3f {
  for (var n = 3u; n > 0u; n--) {
    let r = g.inkRanges[n - 1u];
    if (r.y <= r.x || index < r.x || index > r.y) {
      continue;
    }
    let j = index + r.z;
    let a = select(j, j - (r.y - r.x + 1.), j > r.y);
    return vec3f(a, select(a + 1., r.x, a == r.y), r.w);
  }
  return vec3f(index, index, 0.);
}

fn gradeInk(q: f32, pixel: vec2f) -> vec3f {
  if (g.inkScreen.x <= 0.) {
    return gradePalette(q);
  }
  let last = g.inkScreen.y;
  var cutoff = .5;
  if (g.inkScreen.z > 0.) {
    cutoff = mix(cutoff, gradeThreshold(pixel), g.inkScreen.z);
  }
  let pair = gradeInkPair(min(last, floor(q * last + cutoff)));
  var c = gradePalette(pair.x / last);
  if (pair.z > 0.) {
    c = mix(c, gradePalette(pair.y / last), pair.z);
  }
  if (g.inkScreen.x < 1.) {
    c = mix(gradePalette(q), c, g.inkScreen.x);
  }
  return c;
}

fn partnerTap(q: vec2f) -> vec3f {
  let halfTexel = .5 / vec2f(textureDimensions(worldB));
  return textureSampleLevel(worldB, linear, clamp(q, halfTexel, 1. - halfTexel), 0.).rgb;
}

fn partnerLight(center: vec2f, exit: vec2f) -> vec3f {
  // Ease back to the unrefracted ray at the image boundary. Never
  // wrap to the other side or stretch the last row across the glass.
  let d = clamp(exit - center, vec2f(-.29), vec2f(.29)) * g.reveal.z;
  let trial = center + d;
  let edge = min(trial, 1. - trial);
  let q = center + d * smoothstep(0., .045, min(edge.x, edge.y));
  var rgb = partnerTap(q);
  if (g.reveal.w > 0.) {
    let lens = g.reveal.w * vec2f(g.screen.y / g.screen.x, 1.);
    var sum = rgb * 2.;
    for (var i = 0; i < 10; i++) {
      let angle = f32(i) * 2.39996323;
      sum += partnerTap(q + vec2f(cos(angle), sin(angle)) * lens * sqrt(.1 * (f32(i) + .5)));
    }
    rgb = sum / 12.;
  }
  return clamp(rgb * g.reveal.y, vec3f(0.), vec3f(8192.));
}

fn pathGain(trans: vec3f) -> vec3f {
  // pow(0,0) and flushing denormals differ between adapters.
  if (g.revealOptics.x == 0.) {
    return vec3f(1.);
  }
  return pow(max(vec3f(1e-7), trans), vec3f(g.revealOptics.x));
}

fn bringLight(color: vec3f, zone: u32, h: f32, wet: f32, speed: f32, pixel: vec2f) -> vec3f {
  if (g.reveal.x != 2.) {
    return color;
  }
  let weight = zoneStrength(zone, h, wet, speed);
  if (weight == 0.) {
    return color;
  }
  let uv = windowUV(pixel);
  return mix(color, partnerLight(uv, uv), weight);
}

fn gradeLayer(color: vec3f, zone: u32, height: f32, wet: f32, speed: f32, pixel: vec2f) -> vec3f {
  return gradeCoverage(color, zone, height, wet, speed, pixel, 1.);
}

fn gradeCoverage(
  color: vec3f,
  zone: u32,
  height: f32,
  wet: f32,
  speed: f32,
  pixel: vec2f,
  coverage: f32,
) -> vec3f {
  let rgb = bringLight(color, zone, height, wet, speed, pixel);
  // The mirror is an input to the pool. Grade the visible pool once.
  // A neutral grade or bypass returns even negative and HDR values intact.
  if (g.gradeMaster.x == 0. || g.detail.z > 0.) {
    return rgb;
  }
  let drive = g.gradeDrive[zone];
  let mode = u32(g.gradeMode.x);
  if (mode == 0u && drive.w == 0.) {
    return rgb;
  }
  var c = rgb;
  if (mode > 0u || (drive.x > 0. && (drive.y > 0. || drive.z > 0.))) {
    c = sharedGrade(rgb, zone, height, wet, speed, pixel, coverage);
  }
  if (mode > 0u) {
    return c;
  }

  // Material paint is a separate finish. Shared grading, legacy limits
  // and dye coverage cannot block edits or recolor a different surface.
  let wax = g.gradeCrayon[zone];
  if (wax.a > 0.) {
    let light = max(0., gradeLuma(c));
    let shade = (.02 + .96 * light) / mix(.38, gradeLuma(wax.rgb), .56);
    c = mix(c, wax.rgb * shade, wax.a);
  }
  let finish = g.gradeZone[zone];
  if (any(finish.xy != vec2f(0.))) {
    let local = gradeHSV(c);
    c = gradeRGB(local.x + finish.x, local.y * (1. + finish.y), local.z, max(0., gradeLuma(c)));
  }
  if (finish.w != 0.) {
    c *= exp2(finish.w);
  }
  if (all(c == rgb)) {
    return rgb;
  }
  return clamp(c, vec3f(-65504.), vec3f(65504.));
}

fn sharedGrade(
  rgb: vec3f,
  zone: u32,
  height: f32,
  wet: f32,
  speed: f32,
  pixel: vec2f,
  coverage: f32,
) -> vec3f {
  let mode = u32(g.gradeMode.x);
  let drive = g.gradeDrive[zone];
  let weight = coverage * gradeMask(height, wet, speed);
  if (mode == 0u && weight == 0.) {
    return rgb;
  }
  let hsv = gradeHSV(rgb);
  let chroma = smoothstep(.5 * g.gradeMaster.z, g.gradeMaster.z, hsv.y);
  if (mode > 0u) {
    var mask = weight * drive.x;
    switch mode {
      case 2u: {
        mask *= drive.y;
      }
      case 3u: {
        mask *= drive.z * mix(g.gradeMap.w, 1., chroma);
      }
      case 4u: {
        mask *= drive.y * (1. - chroma);
      }
      case 5u: {
        mask *= drive.y * chroma * gradeWeight(hsv.x, g.gradeBand[0]);
      }
      case 6u: {
        mask = select(0., 1., zone == u32(g.gradeMode.y));
      }
      default: {}
    }
    let stripe = select(1., .79, fract((pixel.x + pixel.y) / 14.) < .16);
    let base = vec3f(.019, .017, .039) * (.7 + .3 * sat(gradeLuma(rgb)));
    return mix(base, stripe * vec3f(1.85, .87, .16), sat(mask));
  }

  // Every band sees the original hue. Adding the responses first removes
  // any dependence on the display order and needs only one conversion.
  var tone = vec4f(0.);
  if (drive.y * chroma > 0.) {
    for (var i = 0u; i < u32(g.gradeMaster.w); i++) {
      tone += drive.y * chroma * gradeWeight(hsv.x, g.gradeBand[i]) * g.gradeTone[i];
    }
  }
  let neutral = drive.y * (1. - chroma);
  let tint = neutral * g.gradeNeutral.y;
  let ev = tone.w + neutral * g.gradeNeutral.z;
  var c = rgb;
  if (any(tone.xyz != vec3f(0.)) || tint > 0.) {
    let luma = max(0., gradeLuma(rgb));
    let satGain = 1. + tone.y + tone.z * (1. - hsv.y);
    c = gradeRGB(hsv.x + tone.x, hsv.y * satGain, hsv.z, luma);
    if (tint > 0.) {
      c = mix(c, gradeRGB(g.gradeNeutral.x, 1., hsv.z, luma), tint);
    }
  }
  // EQ strength scales stops before exponentiation. With full coverage a +2 EV
  // band at half EQ gives 2^1 = 2 times the light. Half master mix then gives (1 +
  // 2)/2 = 1.5 times the original.
  if (ev != 0.) {
    c *= exp2(clamp(ev, -6., 6.));
  }
  let paletteMix = drive.z * mix(g.gradeMap.w, 1., chroma);
  if (paletteMix > 0.) {
    let luma = max(0., gradeLuma(c));
    // The ratio Y/(Y + .18) fits unbounded light into the palette. Middle gray
    // lands at 1/2, one stop below at 1/3 and one above at 2/3. For opposite stops
    // the two coordinates sum to one.
    var axis = luma / (luma + .18);
    switch u32(g.gradeMode.z) {
      case 1u: {
        axis = gradeHSV(c).x;
      }
      case 2u: {
        axis = gradeAxis(height, g.gradeRange[0]);
      }
      case 3u: {
        axis = gradeAxis(wet, g.gradeRange[1]);
      }
      case 4u: {
        axis = gradeAxis(speed, g.gradeRange[2]);
      }
      default: {}
    }
    let t = sat(.5 + (axis - g.gradeMap.y) * g.gradeMap.x);
    let color = gradeInk(select(t, 1. - t, g.gradeMode.w > 0.), pixel);
    // A black swatch has no hue to preserve. Fade its chroma toward
    // neutral near zero so full light retention still preserves shading.
    let y = gradeLuma(color);
    let matched = (color + max(0., .0001 - y)) * (luma / max(.0001, y));
    c = mix(c, mix(color, matched, g.gradeMap.z), paletteMix);
  }
  // Avoid even a rounding error when a pixel lies between active bands.
  if (all(c == rgb)) {
    return rgb;
  }
  return clamp(mix(rgb, c, g.gradeMaster.y * drive.x * weight), vec3f(-65504.), vec3f(65504.));
}

// Locations 1 and 2 are optional attachments. Never repurpose alpha
// from location 0, which also stores object IDs and the roller foam hint.
struct ZonePixel {
  @location(0) color: vec4f,
  @location(1) dry: vec4f,
  @location(2) wet: vec4f,
  @location(3) matte: vec4f,
}

// The mask stores only R. Fragment alpha still drives source-over coverage
// on foliage, spray, glass and the aerated edge of a falling sheet.
fn postGate(height: f32, wet: f32, speed: f32) -> f32 {
  if (g.coverage.y == 0.) {
    return 1.;
  }
  return gradeMask(height, wet, speed);
}

fn zonePixel(value: vec4f, zone: u32) -> ZonePixel {
  let a = sat(value.w);
  let dry = select(vec3f(0.), vec3f(1.), vec3u(zone) == vec3u(Z_SKY, Z_STONE, Z_PLANTS));
  let wet = select(vec3f(0.), vec3f(1.), vec3u(zone) == vec3u(Z_POOL, Z_SHEET, Z_SPRAY));
  return ZonePixel(value, vec4f(dry, a), vec4f(wet, a), vec4f(1., 0., 0., a));
}

fn gradeSample(value: vec4f, zone: u32, height: f32, wet: f32, speed: f32, pixel: vec2f) -> ZonePixel {
  var result = zonePixel(vec4f(gradeLayer(value.rgb, zone, height, wet, speed, pixel), value.a), zone);
  result.matte.r = postGate(height, wet, speed);
  return result;
}
