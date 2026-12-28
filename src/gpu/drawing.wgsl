// Specialize finish() only when a drawing look is selected. Keep texture
// reads at explicit LOD so they remain safe inside divergent pixel branches.
override drawing: bool = false;

fn inkWheel(h: f32) -> vec3f {
  return .5 + .5 * cos(h + vec3f(0., -2.094395, 2.094395));
}

fn turnHue(c: vec3f, a: f32) -> vec3f {
  let d = vec3f(.57735027);
  return c * cos(a) + cross(d, c) * sin(a) + d * dot(d, c) * (1. - cos(a));
}

fn adventureGrid() -> vec2f {
  return round(g.ega.x * vec2f(g.screen.x / g.screen.y * g.ega.y, 1.));
}

fn drawingCoordinates(uv: vec2f) -> vec2f {
  if (g.style.x == 12.) {
    let grid = adventureGrid();
    return (floor(uv * grid) + .5) / grid;
  }
  if (g.style.x >= CARTOON && g.style.x <= ANIME) {
    let frame = floor(g.eye.w * g.celFilm.x);
    let registration = vec2f(hash(frame + 89.), hash(frame + 6.)) - .5;
    return uv + (registration * g.celLine.w + vec2f(g.celFilm.z, 0.)) / g.screen.xy;
  }
  return uv;
}

fn silhouette(uv: vec2f, px: vec2f) -> vec2f {
  let x = vec2f(px.x, 0.);
  let y = vec2f(0., px.y);
  let d = vec2f(sampleZ(uv + x) - sampleZ(uv - x), sampleZ(uv + y) - sampleZ(uv - y));
  return d / max(.00018, 1. - sampleZ(uv));
}

const EGA_COLORS =
  array<vec3f, 16>(
    vec3f(0.),
    vec3f(0., 0., 2.),
    vec3f(0., 2., 0.),
    vec3f(0., 2., 2.),
    vec3f(2., 0., 0.),
    vec3f(2., 0., 2.),
    vec3f(2., 1., 0.),
    vec3f(2.),
    vec3f(1.),
    vec3f(1., 1., 3.),
    vec3f(1., 3., 1.),
    vec3f(1., 3., 3.),
    vec3f(3., 1., 1.),
    vec3f(3., 1., 3.),
    vec3f(3., 3., 1.),
    vec3f(3.),
  );
const DITHER_GRID = array<f32, 16>(0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);

// The closest solid color is one endpoint. Instead of simply finding the
// second nearest entry, find the best short line segment to the source.
fn adventure(c: vec3f, uv: vec2f) -> vec3f {
  let grid = adventureGrid();
  let i = vec2u(floor(uv * grid));
  let edge = smoothstep(.13, .48, length(silhouette(uv, 1. / grid)));
  let sky = smoothstep(.994, 1., sampleZ(uv));
  let stipple = (f32(i.y % 2u) - .5) * g.adventure.y * sky * .24;
  let paint =
    satColor((turnHue(c, g.adventure.z) - .45) * g.adventure.w + .45 + stipple)
      * 3.
      * (1. - edge * g.adventure.x);
  var best = 1e6;
  var start = EGA_COLORS[0];
  let weight = vec3f(.94, 1.24, .84);
  for (var j = 0u; j < 16u; j++) {
    let err = (paint - EGA_COLORS[j]) * weight;
    let d = dot(err, err);
    if (d < best) {
      start = EGA_COLORS[j];
      best = d;
    }
  }
  var other = start;
  var t = 0.;
  let offset = (paint - start) * weight;
  for (var j = 0u; j < 16u; j++) {
    let v = (EGA_COLORS[j] - start) * weight;
    let k = clamp(dot(offset, v) / max(.001, dot(v, v)), 0., .5);
    let err = offset - k * v;
    let score = dot(err, err) + .025 * k * dot(v, v);
    if (score < best) {
      best = score;
      other = EGA_COLORS[j];
      t = k;
    }
  }
  let threshold = (DITHER_GRID[(i.x % 4u) + 4u * (i.y % 4u)] + .5) / 16.;
  return mix(paint, select(start, other, t * g.ega.w > threshold), g.ega.z) / 3.;
}

fn celPaint(c: vec3f, uv: vec2f, point: vec2f) -> vec3f {
  let digital = g.celResponse.x;
  let saturday = g.style.x == CARTOON;
  let gauge = max(1., g.screen.y / 1080.);
  let px = vec2f(g.celLine.y * gauge) / g.screen.xy;
  let cell = point / gauge;
  let key = uv - vec2f(g.celFilm.z / g.screen.x, 0.);
  let sd = silhouette(key, px * select(.83, 1.35, saturday));
  let ed = smoothstep(.045, .33, length(sd));
  let far = smoothstep(.994, .9997, sampleZ(uv));
  let y = clamp(luma(c), .005, 1.);
  let variation = vec2f(dpdx(y), dpdy(y));
  let line = smoothstep(.055, .29, length(variation)) * g.celFilm.w;
  let ink = inkWheel(g.celLine.z);
  let side = inkWheel(g.celBack.w);
  let bright = inkWheel(g.celEdge.z);
  let steps = max(2., g.cel.x - select(0., 1., saturday));
  let band = clamp(y + .4 * (.4 - g.cel.y), 0., 1.) * steps;
  let blur = .48 * g.cel.z;
  let snap = (floor(band) + smoothstep(.5 - blur, .5 + blur, fract(band))) / steps;
  let shadow = 1. - smoothstep(g.cel.y - .07, g.cel.y + .07, y);
  let chroma = (c - y) * g.cel.w * select(.9, 1.4, saturday);
  var paint = max(vec3f(0.), vec3f(mix(snap, y, .14 + far * g.celBack.x * .64)) + chroma);
  paint = mix(paint, side * y * .87 + paint * .63, shadow * g.celResponse.y);
  let high = smoothstep(.69, .91, y);
  paint += high * bright * .17 * g.celEdge.y;
  paint = mix(paint, vec3f(y) * .89 + c * .12, g.celEdge.x * (.23 + ed * .51));
  let light = clamp(-.76 * sd.y + .5 * sd.x, 0., 1.);
  let wrap = ed * .2 + light * .8;
  let glare = g.celBack.z * (1. - uv.y) * (.32 + .68 * high);
  let speck = noise(cell * .7 + floor(g.eye.w * g.celFilm.x) * .25) - .5;
  let rough = noise(cell * vec2f(.31, .67)) - .5;
  let tooth = (speck * .15 + rough * .23) * g.celFilm.y;
  paint += glare * (bright * .53 + vec3f(.28, .34, .4));
  let coverage = sat(ed + line) * (1. - g.celBack.x * far * .64) * g.celLine.x;
  let pen = .011 + ink * g.celResponse.z;
  paint = mix(paint, pen, coverage);
  paint += (bright * .59 + .41) * wrap * g.celBack.y * g.celResponse.w * (.29 + .71 * y);
  if (!saturday) {
    let warm = paint * vec3f(.965, .959, .932) + vec3f(.019, .014, .023);
    let cool = paint + vec3f(.018, .029, .069) * (1. - y) + vec3f(.21, .17, .13) * high * y;
    paint = mix(warm, cool, digital);
  }
  return mix(paint, vec3f(.21, .126, .078) + paint * vec3f(.86, .844, .79), g.celEdge.w) + tooth;
}

// A four-sector, nine-tap Kuwahara filter in the scene's linear working
// space. Small variance weights preserve the boundaries of sky and cliff.
fn wetPigment(uv: vec2f, source: vec3f) -> vec3f {
  let point = uv * g.screen.xy;
  let px = point * 1080. / max(680., g.screen.y);
  let grain = noise(px * .24);
  let water = smoothstep(.52, .78, uv.y);
  let scale = g.brush.x * max(.68, g.screen.y / 1080.);
  let block = floor(px / (2.65 * g.brush.x));
  let n = noise(block * 2.7);
  let theta = (n - .5) * 2.6 * (1. - water * g.canvas.w);
  let x = vec2f(cos(theta), sin(theta)) * scale * (.92 + g.brush.y * 1.25) / g.screen.xy;
  let y = vec2f(-sin(theta), cos(theta)) * scale * (1. - g.brush.y * .52) / g.screen.xy;
  let pos = uv + x * (grain - .5) * g.canvas.z;
  let e = sampleHDR(pos + x);
  let w = sampleHDR(pos - x);
  let a = sampleHDR(pos + y);
  let b = sampleHDR(pos - y);
  let corners =
    array<vec3f, 4>(
      sampleHDR(pos + x + y),
      sampleHDR(pos - x + y),
      sampleHDR(pos - x - y),
      sampleHDR(pos + x - y),
    );
  let axis = array<vec3f, 4>(e, a, w, b);
  var accum = vec3f(0.);
  var total = 0.;
  for (var i = 0u; i < 4u; i++) {
    let r = axis[i];
    let t = axis[(i + 1u) % 4u];
    let d = corners[i];
    let mean = (source + r + t + d) * .25;
    let q = (source * source + r * r + t * t + d * d) * .25 - mean * mean;
    let k = 1. / (.0007 + max(0., luma(q)) / (.065 + luma(mean)));
    accum += mean * k;
    total += k;
  }
  let color = accum / max(total, .0001);
  let drag =
    mix(
      color,
      .25 * (e + w) + .5 * sampleHDR(uv - vec2f(0., scale * 1.83 / g.screen.y)),
      water * .49 * g.canvas.w,
    );
  return mix(source, drag, g.brush.z);
}

fn wetFinish(c: vec3f, uv: vec2f, p: vec2f) -> vec3f {
  let paper = p * (1080. / max(680., g.screen.y));
  let blade = vec2f(paper.x + .68 * paper.y, paper.y - .28 * paper.x);
  let tooth = noise(blade * vec2f(.086, .78));
  let grain = (noise(paper * vec2f(.65, .42)) - .5);
  let clipped = noise(paper * vec2f(.12, .19));
  let ridges = smoothstep(.36, .73, tooth + .41 * grain + .21 * (clipped - .55));
  let y = sat(luma(c));
  let z = sampleZ(uv);
  let valley = smoothstep(.993, .99995, z) * (1. - smoothstep(.05, .36, abs(uv.y - .42)));
  let mountain =
    (1. - smoothstep(.44, .62, uv.y)) * smoothstep(.991, .998, z) * (1. - smoothstep(.9998, 1., z));
  let pigment = inkWheel(g.knife.w);
  var paint = mix(c, c * vec3f(1.18, 1.055, .86) + vec3f(.04, .01, 0.), g.canvas.y * smoothstep(.22, .9, y));
  let spruce = step(max(paint.x * .97, paint.z * .9), paint.y) * (1. - smoothstep(.12, .6, y));
  paint = mix(paint, vec3f(.027, .071, .055) + paint * vec3f(.38, .66, .42), g.canvas.x * spruce);
  let knife = smoothstep(.2, .78, y + .36 * grain) * ridges;
  let edge = clamp(length(vec2f(dpdx(y), dpdy(y))) * 12., 0., 1.);
  paint += g.brush.w * (.54 * edge + .15) * knife * vec3f(1., .95, .81);
  let snow = mountain * ridges * smoothstep(.32, .67, y + tooth * .24);
  paint = mix(paint, vec3f(.81, .88, .96) + .09 * tooth, snow * g.knife.x);
  paint = mix(paint, .65 + .23 * pigment, valley * g.knife.y);
  paint += g.canvas.z * edge * (clipped - .44) * .17;
  return paint + g.knife.z * (grain * .12 + .011 * sin(3.1 * paper.x) * sin(3.1 * paper.y));
}

fn studioFinish(c: vec3f, uv: vec2f, point: vec2f) -> vec3f {
  if (g.style.x == 12.) {
    return adventure(c, uv);
  }
  if (g.style.x <= ANIME) {
    return celPaint(c, uv, point);
  }
  if (g.style.x == OILS) {
    return wetFinish(c, uv, point);
  }
  let level = g.modeler.x;
  let solid = round(satColor(c) * level) / level;
  let ink = inkWheel(g.modeler.z + g.wire.z);
  let sd = silhouette(uv, 1. / g.screen.xy);
  let edge = smoothstep(.1, .33, length(sd));
  if (g.style.x == POLYGON) {
    let paint = satColor(turnHue(solid, g.modeler.z) * 1.37 - .11);
    return mix(paint, ink * .09, edge * .86);
  }
  return mix(solid, ink, edge * g.wire.x * .38);
}
