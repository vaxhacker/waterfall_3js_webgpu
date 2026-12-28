// The trees and the undergrowth of the Basalt gorge. src/gpu/gorge-trees.ts
// builds them of single triangles, and this cuts each of them into the twigs of
// a fir, the leaflets of a fern, or leaves. Only land with the gorge is
// compiled with it, see inGorge().

// What a triangle is cut into, its tone from 0 to 7, and one of 16 patterns.
fn gorgeCut(shade: f32) -> vec3i {
  let m = i32(round(fract(shade * 32.) * 1024.));
  return vec3i(m & 7, (m >> 3u) & 7, (m >> 6u) & 15);
}

// How far a point lies inside one lobe of a leaf. The lobe leans aside by `turn`.
fn gorgeLobe(d: vec2f, turn: f32, long: f32) -> f32 {
  let up = d.x * sin(turn) + d.y * cos(turn);
  return
    min(.07 * long + .25 * up, (.44 + .15 * cos(17. * up)) * (long - up)) - abs(
      d.x * cos(turn) - d.y * sin(turn),
    );
}

// The same for a leaf of size 1 whose tip points along +y. That of a maple has
// one long lobe and two pairs of shorter ones, that of a shrub is a plain oval.
fn gorgeLeaf(d: vec2f, lobed: bool) -> f32 {
  let q = vec2f(abs(d.x), d.y + .25);
  if (lobed) {
    return max(gorgeLobe(q, 0., 1.27), max(gorgeLobe(q, .8, 1.05), gorgeLobe(q, 1.62, .72)));
  }
  return .42 - length(d * vec2f(1., .45));
}

// x is above 0 where the triangle holds something green, y the own tone of that
// piece from 0 to 1. `pixel` is the size of a pixel against the length of the
// spray. What is finer than a pixel closes up, or it would flicker.
fn gorgeSpray(tri: vec3f, cut: vec3i, pixel: f32) -> vec2f {
  let own = f32(cut.z);
  let x = tri.y - tri.x;
  let y = tri.z;
  let kind = cut.x;
  if (kind == 0 || kind == 2) {
    // Twigs or leaflets on both sides of a rib. They slant toward its end.
    let fern = kind == 2;
    let u = abs(x);
    let many = select(6., 14., fern);
    let row = (y - select(.42, .1, fern) * u) * many + select(0., .5, x < 0.) + .37 * own;
    let wide =
      (1. - y) * select(1., .95 * smoothstep(-.12, .3, y), fern) * (1. - .4 * hash(floor(row) + 7.3 * own));
    let gap = 2. * abs(fract(row) - .5);
    let far = smoothstep(.2, .8, pixel * many);
    let twig = min(mix(select(.8, .86, fern) - .5 * u / max(.02, wide), 1.02, far) - gap, 4. * (wide - u));
    return vec2f(max(twig, .05 - u), 1. - gap);
  }
  if (kind == 4 || kind == 6) {
    // Blades or bare twigs that spread from the third corner.
    let bare = kind == 6;
    let fan = x / max(.02, 1. - y) * select(3.5, 1.5, bare) + .37 * own + .25 * sin(7. * y + own);
    let thin = 2. * abs(fract(fan) - .5);
    let tip = .75 * hash(floor(fan) + 3.1 * own);
    let wide =
      min(
        select(.75, .05 + .1 * y, bare) + min(.5, pixel * select(3.5, 1.5, bare) / (1.05 - y)),
        2. * (y - tip),
      );
    return vec2f(wide - thin, hash(floor(fan) + own));
  }
  if (kind == 5) {
    // One half of a large leaf, with its middle along the first and third corner.
    let q = tri.x * vec2f(0., -.95) + tri.y * vec2f(1.35, 0.) + tri.z * vec2f(0., 1.1);
    let vein = min(q.x, abs(q.x * .65 - (q.y + .25) * .76));
    return
      vec2f(max(gorgeLeaf(q, true), select(-1., .03 - q.x, q.y < 0.)), .5 + .5 * smoothstep(0., .05, vein));
  }
  let q = vec2f(x, 1.73 * y);
  let close = .2 * smoothstep(.12, .4, pixel);
  if (kind == 3) {
    // Many small leaves, whole ones up to the edge.
    let cell = floor(4.5 * q + own);
    let id = gorgeDice(vec3f(cell, own));
    let at = cell + .36 + .28 * id.xy;
    let c = (at - own) / 4.5;
    let turn = cos(6.28 * id.z + vec2f(0., 1.57));
    let leaf =
      gorgeLeaf(mat2x2f(turn, vec2f(-turn.y, turn.x)) * (4.5 * q + own - at) * 1.45, false) + 3. * close;
    return vec2f(select(leaf, -1., min(c.y, 1.73 - 1.73 * abs(c.x) - c.y) < .13), fract(5. * id.x));
  }
  // Six leaves that lie over each other, each turned its own way.
  for (var i = 0.; i < 6.; i += 1.) {
    let at =
      select(
        select(vec2f(0., 1.25), vec2f(.58 * i - 2.03, .83), i < 5.),
        vec2f(.56 * i - .56, .36),
        i < 3.,
      ) + .09 * vec2f(sin(own + 2. * i), cos(1.7 * own + i));
    let turn = cos(6.28 * hash(own * 3.7 + i) + vec2f(0., 1.57));
    let leaf = gorgeLeaf(mat2x2f(turn, vec2f(-turn.y, turn.x)) * (q - at) * 2.5, true) + close;
    if (leaf > 0.) {
      return vec2f(leaf, hash(own + 5.3 * i));
    }
  }
  return vec2f(-1., 0.);
}

// Broad leaves fall in the frost, and the last ones late in autumn. Some of
// them leave a bare twig behind.
fn gorgeSeason(cut: vec3i) -> vec3i {
  if (cut.x != 1 && cut.x != 3 && cut.x != 5) {
    return cut;
  }
  let lost = max(1.05 * smoothstep(.12, .6, g.ice.z), .4 * smoothstep(.75, 1., g.grove.z));
  return vec3i(select(cut.x, select(7, 6, cut.z % 3 == 0), hash(f32(cut.z) * 1.9 + 3.) < lost), cut.yz);
}

fn gorgeGap(kind: i32, shade: f32, tri: vec3f, across: vec2f) -> bool {
  if (kind != 1) {
    return false;
  }
  let leaf = gorgeCut(shade);
  // Use the spray's fixed pattern, so thinning has the same silhouette in
  // motion, shadow and reflection. Trees and ferns retain their canopy.
  if (leaf.x == 3 || leaf.x == 4) {
    let amount = select(g.forest.x, g.forest.y, leaf.x == 4);
    if ((f32(leaf.z) + .5) / 16. > amount) {
      return true;
    }
  }
  let cut = gorgeSeason(leaf);
  return cut.x == 7 || gorgeSpray(tri, cut, length(across) * g.sampling.x).x < 0.;
}

fn gorgePlant(p: vec3f, kind: i32, shade: f32, tri: vec3f, n: vec3f, fine: f32, broad: f32) -> vec3f {
  let cut = gorgeSeason(gorgeCut(shade));
  let tone = f32(cut.y) / 7.;
  let green = vec3f(.075, .095, .014) * (.5 + fine);
  var color = vec3f(.06, .047, .037) * (.6 + .8 * fine);
  if (kind == 2) {
    // Moss covers the upper side of a maple's limbs, and most of its stem.
    if (cut.x == 1) {
      color =
        mix(vec3f(.1, .088, .07) * (.5 + fine), green, smoothstep(.35, .65, .45 * n.y + .5 * broad + .25));
    }
  } else if (cut.x != 6) {
    let piece = gorgeSpray(tri, cut, 0.).y;
    let own = fract(tone * 3.7 + piece * .61 + f32(cut.z) * .21);
    color =
      mix(vec3f(.035, .07, .013), vec3f(.092, .138, .021), .5 * (tone + own)) * select(
        1.,
        .4 + .6 * piece,
        cut.x == 2 || cut.x == 5,
      );
    if (cut.x == 0) {
      color =
        mix(vec3f(.017, .036, .019), vec3f(.036, .062, .022), tone) * (.62 + .6 * piece) * (.7 + .75 * tri.z);
    }
    if (cut.x == 4) {
      color =
        mix(vec3f(.05, .075, .013), vec3f(.2, .14, .065), smoothstep(.35, .8, tone + .2 * own)) * (.5
          + .6 * tri.z
          + .2 * piece);
    }
    if (cut.x == 1 || cut.x == 3 || cut.x == 5) {
      // They turn one by one. Young shoots by the water are the first, and
      // the shrubs on the rock the last. Many of those go straight to rust.
      let low = f32(cut.x == 3);
      let late = .19 + .62 * own + .4 * tone * select(1., .1, cut.x == 5) + .4 * low - .1 * f32(cut.x == 5);
      let gold =
        mix(
          vec3f(.36, .20, .029),
          vec3f(.285, .082, .02),
          smoothstep(.45, .95, piece * own + .5 * tone + .3 * low),
        ) * (1. - .35 * low);
      color =
        mix(
          color,
          gold * (.65 + .5 * fine),
          smoothstep(late - .12, late + .12, g.grove.z * 1.35),
        ) * (.6 + .8 * broad);
    }
  }
  // Keep shadows cool under the canopy. Fern pinnae and maple veins catch
  // the light on the same moving spray that carries the leaf edge.
  if (kind == 1) {
    let rib = abs(tri.y - tri.x);
    if (cut.x == 2) {
      color *= .73 + .36 * tri.z + .4 * exp(-110. * rib);
    }
    if (cut.x == 5) {
      let angle = atan2(tri.y * 1.35, tri.z * 1.1 - tri.x * .95 + .25);
      let vein = abs(sin(4. * angle));
      color *= .79 + .32 * smoothstep(.01, .14, vein) + .19 * fine;
    }
    color = mix(color, vec3f(.038, .048, .037), .11);
  }
  // Snow lies on what faces up, in lumps.
  let snow =
    unmelted(p)
      * g.ice.z
      * smoothstep(.5, .8, .55 * n.y + .5 * broad)
      * select(.85, .35, cut.x == 2 || cut.x == 4);
  return mix(color, vec3f(.8, .84, .87), snow);
}
