// Where everything on a Christmas tree is. Parts give places in tree space
// (shape.ts): meters from the foot of the trunk, axes as in the scene.
struct XmasTree {
  place: vec4f, // foot, height
  form: vec4f, // widest radius, trunk radius, its own number, height of the lowest boughs
}

struct XmasLook {
  more: vec4f, // snow, sway, trees, seconds
  parts: array<vec4f, 48>, // eight rows for each part, see xmasOwn
  trees: array<XmasTree, 7>,
}

@group(1) @binding(0) var<uniform> xmas: XmasLook;

// The places of the parts in the list of trees.ts.
const XMAS_FIR = 0u;
const XMAS_LIGHTS = 1u;
const XMAS_BAUBLES = 2u;
const XMAS_GARLANDS = 3u;
const XMAS_TOPPER = 4u;
const XMAS_GIFTS = 5u;

/** One of the eight rows that a part fills in look(). */
fn xmasOwn(part: u32, row: u32) -> vec4f {
  return xmas.parts[part * 8u + row];
}

/** How far the wind moves a place on a tree. It goes by the place alone, so
 * needles, lamps and everything that hangs at one spot move as one. */
fn xmasSway(p: vec3f, id: u32) -> vec3f {
  let tree = xmas.trees[id];
  let t = xmas.more.w;
  let up = max(0., p.y) / tree.place.w;
  let out = length(p.xz);
  let phase = 6.283 * tree.form.z + .31 * tree.place.x + .23 * tree.place.z;
  // The top leans slowly, and each bough bobs in its own time.
  let gust = .6 + .4 * sin(.37 * t + phase);
  let lean =
    vec2f(sin(1.13 * t + phase) + .45 * sin(1.97 * t + 1.7 * phase), .7 * sin(.93 * t + 2.1 * phase))
      * gust
      * up
      * up
      * .012
      * tree.place.w;
  let around = atan2(p.z, p.x + 1e-5);
  let bob = sin(2.1 * t + 3. * around + 5.2 * up + phase) * .6 + .4 * sin(3.3 * t - 2. * around + 9. * up);
  let soft = out * out / (out + .35 * tree.form.x + .01);
  return xmas.more.y * vec3f(lean.x, gust * bob * soft * .045, lean.y);
}

/** The same place once snow has bent the boughs down. What stands under them stays. */
fn xmasLaden(p: vec3f, id: u32) -> vec3f {
  let tree = xmas.trees[id];
  let heavy = xmas.more.x * xmas.more.x * smoothstep(.6, 1.3, p.y / tree.form.w);
  return p - vec3f(0., .07 * heavy * dot(p.xz, p.xz) / tree.form.x, 0.);
}

/** A place on a tree as it stands in the scene, before the scene bends. */
fn xmasWorld(p: vec3f, id: u32) -> vec3f {
  return xmas.trees[id].place.xyz + xmasLaden(p, id) + xmasSway(p, id);
}

/** The same as the camera sees it. Give this to clip() and to the fragment stage. */
fn xmasPlace(p: vec3f, id: u32) -> vec3f {
  return warp(xmasWorld(p, id));
}

/** Clip space of the sun. The map holds still trees, so nothing sways in it. */
fn xmasSunPlace(p: vec3f, id: u32) -> vec4f {
  let q = g.light * vec4f(warp(xmas.trees[id].place.xyz + xmasLaden(p, id)), 1.);
  return vec4f(q.xy, max(q.z, 0.), q.w);
}

/** Meters that one pixel covers here. Nothing drawn may be finer than about this. */
fn xmasPixelSize(p: vec3f) -> f32 {
  return 2. * clip(p).w / (length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)) * g.screen.y) * g.sampling.x;
}

/** Two directions across a tangent. */
fn xmasFrame(along: vec3f) -> mat3x3f {
  let side = normalize(cross(along, select(vec3f(0., 1., 0.), vec3f(1., 0., 0.), abs(along.y) > .95)));
  return mat3x3f(side, along, cross(side, along));
}
