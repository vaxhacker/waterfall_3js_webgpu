// Twigs and leaves are often thinner than a pixel. Blend them by the share of
// each pixel they cover, over the finished pool and falls. The middle of each
// goes first and writes depth, the soft pixels around it follow without.
fn bambooGap(v: Varyings) -> bool {
  return false;
}

@vertex
fn bambooEdgesVS(v: Geometry, @builtin(vertex_index) vid: u32) -> Varyings {
  var speed = 0.;
  let p = bambooStand(v, &speed);
  if ((u32(v.kind.y) & 3u) == 1u) {
    return bambooOutline(v, p, vid % 6u, speed);
  }
  return bambooVertex(v, warp(p), vec3f(0.), speed);
}

// A culm has eight flat sides of six corners each. The first two become strips
// along its left and right outline, which fade out over a pixel and a half.
// The other sides shrink to nothing.
fn bambooOutline(v: Geometry, at: vec3f, corner: u32, speed: f32) -> Varyings {
  let r = bambooRadius(v, plantProgress(v.n, fract(v.kind.x) * 731.));
  // The phone mesh has no soft outline. Its culms shrink to a point here.
  if (r == 0.) {
    return bambooCulm(v, v.n, vec3f(1., 0., 0.), vec3f(0.), speed);
  }
  let outer = corner == 2u || corner > 3u;
  let turn = f32((u32(v.kind.y) >> 2u) & 15u);
  let side = turn - select(0., 1., outer);
  let heart = at - r * vec3f(cos(turn * PI / 4.), 0., sin(turn * PI / 4.));
  let middle = warp(heart);
  if (side < 0. || side > 1.) {
    return bambooCulm(v, middle, vec3f(1., 0., 0.), vec3f(0.), speed);
  }
  let eye = scenePoint(g.eye.xyz) - middle;
  let across = normalize(vec3f(-eye.z, 0., eye.x)) * (1. - 2. * side);
  let edge = round(atan2(across.z, across.x) * 4. / PI) * PI / 4.;
  let out = vec3f(cos(edge), 0., sin(edge));
  let pixel = bambooPixel(middle);
  let inset = min(.75 * pixel, .5 * r);
  // Reach under the body of the culm, so that no gap opens between the two.
  let lap = min(1.5 * pixel, .9 * (r - inset));
  let p =
    warp(heart + out * r) - out * (inset + select(lap, 0., outer)) + across * select(0., 1.5 * pixel, outer);
  // Shade the strip as the middle of the round wood that it covers.
  let turned = 1. - .75 * pixel / max(r, pixel);
  let normal = turned * out + sqrt(1. - turned * turned) * normalize(vec3f(eye.x, 0., eye.z));
  var result = bambooCulm(v, p, normal, vec3f(select(1. + lap / (1.5 * pixel), 0., outer)), speed);
  // The two strips come from the first two faces, but should show the
  // fibers at the visible silhouette, whichever way the camera turns.
  result.local.y = edge / (2. * PI);
  return result;
}

// How much of the pixel the plant covers, and whether it hides what is behind.
// Where the lens blurs the distance, a thin twig hides an unbroken line of
// pixels, however little it covers of each, or the blur would swallow it.
// Elsewhere that would only hold back whole rays of the sun.
fn bambooEdge(v: Varyings) -> vec2f {
  // The pool has already drawn what lies beyond its surface.
  if ((v.world.y < poolStage()) != (g.eye.y < poolStage())) {
    return vec2f(0.);
  }
  if (v.kind.x < 11.005) {
    let cover = min(.98, smoothstep(0., 1., v.tri.x));
    return vec2f(cover, step(.5, cover));
  }
  let at = bambooSection(v);
  if (bambooWhole(v, at)) {
    return vec2f(0.);
  }
  let ink = bambooInk();
  let solid =
    (v.kind.x - 11.01) * 64. > ink
      && at.x <= max(at.y, .5)
      && at.y > max(select(.5, .12, g.lens.y > 0.), min(ink, 1.));
  return vec2f(bambooCover(at), select(0., 1., solid));
}

fn bambooBlend(v: Varyings, cover: f32) -> ZonePixel {
  const kind = 11;
  var pixel = bankLook(v, kind);
  pixel.color.a = cover;
  pixel.dry.a = cover;
  pixel.wet.a = cover;
  pixel.matte.a = cover;
  return pixel;
}

@fragment
fn bambooRimFS(v: Varyings) -> ZonePixel {
  let edge = bambooEdge(v);
  if (edge.y == 0.) {
    discard;
  }
  return bambooBlend(v, edge.x);
}

@fragment
fn bambooWispFS(v: Varyings) -> ZonePixel {
  let edge = bambooEdge(v);
  if (edge.y > 0. || edge.x < .02) {
    discard;
  }
  return bambooBlend(v, edge.x);
}
