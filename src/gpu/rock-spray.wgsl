// The main curtain against rock. These replace the functions of the same
// names in falls.wgsl. A dyed sheet may use the same program without
// contact, even before the terrain has arrived.

// rock-contact.ts writes this over the hard floor's field, which such a
// scene doesn't have: strength, contacts, runs, the smoothed rock, then the
// placed rocks.
const ROCK_LANES = 33u;
const ROCK_GRID = 160u;

// Flight fraction and share of the water at the contact, the way the rock
// faces, the extra reach down it, how far it lifts the water, and
// whether the water ends on a shelf, above 1 before the end of its way.
// Own is 1 on a placed rock, where rock-water.wgsl draws the water that runs on.
struct RockHit {
  t: f32,
  cover: f32,
  n: vec3f,
  run: f32,
  lift: f32,
  shelf: f32,
  own: f32,
  stretch: f32,
}

// True only in the pipelines built for a placed rock, so water that breaks on
// the banks alone keeps exactly the code it had.
const ROCK_STANDS = false;

// One of the 44 vectors of a placed rock, laid out in rock-contact.ts.
fn placedRock(rock: u32, i: u32) -> vec4f {
  return floorField[1u + 2u * ROCK_LANES + ROCK_GRID * ROCK_GRID / 4u + 44u * rock + i];
}

fn rockAmount() -> f32 {
  return floorField[0].x;
}

// The banks' own rock stops all of its water. A placed one takes a share that
// grows with Rock spray.
fn rockHold(hit: RockHit) -> f32 {
  return hit.cover * mix(1., min(1., rockAmount()), hit.own);
}

// Neighboring lanes blend only when both hit the same surface. Otherwise the
// nearer lane decides.
fn rockHit(x: f32) -> RockHit {
  let lane = clamp((x + .5) * f32(ROCK_LANES - 1u), 0., f32(ROCK_LANES - 1u));
  // The last endpoint belongs exactly to the last lane. Clamp the pair,
  // leaving a weight of one at the edge rather than leaking its neighbor.
  let i = min(u32(lane), ROCK_LANES - 2u);
  let f = lane - f32(i);
  let a = floorField[1u + i];
  let b = floorField[2u + i];
  let lo = a.y * (1. - f);
  let hi = b.y * f;
  let same = 1. - smoothstep(.06, .12, abs(a.x - b.x));
  let k = mix(step(lo, hi), hi / max(.00001, lo + hi), same);
  let v = mix(a, b, k);
  let c = floorField[1u + ROCK_LANES + i];
  let d = floorField[2u + ROCK_LANES + i];
  let after = mix(c.xyz, d.xyz, f);
  var own = 0.;
  if (ROCK_STANDS) {
    own = mix(c.w, d.w, f);
  }
  let n = normalize(vec3f(v.z, sqrt(max(.01, 1. - v.z * v.z - v.w * v.w)), v.w));
  // The foam at the foot of the falls hides what lands low. Rock spray brings it out.
  let shown = mix(smoothstep(.42, .5, 6.48 * (1. - v.x * v.x)), 1., max(own, min(1., rockAmount())));
  // The water beside a rock stays behind while the water on it runs ahead.
  let stretch = abs(c.x - d.x) * (1. - min(1., 2. * min(a.y, b.y)));
  return RockHit(v.x, (lo + hi) * shown, n, after.x * shown, after.y * shown, after.z, own, stretch * shown);
}

fn rockCell(i: u32, j: u32) -> f32 {
  let k = ROCK_GRID * j + i;
  return floorField[1u + 2u * ROCK_LANES + k / 4u][k % 4u];
}

// Height of the rock at (x, z-y), as in terrain.ts. A quadratic spline over
// nine cells: its slope has no steps, so close water shows no flat facets.
fn rockTop(x: f32, d: f32) -> f32 {
  let q = (vec2f(x, d) - vec2f(-5., -7.)) * 20.;
  if (any(q < vec2f(1.)) || any(q >= vec2f(f32(ROCK_GRID) - 2.))) {
    return -1.;
  }
  let c = floor(q + .5);
  let f = q - c;
  let wx = vec3f(.5 * (.5 - f.x) * (.5 - f.x), .75 - f.x * f.x, .5 * (.5 + f.x) * (.5 + f.x));
  let wy = vec3f(.5 * (.5 - f.y) * (.5 - f.y), .75 - f.y * f.y, .5 * (.5 + f.y) * (.5 + f.y));
  let i = u32(c.x) - 1u;
  let j = u32(c.y) - 1u;
  var top = 0.;
  for (var v = 0u; v < 3u; v++) {
    top += wy[v] * dot(wx, vec3f(rockCell(i, j + v), rockCell(i + 1u, j + v), rockCell(i + 2u, j + v)));
  }
  return top;
}

fn rockSlope(x: f32, d: f32) -> vec3f {
  let r = .06;
  let nx = (rockTop(x - r, d) - rockTop(x + r, d)) / (2. * r);
  let nz = (rockTop(x, d - r) - rockTop(x, d + r)) / (2. * r);
  return normalize(vec3f(nx, max(.08, 1. - nz), nz));
}

// A clear sheet can share this program before or after a strike. Its
// three exits match the free sheet and must precede any contact reads.
// Lift the sheet onto the rock along (0,1,1), which keeps z-y. Past the
// contact it also slides outward, so it runs off the foot into the pool.
fn rockDrape(p: vec3f, x: f32, fall: f32, layer: f32) -> vec3f {
  if (g.cliffSurface.w > 0. || fall < .18) {
    return p;
  }
  let hit = rockHit(x);
  if (hit.lift <= 0.) {
    return p;
  }
  let past = sat((fall - hit.t) / max(.02, 1. - hit.t));
  var q = p;
  q.z += hit.run * past * past;
  // rock-water.wgsl carries it on over a placed rock.
  if (ROCK_STANDS && hit.own > 0.) {
    return p;
  }
  // Past the foot the end dips under the pool, so no edge shows above it.
  let top = rockTop(q.x, q.z - q.y);
  let rise = top + mix(-.1, .04 + .03 * layer, smoothstep(0., .1, top)) - q.y;
  // Water beside a wall, or far from the lanes that land, keeps its own path.
  let carried = hit.lift * smoothstep(-.3, -.05, rise);
  return q + vec3f(0., 1., 1.) * carried * .5 * (rise + sqrt(rise * rise + .0036));
}

// How close this fragment lies to the rock, 0 to 1.
fn rockNear(p: vec3f) -> f32 {
  return 1. - smoothstep(.09, .2, p.y - rockTop(p.x, p.z - p.y));
}

// Light the draped sheet by the rounded rock instead of its own triangles.
fn rockNormal(r: Ribbon, own: vec3f) -> vec3f {
  if (g.cliffSurface.w > 0. || r.source.x > .5 || r.coords.z < .18) {
    return own;
  }
  let cover = rockHit(r.coords.x).cover;
  if (cover <= 0.) {
    return own;
  }
  let near = rockNear(r.world) * smoothstep(0., .5, cover);
  if (near <= 0.) {
    return own;
  }
  let flat = own * inverseSqrt(max(1e-16, dot(own, own)));
  let round = rockSlope(r.world.x, r.world.z - r.world.y);
  return mix(select(-flat, flat, dot(flat, round) > 0.), round, near);
}

// The white burst at the contact, how much of the sheet is left below it, and
// how much of the pool's foam reaches it.
fn rockTear(r: Ribbon, strands: f32, front: f32, clump: f32) -> vec3f {
  let t = r.coords.z;
  if (g.cliffSurface.w > 0. || r.source.x > .5 || t < .18) {
    return vec3f(0., 1., 1.);
  }
  let hit = rockHit(r.coords.x);
  let past = t - hit.t + .03 * (front - .5) + .016 * (strands - .5);
  let hold = rockHold(hit);
  let burst = hold * smoothstep(-.03, .004, past) * (1. - smoothstep(.02, .13, past));
  let threads = smoothstep(.25, .75, .46 * strands + .3 * front + .24 * clump);
  // Only the front of the water volume lies on the rock. Its back would cut
  // through it in patches.
  let back = r.layer < .5 && r.feed < -.999;
  let left =
    select((.36 + .6 * threads) * select(1., .4 * (1. - smoothstep(.02, .06, past)), r.layer > .5), 0., back);
  if (ROCK_STANDS && hit.own > 0.) {
    // The sheet ends raggedly on the crown of a placed rock.
    let ragged = past + .07 * (front - .5) + .06 * (clump - .5) + .03 * (strands - .5);
    let mist = hold * smoothstep(-.09, -.005, ragged);
    // The water beside it frays into the gap instead of ending at a lane.
    let cut =
      smoothstep(
        .03,
        .97,
        hit.own + 3.4
          * hit.own
          * (1. - hit.own)
          * (.4 * strands
            + .3 * front
            + .3 * noise(vec2f(r.world.x * 17., clockCells(sceneSeconds(0.), 6., r.world.y * 5.)))
            - .5),
      );
    return vec3f(mist * cut, 1. - hold * cut * smoothstep(-.012, .03, ragged), 1.);
  }
  let dry = hold * smoothstep(0., .06, past) * smoothstep(-.02, .16, r.world.y - poolStage());
  // What ends on a shelf or before the next rise soaks away instead of stopping at an edge.
  let soak =
    min(1., hit.shelf)
      * smoothstep(0., .5, hit.cover)
      * smoothstep(.5, .97, hit.shelf * past / max(.02, 1. - hit.t) + .3 * (threads - .5))
      * smoothstep(.03, .12, r.world.y - poolStage());
  // Between the two the sheet tears open instead of hanging there like paper.
  let way = sat((t - hit.t) / max(.02, 1. - hit.t));
  let torn = smoothstep(.35, .9, hit.stretch * way * way);
  return
    vec3f(
      burst,
      (1. - soak) * (1. - torn) * mix(1., left, hold * smoothstep(0., select(.06, .012, back), past)),
      1. - dry,
    );
}

fn rockTakes(x: f32, family: f32, haze: bool) -> bool {
  if (g.cliffSurface.w > 0.) {
    return false;
  }
  let hit = rockHit(x);
  // With Rock spray off most drops still pass on to the pool.
  let share = mix(mix(.4, 1., min(1., rockAmount())), 1., hit.own);
  return hash(family + 79.) < rockHold(hit) * share * select(1., .6, haze);
}

// Falling drops end where the sheet lands.
fn rockCatch(x: f32, t: f32) -> f32 {
  if (g.cliffSurface.w > 0.) {
    return 0.;
  }
  let hit = rockHit(x);
  return rockHold(hit) * smoothstep(hit.t - .04, hit.t, t);
}

// One member of a family of droplets, thrown off the rock instead of the pool.
fn rockBurst(
  n: u32,
  x: f32,
  r: vec4f,
  seed: vec4f,
  shift: f32,
  haze: bool,
  radiusIn: f32,
  budget: f32,
) -> RockThrow {
  let hit = rockHit(x);
  let s = stream(0u);
  let family = f32(n / 4u) * 3.713;
  let force = sqrt(max(1., rockAmount()));
  let period = select(.3 + .5 * seed.y, .8 + .5 * seed.y, haze);
  let cycles = splashClock(shift / g.physics.z);
  let t = fract(hash(family + 66.) + .102 * r.y + clockRounds(cycles, period));
  let released = hit.t + t * period * g.fallPace.w;
  let pulse = flowPulse(shift - released * g.fallPace.z);
  let flow = sqrt(runoffFlow(hit.t) * pulse / 10.5);
  let h = hit.t * hit.t;
  let span = s.y * g.cascade.y * mix(.13 + .87 * flow, 1., g.ice.x) * (.94 + g.cascadePhase.w * h);
  let reach = (1.48 + .75 * flow) * g.impactAxis.w;
  var p = vec3f(s.x + span * x + (.19 + .38 * g.jetFlight.x) * h, s.z * (1. - h), s.w + hit.t * reach);
  var alpha = g.fx.z * min(1., flow) * pulse * (1. - g.ice.x);
  if (g.fallShape.x > 0.) {
    p = siteFlight(sculptFall(p, s, x, hit.t, span), x, hit.t, flow);
    alpha *= ribbonCoverage(x, hit.t, seed.xyz);
  }
  // The sheet ends on the risen pool, and so do the drops it throws.
  if (ROCK_STANDS) {
    p.y += poolStage() * h;
  }
  // The lane already ends on the crown of a placed rock.
  if (ROCK_STANDS && hit.own > 0.) {} else {
    p += vec3f(0., 1., 1.) * (rockTop(p.x, p.z - p.y) - p.y);
  }
  let strength = .57 + .79 * seed.x;
  if (haze) {
    let rise = t * (2. - t);
    let push = (.16 + .5 * seed.y + .3 * r.y) * rise * force;
    let size =
      .62
        * (.2 + .54 * t)
        * (.71 + .53 * r.w)
        * (.94 + .06 * budget)
        * hit.t
        * vec2f(.77 + .24 * g.plunging.y, .71 + .41 * seed.y);
    p +=
      hit.n * (.05 + push) + vec3f(
        (r.x - .5) * .5 * rise + g.jetFlight.x * .8 * t * t,
        .3 * rise * r.w - .25 * t * t,
        .1 * rise,
      );
    let billow =
      noise(vec2f(p.x * 1.54 - .46 * t * period * g.jetFlight.x, clockCells(cycles, -1.3, 1.9 * p.y)));
    alpha *=
      .8
        * .062
        * budget
        * g.optics.w
        * g.rebound.w
        * sin(PI * t)
        * strength
        * max(.14, .56 + .83 * (billow - .5))
        * force;
    return
      RockThrow(
        p,
        vec3f(0.),
        size,
        radiusIn,
        0.,
        2. * PI * seed.z + 1.23 * t * g.jetSpray.x,
        SPRAY_HAZE,
        alpha,
        t,
        period,
      );
  }
  // Lose most of the speed into the rock, keep the rest along the face and
  // spread it into a fan. The bead then falls past the point it left.
  var radius = radiusIn * (1.3 + 2.4 * r.w * r.w * r.w);
  p += hit.n * .04 + .07 * (r.xyz - .5);
  let arriving = vec3f(0., -2. * s.z * hit.t, reach) / max(.16, g.physics.z);
  let into = max(0., -dot(arriving, hit.n));
  let along = arriving + into * hit.n;
  let down = normalize(along + vec3f(0., -.001, .001));
  let across = normalize(cross(hit.n, down));
  let turn = 2. * PI * seed.z + .61 * (r.x - .5);
  let lift = (.14 + .42 * seed.y * seed.y + .12 * r.y) * into * force;
  let fan = (.08 + .24 * r.w) * length(arriving);
  let launch =
    g.rebound.x * (hit.n * lift + across * cos(turn) * fan + down * (.1 + .6 * sin(turn)) * fan) + vec3f(
      0.,
      .35 * lift + .4 * r.y,
      .4 * lift,
    );
  let fine = n % 4u == 1u || n % 4u == 2u;
  let bead =
    flyBead(
      DetachedBead(p, launch),
      t * period * g.physics.z,
      vec3f(g.physics.y, 0., 0.),
      select(beadDrag(radius), 3.4, fine),
    );
  p = bead.p;
  if (ROCK_STANDS && hit.own > 0.) {} else {
    p += vec3f(0., 1., 1.) * max(0., rockTop(p.x, p.z - p.y) + .01 - p.y);
  }
  alpha *=
    1.26
      * smoothstep(0., .05, t)
      * (1. - smoothstep(.55, 1., t))
      * smoothstep(0., .09, g.rebound.x)
      * smoothstep(0., .06, p.y - poolStage());
  if (!fine) {
    // Threads of torn water, drawn out along their flight.
    radius = (.003 + .006 * r.w * r.w) * (1. - .4 * t);
    return
      RockThrow(
        p,
        bead.velocity,
        vec2f(radius),
        radius,
        .011 * length(bead.velocity),
        0.,
        SPRAY_BEAD,
        1.7 * alpha,
        t,
        period,
      );
  }
  // The white skirt. Air stops these fine drops soon after launch.
  let away = g.vp * vec4f(bead.velocity, 0.);
  let spin = -atan2(away.x * g.screen.x / g.screen.y, away.y + .00001) + radians(g.flags.y) + g.lens.w * PI;
  let size =
    (.035 + .05 * r.w)
      * (1. + 3.4 * sqrt(t))
      * sqrt(flow)
      * vec2f(1., 1.15 + .16 * min(5., length(bead.velocity)));
  alpha *= .24 * sqrt(budget) * g.optics.w * g.rebound.w * strength * (1. - t) * (1. - t);
  return RockThrow(p, bead.velocity, size, radius, 0., spin, SPRAY_HAZE, alpha, t, period);
}
