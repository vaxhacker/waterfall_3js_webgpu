// Stone of the pyramids and of the obelisk walls. Fractional material IDs:
// 0 single stones, .125 dressed courses, .25 the gilded points, .375 the
// carved shafts, .4375 the open courses of a pyramid.
struct CutStone {
  color: vec3f,
  normal: vec3f,
  rough: f32,
  gold: f32,
  sun: f32,
}

const COURSE = .085;

// The finish of an open course is 1 + its loss + twice its place on the pyramid:
// 128 a step, 64 on a wide tread, 2 a column, and 1 at the top of each face.
fn courseLoss(finish: f32) -> f32 {
  return g.masonry.y * ((finish - 1.) % 2.);
}

fn coursePlace(finish: f32) -> f32 {
  return floor(.5 * (finish - 1.));
}

// Joint below course j. Heights vary, and thicker courses come in runs.
fn courseJoint(j: f32) -> f32 {
  return j + .42 * hash(j + 9.);
}

// Lay stains and grain flat on each side. The sides stand .54 radians off the
// axes, where the mapping of the other stone stretches into slanted streaks.
fn alongSide(face: vec3f) -> vec2f {
  let a = vec2f(.8577, -.5141);
  let b = vec2f(.5141, .8577);
  return select(b, a, abs(dot(face.xz, b)) > abs(dot(face.xz, a)));
}

fn pyramidSheet(p: vec3f, face: vec3f) -> vec2f {
  return select(vec2f(dot(p.xz, alongSide(face)), 1.6 * p.y), p.xz, abs(face.y) > .85);
}

// World distance covered by one pixel along an axis on a sloping face.
fn reachAlong(axis: vec3f, face: vec3f, view: vec3f, px: f32) -> f32 {
  return px * length(axis - face * dot(view, axis) / max(.12, dot(view, face)));
}

// The mesh of a pyramid is the plane through the edges of its courses. Follow
// the view past that plane to the bed or the riser behind it. At a distance
// the steps blend into the light they return together.
fn openCourses(p: vec3f, face: vec3f, view: vec3f, px: f32, fine: f32) -> CutStone {
  let wear = g.masonry.y;
  let sun = g.sun.xyz;
  let out = normalize(face.xz + vec2f(1e-5, 0.));
  let along = vec2f(out.y, -out.x);
  let lean = face.y / max(.12, length(face.xz));
  let u = p.y / COURSE + .8 * sin(3.7 * p.y);
  let rate = 1. / COURSE + 2.96 * cos(3.7 * p.y);
  var j = floor(u);
  j -= f32(u < courseJoint(j));
  let low = courseJoint(j);
  let rise = (courseJoint(j + 1.) - low) / rate;
  let start = (u - low) / rate;
  let run = lean * rise;
  let into = max(.08, dot(view.xz, out));
  let toRiser = (run - lean * start) / into;
  let toBed = select(1e4, start / max(view.y, 1e-4), view.y > 0.);
  let bed = toBed < toRiser;
  let t = min(toBed, toRiser);
  let depth = lean * start + into * t;
  let up = start - view.y * t;
  // Blocks of uneven length, laid on their own in every course.
  let row = j - f32(bed);
  let size = COURSE * (1.6 + 1.7 * hash(row + 41.));
  let place = dot(p.xz - view.xz * t, along) / size + 7. * hash(row + 5.);
  let block = hash(floor(place) * 1.7 + row * 31.1 + dot(out, vec2f(5., 11.)));
  let seam = size * (.5 - abs(fract(place) - .5));
  let wide = reachAlong(vec3f(along.x, 0., along.y), face, view, px);
  let tall = reachAlong(vec3f(0., 1., 0.), face, view, px);
  // Some patches are worn to a slope of rubble, where few courses still show.
  let whole =
    1. - .45 * smoothstep(
      .62 - .2 * wear,
      .85 - .2 * wear,
      noise(vec2f(dot(p.xz, along) * .8, p.y * 1.1) + 19. * out),
    );
  let blocks = whole * (1. - smoothstep(.2, .7, wide / size));
  let steps = whole * (1. - smoothstep(.25, .95, tall / rise));
  // Some joints are tight, others gape.
  let open = .024 * wear * hash(floor(place + .5) * 2.3 + row * 17.7);
  let gap = (1. - smoothstep(open, open + .004 + wide, seam)) * min(1., (open + .012) / wide);
  let riser = vec3f(out.x, 0., out.y);
  let worn = (.12 + .4 * wear) * (.4 + 1.2 * fine);
  let edge = select(smoothstep(1. - worn, 1., up / rise), 1. - smoothstep(0., worn, depth / run), bed);
  var n = mix(riser, vec3f(0., 1., 0.), select(.6 * edge, 1. - .4 * edge, bed));
  n +=
    (vec3f(along.x, 0., along.y) * (block - .5) + vec3f(0., fract(block * 7.) - .4, 0.))
      * (.1 + .5 * wear)
      * blocks;
  let hollow = select(smoothstep(0., .35, up / rise), smoothstep(0., .5, (run - depth) / rise), bed);
  // A riser throws its shadow back across the bed when the sun is behind it.
  let reach = max(0., -dot(sun.xz, out)) / max(.02, sun.y);
  let blur = .1 + tall / rise;
  let clear = select(1., smoothstep(-blur, blur, (run - reach * rise - depth) / rise), bed);
  // What a whole step returns when its bed and riser share one pixel.
  let slope = lean * max(0., view.y) / into;
  let share = slope / (1. + slope);
  let far = normalize(mix(riser, vec3f(0., 1., 0.), share));
  let mean = mix(sat(dot(riser, sun)), sat(sun.y) * sat(1. - reach / max(lean, .01)), share);
  let tone =
    .84
      + .24 * hash(row + 77.)
      + .16 * noise(vec2f(5., p.y * 2.3))
      + (block - .5) * (.22 + .3 * wear) * blocks;
  let lost = select(1., .62, block < .09 * wear && !bed);
  let shade = mix(.8, (.5 + .5 * hollow) * mix(1., .5, gap * blocks) * mix(1., lost, blocks), steps);
  return
    CutStone(
      vec3f(tone * shade),
      normalize(mix(far, n, steps)),
      .86,
      0.,
      mix(min(1.5, mean / max(.05, dot(far, sun))), clear, steps),
    );
}

// The cube look keeps its big steps: one row of large blocks to each, or more
// where the blocks are small. An edge thinner than a pixel fades to its share.
fn cubeStep(p: vec3f, face: vec3f, view: vec3f, place: f32, px: f32) -> CutStone {
  let tier = floor(place / 128. + .0001);
  let climb = place - 2. * floor(.5 * place + .005);
  let height = max(.1, p.y / max(.05, tier + climb - 1.));
  let size = .7 * g.masonry.x;
  let layers = max(1., round(height / size));
  let layer = min(floor(climb * layers), layers - 1.);
  let rise = height / layers;
  let up = climb * layers - layer;
  let row = tier + layer;
  let side = alongSide(face);
  let along = vec3f(side.x, 0., side.y);
  let at = dot(p, along) / size + .5 * row + .3 * hash(tier + .37 * layer);
  let span = vec2f(reachAlong(along, face, view, px), reachAlong(vec3f(0., 1., 0.), face, view, px));
  let clear = 1. - smoothstep(vec2f(.2), vec2f(.7), span / vec2f(size, rise));
  let block = mix(.5, hash(floor(at) + 31. * tier + 17. * layer), clear.x);
  let edge = vec2f(size * (.5 - abs(fract(at) - .5)), rise * (1. - up));
  let rim = (1. - smoothstep(vec2f(.02), vec2f(.04) + span, edge)) * min(vec2f(1.), vec2f(.14, .06) / span);
  let shade = mix(.9, mix(.74, 1., smoothstep(0., .35, up)), clear.y) * (1. + .4 * max(rim.x, rim.y));
  let n = normalize(face + vec3f(0., .9 * rim.y, 0.) + along * .5 * rim.x * sign(fract(at) - .5));
  return CutStone(vec3f((.8 + .34 * block) * shade), n, .86, 0., 1.);
}

// Distance to one sunk sign, in a cell from -1 to 1.
fn sunkSign(q: vec2f, id: i32) -> f32 {
  let a = abs(q);
  switch id {
    case 0: {
      return min(abs(length(q) - .56) - .12, length(q) - .17);
    } // the sun
    case 1: {
      return
        max(
          abs(q.y - .4 * abs(fract(q.x * 1.6) - .5) * 2. + .2 - .55 * round((q.y + .05) / .55)) - .1,
          a.x - .8,
        );
    } // water
    case 2: {
      return min(length(vec2f(q.x * 2.1 + .25 * q.y, q.y - .2)) - .6, max(a.x - .08, abs(q.y + .45) - .45));
    } // a reed
    case 3: {
      return
        min(
          abs(length(vec2f(q.x * 1.35, q.y - .45)) - .33) - .1,
          min(max(a.x - .1, abs(q.y + .4) - .5), max(a.x - .52, abs(q.y) - .1)),
        );
    } // life
    case 4: {
      return max(length(q - vec2f(0., .35)) - .85, q.y - .25);
    } // a basket
    case 5: {
      return max(length(q - vec2f(-.1, -.5)), length(q - vec2f(.1, .5))) - .98;
    } // a mouth
    case 6: {
      return
        min(
          length(vec2f(q.x * .9 + .5 * q.y, q.y * 1.5 - .1 * q.x)) - .52,
          min(length(q - vec2f(.34, .58)) - .24, max(abs(q.x - .05) - .07, abs(q.y + .62) - .28)),
        );
    } // a bird
    default: {
      return max(max(a.x - .62, a.y - .6), -max(a.x - .4, max(q.y - .38, -.75 - q.y)));
    } // a house
  }
}

fn pyramidStone(
  p: vec3f,
  code: f32,
  place: f32,
  bump: vec3f,
  face: vec3f,
  view: vec3f,
  area: f32,
  fine: f32,
  blotch: f32,
  wet: f32,
) -> CutStone {
  let wear = g.masonry.y;
  var px = sqrt(area * abs(dot(face, view)));
  // Cube pixels cover more than one of the screen.
  let cubes = g.style.x == 7.;
  if (cubes) {
    px *= max(1., g.screen.y / 420.);
  }
  // Models drawn as a mesh show no courses or joints between their lines.
  let model = modelView();
  if (model) {
    px = 1.;
  }
  let raking = sat(dot(face, normalize(vec3f(-.84, .47, .48))));
  let sand = mix(vec3f(.52, .298, .142), vec3f(.84, .64, .351), raking) * (.71 + .29 * raking);
  let flat = abs(face.y) > .85;
  let side = select(vec3f(1., 0., 0.), vec3f(0., 0., 1.), abs(face.x) > abs(face.z));
  let across = select(p.x, p.z, abs(face.x) > abs(face.z));
  var stone = CutStone(vec3f(1.), face, .76, 0., 1.);
  let course = code > .43;
  // Worn treads lean every way. Only a steep one can carry courses.
  let tread = fract(place / 128. + .0001) > .49 && face.y > .5;
  if (course && !tread && !model) {
    if (cubes) {
      stone = cubeStep(p, face, view, place, px);
    } else {
      let scale = 1. / max(.4, g.masonry.x);
      stone = openCourses(p * scale, face, view, px * scale, fine);
    }
    // Long stains.
    let run = pyramidSheet(p, face).x;
    let stain = .6 * noise(vec2f(run * .7, p.y * 7.3)) + .4 * noise(vec2f(run * 2.9, p.y * 1.1) + 37.);
    stone.color *= .72 + .56 * stain;
  } else if (code > .11 && code < .14 && !flat) {
    // Large blocks fitted dry. Only a thin joint shows, with a few lost corners.
    let size = vec2f(.66, .26) * g.masonry.x;
    let row = floor(p.y / size.y);
    let at = vec2f(across / size.x * (.8 + .4 * hash(row + 3.)) + hash(row + 17.), p.y / size.y);
    let edge = (.5 - abs(fract(at) - .5)) * size;
    let block = hash(dot(floor(at), vec2f(17.1, 31.7)));
    let span = vec2f(reachAlong(side, face, view, px), reachAlong(vec3f(0., 1., 0.), face, view, px));
    let line = (1. - smoothstep(vec2f(.002), vec2f(.004) + span, edge)) * min(vec2f(1.), .012 / span);
    let chip =
      1. - smoothstep(0., .02 + span.x + span.y, edge.x + edge.y - .14 * wear * smoothstep(.45, .8, fine));
    stone.normal = normalize(mix(face, bump, .05) + (block - .5) * .09 * side);
    stone.color = vec3f((.93 + .14 * block) * (1. - .4 * max(line.x, line.y)) * (1. - .28 * chip));
  } else if (code > .37 && code < .38 && !flat) {
    // One column of signs down each face of the shaft.
    let half = mix(.28, .185, sat((p.y - 5.21) / 2.81));
    let middle = select(p.x + .72 - 6.04 * sign(p.x + .72), p.z + 4.15, abs(face.x) > abs(face.z));
    let width = .62 * half;
    let q = vec2f(middle / width, (p.y - 5.3) / (2.1 * width));
    let height = .255;
    let cell = (p.y - 5.26) / height;
    let r = vec2f(middle / (.5 * height), 2. * fract(cell) - 1.) * 1.12;
    let id = (i32(cell) * 3 + i32(round(2. * face.x + 5. * face.z + 7. * sign(p.x))) + 16) % 8;
    let soft = .03 + 1.4 * px / height;
    let light = normalize(vec2f(dot(g.sun.xyz, side), abs(g.sun.y) + .3)) * .13;
    let inside = 1. - smoothstep(-soft, soft, sunkSign(r, id));
    let lip = inside - (1. - smoothstep(-soft, soft, sunkSign(r + light, id)));
    let rule = 1. - smoothstep(.02, .02 + soft * .5, abs(abs(q.x) - 1.25) * width / .25);
    let keep = 1. - smoothstep(.02, .09, px);
    stone.color = vec3f(1. - keep * (.45 * inside - .5 * lip + .35 * rule));
    stone.normal = normalize(mix(face, bump, .05));
    stone.rough = .5;
  } else {
    stone.color = vec3f(.92 + .16 * blotch);
    if (course) {
      // The four sides use the same places. Tell them apart, or their tones repeat.
      let turn = 2. * f32(abs(face.x) > abs(face.z)) + f32(face.x > 0.);
      stone.color *= select(.87, .6 + .46 * hash(floor(.5 * place + .005) + .37 * turn), model);
    }
    stone.normal = normalize(mix(face, bump, .08 + .12 * wear));
  }
  // The red granite of the shafts, and paler limestone for what is dressed.
  let granite = mix(vec3f(.47, .25, .18), vec3f(.72, .47, .34), raking) * (.76 + .48 * fine);
  let tint =
    select(
      mix(sand, vec3f(.86, .76, .6) * (.71 + .29 * raking), select(.3, 0., course)),
      granite,
      code > .37 && code < .38,
    );
  let pits = smoothstep(.62 - .16 * wear, .82, fine * .75 + blotch * .34);
  stone.color *=
    tint * (.93 + .14 * fine) * (1. - .3 * wear * pits * (1. - smoothstep(.01, .03, px))) * (1. - .44 * wet);
  if (cubes) {
    stone.color = floor(stone.color * 13. + .5) / 13.;
  }
  let gold = select(0., g.masonry.z, abs(code - .25) < .01);
  stone.color = mix(stone.color, vec3f(.92, .52, .087), gold);
  stone.rough = mix(stone.rough - .35 * wet, .19, gold);
  stone.gold = gold;
  return stone;
}
