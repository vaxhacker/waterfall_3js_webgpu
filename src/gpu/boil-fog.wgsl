// The bank of fog that falls turn to when they boil in mid-air. It starts as a
// skirt around the tearing sheet, flares out to a thick bank at the height where
// the last water goes, and hangs in rags below.
//
// Only falls that boil compile this file, after mist.wgsl. The bank goes through
// the same grids as the mist of the landing, and both can be there at once. It
// wraps functions of that file, which are called mistOwn… here.

struct BoilBank {
  start: vec3f, // middle of the sheet where it starts to boil
  wide: f32, // half its width where the last of it goes
  gone: vec3f, // middle of the sheet there
  reach: f32, // how far the fog billows out, in metres
  axis: vec2f, // along the sheet
  dense: f32, // light it takes out in each metre
  wind: f32, // speed of the air that carries it off
}

struct MistField {
  low: vec3f,
  high: vec3f,
  plume: MistPlume,
  feeds: array<vec4f, 4>,
  lanes: array<vec4f, 4>,
  rows: array<MistRow, 9>,
  bank: BoilBank,
}

// The river that made fog of this age, as a root with 1 for ordinary falls.
fn boilFed(age: f32) -> f32 {
  let feed = g.boilFeed;
  var q = mix(feed.x, feed.y, sat((age - .75) / 1.75));
  q = mix(q, feed.z, sat((age - 2.5) / 2.75));
  q = mix(q, feed.w, sat((age - 5.25) / 4.));
  return sqrt(max(0., q) / 10.5);
}

fn boilPlace() -> BoilBank {
  // The bank keeps its size until the fog of a stopped river has gone.
  let most = max(max(boilFed(0.), boilFed(2.5)), max(boilFed(5.25), boilFed(9.25)));
  let flow = max(.05, most);
  let l = mistRelease(0u, -.5, g.boil.z, flow);
  let r = mistRelease(0u, .5, g.boil.z, flow);
  let chord = r.xz - l.xz;
  var b: BoilBank;
  b.start = mistRelease(0u, 0., g.boil.y, flow);
  b.gone = .5 * (l + r);
  b.wide = max(.1, .5 * length(chord));
  b.axis = chord / max(.1, length(chord));
  b.reach = 1.75 * g.boil.w * pow(flow, .55) * mix(.55, 1., g.boil.x);
  b.dense = 6.5 * g.boil.x * min(1.25, sqrt(flow)) / sqrt(max(.4, g.boil.w));
  b.wind = g.physics.y;
  return b;
}

@compute @workgroup_size(1)
fn mistPlace() {
  mistOwnPlace();
  // Only the part that survives boiling feeds the veil at the landing.
  let veil = smoothstep(.03, .4, mistField.plume.flow);
  for (var i = 0u; i < MIST_ROWS; i++) {
    mistField.rows[i].veil = veil;
  }
  let b = boilPlace();
  mistField.bank = b;
  let ends = abs(b.axis) * (.8 * b.wide + .45 * b.reach) + 1.4 * b.reach;
  let drift = 1.6 * b.wind;
  let low = min(b.start, b.gone) - vec3f(ends.x, 1.2 * b.reach + .3, ends.y) + vec3f(min(0., drift), 0., 0.);
  let high =
    vec3f(b.gone.x, max(b.start.y + .3, b.gone.y + 1.1 * b.reach), b.gone.z)
      + vec3f(ends.x, .2, ends.y)
      + vec3f(max(0., drift), 0., 0.);
  // Without any mist from the landing the whole grid serves the bank.
  let landed = mistStrength() * (g.realLand.z + g.realLand.w) * mistMost(mistField.plume.life);
  if (landed <= .0001) {
    mistField.low = low;
    mistField.high = high;
  } else {
    mistField.low = min(mistField.low, low);
    mistField.high = max(mistField.high, high);
  }
}

// Where a point lies in the bank. x: metres of its reach to its edge, above 0 inside,
// y: 0 where the water starts to boil, 1 where it ends and more below, z: seconds that
// the fog has taken to get here, w: metres in front of the sheet.
fn boilAt(p: vec3f) -> vec4f {
  let b = mistField.bank;
  let v = (b.start.y - p.y) / max(.2, b.start.y - b.gone.y);
  // The sheet falls faster and faster while it moves out at one speed.
  let flight = (sqrt(sat(1. - p.y / MIST_DROP)) - g.boil.y) / max(.02, g.boil.z - g.boil.y);
  var q = p.xz - mix(b.start.xz, b.gone.xz, clamp(flight, -.2, 1.1));
  // Fog farther out has been in the wind for longer.
  let front = vec2f(-b.axis.y, b.axis.x);
  let far = length(q) / b.reach;
  q.x -= b.wind * .55 * min(2.6, far * far);
  let along = dot(q, b.axis);
  let ahead = dot(q, front);
  // It never spreads evenly. Slow gusts push one side out and let the other fall back.
  let gust = noise(vec2f(.42 * along + 3.7, clockCells(fallSeconds(0.), .11, 5.))) - .5;
  let away =
    length(vec2f(max(0., abs(along) - .8 * b.wide) / 1.3, ahead * select(1.5, 1.12, ahead > 0.)))
      / b.reach
      * (1. - .42 * gust);
  // A thin skirt hugs the tearing sheet and runs into a thick, round bank.
  let skirt = .05 + .45 * pow(smoothstep(.1, 1.05, v), 1.6) - away;
  let y = (p.y - b.gone.y) / b.reach - .1 - .3 * gust;
  let roll = .43 - length(vec2f(max(0., away - .55), y));
  let join = sat(.5 + (roll - select(-1., skirt, v < 1.05)) / .24);
  let inside = mix(select(-1., skirt, v < 1.05), roll, join) + .12 * join * (1. - join);
  let age = .4 + 3.2 * pow(away, 1.4) + 1.5 * max(0., -y);
  return vec4f(inside, v, age, ahead);
}

// The fog rolls: down with the water, out at the bottom and up again at its rim.
fn boilDrift(p: vec3f, at: vec4f) -> vec3f {
  let b = mistField.bank;
  let front = vec2f(-b.axis.y, b.axis.x);
  let side = clamp(dot(p.xz - b.gone.xz, b.axis) / (b.wide + .5 * b.reach), -1.4, 1.4);
  let near = sat(2.2 * at.x);
  let out = b.axis * (1.05 * side) + front * clamp(at.w / b.reach, -.2, 1.) * .95;
  return vec3f(out.x + .55 * b.wind * (1. - near), mix(.45, -1.1, near * near), out.y);
}

// The heads of the bank, as big as a person is tall, and their shape at this point.
fn boilHeads(p: vec3f, v: vec3f) -> vec4f {
  return mistEddy(p, v, vec3f(.17, .19, .17));
}

// The bank without its small billows, for the shade that one head casts on the next.
fn boilBulk(p: vec3f) -> f32 {
  let at = boilAt(p);
  if (at.x < -.5) {
    return 0.;
  }
  let big = boilHeads(p, boilDrift(p, at));
  return smoothstep(0., .22, at.x + .85 * (big.x - .5)) * smoothstep(.15, 1., at.y);
}

// Water in the air of the bank, 1 in its thick parts.
fn boilThick(p: vec3f, at: vec4f) -> f32 {
  if (at.y < -.2) {
    return 0.;
  }
  let v = boilDrift(p, at);
  // Under the bank hang rags that sink and dry up.
  var rags = 0.;
  let below = -(p.y - mistField.bank.gone.y) / mistField.bank.reach;
  if (below > .05 && at.x > -1.) {
    let strand = mistEddy(p, vec3f(.4 * v.x, -1.5, .4 * v.z), vec3f(.46, .13, .46));
    rags =
      .2
        * smoothstep(.5, .86, strand.x + .35 * (strand.y - .5) - .3 * below)
        * smoothstep(.05, .3, below)
        * smoothstep(-.8, -.25, at.x);
  }
  if (at.x < -.6) {
    return rags;
  }
  let big = boilHeads(p, v);
  let q = p + .4 * (big.zww - .5);
  let mid = mistEddy(q, v, vec3f(.47, .5, .47));
  let small = mistEddy(q + .12 * (mid.zww - .5), v, vec3f(1.25, 1.2, 1.25));
  let push = .85 * (big.x - .5) + .36 * (mid.x - .5) + .13 * (small.x - .5) + .1 * (small.y - .5);
  let edge = at.x + push;
  let body = smoothstep(0., .13, edge) * (.45 + .55 * smoothstep(.0, .4, edge));
  let haze = .03 * smoothstep(-.5, .2, at.x);
  // Around the upper sheet it is still thin enough to see the threads tear.
  return (body + haze) * smoothstep(.12, 1.02, at.y) + rags;
}

fn mistLands() -> bool {
  return mistField.plume.dense + mistField.plume.thin > 0.;
}

var<private> boilHere: f32; // the share of the mist at a point that comes from the bank

fn mistAir(p: vec3f, burst: f32) -> f32 {
  var own = 0.;
  if (mistLands()) {
    own = mistOwnAir(p, burst);
  }
  let at = boilAt(p);
  let bank = mistField.bank.dense * boilThick(p, at) * smoothstep(.03, .4, boilFed(at.z));
  boilHere = bank / max(.0001, own + bank);
  return own + bank;
}

fn mistShadow(p: vec3f, d: vec3f, steps: i32, first: f32) -> f32 {
  var sum = 0.;
  if (mistLands()) {
    sum = mistOwnShadow(p, d, steps, first);
  }
  let b = mistField.bank;
  var t = 0.;
  var h = first;
  for (var i = 0; i < steps; i++) {
    let at = boilAt(p + d * (t + .5 * h));
    sum += h * b.dense * .6 * smoothstep(-.12, .35, at.x) * smoothstep(.12, 1.02, at.y);
    t += h;
    h *= 1.7;
  }
  return sum;
}

fn mistRadiance(p: vec3f, sun: f32, above: f32, visible: f32, thick: f32, scatter: vec2f) -> vec3f {
  let share = boilHere;
  if (share < .01) {
    return mistOwnRadiance(p, sun, above, visible, thick, scatter);
  }
  // The slow block holds the shade of the whole bank. Looks into the heads
  // around this point add the shade that each casts on its neighbors.
  let dense = mistField.bank.dense;
  let toward = g.sun.xyz;
  let heads =
    dense * (.2 * boilBulk(p + .16 * toward)
      + .36 * boilBulk(p + .45 * toward)
      + .5 * boilBulk(p + .95 * toward));
  let roof = dense * (.3 * boilBulk(p + vec3f(0., .3, 0.)) + .4 * boilBulk(p + vec3f(0., .8, 0.)));
  let depth = .16 * sun + heads;
  let glare = mix(paleLight(lightColor()), lightColor(), .75);
  // Most light turns back near the surface. What goes deeper comes out dimmer and softer.
  let direct = .135 * exp(-1.15 * depth) + .04 * exp(-.22 * depth);
  // Toward the sun the thin rim lights up.
  let rim = .42 * scatter.x * exp(-1.5 * depth);
  let sky = mix(paleLight(skyTint()), skyTint(), .6);
  let open = .1 + .46 * exp(-.6 * roof - .1 * above);
  let pigment = pouredTint();
  let hint = mix(vec3f(1.), pigment / max(.05, max(pigment.r, max(pigment.g, pigment.b))), .12);
  let bank = hint * (glare * visible * (direct + rim) + sky * open);
  if (share > .99) {
    return bank;
  }
  return mix(mistOwnRadiance(p, sun, above, visible, thick, scatter), bank, share);
}

// The drops of this fog are too fine for a rainbow. It stays in the mist of what still lands.
fn spraySpectrum(view: vec3f, visibility: f32) -> vec3f {
  return sprayOwnSpectrum(view, visibility) * (1. - g.boil.x) * (1. - g.boil.x);
}

// The grid is too coarse for the finest curls. Find where this ray enters the bank
// and tear its edge there with fog of that place, which moves with the rest.
@fragment
fn boilLayerFS(q: MistQuad) -> ZonePixel {
  let dir = mistRay(q.uv);
  let w = mistBehind(q.pos.xy, dir);
  let v = mistBefore(q.uv, w, q.rect, q.span);
  if (v.a > .9994) {
    discard;
  }
  let ray = dir * vec3f(1., 1. - 2. * g.detail.z, 1.);
  let eye = scenePoint(g.eye.xyz);
  let at = (q.uv - q.rect.xy) / q.rect.zw;
  let end = sat(log(max(1., w / q.span.x)) / log(q.span.y));
  let half = mix(1., v.a, .45);
  var a = 0.;
  var b = end;
  for (var i = 0; i < 5; i++) {
    let m = .5 * (a + b);
    if (textureSampleLevel(mistVolume, linear, vec3f(clamp(at, vec2f(.004), vec2f(.996)), m), 0.).a > half) {
      a = m;
    } else {
      b = m;
    }
  }
  let p = eye + ray * mistSlice(.5 * (a + b), q.span);
  let b0 = mistPlaced.bank;
  let drift =
    vec3f(.55 * b0.wind, -.25, 0.) + vec3f(b0.axis.x, 0., b0.axis.y)
      * .8
      * clamp(dot(p.xz - b0.gone.xz, b0.axis) / (b0.wide + b0.reach), -1., 1.);
  let fine = mistEddy(p, drift, vec3f(1.6, 1.45, 1.6));
  let finer = mistEddy(p + .1 * (fine.zww - .5), drift, vec3f(3.6, 3.2, 3.6));
  let curl = .55 * (fine.x - .5) + .15 * (fine.y - .5) + .25 * (finer.x - .5) + .1 * (finer.y - .5);
  let depth = -log(max(.0005, v.a));
  // Thin edges tear, and thick fog only shows the curls on its face.
  let thin = exp(-.55 * depth);
  let drawn = depth * exp((.7 + 2.2 * thin) * curl);
  let cover = 1. - exp(-drawn);
  return
    gradeSample(
      vec4f(v.rgb / (1. - v.a) * (1. + .45 * curl * (1. - thin)), cover),
      Z_SPRAY,
      g.eye.y + dir.y * w,
      1.,
      1.,
      q.pos.xy,
    );
}
