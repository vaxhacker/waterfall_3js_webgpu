// Deer. The body is one skin for each animal, bent by its joints
// (deer-pose.ts). The head has a skin and hairs of its own, moved and painted
// in deer-head.wgsl, which also has the light for all of the animal. The fur
// of both comes from deer-coat.wgsl.
struct DeerLook {
  who: vec4f, // kind, role (0 male, 1 female, 2 fawn), its own number, size
  coat: vec4f, // winter, color, spots, fur length
  state: vec4f, // wet, velvet, antler age, blink
  body: vec4f, // breath, place of the body
  atlas: vec4f, // the joint of neck and skull on the standing animal, size of the head against the doe's
  ring: vec4f, // up the neck at the ring, and how far along it the ring lies from the atlas
  spare: array<vec4f, 2>, // withers, skull, heading sin and cos. Then neck length, sip phase and strength, spare
}

struct DeerGround {
  feet: array<vec4f, 5>, // where each hoof meets the ground, then the middle of the body, and how close they are to it
  slopes: array<vec4f, 3>, // how the ground rises along x and z under each of the five
}

struct DeerHerd {
  bones: array<array<mat3x4f, 31>, 9>,
  looks: array<DeerLook, 9>,
  heads: array<DeerPose, 9>,
  grounds: array<DeerGround, 9>,
}

@group(1) @binding(0) var<uniform> herd: DeerHerd;

// What deer-head.wgsl asks of a herd.
var<private> deer: DeerPose;

fn deerChoose(id: u32) {
  deer = herd.heads[id];
}

/** The film of water that rain leaves on the rocks wets the fur as well. */
fn deerWet(id: u32) -> f32 {
  return max(herd.looks[id].state.x, .8 * g.weather.z);
}

/** Legs that stand in the pool are wet to a hand above the water. */
fn deerSoaked(id: u32, y: f32) -> f32 {
  return max(deerWet(id), .9 * (1. - smoothstep(.02, .11, y - poolStage())));
}

/** 0 at the ring where the neck begins, 1 where the face is all its own. */
fn deerFace(id: u32, p: vec3f) -> f32 {
  let look = herd.looks[id];
  return smoothstep(0., .07 * look.atlas.w, dot(p, look.ring.xyz) - look.ring.w);
}

/** The fur of the head turns into the fur of the neck over the last
 * centimetres before the ring, so that no line shows between them. Wet hair
 * sinks into the skin there, or it would come out of the hollow as a band. */
fn deerNeck(id: u32, p: vec3f, n: vec3f, paint: vec3f, long: f32) -> vec4f {
  let look = herd.looks[id];
  let face = deerFace(id, p);
  let coat = deerFur(id, look.atlas.xyz + p, n, mix(DEER_NECK, long, face));
  return
    vec4f(
      mix(coat.rgb, deerDye(id, paint), face),
      coat.w * mix(max(0., 1. - 1.25 * deerWet(id)), 1., face * face),
    );
}

struct DeerIn {
  @location(0) p: vec3f,
  @location(1) normal: vec4f, // and how far it rises with a breath
  @location(2) lay: vec4f, // which way the hair lies, and how long it is
  @location(3) joints: vec4u,
  @location(4) shares: vec4f,
  @location(5) skin: vec4f, // what it is, shade in creases, dark and white markings
  @location(6) own: f32, // metres down from the spine
  @builtin(instance_index) id: u32,
}

struct Deer {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) normal: vec3f,
  @location(2) rest: vec3f, // the same point on the standing animal, where markings are fixed
  @location(3) restNormal: vec3f,
  @location(4) lay: vec4f, // in the world, with the length in metres
  @location(5) skin: vec4f, // shade in creases, dark, white, metres down from the spine
  @location(6) restLay: vec3f,
  @location(7) @interpolate(flat) info: vec2u, // deer, what it is
}

// Everything a painter needs, and what it hands back.
struct DeerSpot {
  p: vec3f,
  n: vec3f,
  view: vec3f,
  rest: vec3f,
  restNormal: vec3f,
  restLay: vec3f,
  lay: vec4f,
  skin: vec4f,
  kind: u32,
  id: u32,
  pixel: f32,
}

struct DeerPaint {
  color: vec3f,
  n: vec3f,
  rough: f32,
  open: f32,
  wrap: f32, // how far light creeps around it
  thin: vec3f, // what the sun leaves of its light on the way through
  hair: f32, // light along the hair
  shine: f32, // light on a bare, smooth surface
}

const DEER_FUR = 0u;
const DEER_HORN = 1u;
const DEER_ANTLER = 2u;
const DEER_GLAND = 3u;
/** Length of the summer fur where head and neck meet, in metres. */
const DEER_NECK = .012;

/** Where a scene that bends space shows a point of a deer. It rides on the bent
 * ground as one, and only its legs reach for the ground of their own hooves. */
fn deerRide(id: u32, p: vec3f) -> vec3f {
  if ((g.pattern.x <= 0. || g.cycle.w <= 0.) && g.scene.z < 2.) {
    return p;
  }
  let look = herd.looks[id];
  let at = look.body.yzw;
  let tall = look.spare[0].x * look.who.w;
  // The withers come down when it lies, and then all of it is whole.
  let back = dot(vec4f(0., look.spare[0].x, 0., 1.), herd.bones[id][2][1]);
  let stands = smoothstep(.6, .85, (back - at.y) / tall);
  let leg = stands * (1. - smoothstep(.06, .6, (p.y - at.y) / tall));
  return mix(p + warp(at) - at, warp(p), leg);
}

fn deerPlace(v: DeerIn) -> mat3x4f {
  let b = v.joints;
  return
    herd.bones[v.id][b.x] * v.shares.x
      + herd.bones[v.id][b.y] * v.shares.y
      + herd.bones[v.id][b.z] * v.shares.z
      + herd.bones[v.id][b.w] * v.shares.w;
}

// A swallow travels down the underside of the neck just after the jaw
// closes. Use the same rest-space displacement on the coat and its shadow.
fn deerSwallow(id: u32, p: vec3f, n: vec3f) -> f32 {
  let look = herd.looks[id];
  let sip = look.spare[1];
  if (sip.z == 0.) {
    return 0.;
  }
  let axis = look.ring.xyz;
  let down = (look.ring.w - dot(p - look.atlas.xyz, axis)) / sip.x;
  let throat = smoothstep(.4, .93, dot(n.yz, vec2f(-axis.z, axis.y)));
  let travel = (sip.y - .28) / .58;
  let pulse = smoothstep(.0, .18, travel) * (1. - smoothstep(.72, 1., travel));
  let swell = 1. - smoothstep(.025, .18, abs(down - (.07 + .76 * travel)));
  return .016 * look.spare[0].y * sip.z * pulse * swell * throat;
}

fn deerBent(v: DeerIn) -> vec3f {
  let breath = v.normal.w * .011 * herd.looks[v.id].body.x;
  let q = v.p + v.normal.xyz * (breath + deerSwallow(v.id, v.p, v.normal.xyz));
  return vec4f(q, 1.) * deerPlace(v);
}

@vertex
fn deerVS(v: DeerIn) -> Deer {
  let m = deerPlace(v);
  let p = deerRide(v.id, deerBent(v));
  let n = normalize(vec4f(v.normal.xyz, 0.) * m);
  let lay = normalize(vec4f(v.lay.xyz, 0.) * m);
  return
    Deer(
      clip(p),
      p,
      n,
      v.p,
      v.normal.xyz,
      vec4f(lay, v.lay.w * .16),
      vec4f(v.skin.yzw, v.own),
      v.lay.xyz,
      vec2u(v.id, u32(v.skin.x * 255. + .5)),
    );
}

@vertex
fn deerSun(v: DeerIn) -> @builtin(position) vec4f {
  return g.light * vec4f(deerRide(v.id, deerBent(v)), 1.);
}

fn deerLit(s: DeerSpot, k: DeerPaint) -> vec3f {
  return
    deerLight(s.p, k.n, s.view, k.color, k.rough, k.open, k.wrap, k.thin)
      + deerGloss(normalize(s.lay.xyz), k.n, s.view, k.color) * k.hair * k.open
      + deerShine(k.n, s.view, k.rough, .04, k.open) * k.shine;
}

/** Both skins narrow and dive where they overlap. Across the ring they are lit
 * as one straight neck: outward from its axis, a little forward at the throat
 * and back at the nape. `away` is 0 at the ring and 1 where a skin has its own shape. */
fn deerStraight(id: u32, normal: vec3f, away: f32) -> vec3f {
  let ring = herd.looks[id].ring.xyz;
  let axes = deerAxes();
  let axis = normalize(axes * ring);
  let around = normalize(normal - axis * dot(normal, axis));
  let nape = dot(around, normalize(axes * vec3f(0., ring.z, -ring.y)));
  return normalize(mix(normalize(around + (.045 - .105 * nape) * axis), normalize(normal), away));
}

/** Hair of both skins lies straight back from the head at the ring, so that the
 * grain runs on. The lay is that of the modelled animal, and `away` as above. */
fn deerCombed(id: u32, lay: vec3f, away: f32) -> vec3f {
  return normalize(mix(-normalize(herd.looks[id].ring.xyz), normalize(lay), away));
}

/** The hairs of the head are lit like the skin they stand on. */
fn deerFacing(id: u32, p: vec3f, n: vec3f) -> vec3f {
  return deerStraight(id, n, deerFace(id, p));
}

/** Toward the ring the head wears the coat of the neck itself, with its grain,
 * gloss and water. */
fn deerCollar(v: DeerPoint, view: vec3f, pixel: f32, color: vec3f) -> vec3f {
  let id = v.kind.z;
  let face = deerFace(id, v.local);
  if (face >= 1.) {
    return color;
  }
  let back = transpose(deerAxes());
  let n = deerStraight(id, v.normal, face);
  let combed = deerAxes() * deerCombed(id, back * v.flow, face);
  let lay = normalize(combed - n * dot(combed, n));
  let spot =
    DeerSpot(
      v.p,
      n,
      view,
      herd.looks[id].atlas.xyz + v.local,
      normalize(back * n),
      normalize(back * lay),
      vec4f(lay, 0.),
      vec4f(mix(1., v.sky.x, face), 0., 0., -1.),
      DEER_FUR,
      id,
      pixel,
    );
  return mix(deerLit(spot, deerCoat(spot)), color, face);
}

fn deerHoof(s: DeerSpot) -> DeerPaint {
  return DeerPaint(vec3f(.045, .036, .030), s.n, .42, s.skin.x, 0., vec3f(0.), 0., .8);
}

@fragment
fn deerFS(v: Deer) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let pixel = max(length(dpdx(v.rest)), length(dpdy(v.rest))) * g.sampling.x;
  let look = herd.looks[v.info.x];
  let past = dot(v.rest - look.atlas.xyz, look.ring.xyz) - look.ring.w;
  var n = normalize(v.normal);
  var lay = v.lay.xyz;
  var restLay = normalize(v.restLay);
  if (v.info.y == DEER_FUR && past > -.03 * look.atlas.w) {
    deerChoose(v.info.x);
    let away = smoothstep(0., -.03 * look.atlas.w, past);
    n = deerStraight(v.info.x, n, away);
    restLay = deerCombed(v.info.x, restLay, away);
    // Hair lies on the skin as it is lit, or its gloss would change at the ring.
    let combed = deerAxes() * restLay;
    lay = mix(normalize(combed - n * dot(combed, n)), lay, away);
  }
  let spot =
    DeerSpot(
      v.p,
      n,
      view,
      v.rest,
      normalize(v.restNormal),
      restLay,
      vec4f(lay, v.lay.w),
      v.skin,
      v.info.y,
      v.info.x,
      pixel,
    );
  var paint: DeerPaint;
  deerSunny(v.p);
  if (spot.kind == DEER_HORN) {
    paint = deerHoof(spot);
  } else if (spot.kind == DEER_ANTLER) {
    paint = deerAntler(spot);
  } else {
    paint = deerCoat(spot);
  }
  return gradeSample(vec4f(atmospheric(v.p, deerLit(spot, paint)), 118.), Z_PROPS, v.p.y, 0., 0., v.pos.xy);
}

// Hairs that stand on the skin of the body, bent by its joints. deerFurFS
// in deer-coat.wgsl lights them.
struct DeerFurIn {
  @location(0) p: vec3f,
  @location(1) normal: vec4f, // bend in w
  @location(2) lay: vec4f, // length in w
  @location(3) joints: vec4u,
  @location(4) shares: vec4f,
  @location(5) marks: vec4f, // shade in creases, dark, white, metres down from the spine in w
}

@vertex
fn deerFurVS(v: DeerFurIn, @builtin(vertex_index) index: u32) -> DeerStrand {
  let k = index & 7u;
  let id = index >> 3u;
  let look = herd.looks[id];
  let t = array<f32, 3>(0., .55, 1.)[k / 2u];
  let edge = select(-1., 1., (k & 1u) == 1u) * select(1., 0., k == 4u);
  let b = v.joints;
  let m =
    herd.bones[id][b.x] * v.shares.x
      + herd.bones[id][b.y] * v.shares.y
      + herd.bones[id][b.z] * v.shares.z
      + herd.bones[id][b.w] * v.shares.w;
  // Wet hair lies flat, winter hair is long and stands up.
  // At the ring it is as short as the hair of the cheek, and grows down the neck.
  let past = dot(v.p - look.atlas.xyz, look.ring.xyz) - look.ring.w;
  let long =
    v.lay.w
      * .16
      * look.coat.w
      * (1. + .4 * look.coat.x)
      * mix(1., .3, smoothstep(-.08 * look.atlas.w, 0., past));
  let lift = mix(.30 + .12 * look.coat.x, .05, deerWet(id));
  let side = normalize(cross(v.normal.xyz, v.lay.xyz));
  let reach = v.lay.xyz * t + v.normal.xyz * lift * (t - .45 * t * t) + side * v.normal.w * .3 * t * t;
  let root = v.p + v.normal.xyz * (deerSwallow(id, v.p, v.normal.xyz) - .0006);
  let p = vec4f(root + long * reach, 1.) * m;
  let tangent =
    normalize(vec4f(v.lay.xyz + v.normal.xyz * lift * (1. - .9 * t) + side * v.normal.w * .6 * t, 0.) * m);
  let toEye = scenePoint(g.eye.xyz) - p;
  let away = max(.001, clip(p).w);
  let pixel = 2. * away / (g.screen.y * length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y))) * g.sampling.x;
  let width = max(.0007 * (1. - .4 * t) * look.who.w, .42 * pixel);
  let at = deerRide(id, p + normalize(cross(tangent, toEye)) * edge * width);
  let paint =
    deerPigment(id, v.p, v.normal.xyz, v.marks.y, v.marks.z, v.marks.w * .64, 0.) * (.8 + .4 * hash(
      dot(v.p, vec3f(911., 1377., 2741.)),
    ));
  return
    DeerStrand(clip(at), at, normalize(vec4f(v.normal.xyz, 0.) * m), tangent, paint, vec2f(t, v.marks.x));
}

// The soft shade where hooves press the ground and under the belly, where
// little of the sky arrives. The sun's own shadow comes from the shadow map.
struct DeerShade {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) at: vec2f,
  @location(2) @interpolate(flat) dark: f32,
}

@vertex
fn deerGroundVS(@builtin(vertex_index) index: u32, @builtin(instance_index) id: u32) -> DeerShade {
  let part = index / 6u;
  let at =
    array<vec2f, 6>(
      vec2f(-1., -1.),
      vec2f(1., -1.),
      vec2f(1., 1.),
      vec2f(-1., -1.),
      vec2f(1., 1.),
      vec2f(-1., 1.),
    )[index % 6u];
  let ground = herd.grounds[id];
  let foot = ground.feet[part];
  let pair = ground.slopes[part / 2u];
  let slope = select(pair.xy, pair.zw, part % 2u == 1u);
  let look = herd.looks[id];
  // A small round spot for a hoof, a long one along the body.
  let reach = select(vec2f(.115), vec2f(.27, .56), part == 4u) * look.spare[0].x / .865 * look.who.w;
  let along = look.spare[0].zw;
  let flat = at.x * reach.x * vec2f(along.y, -along.x) + at.y * reach.y * along;
  let p = foot.xyz + vec3f(flat.x, dot(flat, slope), flat.y);
  // Nearer to the eye than the stones it lies on.
  let toEye = scenePoint(g.eye.xyz) - p;
  let away = length(toEye);
  let q = warp(p + toEye / away * min(select(.03, .09, part == 4u), .2 * away));
  return DeerShade(clip(q), p, at, foot.w);
}

@fragment
fn deerGroundFS(v: DeerShade) -> ZonePixel {
  let edge = sat(1. - length(v.at));
  let dark = v.dark * edge * edge * (3. - 2. * edge);
  if (dark < .004 || (g.detail.z > 0. && v.p.y < poolStage())) {
    discard;
  }
  return zonePixel(vec4f(vec3f(0.), dark), Z_STONE);
}
