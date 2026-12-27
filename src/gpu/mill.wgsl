// Panel dimensions are in world meters. The dominant rest normal chooses
// the rolling plane. Shaded normals may move without moving the rivets.
struct MillSkin {
  color: vec3f,
  n: vec3f,
  rough: f32,
  metal: f32,
}

fn millSurface(p: vec3f, face: vec3f, n: vec3f, wet: f32, pixel: f32) -> MillSkin {
  let bed = i32(bankBed());
  let zinc = bed == 17;
  let concrete = bed == 18;
  let ceramic = bed == 19;
  let enamel = bed == 20;
  let iron = bed == 21;
  let steel = bed == 14;
  let rusted = bed == 15;
  let tread = bed == 16;
  let angle = g.millStock.y;
  let axis = abs(face);
  let top = axis.y > max(axis.x, axis.z);
  let dx = select(vec3f(0., 0., 1.), vec3f(1., 0., 0.), top || axis.z >= axis.x);
  let dy = select(vec3f(0., 1., 0.), vec3f(0., 0., 1.), top);
  let x = dx * cos(angle) + dy * sin(angle);
  let y = dy * cos(angle) - dx * sin(angle);
  let uv = vec2f(dot(x, p), dot(y, p));
  let width = g.millStock.x * select(1., .28, ceramic);
  let dim = vec2f(width, width * select(.61, 1., ceramic || iron));
  let panel = uv / dim;
  let cell = fract(panel) - .5;
  let block = floor(panel);
  let shade = noise(block + vec2f(.5));
  let distance = (.5 - abs(cell)) * dim;
  let edge = min(distance.x, distance.y);
  let aa = clamp(pixel * .64, .0003, .17);
  let resolved = 1. - smoothstep(.01, .38, pixel / width);
  let seam = (1. - smoothstep(-aa, aa, edge - .009 * g.millStock.z)) * resolved * sat(g.millStock.z * 7.);
  let bevel = exp(-edge * 83. / max(.12, g.millStock.z)) * resolved * sat(g.millStock.z * 4.);
  let raised = select(vec2f(0., sign(cell.y)), vec2f(sign(cell.x), 0.), distance.x < distance.y);
  var slope = raised * bevel;
  let b = noise(uv * vec2f(1.89, 2.9) + 2. * shade);
  let scar = fbm(uv * vec2f(6.1, 3.1) + b * .93);
  let fine = 1. - smoothstep(.002, .027, pixel);
  let scratch = (noise(uv * vec2f(2.1, 191.)) - .5) * fine * g.patinaWear.y;
  let runs = (noise(uv * vec2f(13.3, .93)) - .47) * g.millCoat.x;
  let pores = (noise(uv * 74.) - .5) * fine;
  let contact = sat((1. - smoothstep(.04, .68, p.y)) * g.millRelief.z + wet * .52);
  let chips = g.patinaWear.z * (.43 * bevel + .19 * pores + scar + .13 * shade);
  let oxide = g.patinaWear.w + select(0., .33, rusted);
  let rust =
    smoothstep(.74, .99, scar * .71 + oxide * .7 + chips * .38 + runs * .36 + seam * .19) * sat(oxide * 4.);
  let color = checkerTint(g.millCoat.z);
  var pigment = vec3f(.39, .442, .49);
  var rough = .51 - .36 * g.millCoat.y;
  var metal = .88;
  if (concrete) {
    pigment = vec3f(.31, .295, .267) * (.85 + .32 * pores + .29 * scar);
    metal = .015;
    rough = .83 - .18 * g.millCoat.y;
  } else if (ceramic) {
    pigment = mix(vec3f(.62, .64, .71), color, .39 + .15 * b);
    metal = .0;
    rough = .41 - .31 * g.millCoat.y;
  } else if (iron) {
    pigment = vec3f(.077, .078, .087) * (.76 + .55 * scar + .27 * pores);
    rough = .68 - .32 * g.millCoat.y;
  } else if (rusted) {
    pigment = vec3f(.21, .067, .027) * (.52 + .74 * scar + .23 * b);
    rough = .74 - .24 * g.millCoat.y;
    metal = .41;
  }
  let period = g.millRelief.y;
  let pitch = uv / period;
  let patternFill = 1. - smoothstep(.06, .51, pixel / period);
  if (tread) {
    let signX = select(-1., 1., fract(.5 * (floor(pitch.x) + floor(pitch.y))) < .5);
    let f = (fract(pitch) - .5) * vec2f(1., signX);
    let tile = vec2f(f.x + f.y, f.y - f.x) * vec2f(1.52, 6.8);
    let strip = (1. - smoothstep(.54, 1.13, dot(tile, tile))) * patternFill;
    slope += strip * vec2f(-1., signX) * tile.y * 1.66;
    pigment *= .78 + .51 * strip;
  }
  if (zinc) {
    let rib = 6.283185 * pitch.x;
    slope.x += patternFill * .82 * sin(rib);
    pigment = vec3f(.39, .49, .57) * (.84 + .17 * patternFill * cos(rib) + .27 * pores);
  }
  if (!ceramic && g.patinaWear.x > .0) {
    let r = .026 * g.patinaWear.x;
    let q = distance - vec2f(min(.056, .14 * width));
    let head = (1. - smoothstep(r - aa, r + aa, length(q))) * resolved;
    pigment *= 1. + head * select(.28, -.76, concrete);
    slope += select(-1., 1., concrete) * head * sign(cell) * q / max(.012, r);
  }
  let stripe = smoothstep(.24, .29, cell.y) * (1. - smoothstep(.4, .45, cell.y));
  let incline = (uv.x - uv.y) * .51 / period;
  let bar = smoothstep(.48 - min(.47, aa / period), .52 + min(.47, aa / period), fract(incline));
  let paint = sat(g.millCoat.w + select(0., .63, enamel));
  let glossy = paint * (1. - smoothstep(.29, .8, chips));
  pigment = mix(pigment, color * .63 + .02, glossy);
  pigment =
    mix(
      pigment,
      mix(vec3f(.016), color * .93, bar),
      g.millRelief.x * stripe * patternFill * (1. - chips * .51),
    );
  metal *= 1. - glossy * .91;
  let decay = select(vec3f(.294, .058, .019), vec3f(.39, .39, .34), zinc || concrete || ceramic);
  pigment = mix(pigment, decay * (.5 + .59 * b + .35 * pores), rust);
  pigment *= max(.14, 1. + (shade - .5) * g.millRelief.w + .33 * runs + scratch * select(.14, .29, steel));
  pigment = mix(pigment, select(vec3f(.016), vec3f(.21, .22, .18), ceramic), seam * .88);
  pigment *= 1. - contact * select(.15, .45, concrete || iron);
  rough = mix(rough, .79, rust) * (1. - .41 * contact) + .21 * seam;
  let normal = mix(n, face, select(.79, .46, concrete || iron));
  let bump = x * slope.x + y * (slope.y + scratch * .39);
  let mapped = normalize(normal + .61 * g.millStock.w * (bump - face * dot(bump, face)));
  return MillSkin(pigment, mapped, clamp(rough + g.finish.w, .076, .98), metal * (1. - rust * .91));
}
