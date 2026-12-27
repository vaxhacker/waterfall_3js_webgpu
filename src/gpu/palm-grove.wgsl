// Palms of every kind, their old fronds and fruit, and the plants under them.
// No vertex is stored: its number says which part of a trunk, frond or leaf it
// is (palm-mesh.ts), and the shape is made here from the settings.
struct GroveStem {
  root: vec4f, // foot, height
  pose: vec4f, // lean x and z, bend, phase
  form: vec4f, // kind, trunk width, crown size, living fronds and dead ones as 64ths
}

struct GroveLook {
  wind: vec4f, // steady push, gusts, flutter, crown shade
  dress: vec4f, // snow, roots at the foot
  kinds: array<vec4f, 54>, // nine rows for each kind, see palm-kinds.ts
  stems: array<GroveStem, 80>,
  plants: array<vec4f, 192>, // foot and size, then form, turn, dice and leaves
}

@group(1) @binding(0) var<uniform> gv: GroveLook;

struct Grove {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) fold: vec3f, // how the normal turns from the middle of a blade to its right edge
  @location(3) uv: vec3f, // across, along, then the place on the frond or the meters up a trunk
  @location(4) @interpolate(flat) id: vec4f, // surface, kind, age with 2 added when dead, dice
}

// What an instance draws, and how its surface is painted.
const GV_TRUNK = 0u;
const GV_FROND = 1u;
const GV_NUT = 2u;
const GV_BUNCH = 3u;
const GV_BARK = 0.;
const GV_STALK = 1.;
const GV_LEAF = 2.;
const GV_FRUIT = 3.;
const GV_BLADE = 4.;

fn gvKind(kind: f32, row: u32) -> vec4f {
  return gv.kinds[u32(kind) * 9u + row];
}

fn gvClock() -> f32 {
  return g.eye.w * g.frond.w;
}

fn gvAlong() -> vec3f {
  return vec3f(cos(g.breeze.y), 0., sin(g.breeze.y));
}

// Meters that one pixel covers here. The sun's map needs no such margin.
fn gvPixel(p: vec3f, sun: bool) -> f32 {
  if (sun) {
    return 0.;
  }
  return 2. * clip(p).w / (length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)) * g.screen.y);
}

// ------------------------------------------------------------------- wind

// Gusts are fronts that cross the grove, so one palm bends after another.
fn gvGust(p: vec3f, ago: f32) -> f32 {
  let t = gvClock() - ago;
  let x = dot(p, gvAlong());
  let front = .5 + .5 * sin(.97 * t - .4 * x + .9 * sin(.31 * t - .11 * x + .09 * (p.z - p.x)));
  let small = .5 + .5 * sin(2.7 * t - .85 * x + .6 * p.z);
  return gv.wind.x + gv.wind.y * front * front * (.72 + .42 * small);
}

// Wood and leaves follow a gust late, swing past it and settle.
fn gvBlow(p: vec3f, lag: f32) -> f32 {
  if (gv.wind.y == 0.) {
    return 0.;
  }
  let now = gvGust(p, lag);
  return now + .5 * (now - gvGust(p, lag + .5));
}

// The light sway that palms have in still air.
fn gvSway(s: GroveStem) -> f32 {
  let time = gvClock();
  return (sin(time * 1.85 + s.pose.w) + .47 * sin(4.3 * time + s.root.z)) * g.forest.w * g.frond.z;
}

// ------------------------------------------------------------------ trunk

fn gvAxis(s: GroveStem, t: f32) -> vec3f {
  let h = s.root.w;
  let run = t + s.pose.z * t * (1. - t);
  var p = s.root.xyz + vec3f(s.pose.x * run, t, s.pose.y * run) * h;
  p += vec3f(.07 * gvSway(s) * t * t, 0., .075 * h * sin(4. * t + s.pose.w) * t * (1.15 - t));
  let push = .085 * h * t * t * gvBlow(s.root.xyz, .1) / max(.6, s.form.y);
  p += gvAlong() * push - vec3f(0., .5 * push * push / h, 0.);
  return p + fanVelocity(p) * .0106 * t;
}

// Part of the trunk under the smooth green sleeve that some kinds have.
fn gvSleeve(s: GroveStem) -> f32 {
  return min(.4, gvKind(s.form.x, 4u).w * s.form.z / s.root.w);
}

fn gvRadius(s: GroveStem, t: f32) -> f32 {
  let k = gvKind(s.form.x, 4u);
  let sleeve = gvSleeve(s);
  let swell = 1. + k.y * exp(-pow((t - .46) / .24, 2.));
  // Leaf bases clasp the top. A sleeve starts wide and closes around the spear.
  var top = 1. + .55 * smoothstep(1. - .2 / s.root.w, 1. - .03 / s.root.w, t);
  if (sleeve > 0.) {
    top =
      mix(1., mix(1.42, .72, smoothstep(1. - sleeve, 1., t)), smoothstep(1. - sleeve, 1. - .82 * sleeve, t));
  }
  return s.form.y * (.146 * (1. - g.trunk.y * t) * swell * top + .084 * k.x * exp(-3.1 * t * s.root.w));
}

// Scars of fallen leaves: whole turns are rings, the fraction runs up each one.
// Every scar dips on the side its leaf grew from, and no two are as tall.
fn gvRing(up: f32, turn: f32, dice: f32, density: f32) -> f32 {
  let y = up * density;
  let a = 2. * PI * turn;
  return
    y
      + .24 * sin(a + 2.4 * y + 31. * dice)
      + .07 * sin(3. * a + 5. * y)
      + .36 * sin(1.9 * y + 57. * dice)
      + .2 * sin(4.7 * y + 13. * dice);
}

// Bases of cut fronds, laid like shingles in two crossing spirals: wide and
// flush below, narrow and proud above, where the cut is. Height, then a dice.
fn gvStump(up: f32, turn: f32, rows: f32) -> vec2f {
  let y = up * rows + .16 * sin(6. * PI * turn) + .1 * sin(10. * PI * turn + 2. * up);
  let row = floor(y);
  let x = 9. * turn + .5 * row + .3 * (hash(row * 3.1) - .5);
  let across = abs(fract(x) - .5);
  let v = y - row;
  let own = hash((floor(x) - 9. * floor(floor(x) / 9.)) * 7.1 + row * 3.7);
  let wide = mix(.52, .27, v);
  let edge = 1. - smoothstep(wide - .12, wide, across);
  return vec2f(edge * (.22 + .78 * v) * (1. - smoothstep(.8, .9, v + .12 * own)) * (.7 + .3 * own), own);
}

fn gvTrunk(id: u32, s: GroveStem, level: u32) -> Grove {
  // Keep in step with trunkGrids in palm-mesh.ts.
  let grid = select(select(vec2f(8., 12.), vec2f(14., 34.), level == 1u), vec2f(20., 168.), level == 2u);
  let wide = u32(grid.x) + 1u;
  let turn = f32(id % wide) / grid.x;
  let row = f32(id / wide);
  let t = min(row, grid.y) / grid.y;
  let up = t * s.root.w;
  let k = gvKind(s.form.x, 4u);
  let a = 2. * PI * turn;
  let round = vec3f(cos(a), 0., sin(a));
  // The foot goes on into the ground, so that no slope shows its edge.
  let here = gvAxis(s, t) - vec3f(0., select(0., .8, row == 0.), 0.);
  let T = normalize(gvAxis(s, t + .02) - gvAxis(s, t));
  let side = normalize(round - T * dot(round, T));
  var r = gvRadius(s, t);
  if (level == 2u && t < 1. - gvSleeve(s)) {
    let depth = s.form.y * g.trunk.w;
    if (k.z == 2.) {
      r += .05 * depth * gvStump(up, turn, 8.5).x;
    } else if (k.z == 3.) {
      r += .034 * depth * smoothstep(.5, .75, t) * gvStump(up, turn, 7.).x;
    } else if (k.z == 0.) {
      r += .012 * depth * (1. - fract(gvRing(up, turn, fract(s.pose.w), gvKind(s.form.x, 5u).w)));
    }
  }
  // Roots push out of a wide foot in ridges.
  r +=
    s.form.y
      * exp(-4.2 * up)
      * (.03 * k.x + .16 * gv.dress.y)
      * (.55 + .45 * sin(a * 7. + s.pose.w) + .35 * sin(a * 13. + 3. * s.pose.w));
  let cap = row > grid.y;
  return
    Grove(
      vec4f(0.),
      here + select(side * r, T * .4 * r, cap),
      select(side, T, cap),
      vec3f(1. - gvSleeve(s), 0., 0.),
      vec3f(turn, t, up),
      vec4f(GV_BARK, s.form.x, 0., fract(s.pose.w)),
    );
}

// ----------------------------------------------------------------- fronds

struct GvFrond {
  o: vec3f,
  rise: vec3f,
  fall: vec3f,
  side: vec3f,
  age: f32,
  dead: f32,
  dice: f32,
  turn: f32,
}

fn gvArc(rise: vec3f, fall: vec3f) -> f32 {
  return (length(rise) + 4. * length(rise + fall) + length(rise + 2. * fall)) / 6.;
}

// The curve of one frond, o + t (rise + t fall), as it hangs at place t.
fn gvFrond(s: GroveStem, index: f32, t: f32) -> GvFrond {
  let k0 = gvKind(s.form.x, 0u);
  let k1 = gvKind(s.form.x, 1u);
  let live = floor(s.form.w);
  let dead = index >= live;
  let turn = s.pose.w + (index + 1.) * 2.39996 + g.leafColor.w;
  let dice = hash(turn);
  let bent = fract(dice * 7.) - .5;
  let axis = vec3f(cos(turn), 0., sin(turn));
  let side = vec3f(-axis.z, 0., axis.x);
  let time = gvClock();
  let sway = g.forest.w * g.frond.z;
  let reach = g.crown.y * s.form.z * k1.x * (.84 + .3 * dice);
  var age = (index + .5) / live;
  var foot = 1. - .05 * age * step(gvSleeve(s), 0.);
  var rise: vec3f;
  var fall: vec3f;
  if (dead) {
    // Dead fronds fold down against the trunk, the oldest lowest.
    let low = (index - live + dice) / max(1., 64. * fract(s.form.w));
    foot = max(.2, 1. - (.1 + k1.w * low) / s.root.w);
    let long = reach * mix(.82, .62, low);
    rise =
      (axis * mix(.7, .34, low) * (.6 + .7 * dice) * select(1., .55, gvKind(s.form.x, 2u).w > 0.) - vec3f(
        0.,
        .45,
        0.,
      )) * long;
    fall = (side * .25 * bent - axis * mix(.38, .22, low) - vec3f(0., .45, 0.)) * long;
    age = 1.;
  } else {
    let tall = mix(k0.x, k0.y, pow(age, .8)) + .24 * (dice - .5);
    // The youngest frond is still a short spear.
    let long = reach * mix(.5, 1., smoothstep(0., .22, age));
    let sag = mix(k0.z, k0.w, age) * g.crown.w * (1. + .55 * gv.dress.x) * (.3 + .7 * cos(tall));
    rise = (axis * cos(tall) + vec3f(0., sin(tall), 0.)) * long;
    fall =
      (side * .24 * bent - vec3f(0., sag, 0.)) * long + vec3f(
        .14 * gvSway(s),
        .1 * sin(turn + 3. * time) * sway,
        .084 * gvSway(s),
      ) * s.form.z;
  }
  let o = gvAxis(s, foot) + axis * .55 * gvRadius(s, min(foot, .97));
  if (gv.wind.y > 0.) {
    // Each frond meets the front when it gets there, and its tip trails the stalk.
    let wind = gvAlong();
    let push = gvBlow(o + axis * .6 * reach, .16 + .42 * t + .2 * dice) * select(.5 + .5 * age, .4, dead);
    let lee = dot(axis, wind);
    let whip =
      gv.wind.z * push * reach * (.035 * sin(5.3 * time + 3. * turn) + .02 * sin(9.1 * time + 7. * turn));
    let blown =
      fall * vec3f(1., 1. - .55 * sat(push * (.35 + .65 * lee)), 1.)
        + wind * push * reach * (.62 - .16 * lee)
        + vec3f(0., whip, 0.)
        + side * 1.2 * whip;
    let kept = gvArc(rise, fall) / gvArc(rise, blown);
    rise *= kept;
    fall = blown * kept;
  }
  return GvFrond(o, rise, fall, side, age, select(0., 1., dead), dice, turn);
}

fn gvFrondPoint(id: u32, s: GroveStem, index: f32, each: f32, fine: bool, sun: bool) -> Grove {
  let kind = s.form.x;
  let k1 = gvKind(kind, 1u);
  let k6 = gvKind(kind, 6u);
  let k7 = gvKind(kind, 7u);
  let fan = gvKind(kind, 2u).w > 0.;
  let size = s.form.z;
  // Nine rings of five points for the midrib, then eight numbers for each leaflet.
  let rib = id < 45u;
  let leaflet = (id - 48u) / 8u;
  let row = ((id - 48u) % 8u) / 2u;
  let edge = f32(id & 1u);
  let hand = select(-1., 1., (leaflet & 1u) == 1u);
  // A far frond keeps every second or fourth pair, each as wide as those it stands for.
  let pairs = floor(g.frond.y * k1.z);
  let place = f32(leaflet / 2u) * each;
  let x = select(sat((place + .5 * each + .2 * hand) / pairs), f32(id / 5u) / 8., rib);
  let t = select(select(mix(k6.w, 1., x), 1., fan), x, rib);
  let f = gvFrond(s, index, t);
  let run = f.rise + 2. * t * f.fall;
  let T = normalize(run);
  let flat = normalize(f.side - T * dot(f.side, T));
  // A long frond rolls, so that its leaflets hang on one stretch and stand on the next.
  let roll =
    select(1., 0., fan) * (1.1 * (fract(13. * f.dice) - .5) * (.35 + t) + 1.2 * f.dead * (f.dice - .5));
  let S = flat * cos(roll) + cross(flat, T) * sin(roll);
  let U = cross(S, T);
  let center = f.o + t * (f.rise + t * f.fall) + fanVelocity(f.o) * .028 * t;
  let px = gvPixel(center, sun);
  let age = f.age + 2. * f.dead;
  if (rib) {
    // The stalk clasps the trunk and narrows into the midrib.
    let a = .5 * PI * f32(id % 5u);
    let clasp = exp(-15. * t);
    let thick = size * k6.z * mix(1., .16, sqrt(t));
    let trunk = gvRadius(s, .97);
    let e =
      S * cos(a) * max(.55 * px, mix(thick, .62 * trunk, clasp)) + U
        * sin(a)
        * max(.55 * px, mix(.62 * thick, .2 * trunk, clasp));
    return
      Grove(
        vec4f(0.),
        center + e,
        S * cos(a) + U * sin(a),
        vec3f(0.),
        vec3f(.25 * f32(id % 5u), t, t),
        vec4f(GV_STALK, kind, age, f.dice),
      );
  }
  let pick = hash(5. * f.turn + 2. * place + .5 * hand);
  // Drawn looks ink every gap they find, so there a frond stays nearly whole.
  let drawn = g.style.x == 8. || (g.style.x >= CARTOON && g.style.x <= ANIME);
  let split = min(g.frond.x, select(1., .25, drawn));
  // The blades of a fan are straight up to `joined` and bend beyond it.
  let joined = select(.42, .66, fine);
  let near = select(.42, select(.32, joined, fan), fine);
  let far = select(joined, .85, fine && fan);
  let q = select(select(select(0., near, row == 1u), far, row == 2u), 1., row == 3u);
  let time = gvClock();
  var shake = g.forest.w * g.frond.z * sin(5.1 * time + 9. * x + 4. * f.turn + hand);
  var push = 0.;
  if (gv.wind.y > 0.) {
    push = gvGust(center, .35);
    shake += 3. * gv.wind.z * push * sin(time * (8. + 5. * pick) + 40. * pick);
  }
  if (fan) {
    // Blades leave the tip of the stalk in a round fan.
    let spread = 5.4 * ((f32(leaflet) + .5) * each / (2. * pairs) - .5);
    let long = g.crown.z * size * k1.y * (1.02 - .035 * abs(spread)) * (.92 + .16 * pick);
    // The fan folds along its middle, and its thin ends hang.
    let d =
      normalize(
        T * cos(spread)
          + S * sin(spread)
          + U * (.42 * abs(sin(spread)) - .1 + .6 * f.dead)
          + gvAlong() * .5 * push,
      );
    // They bend evenly over the rows there are.
    let soft = max(0., q - .35);
    let hang = .6 * (.35 + 1.5 * f.age * g.crown.w + 3. * f.dead + gv.dress.x) * soft * soft * long;
    let W = normalize(cross(d, U));
    let half =
      long
        * tan(2.7 * each / (2. * pairs))
        * select(mix(joined, 1. - min(1., split), (q - joined) / (1. - joined)), q, q <= joined);
    let p =
      center
        + d * long * q
        + vec3f(0., .09 * shake * soft * long - hang, 0.)
        + W * (2. * edge - 1.) * max(.5 * px, half);
    return Grove(vec4f(0.), p, cross(W, d), W * .6, vec3f(edge, q, x), vec4f(GV_LEAF, kind, age, pick));
  }
  // Wide open near the stalk, swept forward at the tip. The youngest frond is
  // folded, and a plume carries its leaflets in several planes.
  let open = mix(1.32, .38, x) * mix(.25, 1., smoothstep(.02, .3, f.age)) * mix(1., .5, f.dead);
  let lift = mix(k6.x, k6.y, f.age) + split * k7.x * (pick - .5) - .5 * f.dead;
  let long =
    g.crown.z
      * size
      * k1.y
      * (.8 + .2 * f.age)
      * sin(PI * mix(.14, .93, pow(x, .62)))
      * (.88 + .24 * pick)
      * mix(1., .72, f.dead);
  let d =
    normalize(
      T * cos(open)
        + (S * hand * cos(lift) + U * sin(lift)) * sin(open)
        + gvAlong() * push * (.36 + .2 * pick),
    ) * long;
  let sag =
    long * (gvKind(kind, 3u).w * (.25 + .75 * f.age) * g.crown.w * (.7 + .6 * pick)
      + .3 * gv.dress.x
      + .25 * f.dead
      + .08 * shake);
  let run2 = d - vec3f(0., 2. * sag * q, 0.);
  // At zero split the leaflets join side by side into one smooth blade.
  let W0 = normalize(run - run2 * dot(run, run2) / dot(run2, run2) * split);
  let N0 = normalize(cross(run2, W0)) * hand;
  let tilt = split * (.12 + .4 * pick);
  let W = W0 * cos(tilt) - N0 * sin(tilt);
  let pitch =
    each * ((1. - k6.w) * length(run) * mix(1., sin(open), split) + 2. * (1. - split) * q * long) / pairs;
  let blade = min(.6 * k7.z * pitch, .075 * long * sqrt(each) / max(split, .01));
  let taper = select(select(select(.55, 1., row == 1u), select(1., .78, fine), row == 2u), 0., row == 3u);
  let p =
    center
      + d * q
      - vec3f(0., sag * q * q, 0.)
      + W * (2. * edge - 1.) * max(.5 * px, blade * mix(1., taper, split));
  return
    Grove(
      vec4f(0.),
      p,
      N0 * cos(tilt) + W0 * sin(tilt),
      W * .5,
      vec3f(edge, q, t),
      vec4f(GV_LEAF, kind, age, pick),
    );
}

// ------------------------------------------------------------------ fruit

fn gvNut(id: u32, s: GroveStem, index: f32) -> Grove {
  let dice = hash(s.pose.w + 7.3 * index);
  let turn = s.pose.w + 2.39996 * index;
  let axis = vec3f(cos(turn), 0., sin(turn));
  let r = .115 * s.form.z * (.8 + .35 * dice);
  let at =
    gvAxis(s, 1. - .1 / s.root.w)
      + axis * (gvRadius(s, .97) + .8 * r)
      - vec3f(0., (.05 + .13 * (index % 3.)) * s.form.z, 0.);
  let a = 2. * PI * f32(id % 9u) / 8.;
  let b = PI * f32(id / 9u) / 6.;
  // Three soft sides and a pointed end.
  let n = vec3f(sin(b) * cos(a), cos(b), sin(b) * sin(a));
  let hang = normalize(vec3f(.5 * axis.x, -1., .5 * axis.z));
  let q = n * r * (1. + .05 * cos(3. * a) * sin(b)) * vec3f(1., 1.22, 1.);
  let p = at + q + hang * .1 * r;
  return
    Grove(
      vec4f(0.),
      p,
      n,
      vec3f(0.),
      vec3f(f32(id % 9u) / 8., b / PI, 0.),
      vec4f(GV_FRUIT, s.form.x, 0., dice),
    );
}

// How far a strand of fruit has gone out (x) and down (y) at q.
fn gvStrand(q: f32) -> vec2f {
  return vec2f(1.5 * q - .5 * q * q, .35 * q + .65 * q * q);
}

// One hanging bunch: a stalk of 7 rings, then strands of 8 points and 10 berries of 6.
fn gvBunch(id: u32, s: GroveStem, index: f32, sun: bool) -> Grove {
  let fruit = gvKind(s.form.x, 8u);
  let dice = hash(s.pose.w + 7.3 * index);
  let turn = s.pose.w + 2.39996 * (index + .5);
  let axis = vec3f(cos(turn), 0., sin(turn));
  let side = vec3f(-axis.z, 0., axis.x);
  let size = s.form.z;
  // A sleeve bears its fruit below the green, other kinds among their leaves.
  let sleeve = gvSleeve(s);
  let foot = 1. - select(.12 / s.root.w, 1.06 * sleeve, sleeve > 0.);
  let o = gvAxis(s, foot) + axis * .8 * gvRadius(s, foot);
  let rise = (axis * .62 + vec3f(0., select(.5, -.02, sleeve > 0.), 0.)) * size;
  let fall = (axis * .1 - vec3f(0., .62 + .2 * dice, 0.)) * size;
  let sway = .03 * gvSway(s) + .1 * gvBlow(o, .5);
  if (id < 35u) {
    let t = f32(id / 5u) / 6.;
    let T = normalize(rise + 2. * t * fall);
    let a = .5 * PI * f32(id % 5u);
    let n = side * cos(a) + cross(side, T) * sin(a);
    return
      Grove(
        vec4f(0.),
        o + t * (rise + t * fall) + gvAlong() * sway * t * t + n * size * mix(.026, .01, t),
        n,
        vec3f(0.),
        vec3f(0., t, t),
        vec4f(GV_STALK, s.form.x, 1., dice),
      );
  }
  let strand = (id - 36u) / 68u;
  let part = (id - 36u) % 68u;
  let own = hash(turn + .77 * f32(strand));
  let along = .55 + .45 * hash(own * 91.);
  let start = o + along * (rise + along * fall) + gvAlong() * sway * along * along;
  let a = 2.39996 * f32(strand);
  let out = (axis * cos(a) + side * sin(a)) * (.12 + .2 * own) * size;
  let long = size * (.42 + .3 * own);
  if (part < 8u) {
    let q = f32(part / 2u) / 3.;
    let way = gvStrand(q);
    let mid = start + out * way.x - vec3f(0., long * way.y, 0.) + gvAlong() * sway * q * .6;
    // Seen from any side, and never thinner than a pixel.
    let across = normalize(cross(mid - scenePoint(g.eye.xyz), out * .3 - vec3f(0., 1., 0.) * long));
    let p = mid + across * (f32(part & 1u) - .5) * max(.007 * size, gvPixel(mid, sun));
    return Grove(vec4f(0.), p, axis, vec3f(0.), vec3f(0., q, 1.), vec4f(GV_STALK, s.form.x, 1., own));
  }
  let bead = (part - 8u) / 6u;
  let q = (f32(bead) + .6 + .5 * own) / 10.5;
  let way = gvStrand(q);
  let at = start + out * way.x - vec3f(0., long * way.y, 0.) + gvAlong() * sway * q * .6;
  let scatter =
    (vec3f(hash(own + f32(bead)), 0., hash(own * 3. + f32(bead))) - vec3f(.5, 0., .5)) * .026 * size;
  // Six points around the way to the eye, bent toward it, shade like a berry.
  let toward = normalize(select(scenePoint(g.eye.xyz) - at, g.sun.xyz, sun));
  let right = normalize(cross(vec3f(0., 1., .01), toward));
  let turned = PI / 3. * f32((part - 8u) % 6u);
  let rim = right * cos(turned) + cross(toward, right) * sin(turned);
  return
    Grove(
      vec4f(0.),
      at + scatter + rim * fruit.w * size * vec3f(1., 1.25, 1.),
      normalize(rim * .85 + toward * .53),
      vec3f(0.),
      vec3f(0., q, 1.),
      vec4f(GV_FRUIT, s.form.x, 1., fract(own * 17. + .37 * f32(bead))),
    );
}

// ------------------------------------------------------------- undergrowth

// A round of big leaves on arching stalks: heart shapes, paddles or straps.
fn gvPlant(id: u32, plant: u32, index: f32, sun: bool) -> Grove {
  let root = gv.plants[2u * plant];
  let own = gv.plants[2u * plant + 1u];
  let size = root.w;
  let form = own.x;
  let dice = hash(own.z * 91. + 5.3 * index);
  let age = (index + .5) / own.w;
  let turn = own.y + 2.39996 * index;
  let axis = vec3f(cos(turn), 0., sin(turn));
  let side = vec3f(-axis.z, 0., axis.x);
  // Stalk height and spread, leaf length and half its width.
  let a =
    select(
      select(vec4f(.62, .42, .62, .27), vec4f(.5, .2, 1.15, .17), form == 1.),
      vec4f(.02, .06, .95, .07),
      form == 2.,
    );
  let grown = (.72 + .45 * dice) * mix(.62, 1., smoothstep(0., .4, age)) * size;
  let shake = g.forest.w * sin(gvClock() * (1.6 + dice) + turn * 3.) * .03;
  let push = gvBlow(root.xyz, .3 + .2 * dice) * .22;
  let stalk = vec3f(0., a.x * mix(1.25, .72, age), 0.) * grown + axis * a.y * mix(.35, 1.25, age) * grown;
  let tip = root.xyz + stalk + (gvAlong() * push + axis * shake) * size;
  if (id < 25u) {
    let t = f32(id / 5u) / 4.;
    let ring = .5 * PI * f32(id % 5u);
    let n = axis * cos(ring) + side * sin(ring);
    let line = mix(root.xyz - vec3f(0., .05, 0.), tip, t) - axis * .1 * size * a.x * sin(PI * t);
    let px = gvPixel(line, sun);
    return
      Grove(
        vec4f(0.),
        line + n * max(.5 * px, size * mix(.024, .011, t)),
        n,
        vec3f(0.),
        vec3f(0., t, 0.),
        vec4f(GV_STALK, 6. + form, age, dice),
      );
  }
  // Seven points across and nine along.
  let c = (f32((id - 25u) % 7u) - 3.) / 3.;
  let v = f32((id - 25u) / 7u) / 8.;
  let pitch = mix(select(.55, 1.2, form > 0.), select(-.35, .35, form > 0.), age);
  let long = a.z * grown;
  let rise = (axis * cos(pitch) + vec3f(0., sin(pitch), 0.)) * long;
  let fall =
    -vec3f(0., mix(.25, .75, age) * select(1., 1.15, form > 0.), 0.) * long + gvAlong() * push * long;
  let T = normalize(rise + 2. * v * fall);
  let S = normalize(side - T * dot(side, T));
  let U = cross(S, T);
  // A heart is widest near the stalk and its lobes reach back past it.
  // At the tip a sine can come out a hair below zero, where pow has no answer.
  let heart = pow(max(0., sin(PI * pow(min(1., .1 + .9 * v), .62))), .8);
  let paddle = pow(max(0., sin(PI * mix(.05, 1., pow(v, .9)))), .55);
  let wide = a.w * grown * select(paddle, heart, form == 0.);
  let back = select(0., .34 * c * c * (1. - v) * (1. - v), form == 0.);
  let wave = .05 * sin(9. * v + 5. * c + 20. * dice) * c * c;
  let up = abs(c) * select(.42, .6, form == 1.) - .28 * c * c;
  let p = tip + v * (rise + v * fall) - T * back * long + S * c * wide + U * (up + wave) * wide;
  let n = normalize(U - S * sign(c) * min(1., abs(c) * 3.) * (.42 - .5 * abs(c)));
  return
    Grove(vec4f(0.), p, n, vec3f(0.), vec3f(.5 + .5 * c, v, form), vec4f(GV_BLADE, 6. + form, age, dice));
}

// What casts shade: as many of the leaves as the setting says, and trunks as
// wide. A higher setting only adds leaves. Each leaflet has one dice, so all
// of its points go to the foot of the palm together.
fn gvCast(v: Grove, one: u32, root: vec3f) -> vec3f {
  let share = gv.wind.w;
  if (v.id.x == GV_BARK) {
    return mix(gvAxis(gv.stems[one], v.uv.y), v.p, share);
  }
  return select(root, v.p, v.id.w < share);
}

struct GroveIn {
  @builtin(vertex_index) id: u32,
  @location(0) what: u32,
}

fn gvPoint(i: GroveIn, sun: bool) -> Grove {
  // Part, level, fineness, then the index of a frond or leaf and of its plant.
  let part = i.what & 7u;
  let level = (i.what >> 3u) & 3u;
  let index = f32((i.what >> 8u) & 255u);
  let one = i.what >> 16u;
  var v: Grove;
  var root: vec3f;
  var seed: f32;
  if (part > 3u) {
    v = gvPlant(i.id, one, index, sun);
    root = gv.plants[2u * one].xyz;
    seed = 731. * gv.plants[2u * one + 1u].z;
  } else {
    let s = gv.stems[one];
    root = s.root.xyz;
    seed = s.pose.w;
    switch part {
      case GV_TRUNK: {
        v = gvTrunk(i.id, s, level);
      }
      case GV_FROND: {
        v = gvFrondPoint(i.id, s, index, f32(1u << level), (i.what & 32u) != 0u, sun);
      }
      case GV_NUT: {
        v = gvNut(i.id, s, index);
      }
      default: {
        v = gvBunch(i.id, s, index, sun);
      }
    }
  }
  if (sun) {
    v.p = gvCast(v, one, root);
  }
  v.p = warp(root + (v.p - root) * plantProgress(root, seed));
  return v;
}

@vertex
fn groveVS(i: GroveIn) -> Grove {
  var v = gvPoint(i, false);
  v.pos = clip(v.p);
  return v;
}

@vertex
fn groveSun(i: GroveIn) -> @builtin(position) vec4f {
  return g.light * vec4f(gvPoint(i, true).p, 1.);
}

// ---------------------------------------------------------------- shading

struct GvSkin {
  paint: vec3f,
  n: vec3f,
  open: f32,
  rough: f32,
  shine: f32,
  through: vec3f,
}

// `px` is how far each part of uv moves from one pixel to the next.
fn gvBark(v: Grove, round: vec3f, px: vec3f) -> GvSkin {
  let k4 = gvKind(v.id.y, 4u);
  let k5 = gvKind(v.id.y, 5u);
  let turn = v.uv.x;
  let t = v.uv.y;
  let up = v.uv.z;
  let up3 = vec3f(0., 1., 0.);
  let side = normalize(cross(up3, round));
  // Noise on the trunk's own circle has no seam.
  let grain = noise(round.xz * 5. + vec2f(9. * v.id.w, 19. * up));
  let blot =
    .62 * noise(round.xz * 1.5 + vec2f(31. * v.id.w, 2.1 * up))
      + .26 * noise(round.xz * 6. + vec2f(13. * v.id.w, 9. * up))
      + .12 * noise(round.xz * 21. + vec2f(5., 31. * up));
  let crack = noise(round.xz * 22. + vec2f(9. * v.id.w, 1.6 * up));
  let pitch = px.z;
  var paint = k5.rgb * (.72 + .56 * grain);
  var n = round;
  var open = 1.;
  let relief = g.trunk.w;
  if (k4.z == 0. || k4.z == 4.) {
    // Leaf scars: a proud lip over a dark groove, then worn wood.
    let phase = gvRing(up, turn, v.id.w, k5.w);
    let ring = fract(phase);
    let clear = relief * (1. - smoothstep(.25, .8, k5.w * pitch));
    let groove = exp(-11. * ring) + .55 * exp(-26. * (1. - ring));
    let lip = smoothstep(.72, .93, ring) * (1. - smoothstep(.93, 1., ring));
    n =
      normalize(
        n
          + up3 * clear * select(.55, .3, k4.z == 4.) * (1.5 * groove - .7 * ring)
          + side * clear * .5 * (crack - .5),
      );
    if (k4.z == 4.) {
      paint = mix(paint, vec3f(.42, .42, .3), clear * .75 * smoothstep(.8, .95, ring));
    } else {
      let own = hash(floor(phase) + 31. * v.id.w);
      paint *=
        1. + clear * (.3 * lip
          - (.5 + .4 * own) * groove
          + .45 * (own - .5)
          - .5 * smoothstep(.52, .8, crack) * (1. - .5 * ring));
    }
  } else if (k4.z == 1.) {
    // Smooth as poured concrete, with faint wide rings.
    let ring = fract(gvRing(up, turn, v.id.w, k5.w));
    let clear = relief * (1. - smoothstep(.25, .8, k5.w * pitch));
    paint =
      k5.rgb
        * (.86 + .2 * grain)
        * (1. - clear * .3 * exp(-14. * ring))
        * (1. - .35 * relief * smoothstep(.68, .8, noise(round.xz * 34. + vec2f(7., 27. * up))));
    n = normalize(n + up3 * clear * .16 * exp(-14. * ring));
  } else {
    // Stumps of old fronds, or fibre with a few stumps left at the top.
    let much = relief * select(smoothstep(.5, .75, t), 1., k4.z == 2.);
    let rows = select(7., 8.5, k4.z == 2.);
    let clear = much * (1. - smoothstep(.2, .7, rows * pitch));
    let d = .006;
    let c = gvStump(up, turn, rows);
    let dx = gvStump(up, turn + d, rows).x - c.x;
    let dy = gvStump(up + d, turn, rows).x - c.x;
    n =
      normalize(
        n
          - clear * .02 * (up3 * dy / d + side * dx / d * .35)
          + side * relief * .6 * (crack - .5) * (1. - c.x * clear),
      );
    paint *= 1. - .4 * relief * smoothstep(.55, .85, crack);
    paint = mix(paint, paint * mix(.5, 1.15 + .45 * c.y, smoothstep(0., .5, c.x)), clear);
    paint = mix(paint, vec3f(.4, .31, .21) * (.7 + .5 * grain), .6 * clear * smoothstep(.55, .8, c.x));
    open = mix(1., .55 + .45 * c.x, clear);
  }
  // Pale lichen in patches, and moss low down on the side away from the sun.
  paint =
    mix(
      paint,
      vec3f(.42, .43, .36) * (.75 + .5 * grain),
      .6 * smoothstep(.53, .6, blot) * select(1., .4, k4.z >= 1.),
    );
  let damp = exp(-1.1 * up) * smoothstep(.2, .65, blot + .35 - .4 * dot(round, g.sun.xyz));
  paint = mix(paint, vec3f(.07, .105, .03) * (.6 + .8 * grain), .6 * damp * step(k4.z, .5));
  paint *= mix(.8, 1., smoothstep(0., .35, up));
  open *= mix(.65, 1., smoothstep(0., .3, up)) * mix(1., .45, smoothstep(.95, 1., t));
  var skin = GvSkin(paint, n, open, .82, .7, vec3f(0.));
  if (v.fold.x < 1.) {
    // A sleeve of young leaf stalks, smooth and waxy.
    let green = smoothstep(v.fold.x, v.fold.x + .006, t);
    let young =
      mix(gvKind(v.id.y, 2u).rgb, gvKind(v.id.y, 3u).rgb, .75)
        * (.95 + .3 * grain)
        * (1. + .12 * sin(44. * turn));
    skin.paint = mix(paint, young, green);
    skin.n = normalize(mix(n, round, green));
    skin.rough = mix(.82, .38, green);
  } else {
    // Brown fibre wraps the leaf bases.
    skin.paint = mix(paint, vec3f(.16, .095, .045) * (.5 + crack), .85 * smoothstep(.93, .98, t));
  }
  return skin;
}

fn gvLeaf(v: Grove, view: vec3f, px: vec3f) -> GvSkin {
  let k2 = gvKind(v.id.y, 2u);
  let k3 = gvKind(v.id.y, 3u);
  let k7 = gvKind(v.id.y, 7u);
  let dead = step(2., v.id.z);
  let age = v.id.z - 2. * dead;
  let dice = v.id.w;
  let along = v.uv.y;
  let place = v.uv.z;
  let c = 2. * v.uv.x - 1.;
  // Detail needs a blade a few pixels wide.
  let clear = 1. - smoothstep(.12, .45, px.x);
  var n = normalize(v.n + v.fold * mix(c, sign(c) * min(1., abs(c) * 6.), clear));
  let above = dot(n, view) > 0.;
  n = select(-n, n, above);
  let tone = sat(.2 + .3 * sqrt(place) + .34 * (dice - .3) + .25 * (1. - age) + .1 * along);
  var paint = mix(k2.rgb, k3.rgb, tone);
  // Undersides are paler and dull.
  paint = mix(paint * vec3f(1.15, 1.1, 1.5) + vec3f(.012), paint, select(.35, 1., above));
  paint *=
    1. + clear * (.16 * sin(40. * c + 7. * dice) * (1. - abs(c)) + .5 * (1. - smoothstep(.04, .16, abs(c))));
  let tint = g.leafColor.x;
  paint *= vec3f(1. - .63 * tint, 1., max(.1, 1. + 1.69 * tint));
  let dry =
    smoothstep(
      1.07 - g.leafColor.y * .91,
      1.18 - g.leafColor.y * .63,
      .75 * place + .35 * along + .12 * (dice - .5) + .12 * age * g.leafColor.y,
    );
  let straw = vec3f(.38, .2, .05) * (.5 + .6 * dice);
  paint = mix(paint, straw, dry);
  let husk = mix(vec3f(.45, .31, .11), vec3f(.32, .25, .12), fract(9. * dice)) * (.65 + .7 * dice);
  paint = mix(paint, husk, dead);
  var through = mix(paint * vec3f(1.95, 1.5, .5) + vec3f(.012, .022, 0.), straw * .8, dry);
  through = mix(through, husk * .6, dead);
  // Little light reaches the heart of the crown.
  let open = mix(.42, 1., max(.75 * dead, smoothstep(0., .45, place))) * mix(1., .72, age * (1. - place));
  return
    GvSkin(
      paint,
      n,
      open,
      mix(.6, .36, select(0., 1., above) * (1. - dry) * (1. - dead)),
      k7.y * select(.35, 1., above) * (1. - dead) * (.25 + .75 * clear),
      through,
    );
}

fn gvStalk(v: Grove, round: vec3f) -> GvSkin {
  let dead = step(2., v.id.z);
  let up = v.uv.y;
  // Undergrowth is counted as kinds after the last palm.
  if (v.id.y > 5.) {
    return GvSkin(vec3f(.13, .2, .045) * (.8 + .4 * v.id.w), round, .5 + .4 * up, .5, .5, vec3f(0.));
  }
  let k3 = gvKind(v.id.y, 3u);
  let k7 = gvKind(v.id.y, 7u);
  var paint = mix(mix(k3.rgb, vec3f(.33, .37, .1), .55), vec3f(.62, .4, .06), k7.w);
  paint = mix(paint, vec3f(.17, .1, .05), smoothstep(.12, .02, up) * (1. - step(.5, k7.w)));
  paint =
    mix(
      paint,
      vec3f(.25, .17, .1) * (.6 + .6 * v.id.w),
      max(dead, smoothstep(.75, 1.1, g.leafColor.y + .2 * up)),
    );
  return GvSkin(paint, round, mix(.45, 1., smoothstep(0., .45, up)), .5, .6 * (1. - dead), vec3f(0.));
}

fn gvFruit(v: Grove, round: vec3f) -> GvSkin {
  let k8 = gvKind(v.id.y, 8u);
  let nut = v.id.z == 0.;
  // Coconuts ripen from green through orange to brown.
  let ripe = fract(v.id.w * 5.);
  let husk =
    mix(
      mix(vec3f(.17, .25, .035), vec3f(.45, .26, .04), smoothstep(.3, .55, ripe)),
      vec3f(.17, .1, .05),
      smoothstep(.7, .9, ripe),
    );
  let grain = noise(round.xz * 4. + vec2f(9. * v.id.w, 3. * v.uv.y));
  let paint =
    select(
      k8.rgb * (.55 + .9 * v.id.w),
      husk * (.75 + .5 * grain) * mix(.4, 1., smoothstep(.02, .16, v.uv.y)),
      nut,
    );
  return GvSkin(paint, round, select(.8, .62, nut), .4, select(.5, .8, nut), paint * .25);
}

fn gvBlade(v: Grove, view: vec3f, normal: vec3f, px: vec3f) -> GvSkin {
  let above = dot(normal, view) > 0.;
  var n = select(-normal, normal, above);
  let c = 2. * v.uv.x - 1.;
  let along = v.uv.y;
  let heart = v.id.y < 6.5;
  let strap = v.id.y > 7.5;
  let dice = v.id.w;
  // Veins leave the midrib and sweep to the tip.
  let count = select(select(26., 11., heart), 34., strap);
  let sweep = select(.1, .34, heart);
  let vein = count * (along - sweep * abs(c)) + .2;
  let clear = 1. - smoothstep(.16, .5, count * (px.y + 2. * sweep * px.x));
  let line = smoothstep(.36, .5, abs(fract(vein) - .5)) * clear * (1. - smoothstep(.8, 1., abs(c)));
  let rib = (1. - smoothstep(.03, .09, abs(c))) * (1. - smoothstep(.1, .3, 2. * px.x));
  let blot = noise(v.p.xz * 3. + vec2f(dice * 17., along * 2.));
  var paint =
    mix(
      vec3f(.018, .085, .014),
      vec3f(.085, .24, .03),
      sat(.15 + .55 * dice + .3 * (1. - v.id.z) + .3 * (blot - .5)),
    );
  if (strap) {
    paint = mix(paint, vec3f(.13, .3, .03), .45);
  }
  paint = mix(paint * vec3f(1.2, 1.1, 1.5) + vec3f(.01), paint, select(.3, 1., above));
  paint = mix(paint, vec3f(.23, .34, .09), .42 * line + .6 * rib);
  paint *= 1. - .14 * clear * cos(2. * PI * vein);
  let edge = smoothstep(.62, 1.05, .55 * abs(c) + .5 * along + .5 * (blot - .5));
  paint =
    mix(paint, vec3f(.32, .2, .05), edge * smoothstep(.75, 1.25, v.id.z + g.leafColor.y + .3 * (dice - .5)));
  let through = paint * vec3f(2.4, 1.8, .5) * (1. - .45 * line - .7 * rib);
  return
    GvSkin(
      paint,
      n,
      mix(.42, 1., smoothstep(-.1, .75, along + .35 * (1. - v.id.z))),
      .38,
      select(.3, .85, above) * (.3 + .7 * clear),
      through,
    );
}

fn gvLit(v: Grove, view: vec3f, skin: GvSkin, sheet: bool, px: vec3f) -> ZonePixel {
  var k = skin;
  let n = k.n;
  let sun = g.sun.xyz;
  let trunk = v.id.x == GV_BARK;
  if (gv.dress.x > 0.) {
    // Snow lies on whatever faces up, and sticks to one side of a trunk.
    let drift = noise(v.p.xz * 5. + vec2f(3. * v.p.y, 0.));
    let lies = smoothstep(.36, .66, n.y + .6 * (drift - .5) - .75 * (1. - gv.dress.x));
    let stuck = select(0., smoothstep(.75, 1.15, .5 + .5 * n.x + .7 * (drift - .3)) * gv.dress.x, trunk);
    let cover = max(lies * step(.001, gv.dress.x), stuck);
    k.paint = mix(k.paint, vec3f(.9, .9, .9), cover);
    k.through *= 1. - .8 * cover;
    k.rough = mix(k.rough, .75, cover);
  }
  // A thin leaf takes its light from the face toward the sun. The sun's map
  // shades the crown by itself once the crowns are in it.
  let direct = shadow(v.p + select(n * .02, sun * .04, sheet)) * mix(k.open, 1., .75 * gv.wind.w);
  let beam = lightColor() * direct;
  let behind = sat(dot(-n, sun));
  let toward = pow(sat(dot(-view, sun)), 5.);
  var lit =
    k.paint * (skyTint() * (.24 + .16 * n.y) * k.open
      + beam * .34 * sat(dot(n, sun))
      + lightColor() * .045 * k.open * (.5 - .5 * n.y))
      + beam * k.shine * ggx(n, view, k.rough, .036)
      + skyTint() * .05 * k.shine * k.open * pow(1. - sat(dot(n, view)), 4.);
  if (sheet) {
    lit +=
      k.through
        * g.leafColor.z
        * (beam * (.17 * behind + (.07 + .36 * behind) * toward) + skyTint() * .05 * k.open);
  }
  // Sunlit ground throws some warm light back on the shaded side of a trunk.
  if (trunk) {
    lit += k.paint * lightColor() * .07 * k.open * (.5 + .5 * dot(n, sun));
  }
  if (g.neonPalm.x > 0.) {
    // Leaflet tips together draw the edge of the frond.
    let width = g.neonPalm.w;
    let s = v.uv.y;
    let phase = 8.5 * v.uv.z;
    let bark =
      sat(1.4 - 3.9 * abs(dot(n, view)) / width) + .32
        * g.neonPalm.z
        * wireStroke(phase, 8.5 * px.z, .5 * width);
    let line =
      select(select(.7, .5 * s * s + .48 * g.neonPalm.z * (1. - abs(2. * v.uv.x - 1.)), sheet), bark, trunk);
    let ink = mix(phosphor(g.neonPalm.y), phosphor(g.neonHue.y), select(0., .5 * s * s, sheet));
    lit = luminous(lit, ink, .62 * sat(line), g.neonPalm.x);
  }
  return
    gradeSample(
      vec4f(
        atmospheric(
          v.p,
          gradeTarget(lit, g.plantGrade)
            + rig(v.p, n, view, k.paint, k.rough)
            + fireLight(v.p, n, view, k.paint, k.rough),
        ),
        select(35., 34., trunk),
      ),
      Z_PLANTS,
      v.p.y,
      gradeRain(v.p.y),
      0.,
      v.pos.xy,
    );
}

@fragment
fn groveFS(v: Grove) -> ZonePixel {
  let px = fwidth(v.uv) * g.sampling.x;
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let what = v.id.x;
  let sheet = what == GV_LEAF || what == GV_BLADE;
  let skin0 = normalize(v.n);
  var k: GvSkin;
  if (what == GV_BARK) {
    k = gvBark(v, skin0, px);
  } else if (what == GV_LEAF) {
    k = gvLeaf(v, view, px);
  } else if (what == GV_BLADE) {
    k = gvBlade(v, view, skin0, px);
  } else if (what == GV_FRUIT) {
    k = gvFruit(v, skin0);
  } else {
    k = gvStalk(v, skin0);
  }
  return gvLit(v, view, k, sheet, px);
}
