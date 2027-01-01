// How everything on a Christmas tree meets the light, so that it stays one tree.
struct XmasMatter {
  paint: vec3f, // colour in linear light
  n: vec3f, // normal of the fine relief
  rough: f32, // 0 mirror, 1 chalk
  metal: f32, // 1 when reflections take the colour of the paint
  coat: f32, // strength of its reflections, 1 for glass and foil, 0 for felt
  open: f32, // sky and lamps that reach it, 0 deep inside the tree, 1 outside
  thin: f32, // light that comes through from behind
  glow: vec3f, // light of its own
}

fn xmasPlain(paint: vec3f, n: vec3f) -> XmasMatter {
  return XmasMatter(paint, n, .7, 0., .25, 1., 0., vec3f(0.));
}

fn xmasView(p: vec3f) -> vec3f {
  return normalize(scenePoint(g.eye.xyz) - p);
}

const XMAS_SNOW = vec3f(.86, .91, .96);

/** Drop what lies under the water in the pool's mirror. */
fn xmasSunk(p: vec3f) -> bool {
  return g.detail.z > 0. && p.y < poolStage();
}

/** Light on a piece of the tree in the scene's sun, sky, lamps and fire, and in
 * the tree's own lights (xmasLampLight in lights.wgsl). */
fn xmasLit(m: XmasMatter, p: vec3f, local: vec3f, id: u32, view: vec3f) -> vec3f {
  let n = normalize(m.n + view * max(0., .03 - dot(m.n, view)));
  let day = lightColor() * shadow(p + n * .03);
  let nl = dot(n, g.sun.xyz);
  let nv = sat(dot(n, view));
  let dull = m.paint * (1. - m.metal);
  let f0 = mix(vec3f(.04), m.paint, m.metal);
  let fresnel = f0 + (max(vec3f(1. - m.rough), f0) - f0) * pow(1. - nv, 5.);
  var lit =
    dull * (skyTint() * (.26 + .17 * n.y) * m.open * (.3 + .7 * g.ambient.x)
      + day * .36 * sat(nl)
      + lightColor() * .03 * m.open);
  lit += m.paint * m.thin * day * .3 * sat(-nl) * (.3 + .7 * pow(sat(dot(-view, g.sun.xyz)), 3.));
  lit +=
    day
      * min(ggx(n, view, max(.06, m.rough), .04), 8.)
      * m.coat
      * mix(vec3f(1.), m.paint / max(.04, max(m.paint.r, max(m.paint.g, m.paint.b))), m.metal);
  if (m.coat > 0.) {
    lit += environment(reflect(-view, n), m.rough) * fresnel * m.coat * m.open;
  }
  lit +=
    (rig(p, n, view, m.paint, m.rough)
      + hearthLight(p, n, view, m.paint, m.rough)
      + strike(p, n, view, m.paint)) * m.open;
  lit += xmasLampLight(m, local, id, n, view);
  return lit;
}

/** Through haze and grading, as the eye gets it. Alpha 34 marks a plant, 41 a thing. */
fn xmasAired(color: vec3f, glow: vec3f, p: vec3f, mark: f32, at: vec4f) -> ZonePixel {
  let plant = mark < 36.;
  let lit = select(color, gradeTarget(color, g.plantGrade), plant) + glow;
  return
    gradeSample(
      vec4f(atmospheric(p, lit), select(119., 120., plant)),
      select(Z_PROPS, Z_PLANTS, plant),
      p.y,
      gradeRain(p.y),
      0.,
      at.xy,
    );
}

/** The usual end of a fragment stage. `p` is in the scene, `local` in tree space. */
fn xmasPixel(m: XmasMatter, p: vec3f, local: vec3f, id: u32, mark: f32, at: vec4f) -> ZonePixel {
  return xmasAired(xmasLit(m, p, local, id, xmasView(p)), m.glow, p, mark, at);
}
