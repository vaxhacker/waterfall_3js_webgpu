// How every part of a redwood meets the light, so that it stays one tree.
struct RedMatter {
  paint: vec3f, // colour in linear light
  n: vec3f, // normal of the fine relief
  rough: f32,
  gloss: f32, // 0 dry fibre, 1 wet
  open: f32, // sky that reaches it, 0 to 1
  sun: f32, // sun that its own relief lets by, 0 to 1
  thin: f32, // light that comes through from behind, 0 for wood
}

// Sun that the other trunks let by, out to the last of them.
fn redFarShade(p: vec3f) -> f32 {
  if (g.detail.w == 0.) {
    return 1.;
  }
  let q = sunPlane(p - RED_MIDDLE);
  let uv = q.xy / RED_REACH * vec2f(.5, -.5) + .5;
  let edge = min(uv, 1. - uv);
  if (min(edge.x, edge.y) <= 0.) {
    return 1.;
  }
  let z = .5 - .5 * q.z / RED_DEEP - .0006;
  let r = 1.1 / f32(textureDimensions(redFar).x);
  let lit =
    .25 * (textureSampleCompareLevel(redFar, shadowFilter, uv + vec2f(-r, -.4 * r), z)
      + textureSampleCompareLevel(redFar, shadowFilter, uv + vec2f(.4 * r, -r), z)
      + textureSampleCompareLevel(redFar, shadowFilter, uv + vec2f(r, .4 * r), z)
      + textureSampleCompareLevel(redFar, shadowFilter, uv + vec2f(-.4 * r, r), z));
  return mix(1., lit, (1. - g.ambient.y) * smoothstep(0., .05, min(edge.x, edge.y)));
}

// How wet a face stays, 0 to 1: toward the falls, on top, and near the ground.
fn redDamp(p: vec3f, n: vec3f, up: f32, reach: f32) -> f32 {
  let toward = normalize(vec3f(red.place.x, 0., red.place.y) - vec3f(p.x, 0., p.z) + vec3f(1e-4));
  return saturate(.30 + .36 * dot(n, toward) + .6 * max(0., n.y) + .5 * exp(-max(0., up) / max(.1, reach)));
}

// Moss on wood is drier than on wet stone, so it is lighter and more yellow.
const RED_MOSS = vec3f(1.95, 1.55, 1.05);

// Little light reaches the gaps between its pads. mossSkin leaves that to us.
fn redMossColor(skin: Skin, scale: f32) -> vec3f {
  return skin.color * RED_MOSS * mix(.40, 1.08, smoothstep(.014, .032, skin.height / scale));
}

const RED_SNOW = vec3f(.76, .85, .92);

// Snow that lies on a face, from the scene's Frost.
fn redSnow(n: vec3f, hold: f32) -> f32 {
  return red.place.z * smoothstep(.40, .72, n.y + .35 * (hold - .5) + .25 * red.place.z);
}

// Metres above the floor of the wood.
fn redAbove(p: vec3f) -> f32 {
  return p.y - poolStage() + red.more.z;
}

// Water that the pool leaves on whatever stands in it.
fn redShore(p: vec3f, rag: f32) -> f32 {
  return 1. - smoothstep(.03, .30, redAbove(p) + .12 * (rag - .5));
}

// Large photos are drawn in several passes, and there a pixel covers more than one
// of the picture. Steps and copies of an image are for a pixel of the picture. Not
// for the sun's map, which is the same in every pass.
fn redDx(v: vec3f) -> vec3f {
  return dpdx(v) * g.sampling.x;
}

fn redDy(v: vec3f) -> vec3f {
  return dpdy(v) * g.sampling.x;
}

fn redDx2(v: vec2f) -> vec2f {
  return dpdx(v) * g.sampling.x;
}

fn redDy2(v: vec2f) -> vec2f {
  return dpdy(v) * g.sampling.x;
}

fn redPass() -> f32 {
  return log2(g.sampling.x);
}

fn redView(p: vec3f) -> vec3f {
  return normalize(scenePoint(g.eye.xyz) - p);
}

// Sky that reaches a face under the crowns. They shut most of it out, so a
// trunk is dark but for the side toward the opening over the water.
fn redSky(p: vec3f, n: vec3f) -> vec3f {
  let shut = g.redwoods.x * (1. - .62 * smoothstep(8., 66., redAbove(p)));
  let way = vec3f(red.place.x - p.x, 0., red.place.y + 4. - p.z);
  let far = length(way);
  let side = .5 + .5 * dot(n, normalize(way + vec3f(0., 3. + .55 * far, 0.)));
  let mouth = .42 * side * side * (.35 + .65 * exp(-far / 26.));
  let cold =
    skyTint()
      * mix(vec3f(1.), vec3f(.90, .98, 1.10), shut)
      * mix(.42 + .20 * n.y, .060 + .036 * n.y + mouth, shut);
  // Light that has come down through leaves, and off the brown floor.
  let warm = vec3f(.150, .128, .085) * (.75 - .35 * n.y) * mix(1., .36, shut);
  // Near the ground the fog and the lit moss shine from all sides, under a log too.
  let low = shut * (1. - smoothstep(1.5, 11., redAbove(p)));
  let rest = low * (skyTint() * vec3f(.118, .140, .112) + vec3f(.064, .061, .028));
  // The eye opens at dusk and at night, so that the trunks do not sink into black.
  return
    (cold + warm + rest)
      * (.33 + .67 * g.ambient.x)
      * (1. + shut * select(select(0., .15, g.scene.y == 1.), .3, g.scene.y == 2.));
}

// A ridge seen edge-on must not turn its face away from the eye.
fn redFacing(m: RedMatter, view: vec3f) -> vec3f {
  return normalize(m.n + view * max(0., .04 - dot(m.n, view)));
}

// Light of the day on a piece of redwood: the sun, the sky and what both throw back.
fn redDay(m: RedMatter, p: vec3f, face: vec3f, n: vec3f, view: vec3f) -> vec3f {
  let day = lightColor() * shadow(p + face * .05) * redFarShade(p + face * .4) * m.sun;
  // What is half hidden from the sky is darker still where little of it shows.
  // Down on the floor light creeps in from the sides, and little is black.
  let low = g.redwoods.x * (1. - smoothstep(1.5, 11., redAbove(p)));
  let open = mix(m.open * mix(1., m.open, .45 * g.redwoods.x), .24 + .76 * m.open, low);
  let nl = dot(n, g.sun.xyz);
  var lit = m.paint * (redSky(p, n) * open + day * .38 * saturate((nl + .10) / 1.10));
  lit +=
    m.paint * m.thin * day * .42 * saturate(-nl) * (.35 + .65 * pow(saturate(dot(-view, g.sun.xyz)), 3.));
  lit += day * min(ggx(n, view, m.rough, .034), 2.) * m.gloss * m.open;
  // Sun on the ground and on the other trunks warms the shaded side.
  lit += m.paint * lightColor() * mix(.030, .016, g.redwoods.x) * open * (.6 - .4 * nl);
  // So does the bright fog on the side of the sun, even where no shaft falls.
  let toward = saturate((nl + .30) / 1.30);
  return
    lit + m.paint
      * lightColor()
      * .062
      * g.redwoods.x
      * (.45 + .55 * saturate(28. * g.redwoods.y))
      * open
      * toward
      * toward;
}

// The lit wood or leaf as the eye gets it, through neon, haze and grading.
fn redAired(color: vec3f, p: vec3f, face: vec3f, view: vec3f, at: vec4f) -> ZonePixel {
  var lit = color;
  // Neon plants glow along their outlines, as palms and roots do.
  if (g.neonPalm.x > 0.) {
    lit =
      luminous(
        lit,
        phosphor(g.neonPalm.y),
        .62 * saturate(1.4 - 3.9 * abs(dot(face, view)) / g.neonPalm.w),
        g.neonPalm.x,
      );
  }
  // Forest fog is the air of the grove. Of the open scene's bright haze only
  // a part gets in under the crowns, as if the tree stood nearer.
  let photo = g.style.x == 3. || g.style.x == 4.;
  let aired = mix(g.eye.xyz, p, select(1., 1. - .72 * g.redwoods.x, photo));
  return
    gradeSample(
      vec4f(atmospheric(aired, gradeTarget(lit, g.plantGrade)), 121.),
      Z_PLANTS,
      p.y,
      gradeRain(p.y),
      0.,
      at.xy,
    );
}

fn redPixel(m: RedMatter, p: vec3f, face: vec3f, at: vec4f) -> ZonePixel {
  let view = redView(p);
  let n = redFacing(m, view);
  let lamps = (rig(p, n, view, m.paint, m.rough) + fireLight(p, n, view, m.paint, m.rough)) * m.open;
  return redAired(redDay(m, p, face, n, view) + lamps, p, face, view, at);
}

// Clip space of the sun. Whatever stands nearer than its lens still casts.
fn redSunPlace(p: vec3f) -> vec4f {
  let q = g.light * vec4f(p, 1.);
  return vec4f(q.xy, max(q.z, 0.), q.w);
}
