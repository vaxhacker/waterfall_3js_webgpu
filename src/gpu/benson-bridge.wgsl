// How Benson Bridge looks: the weathered concrete of all of it, and its rail.
// src/gpu/benson-bridge.ts holds its mesh and the same sizes, which a test
// compares. Only land with the gorge is compiled with this, see inGorge().
const BRIDGE = vec3f(-.459459, 2.42, 2.15); // the middle of its deck
const BRIDGE_CONCRETE = 6.3125;
const BRIDGE_STONE = 6.328125;
const BRIDGE_RAIL = 6. + 26. / 256.; // what only the sun sees
const BRIDGE_SLAB = .016;
const BRIDGE_RAILS = vec2f(-.568, .568); // between the two end pillars
// Of the rail: its height, its middle across the deck, half of a baluster and
// half of the cap.
const RAIL = vec4f(.07807692, .068, .00464744, .009);
// Square foot, lower and upper collars and crown of the elliptical opening.
const RAIL_OPEN = vec4f(.0038, .0055, .0545, .0655);

struct BridgeStone {
  base: vec3f,
  normal: vec3f,
  rough: f32,
  snow: f32,
}

// ---- The openings
// Where a place along the deck lies in its bay, counted in balusters, the
// pitch of that bay, and which way it is counted.
fn railBay(x: f32) -> vec3f {
  let a = abs(x);
  if (a < .194) {
    return vec3f((x + .182) * 16. / .364, .364 / 16., 1.);
  }
  let way = select(-1., 1., x > 0.);
  return vec3f((a - .206) * 15. / .35, .35 / 15., way);
}

// How much of a stretch `wide` balusters long is open. Once a baluster is
// hardly two pixels wide they give way to an even tone, before they can beat
// against the pixels.
fn railGaps(at: f32, open: f32, wide: f32) -> f32 {
  let ends = vec2f(at - .5 * wide, at + .5 * wide);
  let sum = floor(ends) * open + clamp(fract(ends) - .5 + .5 * open, vec2f(0.), vec2f(open));
  return mix(sat((sum.y - sum.x) / wide), open, smoothstep(.24, .46, wide));
}

// ---- The concrete
// Pale, cast in 1914. Rain has run down from the deck and drawn dark streaks,
// and a little moss sits where water stands: on the ledges and under the rail.
fn bridgeConcrete(
  at: vec3f,
  face: vec3f,
  fine: f32,
  broad: f32,
  wet: f32,
  pixel: f32,
  masonry: bool,
) -> BridgeStone {
  let q = at - BRIDGE;
  let upright = 1. - smoothstep(.3, .7, abs(face.y));
  let along = q.x + .7 * q.z;
  // What is finer than a pixel gives way to its mean.
  let near = 1. - smoothstep(.001, .005, pixel);
  let mid = 1. - smoothstep(.006, .022, pixel);
  let cloud = noise(vec2f(along * 11., q.y * 17. + 4.));
  // The bridge deck photograph supplies the aggregate. Anchor it to the
  // casting so it stays still under camera moves and changing water levels.
  let photo = gorgeSample(q, face, vec2f(0., 1.), 14., pixel);
  let aggregate = photo - select(.5, .675, g.geometry.w < 0.);
  let sand = mix(.5, noise(vec2f(along * 210., q.y * 190. + q.z * 90.)), near);
  var base =
    mix(vec3f(.445, .433, .406), vec3f(.66, .65, .615), smoothstep(.22, .78, .65 * cloud + .35 * broad));
  base *= exp2((2.3 + .7 * near) * aggregate) * (.92 + .16 * sand);
  var normal = face;
  let pits = smoothstep(.02, .23, -aggregate.g);
  let detail = gorgeDetail();
  if (near > 0. && detail > 0. && g.geometry.w < 0. && !masonry) {
    // Keep the fine aggregate off the casting's vertical axis. Use the
    // same survey tile at a second angle so the two periods do not align.
    let grit = gorgeSample(GORGE_DETAIL_TURN * q, GORGE_DETAIL_TURN * face, vec2f(0., 1.), 25., pixel).g;
    base *= exp2(near * detail * clamp(3.55 * (grit - .63), -.6, .45));
    let relief = gorgeRelief(q, face, vec2f(0., 1.), 14., pixel, photo);
    normal = normalize(face + near * (.76 + .42 * pits) * relief * g.finishDetail.x * detail);
  }
  // Streaks begin under the edge of the deck and thin out on the way down.
  let run = mix(.55, noise(vec2f(along * 95., q.y * 5. + 2. * cloud + 9.)), mid);
  let below = select(.34, .3 + .7 * exp(26. * min(0., q.y + BRIDGE_SLAB)), q.y < 0.);
  base *= mix(vec3f(1.), vec3f(.4, .375, .31), upright * below * smoothstep(.42, .86, run));
  // A short brown stain runs from the outlet to the edge of the arch.
  if (q.z > .065 && q.y < -.037) {
    let drip = near * (1. - smoothstep(.0008, .0038, abs(q.x))) * smoothstep(-.047, -.040, q.y);
    base *= mix(vec3f(1.), vec3f(.42, .23, .14), drip);
  }
  // The plinths shed rain onto the deck edge. On the walk itself the wet
  // seams run lengthwise, as seen in HAER OR-36-I-2.
  let edge = upright * step(-BRIDGE_SLAB, q.y) * step(q.y, .0005) * step(RAIL.y, abs(q.z));
  if (edge > 0.) {
    let bay = railBay(q.x);
    let runoff = railGaps(bay.x, .6, max(1.e-4, pixel / bay.y));
    base *= 1. - (.13 + .42 * runoff + .18 * pits) * smoothstep(-BRIDGE_SLAB - .006, -.004, q.y);
  }
  if (abs(q.y) < .0001 && face.y > .9 && abs(q.z) < RAIL.y) {
    let joint = abs(fract((q.z + .06) / .024 + .5) - .5) * .024;
    let groove = 1. - smoothstep(.00012, .00044 + pixel, joint);
    let rim = smoothstep(.043, .061, abs(q.z));
    base *= 1. - .32 * near * groove - .32 * rim;
  }
  // The retaining walls use the darker local rock with a concrete coping.
  if (masonry) {
    let stone = gorgeSample(q, face, vec2f(0.), 5., pixel);
    let grain = gorgeSample(q, face, vec2f(1.), 9., pixel);
    let tone = exp2(4.1 * (mix(stone, grain, .28) - .41));
    base = vec3f(.172, .154, .14) * tone * (.58 + .84 * cloud);
    base *= .58 + .42 * smoothstep(.0, .016, abs(q.y - .046));
    let film = smoothstep(.36, .67, .65 * grain.g + .35 * cloud) * sat(g.carpet.x);
    base = mix(base, vec3f(.046, .061, .022) * tone, film);
    normal =
      normalize(
        face + near * gorgeRelief(q, face, vec2f(0.), 5., pixel, stone) * (1.8 * g.finishDetail.x * detail),
      );
  }
  // Darker runoff on the approach and the buried ends of the arch.
  let foot = smoothstep(.34, .55, abs(q.x) + .035 * (cloud - .5)) * smoothstep(-.02, -.16, q.y);
  let damp = max(foot, .68 * smoothstep(.55, .65, abs(q.x)));
  base *= mix(vec3f(1.), vec3f(.28, .31, .24), damp * (.67 + .33 * run));
  let lip = (q.y - .001) / .012;
  let ledge = max(.75 * (1. - upright) * step(0., face.y), upright * exp(-lip * lip));
  let moss =
    ledge * smoothstep(
      .38,
      .7,
      mix(.5, noise(vec2f(along * 46., q.y * 60. + q.z * 40.)), mid) + .5 * (cloud - .5),
    );
  base = mix(base, mix(vec3f(.06, .058, .034), vec3f(.085, .1, .03), cloud), .72 * moss);
  // The stone of the land is mottled with these two. Concrete is far more even.
  base /= mix(1., max(.08, .94 + 1.5 * (broad - .5) + .7 * (fine - .5)), .75);
  let snow = g.ice.z * unmelted(at) * smoothstep(.35, .75, face.y + .3 * (broad - .5));
  let rough = clamp(.84 - .43 * wet + .1 * pits + .08 * (sand - .5), .24, .98);
  return
    BridgeStone(mix(base * (1. - .38 * wet), vec3f(.79, .86, .95), snow), normal, mix(rough, .9, snow), snow);
}

// ---- The rail
// A few faces for each of both rails, the farther rail first. The balusters
// are thinner than most pixels can show, so each pixel is covered by the share
// that the concrete takes of it, and the falls behind come through the rest.
struct RailPoint {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) at: vec3f,
  @location(2) @interpolate(flat) face: vec3f,
  @location(3) @interpolate(flat) part: u32,
}

fn railSnow() -> f32 {
  return .009 * g.ice.z * unmelted(BRIDGE);
}

const RAIL_EAVE = .071;

@vertex
fn railVS(@builtin(vertex_index) id: u32) -> RailPoint {
  let eye = scenePoint(g.eye.xyz) - BRIDGE;
  let far = id < 30u;
  let part = (id / 6u) % 5u;
  let middle = RAIL.y * select(-1., 1., (eye.z > 0.) != far);
  let way = select(-1., 1., eye.z > middle);
  let i = id % 6u;
  let side =
    vec2f(select(0., 1., i == 1u || i == 2u || i == 4u), select(0., 1., i == 2u || i == 4u || i == 5u));
  let x = mix(BRIDGE_RAILS.x, BRIDGE_RAILS.y, side.x);
  let high = RAIL.x + railSnow();
  var face = vec3f(0., 0., way);
  var at = vec3f(x, 0., middle);
  if (part == 0u) {
    // A little extra height for the silhouette when the whole cap is
    // smaller than one pixel. In close-up the row meets the eave.
    let here = BRIDGE + vec3f(x, high, middle);
    let pixel =
      2. * g.sampling.x / g.screen.y * max(0., clip(here).w) / length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y));
    at.y = side.y * mix(RAIL_EAVE, high + 1.5 * pixel, smoothstep(.002, .008, pixel));
    at.z += way * RAIL.z;
  } else if (part == 1u) {
    face = vec3f(0., -1., 0.);
    at.y = RAIL_EAVE;
    at.z += RAIL.w * (2. * side.y - 1.);
  } else if (part == 2u) {
    at.y = mix(RAIL_EAVE, high - .002, side.y);
    at.z += way * RAIL.w;
  } else {
    let d = select(-1., 1., part == 4u);
    at.z += d * RAIL.w * side.y;
    at.y = high - .002 * side.y;
    face = normalize(vec3f(0., RAIL.w, .002 * d));
  }
  if (dot(face, eye - at) <= 0.) {
    at = vec3f(0.);
  }
  let world = warp(BRIDGE + at);
  return RailPoint(clip(world), world, at, face, part);
}

@fragment
fn railFS(v: RailPoint) -> ZonePixel {
  let size = max(vec3f(1.e-5), fwidth(v.at) * g.sampling.x);
  let y = v.at.y;
  let high = RAIL.x + railSnow();
  var cover = 1.;
  var shade = 1.;
  var normal = v.face;
  var casting = v.at;
  if (v.part == 1u) {
    shade = .48;
  }
  if (v.part == 2u) {
    normal =
      normalize(mix(v.face, vec3f(0., 1., 0.), smoothstep(RAIL.x - .004, RAIL.x, y) * sat(2. * g.ice.z)));
  }
  if (v.part == 0u) {
    // Each shaft casts a round silhouette. In the plane through its axis,
    // its apparent radius grows with the secant of the view angle. The foot
    // and the arch above it have square returns instead.
    let ray = normalize(v.world - scenePoint(g.eye.xyz));
    let through = 2. * RAIL.z * ray.xy / max(.04, abs(ray.z));
    let bay = railBay(v.at.x);
    let near = 1. - smoothstep(.001, .004, max(size.x, size.y));
    let collarY = y - select(RAIL_OPEN.y, RAIL_OPEN.z, y > .03);
    let collar = near * (1. - smoothstep(.00055, .0014, abs(collarY)));
    let foot = 1. - smoothstep(RAIL_OPEN.x - .0006, RAIL_OPEN.x + .0006, y);
    let head = sat((y - RAIL_OPEN.w + .0055) / .0055);
    let shaft = (1. - foot) * (1. - smoothstep(.056, .059, y));
    let radius = RAIL.z * (1. + .22 * collar + .12 * foot);
    let open = (1. - 2. * radius / bay.y) * sqrt(max(0., 1. - head * head));
    let wide = 1.2 * size.x / bay.y;
    let top = RAIL_OPEN.w - max(0., through.y);
    let slant = through.x * bay.z / bay.y;
    let at = bay.x + .5 * slant;
    let secant = length(vec2f(1., .5 * through.x / RAIL.z));
    let loss = mix(abs(slant), 2. * radius * (secant - 1.) / bay.y, shaft);
    let clear = railGaps(at, max(0., open - loss), wide) * sat((top - y) / size.y + .5);
    cover = (1. - clear) * sat((high - y) / size.y + .5);
    // Restore the shoulders and paired astragals only while resolved.
    // The footprint average above still gives the falls their share at range.
    let side = clamp((fract(at + .5) - .5) * bay.y * bay.z / (radius * secant), -.98, .98);
    let tangent = normalize(vec3f(1., 0., v.face.z * .5 * through.x / RAIL.z));
    let front = vec3f(-tangent.z, 0., tangent.x) * v.face.z;
    let round = front * sqrt(1. - side * side) + side * tangent;
    let lip = vec3f(0., collar * clamp(collarY / .0007, -1., 1.), 0.);
    normal = normalize(mix(v.face, round, near * shaft) + lip);
    // The rail mesh sits on the front tangent plane. Follow the view ray
    // to the round shaft for its grain only. Depth and coverage still use
    // the original plane, including the square feet and solid cap.
    let travel = .5 * (1. - v.face.z * round.z * radius / RAIL.z);
    casting += near * shaft * travel * vec3f(through, -2. * v.face.z * RAIL.z);
    shade = (1. - .34 * exp(-abs(y - RAIL_EAVE) / .009)) * (1. - .33 * foot - .12 * collar);
  }
  let look =
    bankLook(
      Varyings(
        v.pos,
        v.world,
        normal,
        vec2f(BRIDGE_CONCRETE, min(1., shade)),
        BRIDGE + casting,
        vec3f(1.),
        0.,
      ),
      6,
    );
  if (cover < .02) {
    discard;
  }
  var pixel = look;
  pixel.color.a = cover;
  pixel.dry.a = cover;
  pixel.wet.a = cover;
  pixel.matte.a = cover;
  return pixel;
}
