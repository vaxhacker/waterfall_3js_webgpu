// What a flood leaves on rock between low and high water: a glistening film,
// water in the cracks and hollows, and the shells and crusts that live there.
struct ShoreRock {
  base: vec3f,
  rough: f32,
  normal: vec3f,
  glint: vec3f, // sparkles in linear light, before the sun's shadow
}

struct Shell {
  t: f32, // height of the nearest hit along the view ray
  normal: vec3f,
  local: vec3f, // place on the shell, in its own radii
  seed: f32,
}

fn shoreUV(p: vec3f) -> vec2f {
  return p.xz + p.y * vec2f(.71, .44);
}

// Noise laid flat on whichever way the rock faces, so nothing smears down a wall.
fn faceNoise(p: vec3f, face: vec3f, scale: f32, at: f32) -> f32 {
  var w = face * face;
  w *= w;
  w /= w.x + w.y + w.z;
  let q = p * scale + at;
  return noise(q.zy) * w.x + noise(q.xz + 31.7) * w.y + noise(q.xy + 67.3) * w.z;
}

// Clusters follow one slow pattern with ragged edges.
fn colony(p: vec3f, face: vec3f, salt: f32) -> f32 {
  return .56 * faceNoise(p, face, 3.7, salt) + .44 * faceNoise(p, face, 13.1, salt * 1.7);
}

// The lattice is turned away from the axes, or walls would show its rows.
const shellTurn = mat3x3f(.61, .48, -.63, -.77, .17, -.615, -.188, .861, .473);

// One layer of shells seated on the rock. Each cell of a lattice holds one.
// The view ray meets the solid shell in front of the rock, so shells cover
// each other and what is behind them from any side. A cone has a flat open
// top at .55 of its height. The rest are domes.
fn shells(
  p: vec3f,
  face: vec3f,
  view: vec3f,
  size: f32,
  shape: vec3f,
  upright: f32,
  spread: f32,
  crack: f32,
  salt: f32,
  cone: bool,
) -> Shell {
  var best = Shell(0., vec3f(0.), vec3f(0.), 0.);
  let q = shellTurn * p / size;
  let corner = floor(q - .5);
  for (var i = 0u; i < 8u; i++) {
    let cell = corner + vec3f(f32(i & 1u), f32((i >> 1u) & 1u), f32(i >> 2u));
    let seed = hash(dot(cell, vec3f(17.31, 59.73, 31.17)) + salt);
    let turn = hash(seed * 71.3 + 4.7);
    let shift = vec3f(seed, turn, hash(seed * 37.9 + 9.1)) - .5;
    let d = (q - (cell + .5 + .76 * shift)) * shellTurn;
    let depth = dot(d, face);
    let home = p - d * size;
    // A cell is in or out as a whole, so no shell is cut by the edge.
    let grow =
      smoothstep(spread, spread + .07, colony(home, face, salt) + crack)
        * (.5 + .5 * sqrt(turn))
        * sqrt(max(0., 1. - depth * depth * 3.));
    if (grow < .24) {
      continue;
    }
    let up = normalize(vec3f(.02, 1., .013) - face * dot(vec3f(.02, 1., .013), face) + face.zxy * .02);
    let side = cross(face, up);
    let angle = mix(6.28, 1.7, upright) * shift.z;
    let a = up * cos(angle) + side * sin(angle);
    let b = cross(face, a);
    let r = shape * grow;
    var o = vec3f(dot(d, a) / r.x, dot(d, b) / r.y, 0.);
    var v = vec3f(dot(view, a) / r.x, dot(view, b) / r.y, max(.3, dot(view, face)) / r.z);
    if (cone) {
      let round = atan2(o.y, o.x) * 6. + seed * 20.;
      let lobes = 1. + .055 * sin(round) + .05 * sin(round * 1.67 + turn * 9.);
      o *= lobes;
      let top = .55 / v.z;
      let at = o.xy + v.xy * top;
      if (length(at) < .47) {
        if (top > best.t) {
          best = Shell(top, vec3f(0.), vec3f(at, 1.), seed);
        }
        continue;
      }
      let slope = .96;
      let e = dot(v.xy, v.xy) - slope * slope * v.z * v.z;
      let f = dot(o.xy, v.xy) + slope * v.z;
      let c = dot(o.xy, o.xy) - 1.;
      let s = f * f - e * c;
      if (s <= 0.) {
        continue;
      }
      let t = -c / (f + sqrt(s));
      let z = t * v.z;
      if (t <= best.t || z > .55) {
        continue;
      }
      let hit = o.xy + v.xy * t;
      let out = normalize(hit + vec2f(1e-5, 0.));
      best = Shell(t, normalize(a * out.x / r.x + b * out.y / r.y + face * slope / r.z), vec3f(hit, z), seed);
    } else {
      // A mussel narrows toward its beak.
      let taper = 1. + .34 * clamp(-o.x, -1., 1.);
      o.y *= taper;
      v.y *= taper;
      let vv = dot(v, v);
      let ov = dot(o, v);
      let h = ov * ov - vv * (dot(o, o) - 1.);
      if (h <= 0.) {
        continue;
      }
      let t = (sqrt(h) - ov) / vv;
      if (t <= best.t) {
        continue;
      }
      let hit = o + t * v;
      best = Shell(t, normalize(a * hit.x / r.x + b * hit.y / r.y + face * hit.z / r.z), hit, seed);
    }
  }
  return best;
}

// Tiny mirrors in the wet film. Each has its own tilt, so a few flash at a
// time and others take over as the eye, the sun or the water moves.
fn sparkle(p: vec3f, n: vec3f, view: vec3f, pixel: f32) -> f32 {
  let level = max(-7.6, log2(max(.0001, pixel)) + 1.3);
  let size = exp2(ceil(level));
  let q = p / size;
  let cell = floor(q);
  let seed = hash(dot(cell, vec3f(13.7, 41.3, 27.9)));
  let other = hash(seed * 91.7 + 3.1);
  if (other < .3) {
    return 0.;
  }
  let d = fract(q) - .5 - .3 * vec3f(seed - .5, other - .72, hash(seed * 53.) - .5);
  let away = d - n * dot(d, n);
  let drift = .35 * sin(g.eye.w * (.4 + seed) + 6.28 * other);
  let tilt = vec3f(seed - .5, .5 * (other - .72) + .12 * drift, hash(seed * 29. + 7.) - .5);
  let m = normalize(n + .85 * tilt);
  let sun = pow(sat(dot(m, normalize(view + g.sun.xyz))), 420.);
  let high = pow(sat(dot(m, normalize(view + vec3f(.18, .95, .24)))), 260.);
  return smoothstep(.34, .1, length(away)) * (1.6 * sun + .35 * high);
}

fn shoreLife(
  p: vec3f,
  face: vec3f,
  view: vec3f,
  pixel: f32,
  broad: f32,
  fine: f32,
  damp: f32,
  rock: ShoreRock,
) -> ShoreRock {
  let life = g.shore.z;
  var out = rock;
  // Everything stays where it grows. The flood and the tide move past it.
  let crest = g.shore.y;
  let climb = max(.02, crest - g.shore.x);
  let low = min(g.shore.x, crest - .34);
  let reach = crest - low;
  let wander = (faceNoise(p, face, 2.3, 2.) - .5) * .34 + (faceNoise(p, face, 9.1, 5.) - .5) * .2;
  let y = p.y + wander * min(1., reach * 1.6);
  // Cracks and sheltered faces are settled first.
  let crack = .16 * (1. - broad) + .12 * (.5 - fine);
  let open = smoothstep(0., .12, life);
  // Dust, algae and the color of the rock settle on whatever lives there.
  let rockLight = dot(rock.base, vec3f(.3, .59, .11));
  let hue = mix(vec3f(1.), clamp(rock.base / max(rockLight, .01), vec3f(.4), vec3f(1.7)), .38);

  // Lichen starts where the floods stop. It stays dry and dull. Gray plates
  // spread widest and orange ones gather nearer the spray.
  let above =
    smoothstep(crest - .015, crest + .05, y) * (1. - smoothstep(
      crest + .12 + .22 * life,
      crest + .34 + .4 * life,
      y,
    ));
  if (above > 0.) {
    let close = 1. - smoothstep(.003, .014, pixel);
    let ragged = .09 * (faceNoise(p, face, 71., 3.) - .5) * close;
    let plate =
      .36 * faceNoise(p, face, 5.3, 3.)
        + .34 * faceNoise(p, face, 17., 7.)
        + .3 * faceNoise(p, face, 41., 1.)
        + ragged;
    let edge = .7 - .2 * life;
    let gray = smoothstep(edge, edge + .025, plate);
    let bloom =
      .4 * faceNoise(p, face, 7.9, 41.)
        + .33 * faceNoise(p, face, 23., 13.)
        + .27 * faceNoise(p, face, 53., 19.)
        + ragged;
    let gold = .71 - .15 * life + .2 * smoothstep(crest + .1 + .2 * life, crest + .3 + .3 * life, y);
    let orange = smoothstep(gold, gold + .02, bloom);
    let crumb = mix(.5, .5 * faceNoise(p, face, 170., 0.) + .5 * faceNoise(p, face, 390., 9.), close);
    let rim = gray * (1. - smoothstep(edge + .025, edge + .07, plate));
    let pale = hue * mix(vec3f(.2, .215, .165), vec3f(.37, .375, .31), .65 * crumb + .5 * rim);
    let warm = mix(vec3f(.33, .115, .014), vec3f(.56, .29, .045), smoothstep(.3, .7, crumb));
    let cover = open * above * max(gray * .8, orange * .9);
    out.base = mix(out.base, mix(pale, warm, orange), cover);
    out.rough = mix(out.rough, .94, cover);
    out.normal =
      normalize(
        out.normal + close
          * cover
          * 1.1
          * (vec3f(
            faceNoise(p, face, 150., 0.),
            faceNoise(p, face, 150., 9.),
            faceNoise(p, face, 150., 21.),
          ) - .5),
      );
    out.glint *= 1. - cover;
  }

  // Barnacles sit in the upper half. Mussels hold on lower and in cracks, and
  // the top of their beds comes out of the water in a small flood too.
  let crust =
    smoothstep(low + .1 * reach, low + .36 * reach, y) * (1. - smoothstep(crest - .1, crest - .01, y));
  let beds =
    smoothstep(low - .5, low - .3, y) * (1. - smoothstep(crest - .64 * climb, crest - .38 * climb, y));
  if (crust + beds <= 0. || life <= 0.) {
    return out;
  }
  let spread = mix(.8, .485, pow(life, .85));
  let whiteAt = spread + .4 * (1. - crust);
  let blueAt = spread + .02 + .4 * (1. - beds);
  // Below a few pixels a shell is only the color of its bed.
  let near = 1. - smoothstep(.0055, .013, pixel);
  let white = open * smoothstep(whiteAt, whiteAt + .08, colony(p, face, 5.) + crack) * step(.001, crust);
  let blue = open * smoothstep(blueAt, blueAt + .08, colony(p, face, 83.) + 1.3 * crack) * step(.001, beds);
  var far = out.base;
  far = mix(far, hue * vec3f(.3, .285, .24) * (.5 + fine), .55 * white);
  far = mix(far, vec3f(.019, .024, .04) * (.6 + .9 * fine), .88 * blue);
  let farRough = mix(mix(out.rough, .8, .6 * white), .4, .8 * blue);
  if (near <= 0. || g.detail.z > 0.) {
    out.base = far;
    out.rough = farRough;
    out.glint *= 1. - .6 * max(white, blue);
    return out;
  }
  var close = out;
  // The bed under the shells is in their shade.
  close.base *= 1. - max(.4 * white, .8 * blue);
  var top = 0.;
  if (crust > 0. && open > 0.) {
    var s = shells(p, face, view, .036, vec3f(.52, .47, .4), 0., whiteAt, crack, 5., true);
    var tall = s.t * .036;
    // Young ones fill the gaps.
    if (pixel < .0035) {
      let small = shells(p, face, view, .017, vec3f(.52, .48, .4), 0., whiteAt + .03, crack, 47., true);
      if (small.t * .017 > tall) {
        s = small;
        tall = small.t * .017;
      }
    }
    if (tall > 0.) {
      let turn = atan2(s.local.y, s.local.x);
      let ribs = .5 + .5 * sin(turn * 6. + s.seed * 20.);
      let fluted = .5 + .5 * sin(turn * 23. + s.seed * 40.);
      var shell =
        hue
          * mix(vec3f(.23, .21, .17), vec3f(.5, .48, .42), .3 + .7 * s.seed)
          * (.72 + .28 * fluted)
          * mix(.5, 1., smoothstep(.0, .3, ribs));
      if (s.local.z >= 1.) {
        // Four plates close the mouth behind a worn rim.
        let slit = abs(s.local.x) / .4 + abs(s.local.y) / .25;
        let seam = min(abs(s.local.y) * 1.3, abs(s.local.x) + .04);
        let plates =
          vec3f(.15, .14, .125)
            * (.35 + 1.1 * smoothstep(.0, .05, seam))
            * (1. - .75 * smoothstep(.7, 1., slit));
        shell = mix(plates, shell * 1.15, smoothstep(.95, 1.12, slit));
        close.normal =
          normalize(face + .8 * (1. - smoothstep(.8, 1.05, slit)) * (vec3f(s.seed, .5, .3) - .5));
      } else {
        shell *= mix(.34, 1., smoothstep(0., .3, s.local.z));
        close.normal = normalize(s.normal + .4 * cos(turn * 6. + s.seed * 20.) * cross(face, s.normal));
      }
      close.base = shell * (1. - .25 * damp);
      close.rough = mix(.84, .36, damp);
      close.glint *= .35;
      top = tall;
    }
  }
  if (beds > 0. && open > 0.) {
    var s = shells(p, face, view, .062, vec3f(.72, .36, .38), 1., blueAt, 1.3 * crack, 83., false);
    let other =
      shells(p + face.yzx * .031, face, view, .055, vec3f(.7, .34, .33), 1., blueAt, 1.3 * crack, 83., false);
    if (other.t * .055 > s.t * .062) {
      s = other;
      s.t *= .055 / .062;
    }
    if (s.t * .062 > top) {
      let grown = length(s.local.xy * vec2f(.8, 1.) + vec2f(-.8, 0.));
      let rings = sin(grown * 31. + 9. * s.seed);
      let beak = smoothstep(.45, .95, s.local.x);
      var shell = mix(vec3f(.009, .014, .025), vec3f(.019, .032, .058), s.seed) * (1. + .22 * rings);
      shell = mix(shell, vec3f(.13, .115, .12), .6 * beak * smoothstep(.3, .6, fine + .25 * s.seed));
      // Mud and weed dull the older shells.
      shell = mix(shell, vec3f(.06, .055, .035), .5 * smoothstep(.45, .75, faceNoise(p, face, 47., 3.)));
      close.base = shell * mix(.2, 1., smoothstep(0., .4, s.local.z));
      close.rough = mix(.46, .2, damp) + .12 * smoothstep(.4, .7, fine);
      close.normal = normalize(s.normal + .06 * rings * face.yzx);
      close.glint *= .45;
      top = s.t * .062;
    }
  }
  // A few snails graze between the beds.
  let grazing = max(crust, beds);
  if (life > .2 && grazing > .3 && pixel < .008) {
    let s = shells(p, face, view, .13, vec3f(.12, .1, .11), 0., .66 - .1 * life, 0., 29., false);
    if (s.t * .13 > top) {
      let at = s.local.xy + vec2f(.18, .05);
      let coil = fract(length(at) * 2.3 - atan2(at.y, at.x) / 6.2832);
      let seam = smoothstep(0., .13, coil) * (1. - smoothstep(.9, 1., coil));
      let stripe = .5 + .5 * sin(coil * 19.);
      let shell = mix(vec3f(.17, .105, .048), vec3f(.41, .33, .2), stripe * .7 + .3 * s.seed);
      close.base = shell * mix(.35, 1., seam) * mix(.4, 1., smoothstep(0., .3, s.local.z));
      close.rough = mix(.5, .22, damp);
      close.normal = normalize(s.normal - .35 * (1. - seam) * face);
    }
  }
  out.base = mix(far, close.base, near);
  out.rough = mix(farRough, close.rough, near);
  out.normal = normalize(mix(out.normal, close.normal, near));
  out.glint = mix(out.glint * (1. - .6 * max(white, blue)), close.glint, near);
  return out;
}

// memory: wet film, moss, water kept on ledges. All three carry their dials.
fn shoreDress(
  p: vec3f,
  face: vec3f,
  n: vec3f,
  view: vec3f,
  pixel: f32,
  broad: f32,
  fine: f32,
  memory: vec3f,
  base: vec3f,
  rough: f32,
) -> ShoreRock {
  var rock = ShoreRock(base, rough, n, vec3f(0.));
  let bare = 1. - .7 * memory.y;
  let wet = memory.x;
  let ledge = smoothstep(.45, .85, face.y);
  if (wet + memory.z > .004) {
    // Threads of water still run down steep rock while the cracks hold any.
    let across = normalize(vec3f(face.z, .001, -face.x));
    let steep = smoothstep(.92, .6, abs(face.y)) * (1. - smoothstep(.012, .045, pixel));
    let s = dot(p, across);
    let bend = s * 8.3 + .55 * noise(vec2f(s * 5., p.y * 3.1) * 1.7);
    let thread = (1. - smoothstep(.0, .05, abs(noise(vec2f(bend, p.y * .55 + 7.)) - .5))) * steep;
    let run = noise(vec2f(bend * 2., p.y * 5. + weightTime() * 1.9));
    let trickle = thread * smoothstep(.25, .8, wet) * bare;
    rock.normal = normalize(rock.normal + trickle * (.5 * (run - .5) * across + .3 * face));
    rock.rough = mix(rock.rough, .07, trickle);
    // Hollows on ledges keep a level mirror that shrinks from its rim.
    let hollow = .5 * noise(shoreUV(p) * 4.7 + 17.) + .3 * (1. - broad) + .2 * (1. - fine);
    let brim = .7 - .3 * memory.z;
    let pool = smoothstep(brim, brim + .035, hollow) * ledge * smoothstep(.03, .2, memory.z);
    let ripple = vec3f(noise(p.xz * 19. + g.eye.w * .5), .5, noise(p.zx * 19. - g.eye.w * .4)) - .5;
    rock.normal = normalize(mix(rock.normal, normalize(vec3f(0., 1., 0.) + .05 * ripple), pool));
    rock.rough = mix(rock.rough, .035, pool);
    rock.base *= 1. - .38 * pool;
    let film = max(wet * bare, .8 * memory.z * (1. - pool));
    rock.glint =
      vec3f(
        sparkle(p, normalize(mix(n, face, .4)), view, pixel) * (film + .8 * trickle) + .9
          * pool
          * pow(sat(dot(rock.normal, normalize(view + g.sun.xyz))), 900.),
      );
    // The sky lies on the pools and threads even out of the sun.
    let ray = reflect(-view, rock.normal);
    rock.glint =
      rock.glint * lightColor() + environment(ray, .05)
        * schlick(.045, sat(dot(rock.normal, view)))
        * sat(ray.y + .2)
        * (1.3 * pool + 1.6 * trickle);
    // The film wrinkles over the grain and breaks the bright sky into flecks.
    let close = 1. - smoothstep(.004, .02, pixel);
    if (close > 0.) {
      let wrinkle =
        vec3f(faceNoise(p, face, 130., 2.), faceNoise(p, face, 130., 14.), faceNoise(p, face, 130., 27.))
          - .5
          + vec3f(faceNoise(p, face, 410., 2.), faceNoise(p, face, 410., 14.), faceNoise(p, face, 410., 27.))
          - .5;
      let skin = normalize(mix(n, face, .35) + 1.15 * wrinkle);
      let toward = reflect(-view, skin);
      let high = pow(sat((toward.y - .6) / .4), 4.) + 2. * pow(sat((dot(toward, g.sun.xyz) - .82) / .18), 3.);
      rock.glint +=
        close * film * high * (1. - pool) * (.11 * environment(vec3f(0., 1., 0.), .3) + .06 * lightColor());
    }
  }
  if (g.shore.z > 0.) {
    rock = shoreLife(p, face, view, pixel, broad, fine, sat(max(wet, memory.z)), rock);
  }
  return rock;
}
