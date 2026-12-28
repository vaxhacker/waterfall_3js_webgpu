// The coat of the body: pigment, the grain of the hair and how it takes the
// light. Its markings are baked into the skin by deer-markings.ts.
// Rows are white-tail, red and fallow. Linear light, from photographs against
// the white of the same tail.
const DEER_SUMMER =
  array<vec3f, 3>(vec3f(.180, .106, .068), vec3f(.176, .093, .058), vec3f(.200, .110, .066));
const DEER_WINTER =
  array<vec3f, 3>(vec3f(.128, .098, .074), vec3f(.108, .080, .058), vec3f(.098, .077, .060));
const DEER_WHITE = array<vec3f, 3>(vec3f(.58, .535, .475), vec3f(.42, .315, .205), vec3f(.55, .505, .44));
const DEER_DARK = array<vec3f, 3>(vec3f(.062, .034, .021), vec3f(.050, .033, .023), vec3f(.016, .012, .010));

/** The settings of the coat laid over any pigment, on the body and the face. */
fn deerDye(id: u32, paint: vec3f) -> vec3f {
  let look = herd.looks[id];
  return paint * exp2(.8 * look.coat.y) * (1. - .6 * deerWet(id));
}

/** The white spots of a fawn, and of a fallow deer in summer, 0 to 1. They stand
 * in rows along the back, `down` metres from the spine. */
fn deerSpotted(id: u32, p: vec3f, n: vec3f, down: f32, pixel: f32) -> f32 {
  let look = herd.looks[id];
  let fawn = look.who.y == 2.;
  if ((!fawn && look.who.x != 2.) || look.coat.z == 0.) {
    return 0.;
  }
  let tall = look.spare[0].x;
  let cell = tall * select(.066, .062, fawn);
  let q = vec2f(p.z / cell, down / cell - .35);
  let row = floor(q.y);
  let column = floor(q.x + .5 * fract(row * .5) * 2.);
  let k = column * 7.13 + row * 31.7 + look.who.z * 97. + select(0., 53., p.x > 0.);
  let middle =
    vec2f(column + .5 - .5 * fract(row * .5) * 2., row + .5) + .26 * (vec2f(
      hash(k),
      hash(k + 3.1),
    ) * 2. - 1.);
  let size = mix(.15, .27, hash(k + 5.3));
  let soft = max(.07, pixel / cell);
  let one = 1. - smoothstep(size - soft, size + soft, length((q - middle) * vec2f(.8, 1.)));
  let bounds =
    smoothstep(.50, .62, p.y / tall)
      * (1. - smoothstep(.98, 1.08, p.y / tall))
      * step(0., q.y)
      * (1. - smoothstep(.42, .7, abs(n.z)));
  return one * bounds * sat(look.coat.z) * select(1. - .85 * look.coat.x, 1. - .6 * look.coat.x, fawn);
}

/** Pigment at a point of the standing animal, with its markings. */
fn deerPigment(id: u32, p: vec3f, n: vec3f, dark: f32, white: f32, down: f32, pixel: f32) -> vec3f {
  let look = herd.looks[id];
  let kind = u32(look.who.x);
  let tall = look.spare[0].x;
  let skull = look.spare[0].y;
  var back = mix(DEER_SUMMER[kind], DEER_WINTER[kind], look.coat.x);
  // Neck and legs keep more of the plain buff, and each animal has a shade of its own.
  let buff = mix(vec3f(.190, .122, .080), vec3f(.165, .118, .080), look.coat.x);
  back = mix(back, buff, .55 * smoothstep(.62, .30, p.y / tall) + .3 * smoothstep(1., 1.22, p.y / tall));
  back *= .9 + .2 * fract(look.who.z * 7.31);
  // Down the flank the hairs lose their dark tips, and patches as wide as a hand differ a little.
  let low = smoothstep(.10, .42, down / tall) * step(0., down) * smoothstep(.48, .60, p.y / tall);
  back = mix(back, back * vec3f(1.28, 1.30, 1.32), .75 * low);
  let patches = noise(vec2f(p.z, p.y + .7 * abs(p.x)) * vec2f(9., 13.) / tall + 31. * look.who.z) - .5;
  back *= 1. + .24 * patches;
  // The white throat patch runs a little way down from the jaw.
  let q = (p - look.atlas.xyz - vec3f(0., -.30, .17) * skull) / (vec3f(.30, .17, .24) * skull);
  let throat = (1. - smoothstep(.55, 1.15, length(q))) * select(.85, .25, kind == 1u);
  return
    deerDye(
      id,
      mix(
        mix(back, DEER_DARK[kind], dark),
        DEER_WHITE[kind],
        max(max(white, throat), .85 * deerSpotted(id, p, n, down, pixel)),
      ),
    );
}

/** Color and length of the fur where the head's own skin begins. */
fn deerFur(id: u32, p: vec3f, n: vec3f, long: f32) -> vec4f {
  return vec4f(deerPigment(id, p, n, 0., 0., -1., 0.), long * herd.looks[id].coat.w);
}

/** Strands drawn out along the lie of the hair, from -.5 to .5. `size` is their
 * length and width in metres. The noise lies still on the standing animal: it
 * runs along the nearest two of eight directions and never swims. */
fn deerGrain(p: vec3f, n: vec3f, lay: vec3f, size: vec2f) -> f32 {
  let turn = fract(atan2(lay.y, lay.z) / PI) * 8.;
  let low = floor(turn);
  let flat = smoothstep(.3, .7, abs(n.x));
  var sum = 0.;
  for (var k = 0.; k < 2.; k += 1.) {
    let way = (low + k) % 8.;
    let a = way * PI / 8.;
    let d = vec2f(sin(a), cos(a));
    let along = dot(p.yz, d) / size.x;
    let shift = vec2f(37. * way, 11. * sign(p.x));
    // Each strand begins a little later than the one beside it, or they would end in rows.
    let beside = vec2f(p.x, dot(p.yz, vec2f(d.y, -d.x))) / size.y;
    let own =
      mix(
        noise(vec2f(along + .618 * beside.x, beside.x) + shift),
        noise(vec2f(along + .618 * beside.y, beside.y) + shift),
        flat,
      );
    sum += (own - .5) * (1. - abs(turn - low - k));
  }
  return sum;
}

/** How much of the sky reaches the coat. Under the belly it is little. */
fn deerOpen(shade: f32, n: vec3f) -> f32 {
  return shade * mix(.72, 1., smoothstep(-.95, .25, n.y));
}

fn deerCoat(s: DeerSpot) -> DeerPaint {
  let look = herd.looks[s.id];
  let long = look.coat.w;
  let wet = deerSoaked(s.id, s.p.y);
  // Hairs, tufts and the cloudy patches of a coat, each only while the picture can hold it.
  let mm = 1000. * s.pixel;
  let hair = 1. - smoothstep(.35, 1.1, mm);
  let tuft = 1. - smoothstep(3., 9., mm);
  let cloud = 1. - smoothstep(9., 30., mm);
  var grain = vec3f(0.);
  if (hair > 0.) {
    grain.x = hair * deerGrain(s.rest, s.restNormal, s.restLay, vec2f(.008 * long, .0009));
  }
  if (tuft > 0.) {
    grain.y = tuft * deerGrain(s.rest, s.restNormal, s.restLay, vec2f(.016 * long, .0042));
  }
  if (cloud > 0.) {
    grain.z = cloud * deerGrain(s.rest, s.restNormal, s.restLay, vec2f(.075, .040));
  }
  let streak = dot(grain, vec3f(.95, .55 - .1 * wet, .62 - .3 * wet));
  // From below the light comes off the ground, not from the sky.
  let ground = mix(vec3f(1.), vec3f(1.14, 1., .80), smoothstep(.1, -.8, s.n.y));
  let paint =
    deerPigment(s.id, s.rest, s.restNormal, s.skin.y, s.skin.z, s.skin.w, s.pixel)
      * ground
      * max(.25, 1. + streak);
  let n = normalize(s.n + cross(s.n, normalize(s.lay.xyz)) * dot(grain, vec3f(.45, .35 + .15 * wet, .18)));
  let open = deerOpen(s.skin.x, s.n) * (.82 + .36 * (grain.y + .5));
  // Wet hair sticks together in points, which break up the band of light along dry hair.
  return DeerPaint(paint, n, mix(.72, .42, wet), open, .22, vec3f(0.), .17 - .12 * wet, .035 * wet);
}

/** One hair of the body, in the light of the skin it stands on. Only its tip
 * lets some of the sun through, which draws a bright edge against the light. */
@fragment
fn deerFurFS(v: DeerStrand) -> ZonePixel {
  deerSunny(v.p);
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let n = normalize(v.normal);
  let paint = v.paint * mix(.78, 1.08, v.along.x);
  let open = deerOpen(v.along.y, n);
  let rim = pow(1. - sat(dot(n, view)), 3.) * v.along.x;
  let color =
    deerLight(v.p, n, view, paint, .72, open, .22, paint * .35 * rim) + deerGloss(
      normalize(v.flow),
      n,
      view,
      paint,
    )
      * .3
      * open;
  return gradeSample(vec4f(atmospheric(v.p, color), 118.), Z_PROPS, v.p.y, 0., 0., v.pos.xy);
}
