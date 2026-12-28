fn inkSwatch(a: f32) -> vec3f {
  return .5 + .5 * cos(a + vec3f(0., -2.094395, 2.094395));
}

fn pressDraw(sourceColor: vec3f, point: vec2f, uv: vec2f) -> vec3f {
  if (g.engrave.x + g.plates.x + g.mono.x + g.glowInk.x + g.diagram.x == 0.) {
    return sourceColor;
  }
  let y = sat(luma(sourceColor));
  var color = sourceColor;
  let headroom = max(vec3f(0.), sourceColor - 1.);
  if (g.plates.x > 0.) {
    let count = g.plates.y;
    let t = y * (count - 1.) + .5;
    let band = min(1., floor(t) / (count - 1.));
    let margin = abs(fract(t + .5) - .5);
    let ink = g.offsetInk.y * (1. - smoothstep(.015, .089, margin));
    let phase = g.plates.z + band * g.plates.w + g.eye.w * 2. * PI * g.offsetInk.x;
    let dye = mix(vec3f(1.), inkSwatch(phase), g.offsetInk.z);
    let light = mix(band, 1., g.offsetInk.w) * smoothstep(.0, .14, y);
    let plate = mix(dye * light, vec3f(1.), smoothstep(.8, 1., y) * .74);
    color = mix(color, plate * (1. - ink) + headroom, g.plates.x);
  }
  if (g.engrave.x > 0.) {
    let pitch = max(2.1, g.engrave.y * g.screen.y / 1080.);
    let axis = vec2f(cos(g.engrave.z), sin(g.engrave.z));
    let p = mat2x2f(axis, vec2f(-axis.y, axis.x)) * point / pitch;
    let bend = g.engrave.w * (.74 * sin(p * .42 + .57 * sin(p.yx * .23)) + .21 * sin(p.yx * 1.6));
    let strokes = p + bend.yx + y * g.engraver.x * vec2f(1., 1.77);
    let lines = abs(fract(strokes) - .5);
    // A diagonal line can still be resolved when the sum of its x/y
    // frequencies exceeds half a cycle. Use the larger axis to decide
    // when to replace the cuts by their mean ink coverage. Use the full
    // diamond footprint for the edge itself.
    let dx = abs(dpdx(strokes)) * g.sampling.x;
    let dy = abs(dpdy(strokes)) * g.sampling.x;
    let blur = clamp(.5 * (dx + dy), vec2f(.052), vec2f(.5));
    let unresolved = smoothstep(vec2f(.5), vec2f(.94), max(dx, dy));
    let pressure = sat(.84 - y + .89 * (g.engraver.y - .35));
    let width = vec2f(.42, .29) * pressure;
    let draw = mix(1. - smoothstep(width - blur, width + blur, lines), 2. * width, unresolved);
    let spot = p * 1.67;
    let seed = hash(dot(floor(spot), vec2f(41.31, 729.4)));
    let offset = vec2f(seed, hash(seed * 3.5)) - .5;
    let grain = length(fract(spot) - .5 - offset * .47);
    let spotSpan = max(abs(axis.x), abs(axis.y)) * 1.67 * g.sampling.x / pitch;
    let speck = mix(1. - smoothstep(.039, .389, grain), .162, smoothstep(.5, .97, spotSpan));
    let dabs = g.engraver.w * speck * smoothstep(.03, .31, pressure - .43 * seed);
    let wear = smoothstep(.05, .72, noise(p * vec2f(.37, 1.3)) + .43 * seed);
    let lift = 1. - g.cut.y * (1. - wear);
    let hatch = sat(draw.x + g.engraver.z * draw.y * smoothstep(.22, .87, pressure));
    let dz = fwidth(sampleZ(uv)) / max(.0001, 1. - sampleZ(uv));
    let outline = g.cut.z * sat(smoothstep(.018, .17, dz) + smoothstep(.08, .42, fwidth(y)));
    let shade = sat(hatch * lift + dabs + smoothstep(.73, 1., pressure) * .72);
    let cutWidth = sat((y - .32 * g.engraver.y) * 1.12);
    let incision =
      mix(
        1. - smoothstep(.49 * cutWidth - blur.x, .49 * cutWidth + blur.x, lines.x),
        .98 * cutWidth,
        unresolved.x,
      );
    let cut = sat(incision * lift * sqrt(y) + .38 * speck * y + smoothstep(.78, 1., y));
    let density = sat(mix(shade, 1. - cut, g.cut.x) + outline);
    let page = mix(vec3f(.97, .947, .874), satColor(color) * 1.08, g.cut.w);
    let printed = mix(page, vec3f(.014, .012, .016), density);
    color = mix(color, printed + headroom * (1. - density), g.engrave.x);
  }
  if (g.mono.x > 0.) {
    let intensity = dot(color, g.mono.yzw);
    let excess = max(0., intensity - 1.);
    var value = pow(sat((intensity - g.monoCurve.x) / (g.monoCurve.y - g.monoCurve.x)), g.monoCurve.z);
    if (g.monoCurve.w > 0.) {
      value = round(value * g.monoCurve.w) / g.monoCurve.w;
    }
    let dark = inkSwatch(g.monoColor.x);
    let bright = inkSwatch(g.monoColor.z);
    let duotone = mix(dark, bright, g.monoColor.w * smoothstep(.31, .78, value));
    let gray = vec3f(value + excess);
    let tinted = gray + g.monoColor.y * (duotone - .5) * 2. * min(value, 1. - value);
    color = mix(color, tinted, g.mono.x);
  }
  if (g.diagram.x > 0.) {
    let pos = (uv - g.diagram.yz) * g.screen.xy / (g.screen.y * g.diagram.w);
    let w = max(.68, g.engraved.z * g.screen.y / 1080.) / (g.screen.y * g.diagram.w);
    let t = g.engraved.w + g.eye.w * g.engraved.y * 2. * PI;
    let axis = vec2f(cos(t), sin(t));
    let a = atan2(pos.y, pos.x);
    let r = length(pos);
    let sweep = abs(fract(a / (2. * PI) * g.engraved.x + .5) - .5);
    let tick = sweep * 2. * PI * r / g.engraved.x;
    let rings = abs(r - vec3f(1., .885, .62));
    let arm = abs(dot(pos, vec2f(-axis.y, axis.x)));
    var cut = min(rings.x, min(rings.y, rings.z));
    cut = min(cut, min(abs(r - .119), abs(r - .976)));
    cut = min(cut, max(tick, abs(r - .925) - .041));
    cut = min(cut, max(arm, abs(dot(pos, axis) - .21) - .77));
    cut = min(cut, abs(length(pos - .618 * axis) - .072));
    let c = vec2f(abs(pos.x), abs(pos.y));
    let orbit = abs(length(c - vec2f(.299, .0)) - .319);
    cut = min(cut, min(orbit, abs(length(c.yx - vec2f(.299, 0.)) - .319)));
    let stroke = 1. - smoothstep(w * .16, w * 1.21, cut);
    color = mix(color, vec3f(select(.94, .026, y > .37)), stroke * g.diagram.x);
  }
  if (g.glowInk.x > 0.) {
    let gate = smoothstep(g.glowInk.z - g.glowInk.w, g.glowInk.z + g.glowInk.w, y);
    let ridges = sat(3.8 * fwidth(y) + .92 * fwidth(luma(color)));
    let broken = noise(point / (g.inkBreak.z * max(.65, g.screen.y / 1080.)));
    let coverage = smoothstep(g.inkBreak.y - .12, g.inkBreak.y + .12, broken);
    let dose = gate * coverage * mix(1., ridges, g.inkBreak.x) * g.glowInk.x;
    let dye = inkSwatch(g.glowInk.y + g.inkBreak.w * gate);
    let ink = dye * dye * 1.04 + vec3f(.031);
    color = mix(color, ink, min(.97, dose)) + .16 * ink * dose;
  }
  return color;
}
