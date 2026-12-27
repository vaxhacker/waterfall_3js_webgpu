// A weighted Voronoi film interpolates between round, submerged pockets
// and drained polygonal cells. The distance to the second wall keeps a
// bright liquid border even when the two dry cells meet. Return clear
// area, reflecting rim and a filtered specular highlight.
fn cellFilms(q: vec2f, pixel: f32, dry: f32, sun: vec2f, halfway: vec3f, strain: f32) -> vec3f {
  let id = floor(q);
  let center = q - id - .5;
  var nearest = 7.;
  var second = 8.;
  var inward = vec2f(0.);
  var spot = .5;
  for (var j = -1; j <= 1; j++) {
    for (var i = -1; i <= 1; i++) {
      let k = vec2i(i, j);
      let jitter = textureLoad(grain, (vec2i(id) + k) & vec2i(511), 0).rgb;
      let rel = center - vec2f(k) - .97 * (jitter.xy - .5);
      let r2 = dot(rel, rel) - .34 * g.bubbleCell.y * (jitter.z - .5);
      if (r2 < nearest) {
        second = nearest;
        nearest = r2;
        inward = rel;
        spot = jitter.z;
      } else {
        second = min(second, r2);
      }
    }
  }
  // In wet foam each bubble is still nearly circular. As water drains
  // away the films flatten against their neighbors into a mosaic.
  let variance = mix(.64, spot, g.bubbleCell.y);
  let radius = (.089 + .389 * variance * variance) * mix(1., g.bubbleCell.z, dry);
  let radial = length(inward);
  // The soft minimum rounds the triple junction of neighbouring wet
  // films. A dry cell, or a cell torn by shear, approaches a straight wall.
  let gap = .64 * (second - nearest);
  let free = radius - radial;
  let blend = mix(.19, .018, strain) * (1. - .92 * dry);
  let rounding = max(blend - abs(free - gap), 0.);
  let film = min(free, gap) - .25 * rounding * rounding / blend;
  let aa = .012 + .48 * pixel;
  let rim = mix(.087, .028, dry) * g.bubbleDetail.z * (1.21 - .53 * strain);
  let clear = smoothstep(rim - aa, rim + aa, film);
  let local = inward / max(.04, radial);
  // A bubble facing away from the light has a dark meniscus opposite
  // its bright rim. Filter that pair together below the pixel footprint.
  let side = dot(local, sun);
  let shadow = (1. - smoothstep(.005, .057 + aa, abs(film - 1.48 * rim))) * sat(.45 - .73 * side);
  let ring = (1. - smoothstep(.004, .035 + aa, abs(film - .5 * rim))) * (.53 + .47 * side);
  let wall = ring * (1. - .46 * pixel) - .61 * shadow;
  let dome = inward / max(.001, radius);
  let cap = normalize(vec3f(dome * (1. - .74 * strain), sqrt(max(.03, 1. - dot(dome, dome)))));
  let spread = .008 + pixel * .13;
  let gleam =
    exp((dot(cap, halfway) - 1.) / spread)
      * (.008 / spread)
      * sat(1. - dry * .82)
      * smoothstep(-aa, aa + .06, film);
  return vec3f(clear, wall, gleam);
}

fn raftCoords(p: vec2f, stretch: f32) -> vec2f {
  let tangent = g.impactAxis.xy;
  return vec2f(dot(p, tangent), dot(p, vec2f(-tangent.y, tangent.x)) / stretch);
}

// Follow the longer axis of each moving pattern. A uniform current only
// translates the pattern, so its normal shutter filter is enough.
fn foamOffset(dx: vec4f, dy: vec4f, offset: f32, pixel: f32) -> vec2f {
  let a = dx.xy - offset * dx.zw;
  let b = dy.xy - offset * dy.zw;
  let along = select(a, b, dot(b, b) > dot(a, a));
  let width = length(along);
  let shift = smoothstep(1.01, 1.28, width / max(pixel, .000001));
  return along * (.25 * shift * min(1., 2. * pixel / max(width, .000001)));
}

// Spread the samples symmetrically when one pixel covers a stretched
// patch. Retain the original fade so that a shear cannot erase the raft.
fn filterFilms(
  uv: vec2f,
  delta: vec2f,
  span: f32,
  age: f32,
  light: vec2f,
  halfway: vec3f,
  strain: f32,
) -> vec3f {
  let f = cellFilms(uv - delta, span, age, light, halfway, strain);
  if (all(delta == vec2f(0.))) {
    return f;
  }
  return .5 * (f + cellFilms(uv + delta, span, age, light, halfway, strain));
}

struct RaftDetail {
  cover: f32,
  scattering: f32,
  holes: f32,
  rim: f32,
  gleam: f32,
}

fn foamDetail(
  p: vec3f,
  eye: vec3f,
  n: vec3f,
  micro: vec2f,
  velocity: vec2f,
  pixel: f32,
  dx: vec4f,
  dy: vec4f,
  dry: f32,
  sun: f32,
  density: f32,
  jet: f32,
  breaking: f32,
) -> RaftDetail {
  // Two bounded phases follow the velocity field, including vortex draw
  // and no-through banks. Each resets only while completely transparent.
  let phase = fract(g.eye.w * 1.1);
  let other = fract(phase + .5);
  let crossfade = smoothstep(0., 1., abs(2. * phase - 1.));
  let offsets = (vec2f(phase, other) - .5) / 1.1;
  let q0 = p.xz - velocity * offsets.x;
  let q1 = p.xz - velocity * offsets.y;
  // Local slip and gravity press against the Young–Laplace pressure.
  // A whole raft moving at a uniform speed translates without tearing.
  let slip = .48 * length(micro) * g.bubbleRaft.z + .26 * breaking + .14 * jet;
  let strain = bubbleStrain(g.bubbleCell.x * (.248 + .15 * dry), slip);
  let shear = micro * g.bubbleRaft.z * (.44 + 1.52 * strain);
  let scale = 1. / g.bubbleRaft.y;
  let a = textureSampleLevel(grain, linear, (q0 * scale + shear * 1.21) / 512., 0.).rg;
  let b = textureSampleLevel(grain, linear, (q1 * scale + shear * 1.21) / 512., 0.).rg;
  let clusters = mix(a, b, crossfade);
  let breakUp = 1. - smoothstep(.032, .54, pixel * scale);
  let patches = mix(.5, smoothstep(.14, .86, .63 * clusters.x + .37 * clusters.y), breakUp);
  let lace =
    sat((.94 - patches) * (.28 + .89 * dry) * g.bubbleRaft.x * (1. - .66 * jet) * (.79 + .68 * strain));
  let holes = smoothstep(.05, .66, lace);
  let cloud = smoothstep(.0, .96, density + .39 * jet);
  let wet = 1. - dry;
  let shade = g.bubbleLight.w * (.22 + .28 * dry) * sat(1. - patches + .17 * breaking);
  let scatter = max(.19, .94 + .58 * (patches - .5) + .105 * wet - shade);
  var detail = vec3f(0.);
  // Fade unresolved cells early, also taking the distance traveled
  // over a 1/180 s shutter into account. The raft remains at every LOD.
  let diameter = g.bubbleCell.x;
  let stretch = mix(1., g.bubbleCell.w, .45 + .55 * sat(1.85 * strain));
  let span = max(pixel, length(velocity) / 180.) / (diameter * min(1., stretch));
  let resolved = 1. - smoothstep(.15, .73, span);
  if (resolved > 0. && cloud > .001) {
    let projected = raftCoords(g.sun.xz, stretch);
    let light = projected / max(1., length(projected));
    let halfDir = normalize(eye + g.sun.xyz + vec3f(0., .0001, 0.));
    let localHalf = normalize(vec3f(raftCoords(halfDir.xz - n.xz * .65, stretch), max(.01, halfDir.y)));
    // Let neighboring clusters compress one side of a film. Both phases
    // deform in their own moving frame, independent of camera motion.
    let bend = min(1.34, .42 * g.bubbleRaft.y / diameter) * g.bubbleRaft.z;
    let twist = shear * .62;
    let u0 = raftCoords(q0, stretch) / diameter + twist + bend * a;
    let u1 = raftCoords(q1, stretch) / diameter + twist + bend * b;
    let sort = g.bubbleDetail.x;
    let grade = smoothstep(vec2f(.27), vec2f(.74), vec2f(dot(a, vec2f(.77, .23)), dot(b, vec2f(.77, .23))));
    let age = clamp(vec2f(dry) + sort * (grade - .5) * .89, vec2f(0.), vec2f(1.));
    let d0 = raftCoords(foamOffset(dx, dy, offsets.x, pixel), stretch) / diameter;
    let d1 = raftCoords(foamOffset(dx, dy, offsets.y, pixel), stretch) / diameter;
    let f0 = filterFilms(u0, d0, span, age.x, light, localHalf, strain);
    let f1 = filterFilms(u1, d1, span, age.y, light, localHalf, strain);
    let share = clamp(1. + (grade - .67) * sort, vec2f(.07), vec2f(1.07));
    detail = mix(f0 * share.x, f1 * share.y, crossfade) * resolved;
    // Smaller, nearly circular pockets fill only the spaces between
    // resolved walls. Fade out the entire lookup before it can shimmer.
    let pinSpan = span * 3.41;
    if (g.bubbleDetail.y > 0. && pinSpan < .58) {
      let fine = mix(foamPockets(u0 * 3.41, pinSpan), foamPockets(u1 * 3.41, pinSpan), crossfade);
      let amount = g.bubbleDetail.y * (1. - smoothstep(.16, .58, pinSpan)) * sat(1. - detail.x);
      detail += vec3f(.51 * fine.x, .39 * fine.y, .13 * fine.y) * amount;
    }
  }
  let window = detail.x * (.36 + .48 * dry) * (1. - .26 * cloud);
  let thin = 1. - sat(.96 * holes + .85 * window);
  let rim = max(0., detail.y) * g.bubbleLight.x * (.33 + .26 * dry);
  let shadeFilm = max(0., -detail.y) * g.bubbleLight.w;
  return RaftDetail(thin, max(.14, scatter - .45 * shadeFilm), holes, rim, detail.z * g.bubbleLight.y * sun);
}
