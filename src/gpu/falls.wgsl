// Each ribbon is parameterized by flight time. Its leading edge is horizontal
// above the shelf and accelerates along the local gravity vector after release.
struct Ribbon {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) coords: vec3f,
  @location(2) layer: f32,
  @location(3) feed: f32, // metres upstream, then negative flight time. Other skins carry -1.
  @location(4) source: vec2f, // original stream index and unbent texture coordinate
  @location(5) ledge: vec4f, // delay, impact foam, film stretch, sideways travel
  @location(6) tongue: f32, // moving impact lobe of the arriving parcel
  @location(7) localY: f32, // height before the pool and sheet bend together
}

// Side streams that gather leave the lip closer to the main sheet. Once they
// fall, nothing can pull them sideways.
fn stream(i: u32) -> vec4f {
  let gather = g.fallShape.x * g.fallPath.w;
  if (g.channel.x > 0. || g.style.w == 12.) {
    // Keep all secondary jets inside the one outlet, even for a narrow lip.
    let lane = array<f32, 5>(0., -.405, .401, -.219, .178)[i];
    let width = array<f32, 5>(1., .17, .18, .2, .31)[i];
    let x = BRINK.x + lane * 3.9 * g.cascade.y * (1. - gather);
    return vec4f(x, width * 3.9, BRINK.y, sillZ(x, 0.));
  }
  var jet = freeOutlet(i);
  if (i > 0u) {
    jet.x = mix(jet.x, BRINK.x, gather);
  }
  return jet;
}

fn corner(id: u32) -> vec2f {
  return
    array<vec2f, 6>(
      vec2f(0., 0.),
      vec2f(0., 1.),
      vec2f(1., 1.),
      vec2f(0., 0.),
      vec2f(1., 1.),
      vec2f(1., 0.),
    )[id % 6u];
}

// Compress the last ripples on a fast approach so they cross the brink
// at the jet's speed. Change the spacing, keeping integrated travel intact
// through pauses and reversals. The spatial derivative is 1 + k/(1+d)^2,
// positive even on a short reach. Opposing independent currents stay free.
fn riverTravel(d: f32, flight: f32) -> f32 {
  let reach = (1.48 + .75 * sqrt(g.fluid.x / 10.5)) * g.cascade.z;
  let upstream = g.inlet.z * g.fallPace.z;
  let jet = reach * g.cascadePhase.z;
  let water = openWater();
  let k = water * clamp((upstream - jet) * jet / (jet * jet + .04), 0., 2.);
  return g.upstream.w + d + k * d / (1. + d) - flight * mix(2.4, reach * (1. + k), water);
}

// One obstacle field for the water mesh and its foam. Work in channel
// stations so the wake follows the bend even on a Horseshoe. Past the last
// row, measure the outgoing sheet along its launch direction in metres.
// xy: sideways displacement and lift, z: breaking water, w: sheltered gap.
fn lipRapids(x: f32, d: f32, t: f32) -> vec4f {
  if (g.lipFlow.x <= 0. || d > 2.85 || t > .46) {
    return vec4f(0.);
  }
  let moving = smoothstep(0., .68, abs(g.lipFlow.z)) * openWater() * smoothstep(.01, .7, g.fluid.x);
  if (moving <= 0.) {
    return vec4f(0.);
  }
  let exposure = moving * (1. - smoothstep(.17, .46, t));
  let station = d - t * max(.85, (1.48 + .75 * sqrt(g.fluid.x / 10.5)) * g.cascade.z);
  var result = vec4f(0.);
  var cover = 0.;
  for (var i = 0u; i < u32(g.lipFlow.y); i++) {
    let rock = g.lipStones[2u * i];
    let q = (vec2f(x, station) - rock.xy) / rock.zw;
    let direction = sign(g.lipFlow.z);
    let along = -direction * q.y;
    if (abs(q.x) > 3. || along < -2.3 || along > 5.8) {
      continue;
    }
    // The mesh supplies the high point and the tilt across the leading
    // face. A barely covered cut trips the current without opening a hole.
    let cut = g.lipStones[2u * i + 1u];
    let crown = smoothstep(-.025, .245, cut.x);
    let kick = smoothstep(-.125, .09, cut.x) * (.58 + .42 * crown);
    let lean = clamp(.74 * cut.y + .63 * direction * cut.w, -.78, .78);
    let close = smoothstep(.07, 4.3 + 1.36 * crown, along);
    let across = q.x - .34 * cut.y + lean * close;
    let side = abs(across);
    let front = along - direction * (.29 * cut.z + .49 * cut.w * across);
    let nose = front + (.56 + .48 * crown) - .42 * across * across;
    let flank = clamp(lean * across, -1., 1.);
    let bow = (1. - smoothstep(.06, .8, abs(nose))) * (1. - smoothstep(.32, 1.31, side));
    // One stronger streak peels off the high shoulder. Both broaden and
    // drift together in the lee. Merge neighbouring wakes without a seam.
    let bank = mix(.56, 1.06, crown) - .82 * close + .16 * flank;
    let shoulder = 1. - smoothstep(.05, .57 + .36 * close, abs(side - bank));
    let trail = shoulder * smoothstep(-.94, .49, front) * (1. - close);
    let split =
      crown
        * (1. - smoothstep(.18, .93, side))
        * (1. - smoothstep(.36, 2.65, along))
        * smoothstep(-.68, .1, along);
    let push = across * (1. - smoothstep(.49, 2.1, side)) * (1. - smoothstep(.15, 2.26, abs(front)));
    let scale = min(rock.z * g.jetSection.x, rock.w * 1.35) * kick;
    // Overlapping cuts share a standing wave. Stacking rocks in the
    // editor must not multiply the displacement of a single water row.
    cover += kick * max(max(bow, trail), max(abs(push), split));
    result.x += .36 * scale * push;
    result.y += scale * (.36 * bow + .21 * trail - .13 * split);
    let white = kick * sat((.52 + .18 * crown) * bow + (.86 + .43 * flank) * trail);
    result.z += (1. - result.z) * white;
    result.w = max(result.w, split);
  }
  return vec4f(result.xy / max(1., cover), result.zw) * exposure;
}

// Match riverColor on both feeds. Retain the split clock through every
// octave so the foam doesn't jump at the end of a clock block.
fn lipTravel(d: f32, t: f32, lane: f32) -> Fallen {
  if (g.channel.x > 0.) {
    return Fallen(riverTravel(d, t), 0., 0.);
  }
  return clockPaced(fallFlight(lane), -2.2);
}

// A standing crest stays at the stone while its small waves pass over it.
// Both sides of the release row, the back skin and detached beads use this.
fn lipDisplacement(x: f32, d: f32, t: f32, lane: f32) -> vec3f {
  let rapid = lipRapids(x, d, t);
  if (rapid.z == 0.) {
    return vec3f(rapid.xy, 0.);
  }
  let roll = noise(vec2f(43. * x, clockCells(lipTravel(d, t, lane), 4.1, 0.))) - .5;
  let head = rapid.y + rapid.z * roll * .14 * (.52 + .48 * select(g.channel.y, 1., g.channel.x < 0.));
  return vec3f(rapid.x, head, rapid.z * t * .44);
}

fn channelSurface(x: f32, d: f32) -> vec3f {
  if (d == 0.) {
    return channelHead(x);
  }
  let section = channelSection(d);
  let lateral = x * 2. * section.y;
  let q = vec2f(lateral * 1.78, riverTravel(d, 0.) * .56);
  let wave = noise(q) * .76 + .24 * noise(q * 2.1 + 1.27) - .5;
  let chop = .115 * min(2., g.upstream.y) * g.channel.y * sat(abs(g.inlet.z));
  let standing = riffle(d, x * 2.) * min(.18, .22 * g.inlet.y) * g.channel.y * sat(abs(g.inlet.z));
  // Trade the river chop for the lip's travelling ribs before release.
  // Extrapolating a whole crest wave into the jet left a frozen ridge.
  let dry = (1. - smoothstep(0., .35, g.fluid.x)) * (1. - smoothstep(0., .96, d));
  let level =
    section.z
      + standing
      + g.channel.w * smoothstep(0., 1.55, d)
      + chop * wave * smoothstep(0., 1.24, d)
      - .22 * dry;
  let worldX = section.x + lateral + siteCrest(x, d).x;
  return vec3f(worldX, level, channelZ(worldX, d));
}

fn inletTravel(d: f32) -> f32 {
  // The short seated feeder covers 2.49 m. Use metres per cycle on both
  // feeders to avoid a sudden speed change at the release row.
  let reach = (1.48 + .75 * sqrt(g.fluid.x / 10.5)) * g.cascade.z;
  return -d / max(.32, reach);
}

// The upper plunge accelerates to the sill, crosses the shelf, then starts
// a second ballistic arc from rest in the vertical direction.
fn siteFlight(p: vec3f, x: f32, t: f32, flow: f32) -> vec3f {
  let amount = g.fallShape.x;
  let h = sat(t * t);
  var q = p;
  if (g.fallSite.x > 0. || g.fallSite.y > 0.) {
    let rim = siteCrest(x, max(0., -t) * 7.);
    q += rim * vec3f(1. - .62 * h, 1., 1. - .38 * h);
    if (g.fallSite.x > 0. && t > 0.) {
      // A fast sheet clears the projecting rock face before drag turns
      // the jet downward. Keep the crest and pool endpoints unchanged.
      let thrust = min(1.92, (1.48 + .75 * flow) * g.cascade.z);
      q.z += amount * thrust * t * (1. - t) * (2. - t);
    }
  }
  if (g.fallSite.z > 0. && t > 0.) {
    let a = sat(t / .6);
    let b = sat((t - .6) / .14);
    let c = max(0., (t - .74) / .26);
    let y = BRINK.y - 4.79 * a * a - .05 * b - 1.64 * c * c;
    let z = 1.07 * a + 1.11 * b + .84 * c;
    let nominal = t * (1.48 + .75 * flow) * g.cascade.z * mix(1., .52, sqrt(g.ice.x));
    q.y += (y - BRINK.y * (1. - t * t)) * amount;
    q.z += (z - nominal) * amount;
    q.x += amount * (.17 * sin(PI * b) + x * .7 * sin(PI * b));
  }
  if (g.fallSite.w > 0. && t > 0.) {
    // Concentrate forward motion in the first part of the plunge.
    q.z += amount * 1.42 * (1. - exp(-6. * t)) * (1. - sat(t));
    q.x += amount * (.14 * sin(5. * t) * t + .09 * t * t * sin(23. * x));
  }
  return q;
}

// Work in drop height, so the waist stays at the requested level regardless
// of gravity. At the brink every displacement and its first derivative vanish.
fn sculptFall(p: vec3f, s: vec4f, x: f32, flight: f32, span: f32) -> vec3f {
  let h = sat(flight * flight);
  let focus = g.fallShape.w;
  let upper = smoothstep(0., focus, h);
  let lower = smoothstep(focus, 1., h);
  let scale = 1. + (g.fallShape.z - 1.) * upper + (g.fallShape.y - g.fallShape.z) * lower;
  let envelope = 4. * h * (1. - h);
  let spread = smoothstep(0., .34, h);
  let angle = 2. * PI * g.fallRibbons.z * h;
  let phase = 2. * PI * (x + .5) * g.fallRibbons.x;
  // Compress each pitch around its centre. This continuous map avoids
  // stretching triangles across discontinuous steps between adjacent jets.
  let fold = sin(phase) * g.fallRibbons.y * spread / (2. * PI * g.fallRibbons.x);
  let center = BRINK.x + (.19 + .38 * g.jetFlight.x) * h;
  // A side stream by itself falls straight down. The waist and the flare of the
  // main sheet would bend it in mid-air. One that has gathered spreads with it.
  let away = select(s.x - BRINK.x, 0., g.channel.x > 0. || g.style.w == 12.);
  let displacement =
    (p.x - center - away + span * fold) * min(2.5, scale) + away * besideScale(
      min(2.5, scale),
      g.fallPath.w,
      g.fallShape.x,
    );
  // The low spring has less than half the height of the sheet. With the whole
  // swing in it, that stream would snake across its neighbours.
  let height = select(1., s.z / BRINK.y, s.z < .5 * BRINK.y);
  let side = height * height * (g.fallPath.x * envelope + g.fallPath.z * sin(2. * PI * h));
  // Keep the slope of a pleat comparable across all outlets. Projecting
  // the full depth of the main folds on each narrow side stream turns
  // them edge-on, exposing a stack of overlapping strips.
  let pitch = mix(1., min(1., s.y / 3.63), select(0., openWater(), photoSheet()));
  let bow = g.fallPath.y * envelope + pitch * g.fallRibbons.w * spread * cos(phase);
  let q =
    vec3f(
      center + side + displacement * cos(angle),
      p.y,
      p.z + bow + 1.36 * tanh(.72 * displacement * sin(angle)),
    );
  return mix(p, q, g.fallShape.x);
}

fn ribbonCoverage(x: f32, flight: f32, grain: vec3f) -> f32 {
  let gap = g.fallRibbons.y * g.fallShape.x * smoothstep(.015, .31, flight * flight);
  let lane = (x + .5) * g.fallRibbons.x;
  let cuts = g.fallNotches;
  let d = abs(fract(lane) - .5);
  let wide = ribbonPixel * g.fallRibbons.x;
  var cover = 1. - smoothstep(.5 - .39 * gap, .55 - .39 * gap, d);
  if (wide > 0.) {
    cover = slitCoverage(.5 - d, .39 * gap - .025, .025, wide);
  }
  if (gap > 0. && (cuts.x + cuts.z + cuts.w) > 0.) {
    let notch = ribbonBreak(lane, g.fallRibbons.x, gap, cuts);
    // Carry a moving, fine-scale edge with the flow. The common feeder
    // row stays solid and the texture freezes with the simulation clock.
    let energy = min(1., gap * 3.4);
    let lift = smoothstep(.14, .78, flight);
    let tear = cuts.z * energy * lift;
    let streak = dot(grain - vec3f(.5), vec3f(.42, .24, .095));
    let within = fract(lane + .5) - .5;
    let pitch = within - notch.x;
    let edge = abs(pitch - tear * streak);
    let softness = .025 + .034 * tear;
    let frayed = notch.y + tear * .115 * (grain.y - grain.z);
    // Pin a wet core at joins between adjacent pitch cells.
    cover = max(slitCoverage(edge, frayed, softness, wide), smoothstep(.425, .498, abs(within)));
    if (cuts.w > 0. && notch.z < 1.) {
      // A thin broken spine suspended between adjacent ribbons. At low
      // flow only the broadest parts of a descending pulse survive.
      let feed = cuts.w * smoothstep(.015, .102, notch.y);
      let pulse = smoothstep(.47, .84, grain.z * .64 + grain.x * .36 + .48 * feed);
      let r = abs(pitch - notch.z - (.028 + .46 * tear) * streak);
      let core = min(.44 * notch.y, (.014 + .067 * feed) * (.23 + .77 * pulse));
      let thread = 1. - smoothstep(core - .014, core + .014, r);
      cover = max(cover, thread * pulse * sqrt(feed));
    }
  }
  // One ribbon keeps Victoria's wide brink but closes its four fixed slots.
  if (g.fallSite.y > 0. && g.fallRibbons.x > 1.) {
    let slit =
      min(min(abs(x + .29) * 27., abs(x + .087) * 66.), min(abs(x - .125) * 33., abs(x - .337) * 49.));
    cover *= mix(1., smoothstep(.34, 1., slit), g.fallShape.x * smoothstep(0., .24, flight));
  }
  return cover;
}

// Width of a pixel across the falls, for cuts thinner than that. Stays
// zero for spray, for the landing and with the new light off.
var<private> ribbonPixel: f32;

// Coverage at distance d from the middle of a slit of half width w with
// edges s soft, averaged over a pixel of width p. A slit thinner than the
// pixel takes its share of it. Point samples broke it into dots.
fn slitCoverage(d: f32, w: f32, s: f32, p: f32) -> f32 {
  let point = smoothstep(w - s, w + s, d);
  let size = min(w, s) + s;
  if (size <= 0. || 2. * p <= size) {
    return point;
  }
  let u = clamp(.5 + .5 * w / s, 0., 1.);
  let reach = max(w, 2. * s * u * u * u * (1. - .5 * u)); // half width with hard edges
  let shut = (min(reach, d + .5 * p) - max(-reach, d - .5 * p)) / p;
  return mix(point, 1. - clamp(shut, 0., 1.), min(1., 2. * p / size - 1.));
}

struct SyrupCord {
  side: f32,
  depth: f32,
  bead: f32,
  face: f32,
}

fn syrupSection(lane: f32, radius: f32, bead: f32, t: f32) -> SyrupCord {
  // The lane wraps from +.5 to -.5. While the film is joined, give
  // each fold a rounded trough with zero slope on both sides of that
  // boundary. A circular normal there would flip the reflection.
  let u = 2. * lane;
  let shoulder = 1. - u * u;
  let depth = .5 + .5 * shoulder * shoulder;
  let face = 1.5 * u * shoulder;
  // Keep the true radius for coverage. Once the lip lets go, draw
  // the film out into the same round cords as the gaps open.
  let side = lane / radius;
  let free = smoothstep(.33, .54, t);
  return
    SyrupCord(
      side,
      mix(depth, sqrt(max(0., 1. - side * side)), free),
      bead,
      mix(face, clamp(side, -1., 1.), free),
    );
}

fn syrupCord(x: f32, t: f32) -> SyrupCord {
  let travel = fallFlight(t);
  let pitch = x * g.syrup.z;
  let lane = syrupLane(pitch, travel);
  let bead =
    g.coiling.z * (.215 * sin(clockAngle(travel, 13.7, -2.4 * pitch)) + .118 * sin(
      clockAngle(travel, 23.4, 1.67 * pitch),
    ));
  let spread = 1. + .41 * smoothstep(.953, 1., t) * g.coiling.x;
  let radius = mix(.51, .293, smoothstep(.06, .75, t)) * (1. + bead) * spread;
  return syrupSection(lane, radius, bead, t);
}

// Approximate the second refraction at the far side of a rounded bead.
// Keep the environment fallback for reflected views and off-screen rays.
fn syrupBackdrop(p: vec3f, v: vec3f, n: vec3f, width: f32, ambient: vec3f, speed: f32) -> vec3f {
  if (g.brinkLight.z <= 0. || g.detail.z > 0.) {
    return ambient;
  }
  let normal = select(n, -n, dot(n, v) < 0.);
  let inside = refract(-v, normal, 1. / g.fluid.w);
  let exitNormal = normal - 2. * dot(normal, inside) * inside;
  let outside = refract(inside, -exitNormal, g.fluid.w);
  let sample = project(p + g.brinkLight.z * (width * inside + .71 * outside));
  let edge = min(sample, 1. - sample);
  let visible = smoothstep(.01, .074, min(edge.x, edge.y));
  let scene = textureSampleLevel(backdrop, linear, clamp(sample, vec2f(.001), vec2f(.999)), 0.).rgb;
  let back = mix(ambient, min(scene, vec3f(2.4)), visible);
  if (g.reveal.x != 1.) {
    return back;
  }
  let amount = zoneStrength(Z_SHEET, p.y, 1., speed);
  if (amount == 0.) {
    return back;
  }
  return mix(back, partnerLight(project(p), sample), amount);
}

// Normalize interpolation over the lanes that actually hit. An adjacent
// clear lane must not drag the impact point towards an unrelated surface.
struct Spill {
  base: u32,
  f: f32,
  weight: f32,
  hit: vec4f,
  lag: f32,
}

fn spill(slot: u32, x: f32) -> Spill {
  let lane = (x + .5) * 4.;
  let i = min(3u, u32(lane));
  let n = 30u * (slot - 1u) + 6u * i;
  let part = lane - f32(i);
  let lo = g.rockTrace[n + 1u].w * (1. - part);
  let hi = g.rockTrace[n + 7u].w * part;
  let f = hi / max(.00001, lo + hi);
  return
    Spill(
      n,
      f,
      lo + hi,
      mix(g.rockTrace[n], g.rockTrace[n + 6u], f),
      mix(g.rockTrace[n + 2u].w, g.rockTrace[n + 8u].w, f),
    );
}

fn runoffPoint(route: Spill, station: u32) -> vec3f {
  let n = route.base + station;
  return mix(g.rockTrace[n].xyz, g.rockTrace[n + 6u].xyz, route.f);
}

// Where the falls strike rock, rock-spray.wgsl replaces these six functions.
// As written here they leave the water alone.
struct RockThrow {
  p: vec3f,
  velocity: vec3f,
  size: vec2f,
  radius: f32,
  thread: f32,
  spin: f32,
  kind: f32,
  alpha: f32,
  t: f32,
  period: f32,
}

fn rockDrape(p: vec3f, x: f32, fall: f32, layer: f32) -> vec3f {
  return p;
}

fn rockNormal(r: Ribbon, own: vec3f) -> vec3f {
  return own;
}

fn rockTear(r: Ribbon, strands: f32, front: f32, clump: f32) -> vec3f {
  return vec3f(0., 1., 1.);
}

fn rockTakes(x: f32, family: f32, haze: bool) -> bool {
  return false;
}

fn rockCatch(x: f32, t: f32) -> f32 {
  return 0.;
}

fn rockBurst(
  n: u32,
  x: f32,
  r: vec4f,
  seed: vec4f,
  shift: f32,
  haze: bool,
  radius: f32,
  budget: f32,
) -> RockThrow {
  return RockThrow(vec3f(0.), vec3f(0.), vec2f(0.), radius, 0., 0., 0., 0., 0., 1.);
}

// The whole stream bends from side to side as it falls, in metres. Each bend
// travels down with the surges. Whole turns in 512 flights keep it from
// jumping when their clock starts again. It lands close to where it always did.
fn streamSway(fall: f32, flight: f32) -> f32 {
  let turn = 2. * PI * (flight - g.surgeForm.z) / 512.;
  let bend = sin(410. * turn + 1.3 * sin(97. * turn)) + .35 * sin(953. * turn);
  // Ice and other liquids show no surges, so they hang still.
  return
    .75
      * g.surgeKind.w
      * openWater()
      * (1. - whiteIce())
      * bend
      * fall
      * smoothstep(0., .5, fall)
      * (1. - .45 * smoothstep(.75, 1., fall));
}

struct SheetPoint {
  p: vec3f,
  clock: f32,
  source: vec2f,
  lag: vec4f,
  tongue: f32,
}

// The mesh and detached water sample this exact pre-warp path. History
// counts full flights since sampling, independent of display frame rate.
fn clearJetAt(t: f32) -> f32 {
  return g.clearJet.x * (1. - smoothstep(g.clearJet.y, g.clearJet.y + .17, t * t)) * (1. - g.ice.x);
}

fn sheetPoint(instance: u32, x: f32, t: f32, history: f32, lag: f32) -> SheetPoint {
  return sheetWhole(instance, x, t, history, lag);
}

fn sheetWhole(instance: u32, x: f32, t: f32, history: f32, lag: f32) -> SheetPoint {
  let upstream = g.channel.x > 0.;
  let slot = instance % 5u;
  let s = stream(slot);
  let resolved = photoSheet() && ingredientShare(0.) > 0.;
  let back = resolved && g.jetSpray.y > 0. && instance == 5u;
  let layer = select(f32(instance / 5u), 0., back);
  let fall = max(0., t);
  let frozen = g.ice.x;
  let speedLane = fbm(vec2f(9.2 * (s.x + x * s.y), layer * 3.21 + 5.));
  // Rows of the run lie closer together towards the bend.
  let run = hasRun(slot);
  let along = sat(-t / .34);
  let approach = select(along * 2.49, runBack(t), run);
  var laneTime = t;
  if (t < 0.) {
    laneTime = mix(t, inletTravel(approach), openWater());
  }
  laneTime *= 1. + .23 * g.striae.y * (speedLane - .5);
  // Sample a travelling parcel at an earlier epoch. Advance the phase
  // back by the same duration as its motion so a released fold persists.
  laneTime += history;
  let clock = releaseSeconds(laneTime);
  // Keep the number of beads constant along the fall even when the
  // viscosity changes. Their phase is the integrated displacement.
  // Beads of liquid metal can be slower than the falls, and the curtain sways
  // with them. A part that left earlier is less far behind the water, by lag.
  let beadTime = laneTime - lag;
  let advected = sheetClock(beadSeconds(beadTime * g.physics.z), fallFlight(laneTime), MESH);
  var rate = arrivalFlow(fall + history);
  if (twoCourses) {
    rate = runoffFlow(fall + history);
  }
  let feed = rate * releasePulse(clock);
  let flow = sqrt(feed / 10.5);
  let channel = noise(vec2f(x * 11. + s.x * 5., 13.));
  let overhang = (channel - 0.5) * g.cascade.w;
  let resin = ingredientShare(6.) + ingredientShare(3.);
  let neck = mix(1., 1. / sqrt(1. + fall * fall * g.resin.z), resin);
  // R² v stays constant along a round moving thread. Match syrupDraw at
  // the pool, using the local delayed discharge for a changing feed.
  let speedRatio = 2. * s.z * fall / ((1.48 + .75 * flow) * g.cascade.z * mix(1., .52, sqrt(frozen)));
  let draw = mix(1., inverseSqrt(sqrt(1. + speedRatio * speedRatio)), g.syrup.y * g.sugar.w);
  let width =
    draw
      * s.y
      * g.cascade.y
      * mix(0.13 + 0.87 * flow, 1., frozen)
      * (0.94 + fall * fall * g.cascadePhase.w)
      * neck;
  let visc = 1. / (1. + g.fluid.y * 0.64);
  let u = FallCells(x * s.y * 8. + instanceOffset(select(instance, 0u, back)), clockPaced(advected, 1.67));
  let clearJet = clearJetAt(fall);
  let rough = 1. - .964 * clearJet;
  let turbulence =
    rough
      * g.fallMotion.y
      * (fallFbm(u) - 0.5)
      * visc
      * g.cascade.w
      * (1. - .88 * sqrt(frozen))
      * g.hydraulic.x;
  let ledge = overhang * (0.32 + 0.36 * t);
  let ribs = fbm(vec2f((s.x + s.y * x) * 3.1, 3.9));
  let pulses = fallFbm(fallMoved(fallScaled(u, vec2f(.54, 1.76)), vec2f(ribs * 1.9))) - .5;

  let jet = rough * (noise(vec2f(u.x * .36, 13.8 + layer * 1.3)) - .5);
  var p =
    vec3f(
      s.x + width * x,
      s.z - fall * fall * s.z,
      s.w + ledge + t * (1.48 + flow * 0.75) * g.cascade.z * mix(1., .52, sqrt(frozen)),
    );
  p.x +=
    turbulence * (0.17 + fall * 0.99) + jet * 0.21 + fall * fall * 0.19 + g.jetFlight.x * fall * fall * 0.38;
  p.y += turbulence * 0.18 + layer * 0.045;
  p.z += jet * (0.58 + fall * 0.86) + turbulence * (0.26 + fall * 0.48) + layer * 0.17 + min(0., t) * 7.;
  let disintegrate = rough * g.fallMotion.y * g.cascade.w * visc * (1. - frozen);
  if (clearJet > 0.) {
    let wave =
      sin(clockAngle(clockScaled(advected, 7. + 4. * visc, MESH_WAVE), 1., 2. * x)) * .025 * g.clearJet.z;
    p.z += wave * clearJet * smoothstep(.0, .48, fall);
  }
  p.x += disintegrate * (t * t * pulses * .79 + (ribs - .5) * .26);
  p.z += disintegrate * (.54 * fall * pulses + (ribs - .5) * .76);
  p.y += ledge * (1. - fall) * 0.39;
  if (g.sugar.w > 0.) {
    // Broad syrup strands keep their cross sections as they stretch.
    // Suppress independent displacement of the three spray sheets.
    let arc =
      vec3f(
        s.x + width * x + (.19 + .38 * g.jetFlight.x) * fall * fall,
        s.z * (1. - fall * fall),
        s.w + t * (1.48 + .75 * flow) * g.impactAxis.w + min(0., t) * 7.,
      );
    p = mix(p, arc + vec3f(0., 0., .012 * layer), g.sugar.w * .97);
  }
  if (ingredientShare(0.) > 0. && fall > 0.) {
    let tumble = ingredientShare(0.) * (speedLane - .5) * g.cascade.w * (1. - frozen);
    p.z += tumble * fall * 1.8;
    p.x += fall * fall * (.74 * tumble + .28 * sin(x * 35. + s.x) * tumble);
    p.y += .065 * tumble * (1. - fall);
  }
  if (fall > 0. && ingredientShare(0.) > 0.) {
    let moving = currentFold(x, fall, advected, layer, s.x);
    let gate = select(smoothstep(0., .072, fall), smoothstep(0., .22, fall), upstream);
    p += moving * gate * ingredientShare(0.) * (1. - frozen) * g.fallMotion.y * g.cascade.w;
  }
  if (ingredientShare(0.) > 0. && fall > 0.) {
    // Displace the sheet with resolved bends. Keep the sub-mesh filaments
    // in shading so neighboring paths cannot cross dozens of times per row.
    let smoothTravel =
      FallCells(
        (s.x + x * s.y) * .89 + layer * 5.7,
        clockScaled(clockPaced(advected, 1.68), 1. / max(.49, g.breakupFlow.w), MESH_BENDS),
      );
    let longWave = fallNoise(smoothTravel) - .5;
    let knots = fallNoise(fallMoved(fallScaled(smoothTravel, vec2f(1.57, 2.14)), vec2f(longWave * .42))) - .5;
    let choppy = visc * g.cascade.w * g.fallMotion.y * (1. - frozen);
    let splay =
      (.08 + .26 * fall) * longWave * g.breakup.y + (.038 + .073 * abs(x)) * fall * knots * g.breakup.z;
    let ctr = s.x + width * x + .19 * fall * fall + .38 * g.jetFlight.x * fall * fall;
    let vel = t * (1.48 + .75 * flow) * g.cascade.z * mix(1., .52, sqrt(frozen));
    let rolling =
      vec3f(
        ctr + choppy * splay,
        s.z - fall * fall * s.z + .031 * layer + choppy * longWave * .073,
        s.w
          + vel
          + layer * .19
          + choppy * ((.24 + .37 * fall) * longWave * g.breakupFlow.x + knots * g.breakup.y * .146),
      );
    let strength = ingredientShare(0.) * (1. - frozen) * smoothstep(.0, .23, fall);
    p = mix(p, rolling, strength * vec3f(.94, .88, .86));
  }
  let projection = (1.48 + flow * .75) * g.cascade.z * mix(1., .52, sqrt(frozen));
  if (!upstream) {
    // Short feed seated inside the shelf. Previously the horizontal
    // sheet overshot the back of the cliff by up to several metres.
    var across = x * select(s.y, 3.9, slot == 0u) * g.cascade.y;
    var head = s.z + .031 * (ribs - .5) * g.brinkLight.x;
    if (run) {
      // Over the hump the water follows the rock and thins out to the sides.
      head +=
        runRise(approach) - smoothstep(.8, 2.6, approach) * (.07 * smoothstep(.3, .5, abs(x)) + .035 * sin(
          2.9 * (s.x + across),
        ));
      let water = runSection(approach);
      let arm = runArm(s.x, approach);
      across = select(arm.x - s.x + across * arm.y, water.x - s.x + 2. * x * water.y, slot == 0u);
    } else {
      head -= .255 * smoothstep(.31, .98, along);
    }
    let z = select(s.w + projection * t, s.w - approach, t < 0.);
    let seated = vec3f(s.x + across, head - fall * fall * s.z, z);
    let free = smoothstep(.0, .32, fall);
    p = mix(seated, p, free);
  } else {
    let across = (s.x - BRINK.x + x * s.y * g.cascade.y) / (3.9 * g.cascade.y);
    let start = channelHead(across) - siteCrest(across, 0.);
    let advance = t * (1.48 + flow * .75) * g.cascade.z * mix(1., .52, sqrt(frozen));
    let arc = start + vec3f(0., -start.y * t * t, advance);
    p = mix(arc, p, smoothstep(0., .43, t));
  }
  let stripe = x * s.y * g.cascade.y;
  if (slot == 0u && fall < .31) {
    let bedX = BRINK.x + 3.9 * x * g.cascade.y;
    p += sillCurrent(bedX, x, approach, laneTime, fall);
  } else if (resolved && !upstream && fall < .31) {
    // Bed the shallow side outlets against the stone as well. The last
    // strip rolls under the ledge, leaving no straight, exposed shelf.
    p += .63 * sillCurrent(s.x + stripe, x, approach, laneTime, fall);
  }
  if (resolved && fall > 0.) {
    let delta = crestPath(stripe, fall, laneTime, layer, s.x);
    p += delta * (1. - frozen) * ingredientShare(0.) * (.35 + .65 * g.cascade.w) * g.fallMotion.y;
    let ridge = waterRidge(s.x + stripe, laneTime);
    let choppy = openWater() * sat(g.fallMotion.y * g.cascade.w) * visc;
    let released = smoothstep(.026, .34, fall) * (1. - smoothstep(.84, 1., fall));
    let edge = smoothstep(.24, .5, abs(x));
    let reach = choppy * released * min(1., width * .53);
    p.x += reach * edge * g.breakup.z * (.47 * ridge.y + .14 * ridge.z);
    p.z += reach * g.breakup.y * (.47 * ridge.x + .06 * ridge.z);
  }
  let source = vec2f(f32(instance % 5u), select(p.x, s.x + stripe, resolved));
  if (g.fallShape.x > 0. && fall > 0.) {
    p = sculptFall(p, s, x, fall, width);
  }
  if (g.fallShape.x > 0.) {
    p = siteFlight(p, x, select(t, -approach / 7., run && t < 0.), flow);
  }
  var tongue = vec2f(.5, 0.);
  if (resolved) {
    let water = ingredientShare(0.) * (1. - frozen);
    if (slot == 0u && layer == 0. && g.jetSpray.y > 0.) {
      p += water * depthOffset(fall, x, feed, back, projection);
    }
    // The coarse air lanes share the impact fan's parcel clock. Carry
    // one value per vertex so the fan, spray and sheet follow the same
    // lobes without two more texture reads per transparent fragment.
    if (fall > .79 || slot == 0u) {
      let released = fallFlight(fall + history);
      tongue = impactTongue(stripe, released, flow);
      if (fall > .79) {
        p += water * impactFan(x, stripe, released, fall, layer, flow, tongue) * select(.56, 1., slot == 0u);
      }
    }
  }
  if (ingredientShare(2.) > 0. && t > 0.) {
    // Resolve the rounded front in geometry. The projected mask uses
    // the same travelled phase and cross-section at fragment frequency.
    let section = silverSection(x, fall, clockPaced(beadFlight(beadTime), 1.18));
    let band = 1. - smoothstep(.18, .47, g.bowTrim.z / g.detail.y);
    // The base of a high-tension free jet converges on the same
    // arrival span used to apply pressure to the pool. Keep the
    // designed turn, folded and split profiles on complex sheets.
    if
      (slot == 0u && g.fallRibbons.y == 0. && g.impactSpan.y + g.impactSpan.z == 0. && g.impactSpan.w == 0.)
    {
      let radius = landingRadius(flow, g.ice.x, g.impactSpan);
      let reach = g.impactAxis.w * (1.48 + .75 * flow);
      let centre = vec2f(-.53 + .38 * g.jetFlight.x, -3.26 + reach);
      let base = centre + g.impactAxis.xy * (2. * x * (radius - .11));
      let join = ingredientShare(2.) * (1. - frozen) * smoothstep(.83, .997, fall);
      let seated = mix(p.xz, base, join);
      p = vec3f(seated.x, p.y, seated.y);
    }
    let thickness = .41 * width / g.bowTrim.z * sqrt(max(0., section.y * section.y - section.x * section.x));
    p.z += thickness * band * ingredientShare(2.) * smoothstep(.01, .33, t) * (1. - frozen);
  }
  if (g.sugar.w > 0. && t > 0.) {
    let cord = syrupCord(x, fall);
    let bend = syrupBend(fall, s.x + .63 * x * g.syrup.z);
    let radius = min(.38, .29 * width / g.syrup.z) * (1. + cord.bead);
    let relief = smoothstep(0., .36, t) * g.syrup.y * radius * cord.depth;
    let fold = g.sugar.w * smoothstep(.86, 1., t) * sat(g.coiling.x) * (1. - g.syrup.x);
    p.x += bend.x;
    p.y *= 1. - .45 * fold;
    p.z += bend.y + (g.sugar.w + .39 * fold) * relief;
  }
  // The curtain continues behind rising water but must reach even the
  // lowest dry cell. Keep the upper flight and its release unchanged.
  if (g.checkTone.y > 0. && fall > .9) {
    p.y += floorSample(p.xz).x * smoothstep(.9, 1., fall);
  }
  // Keep the authored footprint and arrival clock. Rescale only the
  // gravitational drop as the free surface rises. A shelf route below
  // owns its own height and blends away this offset before touching rock.
  p.y += poolStage() * fall * fall;
  var deflection = vec4f(0.);
  if (slot > 0u && slot <= 3u && fall > .27 && g.rockLand[slot - 1u].z > 0.) {
    let route = spill(slot, x);
    let elapsed = fall - route.hit.w;
    // Settle flutter over the preceding eighth of a flight. Otherwise
    // the outer strands can clip the steep shoulder above the contact.
    let approachTime = .125;
    if (route.weight > 0. && elapsed > -approachTime) {
      let time = sat(elapsed / max(.015, 1. - route.hit.w));
      let j = min(4u, u32(time * 5.));
      let a = runoffPoint(route, j);
      let b = runoffPoint(route, j + 1u);
      let r = time * 5. - f32(j);
      // Hermite tangents through the inner knots. Use the segment's
      // own slope at the two endpoints so the last drop clears the lip.
      let left = select(runoffPoint(route, max(1u, j) - 1u), 2. * a - b, j == 0u);
      let right = select(runoffPoint(route, min(5u, j + 2u)), 2. * b - a, j == 4u);
      var path = mix(a, b, r) + .5 * r * (1. - r) * mix(2. * a - left - b, 2. * b - a - right, r);
      let drift = path.x - route.hit.x;
      // Fit the lip between the five paths. Moving along (0,1,1)
      // retains the projected point (x,z-y). Rejoin the free spray
      // by the second runoff interval and keep its arrival unchanged.
      let n = route.base;
      let ridge = vec3f(g.rockTrace[n + 3u].w, g.rockTrace[n + 4u].w, g.rockTrace[n + 5u].w);
      let weights = max(vec3f(0.), 1. - abs(4. * route.f - vec3f(1., 2., 3.)));
      // Chords can cut through a rounded crown. Fit a parabola through
      // the three interior samples, ignoring relief below one face cell.
      // The correction vanishes at every sample and on the outer quarters.
      let crown = max(0., ridge.y - max(.05, .5 * (ridge.x + ridge.z)));
      let lift =
        (dot(weights, ridge) + crown * weights.y * (1. - weights.y)) * (1. - smoothstep(0., .4, time));
      path += vec3f(0., lift, lift);
      // Carry a thin skin around the bend before the filaments separate.
      let before = min(0., elapsed);
      path += vec3f(0., -s.z * before * (fall + route.hit.w), before * projection);
      let later = smoothstep(.08, .73, time);
      let grain = sat(g.fallMotion.y * g.cascade.w) * (1. - frozen);
      let splash = sin(PI * sat((time - .035) * 3.2)) * (.37 + .63 * layer) * g.jetSpray.z;
      let seat = 1. - smoothstep(.005, .11, time);
      path.x += (.016 + .19 * later) * grain * (pulses + .54 * jet) + .23 * x * splash;
      path.y +=
        .033
          - .022 * seat
          + .019 * layer
          + .052 * grain * pulses * (1. - .76 * seat)
          + .069 * splash
          - .28 * smoothstep(1., 1.044, fall);
      path.z += .029 - .016 * seat + (.022 + .065 * later) * layer + (.041 + .31 * later) * grain * jet;
      let captured = route.weight * smoothstep(-approachTime, 0., elapsed);
      // Even a partially wetted lane adheres at the bend. Preserve its
      // volume and flight delay, releasing it over the first interval.
      let grip = captured + .83 * captured * (1. - captured) * (1. - smoothstep(.0, .2, time));
      p = mix(p, path, grip);
      // Neighboring paths can peel off different faces. The film between
      // them stretches thin, then tears, leaving the two streams intact.
      let k = n + j;
      let near = mix(g.rockTrace[k].xyz, g.rockTrace[k + 1u].xyz, r);
      let far = mix(g.rockTrace[k + 6u].xyz, g.rockTrace[k + 7u].xyz, r);
      let gap = length(far - near) - length(g.rockTrace[n + 6u].xyz - g.rockTrace[n].xyz);
      let stretch = smoothstep(.10, .60, gap) * 4. * route.f * (1. - route.f);
      deflection = vec4f(time * route.lag, 1. - smoothstep(.0, .21, time), stretch, drift) * captured;
    }
  }
  if (slot == 0u) {
    if (g.lipFlow.x > 0.) {
      p += lipDisplacement(x, approach, fall, laneTime);
    }
    p = rockDrape(p, x, fall, layer);
  }
  if (surgeKinds && g.surgeKind.w > 0.) {
    p.x += streamSway(fall, fall + history);
  }
  return SheetPoint(p, clock, source, deflection, tongue.x);
}

const twoCourses = true;

fn sheetJet(instance: u32, x: f32, t: f32) -> SheetPoint {
  return sheetPoint(instance, x, t, 0., 0.);
}

fn ribbonArrival(sheet: SheetPoint) -> f32 {
  return sheet.clock + sheet.lag.x * g.fallPace.z;
}

@vertex
fn fallsVS(@builtin(vertex_index) id: u32, @builtin(instance_index) sourceIndex: u32) -> Ribbon {
  return courseSheet(id, sourceIndex);
}

fn courseSheet(id: u32, sourceIndex: u32) -> Ribbon {
  // Fully gathered falls have no surviving secondary fragments. Compact
  // the draw to the three primary sheets and preserve their layer seeds.
  let instance = select(sourceIndex, sourceIndex * 5u, g.plunging.z > 0.);
  let m = u32(g.detail.y);
  let uv = vec2f(f32(id % (m + 1u)), f32(id / (m + 1u))) / f32(m);
  let upstream = g.channel.x > 0.;
  let main = upstream && instance == 0u;
  let resolved = photoSheet() && ingredientShare(0.) > 0.;
  let back = resolved && g.jetSpray.y > 0. && instance == 5u;
  // Both skins share the identical surface noise, release time and
  // silhouette. They separate along the normal after shaping.
  let layer = select(f32(instance / 5u), 0., back);
  // The scattering sheets are redundant behind a continuous viscous
  // surface. Keep one connected layer so the wet lip cannot draw twice.
  if ((g.sugar.w >= 1. || ingredientShare(2.) >= 1.) && layer > .5) {
    return Ribbon(vec4f(0., 0., -1., 1.), vec3f(0.), vec3f(0.), layer, 0., vec2f(0.), vec4f(0.), .5, 0.);
  }
  let x = uv.x - 0.5;
  // One row exactly on the crest, shared by both halves of the same mesh.
  // The original time parametrization need not land on zero at any quality.
  let row = id / (m + 1u);
  let lipRow = select(select(max(1u, m / 7u), 0u, upstream), m / 2u, main);
  if (main && row <= lipRow) {
    // Concentrate samples at the bend, especially on a long Low mesh.
    let u = f32(lipRow - row) / f32(lipRow);
    let d = g.channel.x * u * mix(.25, 1., u);
    let lane = inletTravel(d);
    let track = BRINK.x + 3.9 * x * g.cascade.y;
    var surface = channelSurface(x, d) + sillCurrent(track, x, d, lane, 0.);
    if (g.lipFlow.x > 0.) {
      surface += lipDisplacement(x, d, 0., lane);
    }
    let water = warp(surface);
    return
      Ribbon(
        clip(water),
        water,
        vec3f(x, releaseSeconds(lane), 0.),
        0.,
        d,
        vec2f(0., track),
        vec4f(0.),
        .5,
        surface.y,
      );
  }
  let distance = f32(row) - f32(lipRow);
  let uFree = select(.34 * distance / max(1., f32(lipRow)), 1.07 * distance / f32(m - lipRow), row >= lipRow);
  var t =
    mix(uFree, mix(uFree, sqrt(max(0., uFree)), .52), ingredientShare(0.) * smoothstep(.002, .28, uFree));
  // Only the first layer of each stream lies on the run.
  let run = hasRun(instance % 5u);
  let bed = run && instance < 5u;
  if (run && !bed) {
    t = max(0., t);
  }
  let sheet = sheetJet(instance, x, t);
  let p = warp(sheet.p);
  let fall = max(0., t);
  // The primary draw alone owns the surface through the turn.
  var feed = select(-1., -fall, instance == 0u || bed);
  if (bed && t <= 0.) {
    feed = runBack(t);
  }
  return
    Ribbon(
      clip(p),
      p,
      vec3f(x, ribbonArrival(sheet), fall),
      layer,
      feed,
      sheet.source,
      sheet.lag,
      sheet.tongue,
      sheet.p.y,
    );
}

fn instanceOffset(i: u32) -> f32 {
  return f32(i) * 14.37;
}

// Advect along the channel, so ripples turn with the banks. Use integrated
// travel rather than speed times age, which races as a speed LFO changes.
fn riverWake(p: vec2f) -> vec3f {
  var wave = vec3f(0.);
  for (var i = 0; i < 8; i++) {
    let hit = g.riverWakes[i];
    let age = g.eye.w - hit.z;
    let lifetime = age / g.wakeSize.z;
    if (hit.w <= 0. || age < 0. || lifetime > 2.1) {
      continue;
    }
    // The fixed-step river advects each centre before upload. A speed
    // change must never move a wake retroactively by age times speed.
    let q = p - hit.xy;
    let r = max(.001, length(q));
    let phase = r - age * sqrt(g.physics.x * .64) * g.wakeSize.y;
    let k = 18. / g.wakeSize.w;
    let energy = exp(-6. * g.wakeWave.x * phase * phase - 2.35 * lifetime);
    wave += vec3f(q / r * cos(k * phase), .5 + .5 * sin(k * phase)) * energy * sqrt(hit.w);
  }
  return wave * g.wakeSize.x * (1. - g.ice.x);
}

fn riverColor(r: Ribbon, s: f32) -> vec3f {
  let d = max(0., r.feed);
  // The run in front of falls without a river goes with the falling water.
  let run = g.channel.x < 0.;
  var lateral = r.source.y - BRINK.x;
  var travel = 0.;
  if (run) {
    travel = -clockWithin(clockPaced(fallFlight(releaseLane(r.coords.y)), 2.2), 51200.);
  } else {
    lateral = r.coords.x * 2. * channelSection(d).y;
    travel = riverTravel(d, max(0., -r.feed));
  }
  let bank = smoothstep(.13, .49, abs(r.coords.x));
  let drag = bank * g.streamBed.z;
  // A bounded side current keeps a long-running or modulated stream from
  // accumulating an arbitrarily stretched texture beside the bank.
  let track = vec2f(lateral, travel + drag * .63 * sin(.94 * lateral - .68 * travel));
  let sill = riffle(d, r.coords.x * 2.);
  let wake = riffle(d + .26, r.coords.x * 2.);
  let turbulence = g.upstream.x * g.channel.y;
  let chop = g.upstream.y * g.channel.y;
  let current = select(sat(abs(g.inlet.z)), .8, run);
  let broad = fbm(track * vec2f(1.36, .61)) - .5;
  let q = track * vec2f(3.41, 1.18) + broad * (1.48 * turbulence);
  let detail = fbm(q) - .5;
  let froth = fbm(q * vec2f(2.3, 1.76) + broad * 1.3);
  let slope = vec2f(broad + .46 * (froth - .5), detail) * (.11 + chop * .49) * (.22 + .78 * current);
  let disturbance = riverWake(r.world.xz);
  let normalRise = g.streamBed.x + (wake - sill) * g.channel.y * .59 * current;
  var n = vec3f(slope.x + .39 * disturbance.x, 1., slope.y + normalRise + .39 * disturbance.y);
  // Tip with the surface, down the run and round the bend.
  if (run) {
    n +=
      vec3f(
        0.,
        0.,
        .1 + .19 * d - 1.8 * max(0., d - 2.3) + .45 * (1. - smoothstep(0., .5, d)) + 6. * max(0., -r.feed),
      );
  }
  n = normalize(n);
  let v = normalize(scenePoint(g.eye.xyz) - r.world);
  let fres = schlick(.025, sat(dot(v, n)));
  // The run lies on the wet rock of the rim, darker than the gravel of a river.
  let gravel = material(r.world.xz * .21 + slope * .065, 0, 2.).rgb * select(1., .6, run);
  // Let light through the same core that reaches the launch row.
  let depth =
    max(
      0.,
      select(channelDraft(d), .6, run) * (1. - .68 * sill) + g.channel.w * smoothstep(0., 1.55, d),
    ) * (1. - .61 * bank);
  let transmit =
    exp(-(g.tint.w * 2.3 + g.streamBed.w * 1.82) * depth / max(.34, abs(dot(n, v)))) * mix(
      select(.57, .08, run),
      1.,
      smoothstep(.0, 1.31, d),
    );
  let phases = stirred(vec2f(lateral, -d));
  let tint = phaseTint(phases.weights);
  let sediment = mix(tint * .47, vec3f(.228, .14, .065), g.streamBed.w * .87);
  var body = mix(sediment, gravel * gravel * .68, transmit) * (.68 + .32 * s);
  if (stained()) {
    // The water runs thin and fast over the last two metres.
    let path =
      depth
        * mix(1., mix(.4, 1., smoothstep(0., 2., d)), g.stainForm.z)
        * (1. + 1. / max(.34, abs(dot(n, v))));
    let clean = stainWater(gravel * gravel * .68 * transmit, sediment * (1. - transmit), path, s);
    body = clean.bed * (.68 + .32 * s) + clean.body;
  }
  if (g.reveal.x == 1.) {
    let zone = select(Z_SHEET, Z_POOL, r.feed >= 0.);
    let strength = zoneStrength(zone, r.world.y, 1., abs(g.inlet.z));
    if (strength > 0.) {
      let rayIn = refract(-v, n, 1. / max(1.001, g.fluid.w));
      let hit = project(r.world + rayIn * depth / max(.29, abs(dot(n, rayIn))));
      body =
        mix(body, mix(sediment, partnerLight(windowUV(r.pos.xy), hit), pathGain(vec3f(transmit))), strength);
    }
  }
  var reflection = min(vec3f(2.47), sky(reflect(-v, n)));
  // The far hills would lie on dark water as thin yellow lines.
  if (stained()) {
    reflection = mix(reflection, min(vec3f(2.), stainMirror(reflect(-v, n), .42)), g.stainForm.z);
  }
  // The rim and what stands behind it hide the low sky from the run.
  // Its water has the light of the air above it, like the falls.
  if (run) {
    reflection *= mix(.4, 1., smoothstep(.05, .65, reflect(-v, n).y));
    let grey = vec3f(.3, .6, .1);
    let air = skyTint() / max(.01, dot(skyTint(), grey));
    body *= mix(vec3f(1.), air, .7);
    reflection =
      mix(
        reflection,
        dot(reflection, grey) * air * mix(vec3f(1.), tint / max(.01, max(tint.r, max(tint.g, tint.b))), .6),
        .65,
      );
  }
  let water =
    mix(body, reflection, min(select(.4, .26, run), .062 + fres * .64)) + min(
      vec3f(select(.91, .4, run)),
      ggx(n, v, .27, .021) * s * lightColor(),
    );
  let shore = smoothstep(.22, .48, abs(r.coords.x));
  let boil = smoothstep(.49, .88, froth + detail * .52 + broad * .34);
  let crest = (1. - smoothstep(-.04, 1.6, d + .47 * detail + .37 * broad)) * select(1., .35, run);
  let rapid = g.channel.y * (wake * 1.22 + sill * .69) * (.14 + 1.72 * boil);
  var foam =
    sat(
      g.upstream.z
        * current
        * ((shore * (.36 + drag * .5) + turbulence * .36) * boil
          + rapid
          + crest * (.074 + boil * .36 + detail * .32)),
    );
  if (run) {
    // Bubbles draw out into streaks as the water speeds up toward the bend.
    let drawn = noise(vec2f(8.3 * lateral + 1.9 * broad, .62 * track.y));
    // Falls that are not drawn like a photograph are pale from the edge down.
    let pale = select(1., 0., photoSheet());
    foam =
      sat(
        foam + g.fx.y * (.18 * pale + mix(.6, .9, pale)
          * smoothstep(.56, .86, drawn + .17 * (froth - .5))
          * (1. - smoothstep(mix(.2, 1.2, pale), 2.8, d))),
      );
  }
  var milk = skyTint() * (.62 + .61 * froth) + lightColor() * s * .071;
  if (stained()) {
    milk = stainMilk(milk, 1.6 * froth - .2);
    foam *= 1. - .7 * g.stainForm.y * g.stainForm.z * sat(crest);
  }
  var liquid = mix(water, milk, sat(foam + disturbance.z * (.31 + g.wakeFx.y)));
  if (stained()) {
    let shoal = stainShoal();
    if (shoal > 0.) {
      let clear = stainShallows(r.world, d, lateral, track, slope, v, depth, s);
      foam = mix(foam, clear.a, shoal);
      liquid = mix(mix(water, clear.rgb, shoal), milk, sat(foam + disturbance.z * (.31 + g.wakeFx.y)));
    }
  }
  if (otherLiquids()) {
    let sand = phaseShare(12., phases.weights);
    if (sand > 0.) {
      let dune = noise(track * 1.4);
      let quartz = noise(track * 116. / g.sand.x);
      let ripple = cos(track.y * 8.6 + 1.4 * dune);
      liquid =
        mix(
          liquid,
          tint
            * (1. - .48 * g.sand.y)
            * (.49 + .32 * quartz + .37 * dune + .12 * g.sand.w * ripple)
            * (.42 + .67 * s),
          sand,
        );
    }
    liquid = phaseEffluent(phases.weights, liquid, broad, detail, foam);
    if (g.sugar.w > 0.) {
      let weight = syrupWeight(phases.weights);
      let hue = syrupTint(phases.weights);
      let syrup = hue * (.12 + .23 * s + .14 * broad) + reflection * (.074 + .85 * fres) * g.coiling.w;
      liquid = mix(liquid, syrup, weight);
    }
    let metal = phaseShare(2., phases.weights);
    if (metal > 0.) {
      liquid = mix(liquid, silverBead(r.world, n, v, s), metal);
    }
    let lava = phaseShare(5., phases.weights);
    if (lava > 0.) {
      let age = .24 + .37 * (1. - exp(-d * .16));
      let pixel = length(g.eye.xyz - r.world) * g.sampling.x / max(1., g.screen.y);
      liquid = mix(liquid, lavaSkin(track * 1.48, age, pixel * 1.48) + .038 * reflection, lava);
    }
    if (phases.seam > 0.) {
      liquid += mixtureFoam(phases, noise(track * 13.));
    }
  }
  // The lamps on the falls shine on the run too.
  if (run) {
    liquid +=
      rig(r.world, n, v, liquid, .17) + strike(r.world, n, v, liquid) + fireLight(r.world, n, v, liquid, .15);
  }
  if (g.ice.x <= 0.) {
    return liquid;
  }
  // Frost stays anchored to the banks even while open water is moving.
  let sheet = vec2f(lateral, d);
  let grainIce = fbm(sheet * vec2f(2.24, 1.57));
  let seam = abs(noise(sheet * 1.83 + grainIce * .84) - .5);
  let cracks = 1. - smoothstep(.006, .034, seam);
  let air = sat(.06 + g.frost.y * (cracks * .72 + .45 * grainIce) + g.ice.z * .44 + .18 * shore);
  let blue = mix(vec3f(.031, .146, .26), vec3f(.57, .84, .96), air);
  let ice = blue * (skyTint() * .45 + s * lightColor() * .098) * (.69 + .65 * grainIce);
  let glaze = mix(ice, water, g.ice.w * (1. - air) * .56) + reflection * fres * .31;
  let cover = g.ice.x + g.ice.x * (1. - g.ice.x) * .88 * (grainIce - .5);
  return mix(liquid, glaze, smoothstep(.0, 1., cover));
}

// The moving sheet needs fewer octaves than static terrain. Integrate
// fine filaments across a pixel to avoid bright point noise in the distance.
fn flowNoise(uv: vec2f) -> f32 {
  return .59 * noise(uv) + .29 * noise(uv * 2.11) + .12 * noise(uv * 4.28);
}

// How far a picture along the falls moves on from pixel to pixel.
fn fallWidth(uv: vec2f, by: vec2f) -> f32 {
  return length(fwidth(uv * by));
}

fn thread(uv: vec2f, footprint: f32) -> f32 {
  let fade = 1. - smoothstep(.31, 1.7, footprint);
  let base = mix(.5, noise(uv), fade);
  let strand = mix(base, noise(uv * 2.1), .29 * fade * fade);
  if (realNow.y > 0.) {
    return mix(strand, realNow.x, realNow.y);
  }
  return strand;
}

// One material coordinate for the last metre of inlet and the first
// roll of the jet. Small glints and bubble rafts accelerate around the
// turn with the signed cycle clock. Do not blend two scrolling phases.
fn turnLight(r: Ribbon, face: vec3f, footprint: f32, visibility: f32, base: vec3f) -> vec3f {
  let t = r.coords.z;
  let cover =
    (1. - smoothstep(.012, .15, t))
      * (1. - smoothstep(.04, 1.24, r.feed))
      * openWater()
      * smoothstep(0., .35, g.fluid.x);
  if (cover <= 0. || !photoSheet()) {
    return base;
  }
  let lane = fallFlight(releaseLane(r.coords.y));
  let x = select(r.source.y, BRINK.x + 3.9 * r.coords.x * g.cascade.y, r.source.x < .5);
  let cut = sillGroove(x);
  let wave = noise(vec2f(2.7 * x + .47 * cut, clockCells(lane, 5.12, 0.))) - .5;
  let uv = fallMoved(FallCells(6.2 * x + .69 * cut, clockPaced(lane, 12.88)), wave * vec2f(1.37, 1.83));
  let ripple = fallNoise(uv) - .5;
  let cells =
    thread(
      fallAtOctaves(fallMoved(fallScaled(uv, vec2f(4.7, 1.93)), vec2f(2.6 * ripple))),
      footprint * 5.3,
    ) - .5;
  let frost =
    thread(
      fallAtOctaves(fallMoved(fallScaled(uv, vec2f(11.5, 6.7)), vec2f(2.73 * cells, 2.8 * ripple))),
      footprint * 11.9,
    ) - .5;
  let reach = g.cascade.z * (1.48 + .75 * sqrt(g.fluid.x / 10.5));
  let normal = normalize(vec3f(0., reach, 2. * g.jetSection.y * t));
  let geom = face * inverseSqrt(max(1e-16, dot(face, face)));
  let axis = mix(normal, select(-geom, geom, dot(geom, normal) > 0.), .57 * g.jetEdge.w);
  let n =
    normalize(
      axis + g.brinkLight.x * vec3f(.53 * ripple + .43 * cells + .24 * frost, 0., .45 * wave + .23 * cells),
    );
  let view = normalize(scenePoint(g.eye.xyz) - r.world);
  let f0 = pow((g.fluid.w - 1.) / (g.fluid.w + 1.), 2.);
  let fres = schlick(f0, abs(dot(view, n)));
  let rough = .101 + .15 * smoothstep(.025, .45, footprint);
  let skyLight = environment(reflect(-view, n), rough);
  let spec = visibility * lightColor() * ggx(n, view, rough, f0);
  let foam = smoothstep(.12, .46, wave * .33 + ripple * .68 + cells * .41 + frost * .22 + .081 * cut);
  var white = sat(g.fx.y * foam * (.53 + g.jetAir.y * .56));
  let glint = g.brinkLight.w * min(vec3f(1.4), spec);
  let streak = base * max(.12, .77 + .38 * wave + .48 * ripple + .47 * cells + .22 * frost);
  // Seen from the height of the edge a run would mirror the rock around it here,
  // as a strip of stone across the water.
  let film =
    mix(streak, min(vec3f(2.1), skyLight), sat(g.brinkLight.w * fres * select(.78, .16, g.channel.x < 0.)));
  var milk = skyTint() * (.49 + .39 * visibility + .47 * frost) + .075 * lightColor() * visibility;
  if (stained()) {
    milk = stainMilk(milk, frost + .6);
    white *= (1. - .7 * g.stainForm.y * g.stainForm.z) * (1. - .85 * stainShoal());
  }
  return mix(base, mix(film + glint, milk, white), cover);
}

// What the falling sheet, or the river on its way to it, hands to the finish.
struct FallsBody {
  color: vec3f,
  alpha: f32,
  river: f32, // share of the channel's own color
  turn: bool, // whether the glints of the turn lie on it
  unpainted: f32,
  visibility: f32,
  speed: f32,
  wet: f32,
}

// The solid scene alone. One texel stands for no picture of it.
@group(1) @binding(2) var solidDepth: texture_depth_2d;

// The skins of the falls hang some .17 m apart in front of the sheet that they
// belong to. A stone in between hides the sheet and used to leave their strands
// across bare rock. Return the share of a skin that stays.
fn skinLeft(r: Ribbon, across: vec3f) -> f32 {
  if (textureDimensions(solidDepth).x < 2u) {
    return 1.;
  }
  let ahead = vec3f(g.vp[0].w, g.vp[1].w, g.vp[2].w);
  let slope = dot(vec3f(g.vp[0].z, g.vp[1].z, g.vp[2].z), ahead);
  let reach = g.vp[3].z - slope * g.vp[3].w;
  let stone = reach / (textureLoad(solidDepth, vec2i(r.pos.xy), 0) - slope);
  let here = reach / (r.pos.z - slope);
  // How far behind this skin its sheet runs, along the same ray.
  let view = normalize(r.world - g.eye.xyz);
  let face = across / max(1e-9, length(across));
  let gap = .17 * r.layer * abs(face.z) / max(.5, abs(dot(face, view)));
  return smoothstep(.35, .85, (stone - here) / max(.001, gap * dot(view, ahead)));
}

// The time since the water left the lip, with its clock, for the materials that few
// pixels draw. Call it only in their branches: for every pixel it costs a tenth of
// a millisecond.
fn sheetTime(release: f32, syrupLane: f32, threads: bool) -> Fallen {
  var folds = clockPaced(beadFlight(releaseLane(release)), 1.18);
  if (!threads) {
    folds = foldClock(release);
  }
  return sheetClock(folds, fallFlight(syrupLane), SHEET);
}

fn withClock(uv: vec2f, phaseTime: Fallen, still: f32) -> FallCells {
  return FallCells(uv.x, clockLater(clockPaced(phaseTime, 1.74), uv.y - still));
}

// Ease the texture shear at a fork where neighboring lanes take
// different times to land. Keep the full delay for pulses and pressure.
const SPILL_SLIP = .23;

@fragment
fn fallsFS(r: Ribbon) -> ZonePixel {
  if (twoCourses) {
    course = select(0u, 1u, r.ledge.x > .5);
  }
  // Carry the streaks with the sheet so a twisted jet remains legible
  // through its crossing, even when seen nearly edge-on.
  let materialFlow = photoSheet() && ingredientShare(0.) + ingredientShare(2.) + ingredientShare(3.) > 0.;
  // Advect some of the streak with the lateral current. The rest keeps
  // its local scale even where one lane rounds a much longer shoulder.
  let track = mix(r.world.x - .24 * r.ledge.w, r.source.y, select(g.fallShape.x, 1., materialFlow));
  let lane = releaseLane(r.coords.y);
  // The place in the sheet counts from the lip. What the clock adds to it comes in
  // with each pattern, see carried. sheetTime has both in one.
  // The viscous film still moves across the shelf where drop height is zero.
  let syrupLane = select(lane, r.coords.z, r.coords.z > 0.);
  let phaseTime =
    mix(
      (lane - SPILL_SLIP * r.ledge.x) * select(g.physics.z, 1.18, materialFlow),
      1.61 * syrupLane,
      g.sugar.w,
    );
  let faceNormal = rockNormal(r, cross(dpdx(r.world), dpdy(r.world)));
  let waterPixel = max(length(dpdx(r.world)), length(dpdy(r.world))) * g.sampling.x;
  let uv = vec2f(track * 5. + r.layer * 36., phaseTime * 1.74);
  let footprint = g.sampling.x * g.striae.z * fallWidth(uv, vec2f(g.striae.x, .58));
  let cordPixel = min(.3, 1.6 * g.sampling.x * fwidth(r.coords.x) * g.syrup.z);
  let silverPixel = min(.76, 1.55 * g.sampling.x * fwidth(r.coords.x) * g.bowTrim.z);
  let bubblePitch = .27 / max(.0003, g.syrupCells.x);
  let airPixel =
    fallWidth(vec2f(r.coords.x * g.jetSection.x, phaseTime * 4.04), vec2f(bubblePitch)) * g.sampling.x;
  let neonPixel = vec2f(fwidth(r.coords.x), fwidth(lane)) * g.sampling.x;
  // A graphics driver pastes a function in at every call. One copy of the
  // river, its glints and the dye for both parts saves a third of the time
  // it takes to compile the falls.
  let run = wetRun();
  let feeder = (g.channel.x > 0. || run) && r.feed >= 0.;
  var body: FallsBody;
  if (feeder) {
    var cover = 1.;
    if (run) {
      // The run dries with the falls and fades with its side stream.
      cover = smoothstep(.01, .3, runoffFlow(0.));
      if (r.source.x > .5) {
        let share = g.entrain.w * (1. - smoothstep(.32, .87, g.fallShape.x * g.fallPath.w));
        cover *= mix(share, smoothstep(0., .35, share), smoothstep(0., .5, r.feed));
      }
      if (cover <= 0.) {
        discard;
      }
    }
    body = FallsBody(vec3f(0.), cover, 1., true, 0., shadow(r.world), select(abs(g.inlet.z), 1., run), 1.);
  } else {
    body =
      fallingSheet(
        r,
        track,
        lane,
        faceNormal,
        uv,
        syrupLane,
        materialFlow,
        waterPixel,
        footprint,
        cordPixel,
        silverPixel,
        airPixel,
        neonPixel,
      );
  }
  var color = body.color;
  if (body.river > 0.) {
    color = mix(color, riverColor(r, body.visibility), body.river);
  }
  if (body.turn) {
    color = turnLight(r, faceNormal, footprint, body.visibility, color);
  }
  var rapid = vec4f(0.);
  if (g.lipFlow.x > 0. && r.source.x < .5) {
    rapid = lipRapids(r.coords.x, max(0., r.feed), r.coords.z);
  }
  if (rapid.z + rapid.w > 0.) {
    // Foam forms at the stationary bow, then runs in broken streaks over
    // the drop. Use the integrated water clocks through pauses and reversals.
    let travel = lipTravel(max(0., r.feed), r.coords.z, lane);
    let at = FallCells(r.coords.x * g.jetSection.x * 6.8, clockPaced(travel, 2.41));
    let curl = fallNoise(fallScaled(at, vec2f(.58))) - .5;
    let line = fallNoise(fallMoved(at, vec2f(curl * 1.37)));
    let bubbles = fallNoise(fallMoved(fallScaled(at, vec2f(3.7, 2.3)), vec2f(line * 1.7)));
    let grain = mix(bubbles, .5, smoothstep(.018, .07, waterPixel));
    let air = smoothstep(.23, .84, line + .68 * (grain - .5) + .44 * curl);
    let froth = select(g.upstream.z, g.fx.y, g.channel.x < 0.);
    // Shear draws out thin seams at the edge of a boil. Bend them with
    // the displaced current, tearing gaps between the streaks. Beyond a
    // couple of pixels per strand, blend back into the broad whitewater.
    let detail = 1. - smoothstep(.014, .05, waterPixel);
    let comb =
      fallNoise(fallMoved(fallScaled(at, vec2f(2.57, 1.64)), vec2f(1.2 * curl + 3.4 * rapid.x, .83 * line)));
    let seam = 1. - smoothstep(.025, .215, abs(comb - .49 + .22 * (grain - .5)));
    let torn = detail * (seam - .36) * (.54 + .46 * air);
    let broken = smoothstep(.06, .44, rapid.z + .44 * curl + .29 * (grain - .5) + .17 * torn);
    let white =
      sat(
        g.lipFlow.w
          * froth
          * broken
          * rapid.z
          * (.19 + 1.42 * air + .68 * torn)
          * (.76 + .35 * select(g.channel.y, 1., g.channel.x < 0.)),
      );
    var milk =
      skyTint() * (.49 + .32 * body.visibility + .56 * grain + .12 * torn) + .073
        * lightColor()
        * body.visibility;
    if (stained()) {
      milk = stainMilk(milk, grain);
    }
    color = mix(color, milk, white);
    // Thin the water behind the exposed noses. Strands reunite below.
    body.alpha *= 1. - smoothstep(.23, .87, rapid.w + .23 * (.5 - line)) * (1. - .42 * air);
  }
  var painted = mix(waterPaint(color), color, body.unpainted);
  if (g.neon.z > 0.) {
    painted =
      neonFalls(painted, r.coords.x, beadFlight(lane), select(r.coords.z, 0., feeder), r.layer, neonPixel);
  }
  var across = r.coords.x;
  if (g.dyeC.w > 0. && r.source.x > .5 && !feeder) {
    let slot = stream(min(4u, u32(round(r.source.x))));
    across = (slot.x - BRINK.x + r.coords.x * slot.y * g.cascade.y) / (3.9 * g.cascade.y);
  }
  // The run is graded with the falls that it feeds.
  let zone = select(Z_SHEET, Z_POOL, feeder && !run);
  let stained =
    dyeLayer(
      painted,
      zone,
      r.world,
      body.wet,
      body.speed,
      r.pos.xy,
      vec2f(across, select(g.dyeB.w * r.coords.z, -r.feed, feeder)),
      waterPixel,
      false,
      body.unpainted,
    );
  if (!feeder && r.layer > .5) {
    body.alpha *= skinLeft(r, faceNormal);
  }
  return zonePixel(vec4f(stained, body.alpha), zone);
}

// A warped lake can dip below the old horizontal cut. Keep moving magma
// down to the lake and fade only the submerged end of the mesh (1.07).
// The pool pass resolves the visible contact against the actual surface.
fn lavaToe(y: f32, cut: f32, flight: f32, molten: f32) -> f32 {
  let clipped = select(0., 1., y >= cut);
  return mix(clipped, 1. - smoothstep(1.02, 1.07, flight), molten);
}

// The last side stream springs from a ledge far below the rim.
fn hasRun(slot: u32) -> bool {
  return g.channel.x < 0. && slot < 4u;
}

// Syrup, metal, plasma and oil keep their own look on the run.
fn wetRun() -> bool {
  if (g.channel.x >= 0.) {
    return false;
  }
  let w = batchShares();
  return syrupWeight(w) + phaseShare(2., w) + phaseShare(3., w) + phaseShare(4., w) < .5;
}

// Keep folds legible as the water gets brighter. Compress only the excess
// over diffuse white, with a gentler shoulder for the crest of each fold.
// A single gain preserves hue and keeps the response monotone at every crest.
fn foldLight(rgb: vec3f, crest: f32, strength: f32) -> vec3f {
  let y = dot(rgb, vec3f(.21, .72, .07));
  let excess = max(0., y - 1.15);
  let valley = 1. - smoothstep(.12, .85, crest);
  let shoulder = excess / (1. + (.13 + .48 * valley) * excess);
  let gain = (1. + .13 * crest - .39 * valley) * (1. - (excess - shoulder) / max(.001, y));
  return rgb * mix(1., gain, strength);
}

// A channel at the lip should not paint a dark stripe all the way to
// the pool. Let the two moving scales of the sheet take over as it falls.
// Keep the original masks for ice and for the other materials.
fn sheetStreak(lip: f32, front: f32, swirl: f32, age: f32, water: f32) -> f32 {
  let travel = smoothstep(.07, .77, age) * water;
  let packet = .5 + .78 * (front - .5) + .52 * (swirl - .5);
  return smoothstep(.25, .61, mix(lip, packet, travel));
}

// At small gaps the two sides exchange spray. A moving patch of foam
// spans most of a slit, with occasional glimpses of the rock behind it.
// Keep the brink and the wider gaps between separate jets.
fn ribbonSpray(cover: f32, gap: f32, age: f32, parcel: f32, water: f32) -> f32 {
  let near = 1. - smoothstep(.12, .18, gap);
  let drift = smoothstep(.11, .43, age) * smoothstep(.18, .53, parcel);
  return mix(cover, 1., .95 * near * drift * water);
}

// An airborne fold carries a patch of whitewater with it. Keep the feed
// and splash ends unchanged. The envelope peaks at half air by volume,
// where the existing clear core and aerated skin are both visible.
fn foldFront(front: f32, ridge: f32, t: f32, gas: f32, strength: f32) -> f32 {
  let free = smoothstep(.026, .34, t) * (1. - smoothstep(.84, 1., t));
  let contrast = 4. * gas * (1. - gas);
  let crest = smoothstep(-.29, .29, ridge);
  return mix(front, crest, .84 * free * contrast * strength);
}

fn fallingSheet(
  r: Ribbon,
  track: f32,
  lane: f32,
  faceNormal: vec3f,
  uv: vec2f,
  syrupLane: f32,
  threads: bool,
  waterPixel: f32,
  footprint: f32,
  cordPixel: f32,
  silverPixel: f32,
  airPixel: f32,
  neonPixel: vec2f,
) -> FallsBody {
  return
    sheetUnbroken(
      r,
      track,
      lane,
      faceNormal,
      uv,
      syrupLane,
      threads,
      waterPixel,
      footprint,
      cordPixel,
      silverPixel,
      airPixel,
      neonPixel,
    );
}

fn sheetUnbroken(
  r: Ribbon,
  track: f32,
  lane: f32,
  faceNormal: vec3f,
  uv: vec2f,
  syrupLane: f32,
  threads: bool,
  waterPixel: f32,
  footprint: f32,
  cordPixel: f32,
  silverPixel: f32,
  airPixel: f32,
  neonPixel: vec2f,
) -> FallsBody {
  if (g.ice.x > .999) {
    discard;
  }
  let pulse = releasePulse(r.coords.y);
  let discharge = runoffFlow(min(1., r.coords.z) + r.ledge.x) * pulse;
  let cut = -.22 * (ingredientShare(0.) + g.sugar.w) - .44 * ingredientShare(2.);
  let molten = select(ingredientShare(5.) * (1. - g.ice.x), 0., g.detail.z > 0.);
  // The sheet and pool share a local datum. Keep the planar reflection
  // clipped in world space even when the main view bends the water.
  let toeY = select(r.localY, r.world.y, g.detail.z > 0.);
  let toeCoverage = lavaToe(toeY, cut, r.coords.z, molten);
  if ((discharge <= 0.01 && g.ice.x < 0.01) || toeCoverage <= 0.) {
    discard;
  }
  let t = r.coords.z;
  let p = r.world;
  let visc = 1. / (1. + g.fluid.y * 0.64);
  let curl = g.striae.w * visc;
  let packet = (uv * vec2f(.53, 4.62) + vec2f(0., 3. * r.layer)) / g.entrain.z;
  let front = flowNoise(carried(packet + vec2f(.42 * t, t), FRONT));
  let swirl = flowNoise(carried(uv * vec2f(.92, 1.94) + vec2f(t, t * 3. + .73 * front), SWIRL));
  let bend = (swirl - .5) * (.84 + .67 * t) + curl * (front - .5) * (.36 + 1.38 * t);
  let warpUV = uv + vec2f(bend * visc, curl * .13 * (front - .5));
  var strands = thread(carried(warpUV * vec2f(4.86 * g.striae.x, 2.54), STRANDS), footprint * 4.86);
  var fine = thread(carried(warpUV * vec2f(13. * g.striae.x, 7.75), FINE), footprint * 13.);
  var clump = flowNoise(carried(warpUV * vec2f(1.07, 1.04) + front * .73, LUMPS));
  let form = realForm();
  let shaped = photoSheet() && r.feed < 0. && any(form > vec3f(0.));
  var water: RealWater;
  if (realFalls && shaped) {
    water =
      realWater(
        track,
        t + r.ledge.x,
        t,
        vec2f(waterPixel, realShutter()),
        form,
        vec2f(g.realLand.y, g.realClump.z),
      );
    let marks = realMarks(vec3f(strands, fine, clump), water, form, t);
    strands = marks.x;
    fine = marks.y;
    clump = marks.z;
  }
  let foam = sat((swirl * 0.22 + strands * 0.52 + fine * 0.26 - 0.335) * 2.8 + t * 0.22);
  // A side stream leaves through a notch in the rim and fills out below it.
  // At its full width the rock would cut it off along a straight line.
  var brim = abs(r.coords.x);
  // Beside a run it has a notch as wide as itself, see runArm.
  if
    (r.source.x > .5
      && t < .46
      && (g.channel.x == 0. || (g.channel.x < 0. && r.source.x > 3.5))
      && g.style.w != 12.)
  {
    brim /= mix(.5, 1., smoothstep(-.06, .4, t + .2 * (front - .5) + .12 * (strands - .5)));
  }
  let edge = (1. - smoothstep(0.39, 0.5, brim));
  let phases = stirred(vec2f(track, 6.48 - p.y));
  let waterPart = phaseShare(0., phases.weights);
  let photoWater = waterPart > 0. && photoSheet();
  // A fixed noise row casts dark lanes from the lip to the pool.
  // Follow the advancing front on joined, illustrated water only.
  let joined = g.fallShape.x == 0. || (g.fallRibbons.y == 0. && g.fallSite.y == 0.);
  let plain = g.scene.w == 0. && g.blend.x == 0. && !dosed() && g.ice.x == 0. && !stained() && g.dyeC.w == 0.;
  let free = g.clearJet.x == 0. && g.jetFlight.w == 0. && g.neon.z == 0. && g.reveal.x != 1.;
  let drawn = plain && joined && free && !photoWater && r.source.x < .5;
  let carry = select(0., smoothstep(.045, .33, t), drawn);
  let sideways = carry * (1.5 * (front - .5) + .84 * (swirl - .5));
  let rolling = carry * (1.3 * (swirl - .5) - 1.6 * (front - .5) + 4.1 * t);
  // The wider sampling area has a brighter mean than the lip row.
  let lipDepth =
    flowNoise(vec2f(track * 3.1 + t * .23 + .46 * front + sideways, 8.5 + rolling)) - .09 * carry;
  let streak = sheetStreak(lipDepth, front, swirl, t, select(0., waterPart * (1. - g.ice.x), photoWater));
  let liquidAlpha =
    sat((clump * 0.48 + strands * 0.52 - 0.29 - r.layer * 0.097) * 4.9) * edge * (0.33 + streak * 0.67);
  let ice = g.ice.x;
  // Ice grows fastest at the margins, leaving a continuous central
  // discharge. A broad frozen seam spans adjacent layers. Thin vertical
  // cutouts on each layer used to turn the curtain into strips of paper.
  var open = 1.;
  if (ice > .01) {
    let bank = smoothstep(.18, .51, abs(r.coords.x));
    let seam = noise(vec2f(r.coords.x * 11.7, 5. + .17 * r.layer));
    let gaps = noise(vec2f(r.coords.x * 37. + .19 * seam, p.y * .84 + 4.47 * r.layer));
    let thawLine = .59 + .29 * (1. - bank) + .38 * (seam - .5) + .24 * (gaps - .5);
    open = smoothstep(ice - .2, ice + .21, thawLine) * (1. - smoothstep(.83, 1., ice));
  }
  var alpha = liquidAlpha * min(1., pulse * 3.) * open;
  let resin = phaseShare(3., phases.weights) + phaseShare(6., phases.weights);
  let gritWeight = phaseShare(12., phases.weights);
  let metal = phaseShare(2., phases.weights);
  var capillary = vec3f(0.);
  if (metal > 0.) {
    capillary = silverCord(r, clockPaced(beadFlight(lane), 1.18), silverPixel);
    let cover = (1. - smoothstep(.469, .498, abs(r.coords.x))) * capillary.z * open * min(1., pulse * 3.);
    alpha = mix(alpha, cover, metal);
  }
  if (resin > 0.) {
    let w = r.coords.x * mix(18., 6., sat(r.layer * .44)) + r.layer * .23;
    let cord = sin(w * PI + 1.42 * swirl + g.resin.z * t * .67);
    let strand = smoothstep(.33, .51, abs(cord) + .31 * (clump - .5));
    let oilPhase = phaseShare(3., phases.weights);
    let closure = (1. - smoothstep(.18, .84, t)) * .76 + .14 + .12 * (front - .5);
    let seal = oilPhase * sat(closure) * select(.26, 1., r.layer < .5);
    alpha = mix(alpha, edge * open * mix(strand, 1., seal) * pulse * (.79 + .21 * strands), resin);
  }
  let treacle = syrupWeight(phases.weights);
  var cord: SyrupCord;
  if (treacle > 0.) {
    cord = syrupCord(r.coords.x, t);
    let face = 1. - smoothstep(.97 - cordPixel, 1. + cordPixel, abs(cord.side));
    let rope = mix(1., face, smoothstep(.05, .54, t) * sat(1.19 * g.syrup.y));
    let taper = 1. - smoothstep(.463, .5, abs(r.coords.x));
    // A thin film at the lip draws out into separate cords.
    alpha = mix(alpha, taper * open * rope * pulse * (.94 + .06 * cord.depth), treacle);
  }
  let airy = select(0., whiteLight(), photoWater);
  let surging = select(0., surgeAmount(), photoWater && r.feed < 0.);
  let section = waterSection(t, discharge);
  let thickness = fallingDepth(t, section, discharge);
  let volume = smoothstep(.008, .31, thickness) * select(.36, 1., r.source.x < .5);
  let inSheet = photoWater && r.layer < .5;
  let tip = smoothstep(.835 + .103 * clump, 1.004, t);
  let bank = smoothstep(.24, .495, abs(r.coords.x));
  // The same source and flight lane drive the mesh, bubbles and cataract
  // highlights. Share the two ridge texture samples across the last two.
  let clearJet = clearJetAt(t);
  var ridge = vec3f(0.);
  var airFront = front;
  if (photoWater) {
    ridge = waterRidge(r.source.y, lane);
    if (g.finishDetail.w > 0. && inSheet && r.source.x < .5 && r.ledge.x <= 0. && g.reveal.x != 1.) {
      let choppy = sat(g.breakup.y * g.fallMotion.y * g.cascade.w) * visc;
      let visible = (1. - smoothstep(.045, .54, footprint)) * (1. - clearJet) * openWater();
      let strength = sat(g.finishDetail.w) * choppy * visible * smoothstep(.01, .1, discharge);
      airFront = foldFront(front, ridge.x, t, section.y, strength);
    }
  }
  let airField = g.entrain.y * ((airFront - .5) * .88 + .28 * (swirl - .5) + .24 * (clump - .5));
  let breakup = smoothstep(.035, .035 + g.entrain.x, t + airField);
  let whiten = sat(1.52 * section.y + .73 * airField);
  let entrained = (1. - .94 * clearJet) * mix(breakup, whiten, select(0., .76 * g.jetSection.w, photoWater));
  let opticalDepth =
    g.whitewater.y
      * max(.05, clump * 1.12 + .76 * strands + .29 * swirl - .4)
      * (.86 + entrained * 1.64)
      * select(1., 1. + volume * (.36 + .65 * entrained), inSheet);
  let opacity = 1. - exp(-opticalDepth);
  if (waterPart > 0.) {
    let prior = alpha;
    let striation =
      flowNoise(
        carried(
          vec2f(r.coords.x * 23. + .43 * swirl + .32 * front + .82 * sideways, uv.y * .8 + r.layer + 4. * t),
          STRIAE,
        ),
      );
    let pores = smoothstep(.28, .52, striation + .21 * (strands - .47) + .085 * (1. - t));
    alpha *= .12 + .88 * pores;
    if (photoWater) {
      let mass = smoothstep(.19, .62, clump * .58 + strands * .25 + .17 * front - .05 * r.layer);
      let sheet = edge * open * min(1., pulse * 3.) * mass;
      alpha = mix(alpha, sheet, .27 + .42 * entrained) * (.51 + .63 * opacity);
      if (inSheet) {
        // The solid core still transmits the scenery through refraction.
        // Alpha represents its projected coverage, so a dark trough is
        // not a hole in the water. Break the aerated skin at the margins.
        let seam =
          1. - smoothstep(.44, .5, brim + (.019 * (swirl - .5) + .042 * (strands - .5)) * t * g.jetEdge.z);
        let core = sat(.85 + .39 * mass - .17 * entrained + .145 * g.scatterBody.x * volume);
        let continuous = volume * core * seam * (1. - bank * entrained * .49);
        alpha = max(alpha, continuous * open * min(1., pulse * 3.));
      } else {
        // The outermost veil shouldn't form a second lip. Its coverage
        // comes from carried filaments and varies along the lower edge.
        alpha *= smoothstep(.03, .36, t) * (.57 + .52 * bank);
      }
    }
    alpha = mix(prior, alpha, waterPart);
  }
  if (gritWeight > 0.) {
    let streamers = fbm(vec2f(track * 5.1 + .18 * swirl, r.layer + swirl * .33));
    let mass = mix(.55 * strands + .45 * clump, clump, g.sand.y) + .65 * (streamers - .52);
    alpha =
      mix(alpha, open * edge * min(1., pulse * 3.) * smoothstep(.29, .58, mass - .042 * r.layer), gritWeight);
  }
  let run = wetRun() && r.source.x < 3.5;
  var neck = select(0., 1. - smoothstep(.03, .33, -r.feed), g.channel.x > 0.);
  if (run) {
    // The smooth tongue reaches further down where the water is deep.
    // Between two pulses there is none, and it must not cover ice.
    neck =
      1. - smoothstep(
        .0,
        .2,
        -r.feed - .07 - .17 * smoothstep(.3, .7, noise(vec2f(1.7 * r.source.y, 3.)) + .3 * (front - .5)),
      );
    // Keep the deep water closed at the turn. A passing shadow should
    // change the light, never cut an opening in the sheet.
    if (r.feed > -.7) {
      neck = max(neck, .7 * (1. - smoothstep(.35, .7, t)) * (1. - smoothstep(.3, .44, abs(r.coords.x))));
    }
    neck *= smoothstep(0., .25, pulse) * (1. - smoothstep(.4, .9, g.ice.x));
  }
  if (g.channel.x > 0. || run) {
    let part = smoothstep(.05, .34, t + .08 * (front - .5));
    // The banks cover the top corners of the mesh. Once free of the
    // rock, do not expose a solid tab where the channel was cut away.
    let margin = abs(r.coords.x) + .027 * (swirl - .5) + .018 * (strands - .5);
    let tuck = smoothstep(.395, .482, margin) * smoothstep(0., .03, t);
    alpha = mix(alpha * part, 1. - tuck, neck);
  }
  var parted = 1.; // share of a jet here, 0 in the gaps between jets
  if (g.fallShape.x > 0.) {
    let gather = g.fallShape.x * g.fallPath.w;
    if (r.source.x > .5) {
      alpha *= 1. - smoothstep(.32, .87, gather);
    } else if (select(g.scene.w == 0., waterPart > 0., dosed())) {
      alpha = max(alpha, gather * edge * open * pulse * (.18 + .51 * strands));
      if (g.fallSite.x > 0. || g.fallSite.y > 0.) {
        alpha =
          max(
            alpha,
            gather * open * pulse * (.53 + .43 * strands) * (1. - smoothstep(.45, .5, abs(r.coords.x))),
          );
        // Leave the shared river row visible while extra sheets separate
        // from the brink. Their denser opacity would otherwise hide it.
        if (g.channel.x > 0. && r.layer > .5) {
          alpha *= mix(1., smoothstep(.03, .31, t), gather);
        }
      }
    }
    var strand = r.coords.x;
    if (photoWater && t > .15 && g.fallRibbons.y > 0.) {
      // Loosen the straight cut between designer ribbons as their wet
      // cores spread. Carry individual wisps with the descending texture.
      let pitch = g.fallRibbons.x;
      let phase = 2. * PI * (strand + .5) * pitch;
      let spread = smoothstep(.8, .993, t) * sat(2. * g.fallShape.x * g.fallRibbons.y);
      let wisp = .21 * (front - .5) + .17 * (swirl - .5) + .13 * (strands - .5);
      let burst = sat(g.jetSpray.z * plungePower(sqrt(discharge / 10.5))) * openWater();
      let split = smoothstep(.15, .71, t) * sat(g.fallShape.x * g.fallRibbons.y * 4.);
      let fray = split * sat(g.jetEdge.z * g.breakup.z * g.cascade.w) * openWater();
      strand += (spread * burst * (.045 * sin(phase) + g.jetEdge.z * wisp) + fray * .68 * wisp) / pitch;
    }
    if (realFalls && shaped) {
      strand += realCut(water, form) * surgeCut() / g.jetSection.x;
    }
    ribbonPixel = neonPixel.x * airy;
    var ribbons = ribbonCoverage(strand, t, vec3f(front, swirl, strands));
    // Leave Victoria's fixed slots, stained water and open columns alone.
    if (photoWater && g.fallRibbons.y > 0. && g.fallRibbons.y < .18 && g.fallSite.y == 0. && !stained()) {
      let parcel = .49 * front + .33 * swirl + .18 * strands;
      ribbons =
        ribbonSpray(ribbons, g.fallRibbons.y, t, parcel, waterPart * (1. - ice) * (1. - g.realClump.x));
    }
    alpha *= ribbons;
    if (surgeKinds) {
      parted = ribbons;
    }
  }
  if (r.source.x > .5) {
    alpha *= g.entrain.w;
  }
  if (!twoCourses && r.ledge.x > 0.) {
    // A film thins as it spreads and breaks up again into drips. Expose
    // patches of wet rock in the gaps instead of layering opaque fans.
    let fan = smoothstep(.006, .082, r.ledge.x);
    let fingers = smoothstep(.29, .71, .47 * strands + .29 * front + .24 * clump);
    let thickness = (.12 + .82 * fingers) * select(1., .58, r.layer > .5);
    let tear = smoothstep(.18, .76, r.ledge.z + .34 * (.5 - fingers));
    alpha *= mix(1., thickness, fan) * (1. - tear);
  }
  let struck = rockTear(r, strands, front, clump);
  alpha *= struck.y;
  if (r.layer > .5) {
    alpha *= 1. - smoothstep(.4, 1., g.sugar.w);
  }
  // Shape gathering can raise opacity after the river blend. Hold back
  // secondary skins through the roll, including those on a short feeder.
  let extra = r.feed < -.5 && (g.channel.x > 0. || (photoWater && r.source.x < .5));
  let released = select(1., smoothstep(.005, .15, t), extra);
  alpha *= released * toeCoverage;
  let separation = g.cascade.w * visc * (1. - ice) * smoothstep(.0, .61, t);
  let threshold = .065 + separation * (.04 + .18 * (1. - streak) + .11 * abs(r.coords.x));
  alpha *= smoothstep(.2 * threshold, 1.35 * threshold, alpha);
  if (photoWater && t > .82) {
    // Keep the core submerged even in a trough. Only the loose surface
    // strands fade where they spread into the foam.
    let toe = g.jetSpray.z * (.061 + .21 * front + .23 * swirl + .19 * strands);
    let continuous = inSheet && r.source.x < .5;
    let separated = smoothstep(select(-.017, -.13, continuous), toe, p.y - poolStage());
    let loose = select(1., .31 + .39 * bank, continuous);
    alpha *= mix(1., separated, loose * waterPart * sat(g.jetSpray.z) * smoothstep(.82, .98, t));
    // Aerated outer layers lose coherence in the last metre. Keep the
    // continuous core down in the pool while releasing the outer veils
    // at different heights, keyed to their own transported parcels.
    let shred = sat(g.bubbleSkin.x * g.bubbleSkin.y * g.bubbleBody.w * g.fx.y) * waterPart;
    let filaments = smoothstep(.19, .74, .37 * front + .34 * strands + .29 * clump + .26 * (swirl - .5));
    let fringe = smoothstep(.82, .988, t + .062 * (.47 - filaments));
    let toeLight = select(.38 + .15 * bank, .86 + .13 * bank, !continuous);
    alpha *= 1. - shred * fringe * toeLight * (1. - filaments) * sat(1.4 * entrained + .31);
    // Entrain water progressively below the free surface. The air
    // boundary dissolves before the flight mesh terminates.
    let submerged = smoothstep(-.26 - .13 * front, .09 - .08 * swirl, p.y - poolStage());
    alpha *= mix(1., submerged, waterPart * (1. - ice) * smoothstep(.87, .99, t));
  }
  if (alpha < .024 && !(twoCourses && photoWater)) {
    discard;
  }
  var n =
    normalize(
      vec3f(
        (fine - .5) * 1.28 + (strands - .5) * .74 + .34 * bend,
        1. - smoothstep(0., .28, t) + .36 * (front - .5),
        .25 + smoothstep(0., .2, t),
      ),
    );
  if (clearJet > 0.) {
    let curl = sin(clockAngle(foldClock(r.coords.y), 26., r.coords.x * 8.)) * g.clearJet.z * .12;
    let smoothNormal =
      normalize(vec3f(r.coords.x * .66, 1. - smoothstep(0., .28, t) + curl, .24 + smoothstep(0., .2, t)));
    n = normalize(mix(n, smoothNormal, clearJet * .97));
  }
  let eye = select(g.eye.xyz, scenePoint(g.eye.xyz), photoWater || treacle > 0. || metal > 0. || resin > 0.);
  let v = normalize(eye - p);
  let visibility = shadow(p);
  // Thin the front veils by the same amount in sun and shade.
  if (run && r.feed < -.7) {
    alpha *= 1. - .55 * (1. - smoothstep(.35, .7, t));
  }
  var s = visibility;
  if (photoWater) {
    s = sheetIrradiance(p, visibility, thickness, entrained, clump);
  }
  if (g.fallSite.x > 0. && select(g.scene.w == 0., waterPart > 0., dosed())) {
    // Light scatters repeatedly through the aerated volume. A thick
    // cataract receives diffuse skylight even in the wall's hard shadow.
    // Keep the direct highlight tied to the actual shadow map.
    let depth = arrivalFlow(r.coords.z) * pulse * smoothstep(.02, .44, t) * (.09 + .1 * foam);
    let scatter = g.fallShape.x * (1. - exp(-depth));
    s = mix(s, .55 + .32 * foam + .16 * (swirl - .5), scatter);
  }
  let light = 0.88 + 0.48 * s + 0.26 * dot(n, g.sun.xyz);
  var milk = skyTint() * vec3f(0.92, 1., 1.04) + lightColor() * s * 0.09;
  if (stained()) {
    milk *= stainFoam(.8);
  }
  // The sheet traps more air as it breaks up. Vary the transition with
  // the same moving clumps that shape its strands.
  let aeration = select(1., mix(.33, 1., entrained), photoWater);
  let air = sat((.04 + foam * visc * g.fx.y * 1.63 + .19 * clump) * aeration * g.whitewater.z);
  var color = vec3f(0.);
  // The reference path advances by one unit in g.physics.z seconds.
  // Its vertical tangent grows from zero at release to twice the drop.
  let speed = sheetSpeed(t, stream(min(4u, u32(round(r.source.x)))).z);
  var combined = vec3f(0.);
  let phaseLimit = phaseCount(phases.weights);
  for (var phase = 0; phase < phaseLimit; phase++) {
    let part = phases.weights[phase];
    if (part <= 0.) {
      continue;
    }
    let materialPhase = phaseMaterial(phase);
    let materialID = materialPhase.w;
    let pigment = materialPhase.rgb;
    color = mix(pigment * 0.42 + vec3f(0.055), milk, air) * (0.21 + strands * 0.78 + fine * 0.48);
    color *= light;
    let f0 = select(.035, pow((g.fluid.w - 1.) / (g.fluid.w + 1.), 2.), photoWater);
    let rough = select(0., .15 + .12 * air, photoWater);
    let mu = dot(n, v);
    let raySurface = reflect(-v, n);
    var incident = environment(raySurface, rough);
    if (materialID == 9. || (materialID == 0. && !photoWater)) {
      incident =
        sheetReflection(
          p,
          raySurface,
          vec3f(fine - .5, .3 * (strands - .5), 0.),
          rough,
          air,
          footprint,
          incident,
        );
    }
    color += incident * schlick(f0, select(mu, abs(mu), photoWater)) * .44;
    if (photoWater) {
      color += min(vec3f(1.), ggx(n, v, rough, f0) * visibility * lightColor());
    } else {
      color += pow(sat(fine * 1.18), 6.) * lightColor() * 0.17;
    }
    if (materialID == 4. || materialID == 5.) {
      color += pigment * (1. + fine * 2.);
    }
    if (materialID == 6.) {
      color = vec3f(0.96, 0.95, 0.85) * (0.48 + 0.64 * strands + pow(fine, 4.));
    }
    if (g.style.x >= 2.) {
      let wisps = flowNoise(carried(uv * vec2f(2.14, 3.2) + vec2f(t * t * 3.5, swirl * 4.), WISPS));
      color *= 0.67 + 0.66 * wisps;
      color += smoothstep(0.39, 0.79, wisps) * t * t * skyTint() * 0.4;
    }
    if (g.style.x >= 3. && materialID == 0.) {
      let turbulence = flowNoise(carried(packet * 1.82 + vec2f(swirl, clump) * 1.67, TURBULENCE));
      let bubble =
        thread(
          carried(packet * vec2f(5.42, 3.11) + vec2f(turbulence, swirl) * 3.48, BUBBLES),
          footprint * 3.61,
        );
      let deep = smoothstep(.21, .6, .76 * streak + .23 * turbulence);
      color *= mix(hollowTint(vec3f(.34, .51, .58)), vec3f(1.), deep) * (.53 + .85 * turbulence);
      let froth =
        skyTint()
          * vec3f(.94, 1., 1.05)
          * (.28 + .59 * bubble + .54 * turbulence + smoothstep(.61, 1., t) * .54);
      let frothWeight = sat((.05 + .74 * t * t + .23 * bubble) * g.fx.y * g.whitewater.z) * aeration;
      color = mix(color, froth * select(1., .54 + .46 * s, photoWater), frothWeight);
      if (photoWater) {
        let bulk = mix(pigment * (.46 + .36 * s), milk, sat(.18 * entrained * g.whitewater.z + air));
        let scatterCell = .63 + .31 * turbulence + .21 * bubble + airField * .48;
        let density = sat(.26 + opacity * .43 + air * .32);
        let dark = mix(hollowTint(vec3f(.17, .37, .4)), pigment, .53) * (.48 + .28 * s);
        let frothColor = mix(dark, bulk, density);
        color = mix(color, frothColor * scatterCell, .51 * opacity);
        color *= clamp(.94 + airField * (.48 + .31 * t) + .18 * (clump - .5), .49, 1.32);
        // Forward scatter is strongest along the sun ray. It peaks in
        // thin water, vanishing both in clear air and through dense sheets.
        let scatter = .024 + .3 * pow(sat(dot(-v, g.sun.xyz)), 5.);
        let path = opticalDepth * (1.4 - .64 * abs(mu));
        color += lightColor() * scatter * path * exp(-path) * g.whitewater.x * (.24 + .76 * s);
        let sheet =
          cataract(
            r,
            ridge,
            v,
            color,
            warpUV,
            footprint,
            visibility,
            s,
            clump,
            air,
            entrained,
            section,
            faceNormal,
            speed,
            thickness,
            discharge,
            select(g.tint.rgb, pigment, dosed()),
          );
        color = sheet.color;
        if (stained()) {
          if (airy < 1.) {
            color = mix(stainPlain(color, r.source.y, fallFlight(t + r.ledge.x), t, thickness), color, airy);
          }
        }
        // The spray of a landing takes the light of the water it comes from.
        var burstLight = milk;
        if (realFalls && airy > 0.) {
          burstLight = mix(milk, .83 * whiteFoam, airy);
        }
        if (struck.x > 0.) {
          let burst =
            struck.x
              * sat(g.fx.y * g.whitewater.z)
              * smoothstep(.06, .7, .5 * swirl + .3 * strands + .2 * bubble);
          color = mix(color, burstLight * (.6 + .5 * turbulence + .34 * bubble), burst);
        }
        if (r.ledge.y > 0.) {
          let burst =
            r.ledge.y
              * sat(g.fx.y * g.whitewater.z)
              * smoothstep(.11, .83, .5 * swirl + .3 * strands + .2 * bubble);
          color = mix(color, burstLight * (.58 + .53 * turbulence + .3 * bubble), burst);
        }
        if (t > .82) {
          let cloud = plungeFroth(p, waterPixel);
          let power = plungePower(sqrt(discharge / 10.5)) * openWater() * sqrt(g.hydraulic.y);
          let rise = (.31 + .87 * cloud.x + .26 * (front + swirl - .76)) * power;
          let contact = sat(2. * power) * (1. - smoothstep(.0, .07 + rise, p.y - poolStage()));
          let spray = plungeLight(cloud, n, s);
          let surge = sat(.35 * tip * power + 1.02 * contact) * smoothstep(.82, .93, t);
          let mixture = struck.z * surge * sat(2.13 * g.fx.y * g.whitewater.z);
          let skin = g.bubbleSkin.x * sat(g.bubbleSkin.y);
          let seam = smoothstep(.13, .86, .6 * cloud.x + .4 * cloud.y + .35 * (clump - .5));
          let recess = mix(hollowTint(vec3f(.27, .49, .51)), vec3f(1.), .18 + .82 * seam);
          let wall = mix(vec3f(1.), recess, skin * (.33 + .64 * surge));
          let bare = color;
          var froth = spray * wall;
          if (realFalls && airy > 0.) {
            froth = mix(froth, 1.1 * whiteFoam * (.55 + .45 * seam), airy);
          }
          color =
            mix(
              color,
              froth * (.92 + .24 * strands + .18 * clump),
              mixture * mix(1., sat(g.bubbleFeed.x), skin),
            );
          let line = footLine();
          if (realFalls && line > 0. && power > 0.) {
            color = footSheet(bare, color, line, p, cloud, n, s, power);
          }
        }
        let coverage = mix(sheet.coverage, 1., select(0., .69 * volume * (1. - bank), inSheet));
        alpha *= mix(1., coverage, waterPart);
        // A continuous glossy film rounds the top turn before breakup.
        // Only the continuous skin has a glossy coverage floor. Applying
        // it to the first surviving spray fragment produces a hard seam.
        let crestOpacity =
          g.brinkLight.y * edge * (1. - smoothstep(.0, .43, t)) * select(0., 1., r.source.x < .5 && !extra);
        alpha = max(alpha, crestOpacity * waterPart * open * min(1., pulse * 2.3));
        if (realFalls && shaped) {
          let thick = pow(water.density, 1. - airy);
          alpha = 1. - pow(max(.012, 1. - alpha), thick);
          color *= realFilm(3. * thick) / realFilm(3.);
        }
        if (realFalls && airy > 0.) {
          // The light holds the thickness. The older alpha has pores of its
          // own, so only its outline stays, crisper on the thin outer skins.
          whiteSolid = airy * waterPart;
          whiteAir *= whiteSolid;
          let outline = select(smoothstep(.22, .5, alpha), smoothstep(.04, .8, alpha), inSheet);
          alpha = mix(alpha, sheet.white * outline, whiteSolid);
        }
        if (surges && surging > 0.) {
          if (inSheet) {
            let surge = surgeWater(track, t + r.ledge.x, t, waterPixel, surging);
            var cover = surge.cover * edge;
            if (surgeKinds) {
              cover *= parted;
            }
            var pale = mix(.9 * milk, 1.05 * whiteFoam, airy);
            if (stained()) {
              let soft = mix(surge.shade, 1., .4 * g.stainForm.z);
              pale = stainFront(pale, color, alpha, cover, surge.light, soft);
              color *= soft / max(.05, surge.shade);
            }
            // Let the moving fibres show through the thinning lip of a
            // surge. Keep the body solid and its simulated coverage intact.
            let fringe = 4. * cover * (1. - cover);
            let fray = cascadeDetail() * fringe * (1. - smoothstep(.014, .06, waterPixel));
            let tow = sat(.5 + 1.5 * (strands - .5) + .9 * (fine - .5));
            let skin = cover * (1. - .84 * fray * (1. - tow));
            color = mix(color * mix(surge.shade, 1., .36 * fray), pale * pow(surge.light, 1.5), skin);
            whiteAir = mix(whiteAir, .55, cover); // like a thick column
            if (surgeKinds) {
              alpha *= surge.body;
            }
            alpha = max(alpha, cover);
          } else {
            // Thin outer skins would lay a haze over the fronts.
            alpha *= 1. - .4 * (1. - bank) * surgeShare(surgeLook(), surging, t);
            if (surgeKinds) {
              alpha *= surgeSkins(track, t + r.ledge.x, t, surging);
            }
          }
        }
        // On a thick sunlit column the print curve can bury the smaller
        // moving ridges. Carve the troughs before exposure, leaving the
        // brightest tips and the clear, reflective lip alone.
        let relief = cascadeDetail() * smoothstep(.08, .34, t) * sat(entrained + 2. * whiteAir);
        if (relief > 0.) {
          let folds = .5 + .95 * (front - .5) + .73 * (swirl - .5) + .48 * (strands - .5);
          let heaps = .36 * form.z * (water.mass - .5) + .22 * form.z * water.front;
          color = foldLight(color, sat(folds + select(0., heaps, shaped)), relief);
        }
        // An aerated rib and the clear water beside it see different
        // amounts of sky. Reuse the travelling strand fields so the pockets
        // stretch with the fall, pause with it and filter out at distance.
        if (g.cinemaSurface.w > 0.) {
          let veil = g.cinemaSurface.w * sat(entrained + .4 * air) * smoothstep(.01, .23, t);
          let pocket = smoothstep(.25, .71, .45 * clump + .32 * strands + .23 * front);
          let fibers = (fine - .5) * .72 + (strands - .5) * .49;
          let core = 1. - exp(-max(0., opticalDepth) * (.5 + .87 * pocket));
          let hollow = vec3f(.62, .77, .83) + vec3f(.38, .23, .17) * pocket;
          let rim = lightColor() * s * g.whitewater.x * pow(sat(dot(-v, g.sun.xyz)), 4.);
          let scattered = rim * core * (1. - core) * smoothstep(.37, .83, air) * .32;
          color = mix(color, color * hollow * max(.4, .88 + .23 * pocket + fibers) + scattered, veil);
        }
        // The main sheet writes depth. A clear part would hide the skins
        // behind it. Water that thins out between surges or turns to dust fades
        // instead. Cutting it would draw a line, as mist shows behind each cut.
        let fades = surgeKinds && surging > 0. && (g.surgeKind.y < 1. || g.surgeKind.z > 0.);
        if (!twoCourses && realFalls && airy > 0. && inSheet && !fades && alpha < .3 * whiteSolid) {
          discard;
        }
      }
    }
    if (materialID == 0. && g.airOptics.x > 0.) {
      // The water loses sensible heat before the first ice appears. A
      // thin lane runs ahead of its neighbours. Use moving film detail
      // already filtered for this pixel, never a screen-space frost mask.
      let path = sat(t * (1. + .44 * (.53 - strands) + .18 * (.5 - clump) + .17 * bank));
      let crystal = min(g.jetFlight.w, g.jetFlight.z * max(0., path - g.jetFlight.y));
      let warm = g.airOptics.y * sat(path / max(.001, g.jetFlight.y));
      let loss = min(g.airOptics.x, warm + crystal * g.airOptics.z);
      let facets = smoothstep(.24, .91, .57 * fine + .22 * clump + .21 * front);
      let facetN = normalize(n + .29 * vec3f(strands - .45, swirl - .45, fine - .54));
      let cold = skyTint() * vec3f(.68, .89, 1.1) * (.43 + .44 * facets + .21 * s);
      let frost = cold + lightColor() * s * (.12 + .27 * facets + ggx(facetN, v, .29, .027) * .41);
      color = mix(color, milk * (.66 + .66 * facets) * (.41 + .59 * s), sat(warm * 8.) * (1. - crystal));
      color = mix(color, frost, sat(1.25 * crystal));
      alpha *= 1. - loss * waterPart;
    }
    if (otherLiquids()) {
      if (syrupPhase(materialID) > 0.) {
        let pigmentSyrup = syrupPigment(materialID, pigment);
        let face = cord.face;
        let lip = 1. - smoothstep(.0, .36, t);
        let arc = g.syrup.y * (1. - .72 * lip);
        let ripple = .3 * (clump - .5) + .17 * (swirl - .5) + .32 * cord.bead;
        let turn = smoothstep(.91, 1., t) * sat(g.coiling.x) * (1. - g.syrup.x);
        let candy =
          normalize(
            vec3f(
              arc * face + ripple,
              1.21 * lip + .39 * cord.bead + .28 * (front - .5) + .67 * turn,
              .94 - .76 * lip + arc * (cord.depth - .86),
            ),
          );
        let mu = sat(abs(dot(v, candy)));
        let optical = g.breakup.x * (.07 + mix(.94, cord.depth, arc)) * (1. + cord.bead) * (1.18 - .39 * t);
        let hue = syrupTransmission(materialID, optical * 43.);
        let body = pigmentSyrup * (.038 + .097 * s + .053 * front);
        let back = syrupBackdrop(p, v, candy, optical * 2.4, body, speed);
        let lit = .089 + .15 * s + .51 * pow(sat(dot(-v, g.sun.xyz)), 5.);
        let caustic = exp(-pow(abs((face + 1.09 * dot(v, candy) - .21 * ripple) / .22), 2.));
        let glow = lit * (.26 + .55 * abs(face) + 1.46 * caustic) * hue * vec3f(1., 1.21, .76) * g.sugar.x;
        let ray = reflect(-v, candy);
        let gloss = .085 + cordPixel * .22;
        let glass =
          sheetReflection(
            p,
            ray,
            vec3f(ripple, .35 * (front - .5), 0.),
            gloss,
            0.,
            cordPixel,
            environment(ray, gloss),
          );
        let base = pow((g.fluid.w - 1.) / (g.fluid.w + 1.), 2.);
        let spec = lightColor() * visibility * min(1.48, ggx(candy, v, .135 + cordPixel * .22, base));
        let fres = schlick(base, mu);
        let shine =
          exp(-pow(abs((ray.x - .86) / (.021 + cordPixel * .3)), 2.)) * smoothstep(-.31, .56, ray.z);
        color = body * (1. - hue) + glow + back * hue * g.brinkLight.y * 1.23;
        color +=
          g.coiling.w * (glass * (.014 + .98 * fres) + spec + (.071 + .92 * swirl) * shine * skyTint());
        // Two advected classes of gas bubbles. The fine class shares the
        // concentration field but samples a different slice of the fluid.
        if (g.sugar.y > 0.) {
          // Beyond the lens limit keep the integrated scatter. The existing
          // filtered environment and strand lighting avoid new texture taps.
          let air = airCoverage(airPixel, g.sugar.y, g.syrupCells.y, g.syrupCells.z);
          let tint = mix(vec3f(1., .71, .22), sqrt(max(vec3f(0.), hue)), .64);
          let scatter = glass * .33 + lightColor() * (.12 + .24 * lit) * visibility;
          let bead = .48 * color + .085 * hue + g.syrupCells.w * tint * scatter;
          color = mix(color, bead, air);
          if (airPixel < .66) {
            let pitch = .27 / max(.0003, g.syrupCells.x);
            let trapped =
              layerScaled(
                FallCells(
                  r.coords.x * g.jetSection.x,
                  clockPaced(sheetTime(r.coords.y, syrupLane, threads), 4.04),
                ),
                pitch,
                GAS,
              );
            color = trappedGas(color, v, candy, hue, fallAt(trapped), airPixel, 1.);
            if (g.syrupCells.z > 0. && airPixel < .193) {
              color =
                trappedGas(
                  color,
                  v,
                  candy,
                  hue,
                  fallAt(fallMoved(fallScaled(trapped, vec2f(3.43)), vec2f(3.8, 18.25))),
                  airPixel * 3.43,
                  g.syrupCells.z,
                );
            }
          }
        }
      }
      if (materialID == 5.) {
        let travel = sat(t);
        let release = r.coords.y - SPILL_SLIP * r.ledge.x * g.fallPace.z;
        let body =
          fallingSkin(
            fallScaled(withClock(warpUV, sheetTime(release, syrupLane, threads), uv.y), vec2f(.9, 2.48)),
            travel,
            waterPixel * 1.71,
          );
        color = body * (.82 + .24 * strands + .13 * fine) + light * (.015 + .043 * clump);
        // Pulling the crust apart reveals a few hot threads at the bend.
        let shear = sat(r.ledge.y + .48 * r.ledge.z + abs(r.ledge.w));
        if (shear > 0.) {
          let hot = smoothstep(.43, .83, .52 * strands + .28 * clump + .2 * front);
          color += meltRadiance(.41 + .41 * hot) * hot * shear * g.river.w;
        }
      }
      if (materialID == 7.) {
        color = mix(color, vec3f(.67, .005, .021) * (.64 + .83 * fine), .86);
      }
      if (materialID == 12.) {
        let grit =
          fallNoise(
            layerScaled(
              fallScaled(withClock(warpUV, sheetTime(r.coords.y, syrupLane, threads), uv.y), vec2f(37., 81.)),
              1. / g.sand.x,
              GRIT,
            ),
          );
        let ochre = mix(pigment, vec3f(.38, .162, .039), g.sand.y);
        color = ochre * (.24 + .62 * clump + .33 * strands + .37 * grit) * (.42 + .64 * s);
        color += lightColor() * g.sand.z * pow(sat(grit * 1.08), 15.) * .106 * visibility;
      }
      if (materialID == 13. || materialID == 14.) {
        color = contaminated(materialID, pigment, color, strands, fine, smoothstep(.52, .95, fine) * strands);
      }
      if (materialID == 11.) {
        color =
          pigment * (.23 + fine * .59 + .41 * strands) + vec3f(.092, .037, .007) * smoothstep(.68, .86, fine);
      }
      if (materialID == 8.) {
        color = pigment * (.42 + .36 * fine + .24 * strands);
      }
      if (materialID == 10.) {
        color =
          vec3f(.31, .001, .003) * (.28 + .91 * strands + .41 * clump) + lightColor() * (.031 * pow(
            fine,
            9.,
          ) + ggx(n, v, .17, .022) * .18);
      }
      if (materialID == 9.) {
        color = mix(color, pigment * (.38 + .57 * fine), .53);
      }
      if (materialID == 2.) {
        color = liquidMetal(r, capillary, v, faceNormal, visibility, silverPixel, clump, swirl);
      }
      if (materialID == 3. || materialID == 6.) {
        let oilMode = materialID == 3.;
        let gloss = select(.132, g.oilSkin.z, oilMode);
        let fold = sin(p.x * 31. + clump * 9. + swirl * 2.);
        let pasteNormal = vec3f((strands - .5) * 1.19 + .27 * fold, (fine - .5) * .28, .88);
        let angle =
          (r.coords.x * mix(18., 6., sat(r.layer * .44)) + r.layer * .23) * PI
            + 1.42 * swirl
            + g.resin.z * t * .67;
        let rolling = sin(angle);
        let streakSide = sin(2. * angle);
        let slickNormal =
          vec3f(
            .72 * streakSide + .83 * (front - .5) + .61 * (clump - .5),
            1.13 * (1. - smoothstep(0., .39, t)) + .39 * (swirl - .5) + .17 * (strands - .5),
            .66 + .3 * abs(rolling),
          );
        let resinNormal = normalize(select(pasteNormal, slickNormal, oilMode));
        let mu = abs(dot(v, resinNormal));
        let spec = ggx(resinNormal, v, gloss, .038) * lightColor() * s;
        let slickRay = reflect(-v, resinNormal);
        var env =
          sheetReflection(
            p,
            slickRay,
            vec3f(.41 * rolling, .34 * streakSide, 0.),
            gloss,
            0.,
            footprint,
            environment(slickRay, gloss),
          );
        if (oilMode) {
          env += fixtureReflection(p, slickRay, gloss);
        }
        let lacquer = schlick(.048, mu);
        let skin = smoothstep(g.slick.w - .12, g.slick.w + .1, .65 * clump + .35 * swirl);
        let thickness =
          g.resin.x * max(.12, 1. + g.oilSkin.y * (.62 * front + .32 * swirl + .16 * clump - .52));
        let transmission =
          vec3f(.265, .091, .012) * exp(-(1.84 + .48 * front) * abs(rolling)) * (.49 + .86 * s);
        let oil =
          transmission + skin
            * g.resin.y
            * slickFilm(thickness, mu)
            * (.024 + .14 * lacquer)
            * (.42 + s * .58);
        let paste = pigment * (.38 + .32 * strands + .21 * swirl + .18 * s + g.resin.w * .3 * pow(fine, 5.));
        color =
          mix(
            select(oil, paste, materialID == 6.),
            env,
            select(.074 + lacquer * .84, sat((.052 + lacquer * 1.13) * g.oilSkin.w), oilMode),
          ) + spec;
      }
    }
    combined += color * part;
  }
  color = combined + mixtureFoam(phases, fine);
  if (twoCourses && photoWater) {
    var own = courseWater(r, s, waterPixel);
    if (stained()) {
      own = vec4f(own.rgb * stainFoam(.8), own.a);
    }
    if (surging > 0. && inSheet) {
      let surge = surgeWater(track, t + r.ledge.x, t, waterPixel, surging);
      own =
        vec4f(
          own.rgb * mix(surge.shade, pow(surge.light, 1.5), surge.cover),
          max(own.a * surge.body, surge.cover * edge),
        );
    }
    // Behind the rim it is the pool, or the stream over it, that is in sight.
    let back = (coursePoint(0., 1.).z - p.z) * select(.5, 9., course == 1u);
    let shown =
      own.a
        * min(1., pulse * 3.)
        * (1. - smoothstep(.06, 1., back))
        * smoothstep(-.04, .06, p.y - poolStage());
    color = mix(color, own.rgb, waterPart);
    alpha = mix(alpha, shown, waterPart);
    whiteAir = mix(whiteAir, 1., waterPart);
    whiteSolid = waterPart;
    if (alpha < .03) {
      discard;
    }
  }
  color += rig(p, n, v, color, .17) + strike(p, n, v, color);
  if (g.lampWater.x > 0. && (g.lamps[0].w + g.lamps[3].w + g.lamps[6].w) > 0.) {
    let translucent = phaseTransmission(phases.weights);
    if (translucent > .001) {
      let pigment = select(g.tint.rgb, phaseTint(phases.weights), dosed());
      color += translucent * backlitCurtain(p, v, air, thickness, clump, strands, footprint, pigment);
    }
  }
  // Milky ice around the falls lets little light in, and none of the sky's blue.
  if (g.lavaFire.w > 0.) {
    color = mix(color, vec3f(.3, .31, .29) * dot(color, vec3f(.3, .5, .2)), g.lavaFire.w);
  }
  if (g.style.w == 12.) {
    color += sluiceLight(p, n, v, color, .15, true);
    // Backlight from the active bays catches the aerated lip. The deck
    // cuts off the beam as the water turns down into the plunge.
    if (p.y > 5.4 && p.z > -5.) {
      let spill = stationSpill(stationBay(p), vec3f(n.x, n.y, -n.z), vec3f(.67));
      color += spill * smoothstep(5.4, 6.4, p.y) * (.41 + air);
    }
  }
  color += fireLight(p, n, v, color, 0.15);
  // Coverage holds the layers together in sunlight. Only blend the river
  // surface into the very start of the turn, before the sheet falls free.
  let surface = neck * (1. - smoothstep(0., .12, t));
  return
    FallsBody(
      color,
      sat(alpha) * mix(select(0.96, 0.73, r.layer > 0.), 1., max(neck, whiteSolid)),
      surface,
      t < .15 && photoWater,
      select(0., max(.69 * air * (1. - surface), whiteAir), photoWater),
      visibility,
      speed,
      mix(1., g.sand.y, finishShare(12.)),
    );
}

struct Body {
  p: vec4f,
  v: vec4f,
  info: vec4f,
}

@group(0) @binding(5) var<storage, read> bodies: array<Body>;

struct Particle {
  @builtin(position) pos: vec4f,
  @location(0) world: vec3f,
  @location(1) uv: vec2f,
  @location(2) attrs: vec3f,
  @location(3) @interpolate(flat) speed: f32,
}

fn billboard(id: u32, p: vec3f, r: vec2f, kind: f32, alpha: f32, rotation: f32) -> Particle {
  let uv = corner(id) * 2. - 1.;
  let pos = clip(p);
  let q = uv * r;
  let a = rotation - radians(g.flags.y) - g.lens.w * PI;
  let xy =
    pos.xy + vec2f(q.x * cos(a) - q.y * sin(a), q.y * cos(a) + q.x * sin(a)) * vec2f(
      length(vec3f(g.vp[0].x, g.vp[1].x, g.vp[2].x)),
      length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)),
    );
  return Particle(vec4f(xy, pos.zw), p, uv, vec3f(kind, alpha, rotation), 0.);
}

@vertex
fn bodiesVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Particle {
  let b = bodies[i];
  // The row of a drop changes whenever another one comes or goes. Its size stays.
  let seed = hash(select(f32(i) + 43., 4096. * fract(b.p.w * 7919.), b.info.x == 0.));
  let volume = select(1., g.droplet.x, b.info.x == 0.);
  let strain =
    select(
      0.,
      g.droplet.y * g.droplet.z * (0.27 + seed) * length(b.v.xyz) / (9. + g.fluid.z * 0.064),
      b.info.x == 0.,
    );
  var axes = vec2f(1.);
  var lead = vec3f(0.);
  var turn = b.info.y * .06;
  if (b.info.x == 0.) {
    // Its flight as the camera sees it, like that of the spray.
    let at = clip(warp(b.p.xyz));
    let go = g.vp * vec4f(b.v.xyz, 0.);
    let seen =
      (go.xy - at.xy * (go.w / max(.001, at.w)))
        * vec2f(g.screen.x / g.screen.y, 1.)
        / length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y));
    let shown = sat(length(seen) / max(1e-4, length(b.v.xyz)));
    turn = -atan2(seen.x, seen.y + .00001) + radians(g.flags.y) + g.lens.w * PI;
    // A drop that has just left the stream is still long. Then it swings between
    // long and flat, and its speed draws it out while the picture is taken.
    let size = max(1e-5, b.p.w * volume);
    let thick = smoothstep(1.3, 3.6, g.fluid.y);
    let drawn =
      shown * (min(2.6, .5 * length(b.v.xyz) * b.info.z / size) + mix(1.3, 2.4, thick) * exp(
        -b.v.w * mix(5., 1.1, thick),
      ));
    let swing =
      .17
        * (1. - thick)
        * exp(-.7 * b.v.w)
        * cos(b.v.w * min(38., 3.07 * sqrt(abs(g.physics.x) / size)) + 6.28 * seed);
    axes =
      dropAxes(strain, seed) * vec2f(pow(1. + drawn, -.35) * (1. - .5 * swing), (1. + drawn) * (1. + swing));
    // Its tail starts at the mouth of the stream, not behind it.
    lead = b.v.xyz / max(1e-4, length(b.v.xyz)) * size * max(0., axes.y - axes.x) * exp(-6. * b.v.w);
  }
  if (b.info.x == 1.) {
    axes = vec2f(1.18, 0.48 + abs(sin(b.info.y)) * 0.22);
  }
  var drop = billboard(id, warp(b.p.xyz + lead), b.p.w * volume * axes, b.info.x, axes.x / axes.y, turn);
  drop.speed = length(b.v.xyz);
  return drop;
}

// Keep radius, phase and seed constant over a projected drop. Other
// billboards share Particle and do not carry these water-only varyings.
struct SprayParticle {
  @builtin(position) pos: vec4f,
  @location(0) @interpolate(flat) world: vec3f,
  @location(1) uv: vec2f,
  @location(2) @interpolate(flat) attrs: vec3f,
  @location(4) @interpolate(flat) speed: f32,
  @location(3) @interpolate(flat) grain: vec4f, // half axes, age, seed
}

const SPRAY_BEAD = 11.;
const SPRAY_HAZE = 12.;
const SPRAY_TUFT = 13.;
const SPRAY_DRIP = 14.;

// The depth of everything solid. The mirror pass still draws its own, so its puffs keep their cut.
@group(1) @binding(2) var airBehind: texture_depth_2d;

// A puff is flat and would end in a straight cut where it passes through stone
// or water. Fade it over its own depth, from the camera's planes in mist.wgsl.
const AIR_DEEP = .7;

fn airRoom(pos: vec4f, deep: f32) -> f32 {
  if (g.detail.z > 0.) {
    return 1.;
  }
  let back = .07 / (1. - textureLoad(airBehind, vec2i(pos.xy), 0) * .9995625);
  return smoothstep(0., 1., (back - 1. / pos.w) / max(.01, deep));
}

fn sprayParticle(v: Particle, info: vec4f) -> SprayParticle {
  // Airborne spray is drawn after refraction. Fade this direct view
  // as the listener submerges so it cannot shine through the pool floor.
  var attrs = v.attrs;
  if (g.dive.x > 0. && attrs.x < SPRAY_AIR && g.detail.z == 0.) {
    attrs.y *= 1. - g.dive.w * smoothstep(-.19, .065, v.world.y - poolStage());
  }
  return SprayParticle(v.pos, v.world, v.uv, attrs, v.speed, info);
}

// A packet of four shares a release, direction and source. Small differences
// in drag and launch angle break the packet apart on its way back down.
// The packet clock depends only on the signed, integrated fall phase. A
// modulation of gravity or flow must never rewind a whole bank of spray.
struct DetachedBead {
  p: vec3f,
  velocity: vec3f,
}

fn beadDrag(radius: f32) -> f32 {
  return g.jetAir.z * min(6., .0023 / max(.0002, radius));
}

// Inherit the velocity of the same moving fold. A short backward
// difference includes deflection at the lip, ribs, wind and site bends.
// Sampling the visible billboard would bake the camera into the physics.
fn detach(lane: u32, x: f32, depart: f32, history: f32) -> DetachedBead {
  let step = .002;
  // One part of the water at two moments, so both hang on the same beads.
  let lag = history * g.metalClock.y;
  let at = sheetPoint(lane, x, depart, history, lag).p;
  let prior = sheetPoint(lane, x, depart - step, history + step, lag).p;
  return DetachedBead(at, (at - prior) / (step * g.physics.z));
}

// Integrate dv/dt = beta (air - v) + gravity. Radius is in metres,
// before exposure or pixel coverage can enlarge the image of a bead.
fn flyBead(start: DetachedBead, age: f32, air: vec3f, beta: f32) -> DetachedBead {
  let travel = flightIntegral(beta, age);
  let gravity = vec3f(0., -g.physics.x, 0.);
  let relative = start.velocity - air;
  let p = start.p + air * age + relative * travel.x + gravity * travel.y;
  let v = air + relative * exp(-beta * age) + gravity * travel.x;
  return DetachedBead(p, v);
}

// Same equal-solid-angle elliptical fan used by the designer.
fn jetDirection(angle: f32, aperture: f32) -> vec3f {
  let c = 1. - (1. - g.jetCone.x) * mix(g.jetCone.z, 1., aperture);
  let r = sqrt(max(0., 1. - c * c));
  let u = r * cos(angle);
  let v = r * sin(angle) * g.jetCone.y;
  let w = sqrt(max(0., 1. - u * u - v * v));
  let pitch = g.nozzle.w;
  let yaw = g.nozzle.z;
  let z = w * cos(pitch) - v * sin(pitch);
  return vec3f(u * cos(yaw) + z * sin(yaw), v * cos(pitch) + w * sin(pitch), z * cos(yaw) - u * sin(yaw));
}

// Flat banks of mist make way for the plume over its first third.
fn bankShare() -> f32 {
  return 1. - smoothstep(0., .3, g.realLand.w);
}

// The two banks of photographic water don't draw jets, drips, divers'
// bubbles or other materials unless the scene asks for them.
fn otherSpray() -> bool {
  return true;
}

fn waterSpray(id: u32, i: u32) -> SprayParticle {
  if (twoCourses) {
    course = dropCourse(i);
  }
  let nozzle = i >= 65544u;
  let second = select(i >= 32768u, i >= 98312u, nozzle);
  let n = select(i, i - 65544u, nozzle) % 32768u;
  // Integer division groups four particles into one splash. The family seed chooses a
  // common lane and starting phase. The per-particle hash r spreads the drops slightly
  // in space and time.
  let family = f32(n / 4u) * 3.713;
  let k = f32(n) * 1.73;
  let r = vec4f(hash(k + 4.6), hash(k + 18.), hash(k + 32.8), hash(k + 73.));
  let seed = vec4f(hash(family + .31), hash(family + 21.), hash(family + 5.), hash(family + 42.));
  let slot = (n / 4u) % 16u;
  // Give each family at most one bank of mist. Four coincident clouds
  // would combine into an opaque blob and hide the scattering beads.
  let haze = n % 4u == 0u && slot < 4u;
  let tuft = n % 4u == 1u && slot >= 4u && slot < 8u;
  let falling = slot >= 11u || nozzle;
  let lane = select(0u, 1u + (n / 64u) % 4u, !nozzle && seed.w < .285 * g.entrain.w && g.plunging.z == 0.);
  let s = stream(lane);
  let shift = select(0., (g.trail.w - g.eye.w) * g.cascadePhase.z, second);
  // Drops torn off the sheet fall with it. The splash keeps the drawn time.
  let share = g.fallPace.w;
  let ahead = shift * share / g.physics.z;
  var cycles = splashClock(shift / g.physics.z);
  if (falling && !nozzle) {
    cycles = clockPaced(fallFlight(-ahead), -1.);
  }
  let restitution = select(.098 + .284 * seed.y * seed.y, .094 + .131 * seed.y, tuft);
  var period =
    select(
      select(select(2. * restitution, 1., falling), .91 + .89 * seed.y, haze),
      1.1 + seed.w * .57,
      nozzle,
    );
  var t = fract(hash(family + 66.) + .102 * r.y + clockRounds(cycles, period));
  let x = clamp(seed.x - .5 + .035 * (r.x - .5), -.5, .5);
  var travel = select(select(1., t, falling), g.nozzle.x, nozzle);
  var impact = vec3f(0.);
  var rebound = 1.;
  var capture = 0.;
  if (lane > 0u && lane <= 3u && g.rockLand[lane - 1u].z > 0.) {
    let route = spill(lane, x);
    if (falling) {
      capture = route.weight * smoothstep(route.hit.w - .04, route.hit.w, t);
    } else if (hash(family + 79.) < route.weight) {
      // Reassign families from the old landing. Keep some for the
      // shorter second plunge and launch the rest at the rock itself.
      let high = hash(family + 37.) < route.hit.w * route.hit.w;
      travel = select(1. + route.lag, route.hit.w, high);
      impact = select(runoffPoint(route, 5u), route.hit.xyz, high);
      rebound = select(sqrt(route.hit.y / s.z), route.hit.w, high);
    }
  }
  if (falling && !nozzle && lane == 0u) {
    capture = rockCatch(x, t);
  }
  let delay = select(t * period, 0., falling && !nozzle);
  let released = clockLater(fallFlight(-ahead), travel + delay * share);
  let pulse = flowPulse(shift - (travel + delay * share) * g.fallPace.z);
  let flow = sqrt(runoffFlow(travel) * pulse / 10.5);
  let stripe = x * s.y * g.cascade.y;
  let h = travel * travel;
  let baseSpan = s.y * g.cascade.y * mix(.13 + .87 * flow, 1., g.ice.x);
  let span = baseSpan * (.94 + g.cascadePhase.w * h);
  let reach = (1.48 + .75 * flow) * g.impactAxis.w;
  let lean = .19 + .38 * g.jetFlight.x;
  var p = vec3f(s.x + span * x + lean * h, s.z * (1. - h), s.w + travel * reach);
  var alpha = g.fx.z * min(1., flow) * pulse * (1. - g.ice.x);
  if (g.fallShape.x > 0.) {
    p = siteFlight(sculptFall(p, s, x, travel, span), x, travel, flow);
    alpha *= ribbonCoverage(x, travel, seed.xyz);
    if (lane > 0u) {
      alpha *= 1. - smoothstep(.32, .87, g.fallShape.x * g.fallPath.w);
    }
  }
  let tangent = g.impactAxis.xy;
  let forward = vec2f(-tangent.y, tangent.x);
  let fine = g.rebound.z;
  var radius =
    mix(g.drops.x, g.drops.y, pow(r.z, g.drops.z))
      * g.droplet.x
      * mix(.93, .274 + .181 * r.w, fine)
      * (1. + .001 * g.fluid.z)
      * (1. - .34 * ingredientShare(2.));
  let budget = select(select(5.9, 2.34, g.post.w > 0.), 1., g.post.w > 1.);
  var velocity = vec3f(0.);
  var size = vec2f(radius);
  var spin = 0.;
  var kind = SPRAY_BEAD;
  var thread = 0.;
  if (!falling && lane == 0u && rockTakes(x, family, slot < 4u)) {
    let thrown = rockBurst(n, x, r, seed, shift, haze, radius, budget);
    p = thrown.p;
    velocity = thrown.velocity;
    size = thrown.size;
    radius = thrown.radius;
    thread = thrown.thread;
    spin = thrown.spin;
    kind = thrown.kind;
    alpha = thrown.alpha;
    t = thrown.t;
    period = thrown.period;
  } else if (otherSpray() && nozzle) {
    // Detach from the actual sculpted sheet at the instant of release.
    // Free travel then uses the pool spray's gravity, drag and wind.
    let age = delay * g.physics.z;
    let history = (delay - shift / g.physics.z) * share;
    let start = sheetPoint(0u, .15 * x, travel, history, history * g.metalClock.y).p;
    let launch = g.nozzle.y * jetDirection(6.2831853 * r.y, r.z);
    let air = vec3f(g.physics.y, 0., 0.) + fanVelocity(start);
    let bead = flyBead(DetachedBead(start, launch), age, air, beadDrag(radius));
    p = bead.p;
    velocity = bead.velocity;
    let floorY = select(poolStage(), floorLevel(p.xz), g.checkTone.y > 0.);
    alpha =
      select(0., .93, pulse > 0.)
        * min(1., flow)
        * pulse
        * (1. - g.ice.x)
        * smoothstep(.0, .022, t)
        * (1. - smoothstep(.87, 1., t))
        * smoothstep(.0, .08, p.y - floorY);
  } else if (falling) {
    let depart = .017 + (.54 - .21 * seed.z) * seed.y;
    if (t <= depart || alpha <= 0. || capture >= 1.) {
      return SprayParticle(vec4f(0., 0., -1., 1.), p, vec2f(0.), vec3f(0.), 0., vec4f(0.));
    }
    let free = t - depart;
    let age = free * g.physics.z;
    let start = detach(lane, x, depart, free - shift * share / g.physics.z);
    // Vary the air speed across a family. Velocity stays continuous at
    // release. Fine beads respond faster to the same eddy than heavy ones.
    let gust =
      vec2f(
        1.47 * (seed.z - .5) + .47 * (r.y - .5),
        .47 + 1.77 * r.y + .39 * seed.z,
      ) * (.27 + .73 * g.jetEdge.z);
    let air = vec3f(g.physics.y + gust.x, 0., gust.y) + fanVelocity(start.p);
    let bead = flyBead(start, age, air, beadDrag(radius));
    p = bead.p;
    velocity = bead.velocity;
    let emerge = smoothstep(.0, .105, free);
    let clear = smoothstep(.0, max(.04, 2. * radius), p.y - poolStage());
    alpha *= emerge * clear * (1. - smoothstep(.83, 1., t)) * (.43 + .36 * g.jetEdge.z) * (1. - capture);
  } else {
    // Evaluate the particular tongue at its launch phase. Sampling the
    // latest impact would drag airborne drops along with the next pulse.
    if (g.checkTone.y > 0.) {
      p.y += floorLevel(p.xz);
    } else {
      p.y += poolStage();
    }
    let tongue = impactTongue(stripe, released, flow);
    let power = plungePower(flow) * rebound;
    let strength = .57 + .79 * tongue.x;
    let fan = impactFan(x, stripe, released, 1., 0., flow, tongue) * select(.56, 1., lane == 0u);
    let swell = .15 * power * sqrt(g.hydraulic.y) * g.waves.x;
    p += (1. - g.ice.x) * (fan + vec3f(.14 * forward.x, swell, .14 * forward.y));
    if (lane == 0u && ingredientShare(2.) > 0.) {
      // Birth records use the earlier impact phase. Do not drag a bead
      // already in the air across the water with a moving ligament.
      // The beads it left have moved less than the water since.
      let left =
        clockLater(
          beadFlight(-ahead),
          travel + delay * share - g.metalClock.y * share * (delay - shift / g.physics.z),
        );
      let section = silverAt(x, 1., clockPaced(left, 1.18));
      let wet = 1. - smoothstep(section.y - .13, section.y + .06, abs(section.x));
      let flare = ingredientShare(2.);
      alpha *= mix(1., wet * (.26 + .74 * smoothstep(.42, .79, r.y)), flare);
      if (g.fallRibbons.y == 0. && g.impactSpan.y + g.impactSpan.z == 0. && g.impactSpan.w == 0.) {
        let rim = landingRadius(flow, g.ice.x, g.impactSpan) - .11;
        let foot =
          vec2f(-.53 + .38 * g.jetFlight.x, -3.26 + reach) + tangent * (2. * x * rim) + forward * .032;
        p = mix(p, vec3f(foot.x, .041 + g.metalFoot.y * flow * .42, foot.y), flare);
      }
    }
    if (rebound < 1.) {
      p = impact + vec3f(.052 * (r.x - .5), .038, .051 + .036 * (r.z - .5));
      alpha *= select(1.26, .64, haze);
    }
    if (g.fallSite.z > 0. && seed.z < .22) {
      p = mix(p, vec3f(BRINK.x + x + .19, 1.72, -2. + r.z), g.fallShape.x);
    }
    let spread = g.plunging.y;
    if (haze) {
      // A fast, short ascent rolls over into slower expanding banks.
      // Launch phase fixes the curl. Each bank drifts with the wind and
      // thins into the air well before the next release at this source.
      kind = SPRAY_HAZE;
      let rise = t * (2. - t);
      let curl = g.jetSpray.x;
      let phase = 2. * PI * seed.z + 3.8 * t + 1.8 * tongue.y;
      let roll = vec2f(cos(phase), sin(phase));
      let drift = g.pattern.z * t * spread;
      let side = (seed.z - .5) * 2.36 + (r.x - .5) * 1.02 + .59 * roll.x * curl + .78 * x;
      let arc = (.19 + .76 * seed.y + .69 * (r.y - .5) + .28 * roll.y * curl) * spread * rise;
      let horizontal =
        tangent * (drift * side) + forward * arc + vec2f(g.jetFlight.x * .61 * t * t * period, 0.);
      let height = g.plunging.x * rise * (.14 + .71 * seed.y + .26 * r.y) * strength;
      p += vec3f(horizontal.x, height + .19 * rise * curl * roll.y, horizontal.y) * sqrt(power);
      if (g.fallSite.x > 0. || g.fallSite.y > 0.) {
        p.y += g.fallShape.x * t * t * (2.4 + .94 * sin(19. * x)) * r.z;
      }
      let extent = (.2 + .54 * t) * (.71 + .53 * r.w) * (.94 + .06 * budget) * rebound;
      size = extent * vec2f(.77 + .24 * spread, .71 + .41 * seed.y);
      spin = 2. * PI * seed.z + 1.23 * t * curl;
      let outside = smoothstep(.16, .5, abs(x));
      let billow =
        noise(
          vec2f(dot(p.xz, tangent) * 1.54 - .46 * delay * g.jetFlight.x, clockCells(cycles, -1.3, 1.9 * p.y)),
        );
      // Dense spray rises in bursts from the strongest fingers. Open
      // windows between the bursts so the rolling water remains visible.
      let wake = smoothstep(.13, .87, .59 * tongue.x + .41 * billow);
      let cover =
        (.56 + .85 * outside + .83 * (billow - .5) * curl) * mix(
          1.,
          .23 + .96 * wake,
          openWater() * sat(curl),
        );
      alpha *=
        .062 * budget * g.optics.w * g.rebound.w * sin(PI * t) * strength * max(.14, cover) * bankShare();
    } else {
      let incoming = 2. * s.z / max(.16, g.physics.z) * rebound;
      let launch =
        incoming * restitution * g.rebound.x * sqrt(flow) * (.59 + .71 * tongue.x + .18 * (r.y - .5));
      // From v² = 2gh, 6.8 limits the no-drag rise to 3.4 metres at any gravity. Air
      // drag can shorten the arc further.
      let up = min(sqrt(6.8 * g.physics.x), launch);
      let beta = beadDrag(radius);
      let duration = sprayDuration(up, beta);
      let elapsed = t * duration;
      let motion = flightIntegral(beta, elapsed);
      let angle = 2. * PI * seed.z + .61 * (r.x - .5) + .58 * tongue.y;
      var fanDir = tangent * cos(angle) + forward * (sin(angle) + .64);
      if (rebound < 1. && impact.y > .1) {
        fanDir = tangent * (1.6 * cos(angle)) + forward * (.28 + abs(sin(angle)));
      }
      let sideways = fanDir * g.rebound.y * up * (.25 + .39 * r.w);
      let wind = vec2f(g.physics.y, 0.);
      // In the air's frame, launch speed is sideways - wind and decays with drag. Add
      // wind * elapsed to return to world space. With zero drag motion.x equals
      // elapsed, so the wind term cancels.
      let horizontal = sideways * motion.x + wind * (elapsed - motion.x);
      let attenuation = exp(-beta * elapsed);
      let speed = wind + (sideways - wind) * attenuation;
      velocity =
        vec3f(
          speed.x,
          up * attenuation - g.physics.x * motion.x,
          speed.y,
        ) * (duration / (period * g.physics.z));
      p += vec3f(horizontal.x, up * motion.x - g.physics.x * motion.y, horizontal.y);
      alpha *= smoothstep(.0, .14, t) * (1. - smoothstep(.61, 1., t)) * smoothstep(.0, .09, g.rebound.x);
      if (tuft) {
        // A short, dense tuft breaks into finer drops on the way up.
        kind = SPRAY_TUFT;
        let extent = (.039 + .093 * r.w) * (.68 + .79 * t) * sqrt(flow);
        size = extent * vec2f(.51 + .34 * spread, .7 + .72 * r.y);
        spin = angle + t;
        alpha *= .18 * sqrt(budget) * strength * g.rebound.w * (1. - smoothstep(.14, .69, t));
      }
    }
  }
  if (!falling) {
    p += fanVelocity(p) * select(.038, .116, haze) * t * t;
  }
  p = warp(p);
  let center = clip(p);
  if (g.timeLens.z > 0. && g.detail.z == 0.) {
    let uv = center.xy / max(.0001, center.w) * vec2f(.5, -.5) + .5;
    let weight = lensMask(uv);
    alpha *= select(1. - weight, weight, second);
  }
  // Metallic globules stay round and produce very little mist.
  let silver = ingredientShare(2.);
  if (kind == SPRAY_BEAD) {
    // Differentiate the perspective divide. A drop coming towards the
    // camera has almost no streak. At the apex the bead rounds out.
    let delta = g.vp * vec4f(velocity * vec3f(1., 1. - 2. * g.detail.z, 1.), 0.);
    let scale = length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y));
    let pixel = 2. * max(.0001, center.w) / (g.screen.y * scale);
    let screen =
      (delta.xy - center.xy * (delta.w / max(.001, center.w))) * vec2f(g.screen.x / g.screen.y, 1.) / scale;
    let speed = length(screen);
    spin = -atan2(screen.x, screen.y + .00001) + radians(g.flags.y) + g.lens.w * PI;
    let strain = .49 * g.droplet.y * g.droplet.z * r.x * min(1., speed * .31) * (1. - .75 * silver);
    // Lens exposure follows the projected speed of a drop. The streak
    // of a fast fine drop can be many radii long. The area normalisation
    // below spreads its light over the entire exposure.
    let trail = g.jetAir.w * mix(min(2.16 * radius, .00189 * speed), min(.036, .0042 * speed), openWater());
    let axes = radius * dropAxes(strain, hash(k + 67.2)) + vec2f(0., trail + thread);
    // Widen a subpixel bead to the pixel filter and pay back the area
    // in opacity. This avoids white single-frame dots as the camera moves.
    let baseSize = sqrt(axes * axes + vec2f(3.27 * pixel * pixel));
    let haze = g.stability.x * (1. - smoothstep(.42, 2.6, radius / pixel));
    size = sqrt(baseSize * baseSize + vec2f(2.61 * haze * pixel * pixel));
    // A thread is a solid sliver, not one bead smeared by the shutter.
    let coverage = radius * (radius + .6 * thread) / (baseSize.x * baseSize.y);
    // Conserve projected area when a pinprick crosses the pixel grid.
    let spread = (baseSize.x * baseSize.y) / (size.x * size.y);
    alpha *= min(.93, pow(coverage, .67) * (.7 + .49 * r.y) * sqrt(budget)) * spread;
    alpha *= smoothstep(.33, 1.36, center.w);
  } else {
    alpha = (1. - exp(-alpha)) * (1. - .94 * silver);
  }
  // Empty banks can cover much of the viewport up close. Clip all six
  // vertices before rasterization when the density or time mask is zero.
  if (alpha < .0001) {
    return SprayParticle(vec4f(0., 0., -1., 1.), p, vec2f(0.), vec3f(0.), 0., vec4f(0.));
  }
  var particle = billboard(id, p, size, kind, sat(alpha), spin);
  particle.speed =
    abs(g.cascadePhase.z) * select(
      length(velocity),
      2. * (1. - t) * g.plunging.x / (period * g.physics.z),
      haze,
    );
  // Carry the actual flight age for crystallisation. Rebounding spray
  // keeps the ice acquired on the descent. Other shots keep their old clock.
  let age = select(t, sat(travel + delay), g.jetFlight.w > 0.);
  return sprayParticle(particle, vec4f(size, age, hash(k + 67.2)));
}

// Each tip gathers a bead, then sheds a smaller drop as the neck
// pinches off. Use the sheet's integrated flight clock so a change of
// gravity, a freeze or a reversal stays in step with the falling water.
fn fangDrip(id: u32, i: u32) -> SprayParticle {
  let slot = i / 2u;
  let tip = g.fangTips[slot];
  let seed = fract(.17 + .618034 * f32(slot));
  let trailing = (i & 1u) != 0u;
  let height = max(0., tip.y - tip.w);
  let flight = sqrt(height / g.jetSection.y);
  let fill = .51 + .37 * seed;
  let period = fill + flight + .096;
  let age = period * fract(seed + clockRounds(splashClock(0.), period)) - fill - select(0., .067, trailing);
  let t = max(0., age);
  let flow = arrivalFlow(t) * flowPulse(-t * g.physics.z);
  let fall = sqrt(sat(1. - tip.y / BRINK.y));
  let gap = sprayDistance(tip.xyz, fall, flow);
  let reach = (1. - smoothstep(.13, .56, tip.y - BRINK.y)) * (1. - smoothstep(1.46, 2.54, gap));
  let wet = g.fx.x * openWater() * smoothstep(.0, 2.1, flow) * reach;
  let grow = select(smoothstep(-fill, -.04, age), smoothstep(-.17, -.03, age), trailing);
  let scale = g.patina.z * g.maskShape.y * g.droplet.x * sqrt(wet);
  let radius = scale * (.047 + .018 * seed) * grow * select(1., .41, trailing);
  let gather = smoothstep(-.27, .0, age);
  let neck = gather * (1. - smoothstep(.0, .14, t));
  let stretch = 1. + g.droplet.y * (1.25 * neck + .93 * smoothstep(.04, .73, t));
  let axes = radius * vec2f(inverseSqrt(stretch), stretch);
  // Hang the growing bead from its upper end. Once released, the
  // centre keeps falling even as surface tension pulls the neck in.
  let hang = radius * (.78 + 1.02 * g.droplet.y * gather);
  let drop = tip.xyz - vec3f(0., g.jetSection.y * t * t + hang, 0.);
  if (radius < .0005 || drop.y <= tip.w) {
    return SprayParticle(vec4f(0., 0., -1., 1.), drop, vec2f(0.), vec3f(0.), 0., vec4f(0.));
  }
  var bead = billboard(id, warp(drop), axes, SPRAY_DRIP, smoothstep(0., axes.y, drop.y - tip.w), 0.);
  bead.speed = abs(g.cascadePhase.z) * 2. * g.jetSection.y * t / g.physics.z;
  return sprayParticle(bead, vec4f(axes, t, seed));
}

@vertex
fn sprayVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> SprayParticle {
  if (otherSpray()) {
    // The two ordinary spray banks each reserve 32768 particle IDs.
    if (i >= 131072u) {
      return immersedBubble(id, i - 131072u);
    }
    if (i >= 65536u && i < 65544u) {
      return fangDrip(id, i - 65536u);
    }
    let water = ingredientShare(0.) + ingredientShare(2.);
    // Resolve water by stable particle ID in a blend. The same bead owns
    // both time-lens samples. Everything past the two banks is water too.
    let bead = i >= 65544u || (photoSheet() && (water >= 1. || hash(f32(i % 32768u) + 81.6) < water));
    if (!bead) {
      return sprayParticle(materialSpray(id, i), vec4f(0.));
    }
  }
  return waterSpray(id, i);
}

fn materialSpray(id: u32, i: u32) -> Particle {
  if (twoCourses) {
    course = dropCourse(i);
  }
  let k = f32(i % 32768u) * 13.18;
  let r = vec4f(hash(k), hash(k + 8.), hash(k + 4.), hash(k + 12.));
  let shift = select(0., (g.trail.w - g.eye.w) * g.cascadePhase.z, i >= 32768u);
  let clock = fallSeconds(shift);
  let visc = 1. / (1. + g.fluid.y * 0.34);
  let mist = (i % 32768u) % 10u == 0u;
  let curtain = (i % 32768u) % 3u == 0u;
  let lane = select(0u, (i % 32768u) % 5u, r.w < .37 * g.entrain.w && g.plunging.z == 0.);
  let s = stream(lane);
  var cycles = splashClock(shift / g.physics.z);
  if (curtain && !mist) {
    cycles = clockPaced(fallFlight(-shift * g.fallPace.w / g.physics.z), -1.);
  }
  let scatter = hash(k + 23.);
  let fraction = ingredientShare(0.);
  let returnJet = !mist && !curtain && fraction > 0.;
  let restitution = .08 + .31 * r.y * r.y;
  // Use the signed integral of the fall rate. Speed modulation must not
  // reset an entire plume by multiplying the current rate by elapsed time.
  var t = fract(scatter + clockWithin(clockPaced(clockPaced(cycles, .5 + r.z), select(1.32, .66, mist)), 1.));
  if (returnJet) {
    t = fract(scatter + clockRounds(cycles, 2. * restitution));
  }
  if (curtain && !mist && fraction > 0.) {
    t = fract(scatter + clockWithin(cycles, 1.));
  }
  let distance = select(1., t, curtain && !mist);
  let pulse = flowPulse(shift - distance * g.fallPace.z);
  let flow = sqrt(arrivalFlow(distance) * pulse / 10.5);
  let x = s.x + (r.x - 0.5) * s.y * flow * g.cascade.y;
  let strength = visc * flow * g.cascade.w;
  let group = noise(vec2f(x * 1.36, clockCells(clock, 1.84, 0.)));
  let burst = .63 + .83 * group;
  let velocity = vec2f((r.z - 0.5) * 2.73, r.y * 1.64) * strength * burst * g.plunging.y;
  var p =
    vec3f(
      x + velocity.x * t,
      4. * t * (1. - t) * r.w * r.w * strength * 1.21 * burst,
      s.w + (1.48 + .75 * flow) * g.cascade.z + velocity.y * t,
    );
  var size = vec2f(mix(g.drops.x, g.drops.y, pow(r.z, g.drops.z))) * (1. + g.fluid.z * 0.001);
  var a = 0.92 * (1. - t * t) * g.fx.z;
  if (curtain && !mist) {
    let loose =
      vec3f(x + (r.z - .5) * .74 * t, s.z * (1. - t * t), s.w + t * (2.14 + r.y * 1.14) * g.cascade.z);
    // Launch in the tangent of the accelerating curtain. Only a fraction
    // detach near the lip. Avoid a line of evenly spaced pearls there.
    let depart = .018 + (.46 - .24 * r.y) * r.w;
    let aged = smoothstep(depart, depart + .22, t);
    let sx = s.x + (r.x - .5) * s.y * g.cascade.y * (.13 + .87 * flow) * (.94 + g.cascadePhase.w * t * t);
    let launch = g.impactAxis.w * (1.48 + .75 * flow);
    let thrown =
      vec3f(
        sx + (.19 - .10 * g.jetFlight.x) * t * t + (r.z - .5) * .98 * aged * t,
        loose.y,
        s.w + t * (launch + .05) + (.08 + .63 * r.y - .24 * r.z) * aged * t,
      );
    p = mix(loose, thrown, fraction);
    a *= mix(1., aged, fraction);
    size.y *= 1. + t * mix(2., 3.6 * g.jetAir.w, fraction);
  }
  if (mist) {
    size = vec2f(.24 + t * .63) * (.83 + .44 * r.y) * vec2f(.81 + .26 * g.plunging.y, .9 + .24 * r.w);
    p.y = .043 + (1. - (1. - t) * (1. - t)) * r.z * burst * g.plunging.x;
    p.x += sin(k + t * 3.) * .87 * t * g.pattern.z * g.plunging.y;
    p.z += (r.y - .36) * 1.31 * g.plunging.y;
    let eddy =
      2. * PI * noise(vec2f(clockCells(clock, -.08, .63 * x), clockCells(clock, -.61, t * .64))) + t * 2.8;
    let lift = g.jetSpray.x * t * g.plunging.y;
    p += vec3f(.47 * cos(eddy), .21 * (1. + sin(eddy)), .29 * sin(eddy)) * lift;
    a = .165 * sin(t * PI) * g.optics.w * burst / (1. + 1.23 * g.post.w * g.post.w);
    // Viscous oil atomizes poorly. Keep a faint haze at the impact line.
    let heavy = finishShare(3.) + finishShare(5.);
    if (heavy > 0.) {
      a *= mix(1., .065 / (1. + g.fluid.y), heavy);
    }
  }
  p.x += t * t * g.jetFlight.x * 0.48;
  // Rebound from the local foot of each jet, then apply the same curved
  // lip, gather, spiral and landing shelf as the parent fall.
  var sideways = vec2f(0.);
  var reboundVelocity = vec3f(0.);
  if (returnJet) {
    let incoming = 2. * s.z / max(.16, g.physics.z);
    let exitSpeed = min(sqrt(6.8 * g.physics.x), incoming * restitution * g.rebound.x * sqrt(flow));
    let radius = max(.0002, size.x * g.droplet.x * (.25 + .4 * r.w));
    let beta = g.jetAir.z * min(6., .0023 / radius);
    let elapsed = t * sprayDuration(exitSpeed, beta);
    let travel = flightIntegral(beta, elapsed);
    let bearing = hash(k + 4.7) * 2. * PI;
    sideways = vec2f(cos(bearing), sin(bearing) + .34) * g.rebound.y * (.39 + .68 * r.w) * exitSpeed;
    let wind = vec2f(g.physics.y, 0.);
    let horizontal = sideways * travel.x + wind * (elapsed - travel.x);
    let attenuation = exp(-beta * elapsed);
    let tangential = wind + (sideways - wind) * attenuation;
    reboundVelocity = vec3f(tangential.x, exitSpeed * attenuation - g.physics.x * travel.x, tangential.y);
    let position =
      vec3f(
        x + horizontal.x + (.38 * g.jetFlight.x + .19) * (1. - g.fallShape.x),
        .018 + exitSpeed * travel.x - g.physics.x * travel.y,
        s.w + (1.48 + .75 * flow) * g.impactAxis.w + .15 + horizontal.y,
      );
    p = mix(p, position, fraction);
  }
  if (g.fallShape.x > 0.) {
    let flight = select(1., t, curtain && !mist);
    let span = s.y * flow * g.cascade.y * (.94 + g.cascadePhase.w * flight * flight);
    let source = vec3f(x, 0., s.w);
    let jet = vec3f(s.x + (r.x - .5) * span + (.19 + .38 * g.jetFlight.x) * flight * flight, 0., s.w);
    p += sculptFall(jet, s, r.x - .5, flight, span) - mix(jet, source, g.fallShape.x);
    p = siteFlight(p, r.x - .5, flight, flow);
    if (g.fallSite.z > 0. && !curtain && r.y < .22) {
      let pool = vec3f(BRINK.x + r.x - .31, 1.68 + .3 * t * (1. - t) * (1. + r.z * 3.), -2. + r.z + t * .29);
      p = mix(p, pool, g.fallShape.x);
      if (mist) {
        a *= 1. - .86 * g.fallShape.x;
      }
    }
    if (mist && (g.fallSite.x > 0. || g.fallSite.y > 0.)) {
      p.y += g.fallShape.x * t * t * (2.4 + .94 * sin(19. * r.x)) * r.z;
      size *= 1. + .68 * t * g.fallShape.x;
    }
    a *= ribbonCoverage(r.x - .5, flight, r.yzw);
    if (lane > 0u) {
      a *= 1. - smoothstep(.32, .87, g.fallShape.x * g.fallPath.w);
    }
  }
  if (curtain && !mist) {
    p.y += poolStage() * t * t;
  }
  if (mist || !curtain) {
    if (g.checkTone.y > 0.) {
      p.y += floorLevel(p.xz);
    } else {
      p.y += poolStage();
    }
  }
  if (!mist) {
    size *= g.droplet.x * vec2f(1., 1. + g.droplet.y * g.droplet.z * (r.y * r.y * 1.65 - 0.34));
  }
  var lean = (r.x - 0.5) * g.droplet.z * 1.35;
  var kind = select(0., 9., mist);
  if (fraction > 0. && !mist) {
    let fine = sat(g.rebound.z * fraction);
    if (returnJet) {
      // Project velocity into camera space so a streak follows the same
      // trajectory when the camera crosses to the other side of the pool.
      let tangent = g.vp * vec4f(reboundVelocity, 0.);
      let center = g.vp * vec4f(p, 1.);
      let projected = tangent.xy - center.xy * (tangent.w / max(.001, center.w));
      let basis =
        vec2f(length(vec3f(g.vp[0].x, g.vp[1].x, g.vp[2].x)), length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)));
      let speed = projected / max(basis, vec2f(.001));
      let tail = g.jetAir.w * min(3.2, .54 * length(speed)) * fine;
      lean = mix(lean, -atan2(speed.x, speed.y + .0001), fraction * smoothstep(.0, .17, tail));
      size *= vec2f(inverseSqrt(1. + tail), 1. + tail);
      a *= smoothstep(.0, .093, t) * smoothstep(.0, .09, g.rebound.x);
      if ((i % 32768u) % 7u == 1u) {
        // Clusters of air and fine spray at the base of a breaking jet.
        // They grow while the rising water loses its vertical momentum.
        kind = 10.;
        let radius = (.021 + .064 * r.w) * (.58 + .96 * t) * sqrt(flow);
        size = vec2f(radius * (1.08 + .29 * r.x), radius * (.51 + .56 * r.z));
        a *= .27 * fraction * g.rebound.w * burst * (1. - smoothstep(.21, 1.07, p.y - poolStage()));
        lean *= .31;
      }
    }
    if (kind < 1.) {
      size *= mix(1., .43 + .29 * r.w, fine);
      a *= mix(1., .24 + .49 * r.y, fine);
    }
  }
  if (g.timeLens.z > 0. && g.detail.z == 0.) {
    let center = clip(warp(p));
    let uv = center.xy / max(.0001, center.w) * vec2f(.5, -.5) + .5;
    let weight = lensMask(uv);
    a *= select(1. - weight, weight, i >= 32768u);
  }
  a *= mix(1., select(g.sugar.z, .03 * g.sugar.z, mist), g.sugar.w);
  if (mist) {
    a *= g.rebound.w;
  }
  p += fanVelocity(p) * select(.038, .116, mist) * t * t;
  if (kind < 1. && fraction > .0) {
    size *= mix(1., .56 + .28 * hash(k + 1.821), fraction);
  }
  let opacity = a * min(1., flow) * (1. - g.ice.x) * pulse;
  var particle = billboard(id, warp(p), size, kind, opacity, lean);
  let rise =
    select(
      4. * (1. - 2. * t) * r.w * r.w * strength * 1.21 * burst,
      2. * (1. - t) * r.z * burst * g.plunging.x,
      mist,
    );
  let rate = select((.5 + r.z) * select(1.32, .66, mist), 1., curtain && !mist && fraction > 0.);
  let fall = length(vec2f(2. * s.z * t, (2.14 + r.y * 1.14) * g.cascade.z));
  let drift = rate * select(length(vec3f(velocity, rise)), fall, curtain && !mist) / g.physics.z;
  particle.speed = abs(g.cascadePhase.z) * select(drift, length(reboundVelocity), returnJet);
  return particle;
}

@fragment
fn objectsFS(v: Particle) -> ZonePixel {
  if (v.attrs.x < 0.5 && g.detail.z == 0.) {
    discard;
  }
  return gradeSample(particleColor(v), Z_PROPS, v.world.y, gradeRain(v.world.y), v.speed, v.pos.xy);
}

@fragment
fn particleFS(v: SprayParticle) -> ZonePixel {
  return sprayPixel(v);
}

// A drop, a tuft of spray or an air bubble before its zone's color grade.
struct SprayTone {
  value: vec4f,
  zone: u32,
  height: f32,
  wet: f32,
}

// The grade is most of this shader, so every kind shares one copy of it.
fn sprayPixel(v: SprayParticle) -> ZonePixel {
  let tone = sprayTone(v, length(vec2f(dpdx(v.uv.x), dpdy(v.uv.x))) * g.sampling.x);
  return gradeSample(tone.value, tone.zone, tone.height, tone.wet, v.speed, v.pos.xy);
}

fn spraySunlight(p: vec3f) -> vec3f {
  var sun = lightColor();
  if (g.cinemaSurface.y > 0.) {
    sun += solarColor() * columnWeight(p);
  }
  return sun;
}

fn sprayTone(v: SprayParticle, footprint: f32) -> SprayTone {
  if (otherSpray() && v.attrs.x >= SPRAY_AIR) {
    return SprayTone(airFilm(v, footprint), Z_POOL, v.world.y, 1.);
  }
  if (otherSpray() && v.attrs.x < SPRAY_BEAD) {
    let drop = particleColor(Particle(v.pos, v.world, v.uv, v.attrs, v.speed));
    let wet = mix(1., g.sand.y, finishShare(12.));
    return SprayTone(drop, Z_SPRAY, v.world.y, wet);
  }
  let drip = v.attrs.x == SPRAY_DRIP;
  var beadUV = v.uv;
  if (g.dropWave.z > 0. && v.attrs.x == SPRAY_BEAD) {
    beadUV = dropUV(v.uv);
  }
  if (drip) {
    let taper = .21 + .91 * (1. - smoothstep(.0, .18, v.grain.z));
    beadUV.x *= 1. + taper * max(0., .03 + v.uv.y * (1. - 2. * g.detail.z));
  }
  let r2 = dot(beadUV, beadUV);
  if (v.attrs.y < .0001 || r2 >= 1. || (g.detail.z > 0. && v.world.y < poolStage())) {
    discard;
  }
  let mirror = vec3f(1., 1. - 2. * g.detail.z, 1.);
  let view = normalize(scenePoint(g.eye.xyz) - v.world);
  let orient = v.attrs.z - radians(g.flags.y) - g.lens.w * PI;
  let axisX = normalize(vec3f(g.vp[0].x, g.vp[1].x, g.vp[2].x)) * mirror;
  let axisY = normalize(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y)) * mirror;
  let right = cos(orient) * axisX + sin(orient) * axisY;
  let up = cos(orient) * axisY - sin(orient) * axisX;
  let seed = v.grain.w;
  let phase = sprayScatter(dot(-view, g.sun.xyz));
  if (v.attrs.x != SPRAY_BEAD && !drip) {
    let tuft = v.attrs.x == SPRAY_TUFT;
    let age = v.grain.z;
    let p = v.world + v.uv.x * right * v.grain.x + v.uv.y * up * v.grain.y;
    let q = v.uv * 2.54 + vec2f(seed * 93. + age, seed * 137. - 1.37 * age);
    let eddy = textureSampleLevel(grain, linear, q / 512., 0.).rg - .5;
    let swirl = q + vec2f(eddy.y, -eddy.x) * (.72 * g.jetSpray.x);
    let span = footprint * 2.54;
    let bank = mix(noise(swirl * 2.15), .5, g.stability.x * smoothstep(.38, 1.36, span * 2.15));
    let fleck = mix(noise(swirl * 5.61 + .92 * bank), .5, g.stability.x * smoothstep(.38, 1.36, span * 5.61));
    let depth = .51 * eddy.x + .36 * (bank - .5) + .23 * (fleck - .5);
    let cotton = smoothstep(-.43, .41, depth);
    let shell = sat(1. - r2 + .79 * depth);
    let density =
      select(
        (1. - r2) * shell * (.28 + 1.18 * cotton),
        shell * (.22 + 1.26 * cotton) * smoothstep(0., .28, 1. - r2),
        tuft,
      );
    let visibility = sprayLight(p);
    let sky = skyTint() * (.49 + .25 * sat(p.y) + .29 * cotton + .18 * bank);
    let beam = spraySunlight(p) * g.whitewater.x * g.jetSpray.w * visibility;
    let rim = .63 + .55 * r2 + .52 * fleck;
    let scatter = sprayGlow(dot(-view, g.sun.xyz));
    var color = sky + beam * scatter * rim + spraySpectrum(normalize(scenePoint(g.eye.xyz) - p), visibility);
    // The sun reaches the outer edge of each puff first. Even a cloud
    // in shadow receives skylight between its dense knots.
    let depthLight = cascadeDetail();
    if (depthLight > 0.) {
      let slope = dot(right * v.uv.x + up * v.uv.y, g.sun.xyz);
      let shade = sat(.54 - .54 * slope + .4 * depth);
      let path = sat(density * shade);
      let lining = smoothstep(.15, .9, slope) * (1. - shell);
      color +=
        depthLight * (beam * scatter * (.85 * lining - .5 * path)
          + .12 * skyTint() * (1. - cotton)
          - .28 * sky * path);
    }
    if (stained()) {
      color = stainSpray(color, p.y - poolStage());
    }
    // Thin wisps separate from the dense spray before it disperses.
    // When the flecks are too small to see, keep their average coverage.
    let gaps = smoothstep(.24, .76, .65 * bank + .35 * fleck);
    let broken = 1. + depthLight * select(.74, 1.26, tuft) * (gaps - .5);
    let cover = smoothstep(-.03, .16, p.y - poolStage()) * density * broken;
    let room = airRoom(v.pos, AIR_DEEP * min(v.grain.x, v.grain.y) * sqrt(1. - r2));
    return SprayTone(vec4f(color, sat(cover * v.attrs.y) * room), Z_SPRAY, p.y, 1.);
  }
  // Resolve a sky reflection and the two refractions through a round
  // bead. Below a few pixels integrate the highlights over the bead,
  // keeping luminance continuous instead of sampling a vanishing glint.
  let resolved = 1. - smoothstep(.17, .53, footprint * (1. + .32 * g.stability.x));
  let visibility = sprayLight(v.world);
  let sun = spraySunlight(v.world) * g.jetSpray.w * visibility;
  let sparkle = .037 + 1.94 * pow(seed, 11.) + .69 * phase.x + .74 * phase.y;
  let scatter = mix(1., .24 + .28 * seed * seed, select(openWater(), 0., drip));
  var n = view;
  var c = skyTint() * (.8 - .48 * (1. - scatter)) + beadTint(finishTint()) * .11 + sun * sparkle * scatter;
  var cover = (1. - r2) * (1. - r2);
  if (resolved > 0.) {
    // Shift the secondary caustic to the far side of an elongated bead.
    // The reflected and transmitted rays sample the scene's filtered sky.
    let width = v.grain.x / v.grain.y;
    let swing = g.droplet.z * sin(6.28 * seed + 11. * v.grain.z);
    let contour = select(beadUV, dropNormal(beadUV), !drip);
    let bend = contour * vec2f(1. + .07 * v.uv.y * swing, .71 + .29 * width);
    let side = bend.x * right + bend.y * up;
    n = normalize(sqrt(1. - r2) * view + side - view * dot(side, view));
    let reflected = reflect(-view, n);
    let inside = refract(-view, n, 1. / g.fluid.w);
    let exitNormal = n - 2. * dot(n, inside) * inside;
    let through = refract(inside, -exitNormal, g.fluid.w);
    let fresnel = schlick(.02, dot(view, n));
    // A bright lobe narrower than the sensor sample needs an area
    // integral. Reduce the exponent and compensate for its wider cap.
    let angular = 1. / (1. + g.stability.x * min(2., 19. * footprint * footprint));
    let reflection = pow(sat(dot(reflected, g.sun.xyz)), mix(13., 95., resolved) * angular);
    let transmitted = pow(sat(dot(through, g.sun.xyz)), mix(9., 61., resolved) * angular);
    let caustic = angular * (4.31 * reflection + 2.17 * transmitted) + .19 * r2 * r2;
    let rough = .105 + .31 * footprint;
    let mirrorSky = min(vec3f(2.6), environment(reflected, rough));
    let clearSky = min(vec3f(1.86), environment(through, rough + .087));
    let fill = skyTint() * (.31 + .35 * sat(.52 + .48 * through.y)) + beadTint(finishTint()) * .14;
    var light = mix(fill, .49 * fill + .56 * clearSky, smoothstep(-.31, .16, through.y));
    if (g.reveal.x == 1.) {
      let amount = zoneStrength(Z_SPRAY, v.world.y, 1., v.speed);
      if (amount > 0.) {
        light = mix(light, partnerLight(windowUV(v.pos.xy), project(v.world + through * .41)), amount);
      }
    }
    c = mix(c, mix(light, mirrorSky, .13 + .87 * fresnel) + sun * caustic, resolved);
    let edge = smoothstep(0., clamp(1.43 * footprint, .063, .93), 1. - r2);
    var body = .47 + .22 * r2;
    // A drop wider than a dozen pixels shows its light. The picture in it is
    // upside down, its rim is dark, and the sky lights only a part of the rim.
    let near = select(1. - smoothstep(.07, .16, footprint), 0., drip);
    if (near > 0.) {
      let arc = smoothstep(.45, .95, dot(side, normalize(axisY * .68 - axisX * .57 + view * .2)));
      let rim = r2 * r2 * (1. - arc);
      let lens =
        light * (1. - .55 * rim)
          + (mirrorSky - light) * (.02 + .75 * fresnel * arc)
          + sun * (caustic - .19 * r2 * r2);
      c = mix(c, lens, near);
      body = mix(body, .52 - .2 * r2 + .3 * r2 * arc, near);
    }
    cover = mix(cover, body * edge, resolved);
  }
  if (drip) {
    // The drops gather in the shadow of the jaw. The lower rim
    // catches light from the bright sheet of water just behind it.
    let cut = beadUV * vec2f(1., 1. - 2. * g.detail.z);
    let spot = (cut - vec2f(-.46 + .21 * seed, .32)) * vec2f(1.84, 1.23);
    let glint = pow(sat(1. - dot(spot, spot)), 5.);
    let lip = sat(.41 + .31 * cut.x - .61 * cut.y);
    let rim = r2 * r2 * (.17 + 1.12 * lip * lip);
    let edge = smoothstep(0., clamp(1.31 * footprint, .06, .89), 1. - r2);
    c = c * .61 + (skyTint() + beadTint(finishTint()) * .42) * mix(.31, rim + 2.46 * glint, resolved);
    cover = max(cover, .89 * edge);
  }
  if (!drip && g.jetFlight.w > 0.) {
    let crystal =
      min(g.jetFlight.w, g.jetFlight.z * max(0., v.grain.z - g.jetFlight.y)) * ingredientShare(0.);
    let frost = skyTint() * vec3f(.69, .88, 1.13) * (.46 + .36 * seed) + sun * (.23 + .41 * seed);
    c = mix(c, frost, crystal);
    cover = mix(cover, smoothstep(0., clamp(footprint, .04, .95), 1. - r2), .42 * crystal);
  }
  c += spraySpectrum(view, visibility) * (.39 + .72 * resolved);
  if (ingredientShare(2.) > 0.) {
    let bead = silverBead(v.world, n, view, visibility);
    c = mix(c, bead, ingredientShare(2.));
    cover = mix(cover, smoothstep(0., clamp(footprint, .046, .95), 1. - r2), resolved * ingredientShare(2.));
  }
  let molten = ingredientShare(5.);
  if (molten > 0.) {
    c = mix(c, lavaBead(v.attrs.z, r2, sat(v.grain.z / max(.01, g.physics.z))), molten);
  }
  c += fireLight(v.world, n, view, c, .38);
  return SprayTone(vec4f(gradeTarget(c, g.waterGrade), v.attrs.y * cover), Z_SPRAY, v.world.y, 1.);
}

fn particleColor(v: Particle) -> vec4f {
  if (v.attrs.y <= .0001) {
    discard;
  }
  var beadUV = v.uv;
  if (v.attrs.x == 0. && g.dropWave.z > 0.) {
    beadUV = dropUV(v.uv);
  }
  let wobble =
    1. + g.droplet.z * (0.095 * beadUV.y + 0.078 * sin(
      3. * atan2(beadUV.y, beadUV.x) + v.attrs.z + g.eye.w * 6.,
    ));
  let r2 = dot(beadUV, beadUV) * select(1., max(1., wobble), v.attrs.x < 0.5);
  if (r2 > 1. || (g.detail.z > 0. && v.world.y < poolStage())) {
    discard;
  }
  let kind = v.attrs.x;
  if (kind > 8.5) {
    let d = flowNoise(v.uv * 3. + v.world.xz);
    let cosTheta = dot(normalize(v.world - g.eye.xyz), g.sun.xyz);
    // Forward Mie lobe with a broad shoulder for multiply scattered light.
    let forward = .034 / pow(1.49 - 1.4 * cosTheta, 1.5);
    let visibility = sprayLight(v.world);
    let sun = spraySunlight(v.world) * g.whitewater.x * g.jetSpray.w * visibility;
    let view = normalize(scenePoint(g.eye.xyz) - v.world);
    let lit =
      skyTint() * (.78 + .25 * g.whitewater.y)
        + sun * (.035 + .34 * forward)
        + spraySpectrum(view, visibility);
    if (kind > 9.5) {
      let froth = flowNoise(v.uv * 5. + v.world.xz * 3.1 + .49 * d);
      let ball = smoothstep(.02, .82, 1. - r2 + froth * .78 - .33);
      let bubbles = lit * (.47 + .29 * froth + .32 * d + .21 * (1. - v.uv.y));
      let skin = g.bubbleSkin.x * openWater();
      let scatter = mix(1., g.bubbleLight.z, skin);
      let weight = mix(1., min(1., g.bubbleFeed.x) * g.bubbleSkin.z, skin);
      return vec4f(bubbles * scatter, sat(v.attrs.y * ball * weight));
    }
    let dust = finishShare(12.);
    let veil =
      flowNoise(
        fallAtOctaves(
          FallCells(
            (v.uv.x * 2.44 + v.world.x) * 2.6 + d,
            clockLater(clockPaced(fallSeconds(0.), -.23), (v.uv.y + v.world.y) * 2.6),
          ),
        ),
      );
    let cotton = mix(d, smoothstep(.04, .91, veil * .64 + d * .59), sat(g.jetSpray.x));
    let coverage = (1. - r2) * (1. - r2) * cotton * (1.14 + .23 * g.jetSpray.x);
    return vec4f(mix(lit, pouredTint() * .91, dust), v.attrs.y * coverage * (1. - g.sand.y * dust));
  }
  var face = beadUV;
  if (v.attrs.x == 0. && g.dropWave.z > 0.) {
    face = dropNormal(beadUV);
  }
  var n = vec3f(face.x, -face.y, sqrt(1. - r2));
  if (v.attrs.x == 0. && g.dropWave.z > 0.) {
    n = normalize(n);
  }
  let h = sat(dot(n, normalize(vec3f(-0.42, 0.56, 0.73))));
  let gloss = pow(h, 46.);
  var c = beadTint(pouredTint()) * 0.78 + skyTint() * (0.19 + 0.76 * r2 + 0.65 * sat(n.y)) + gloss * 4.;
  if (kind == 0. && ingredientShare(0.) + ingredientShare(2.) > 0.) {
    let view = normalize(scenePoint(g.eye.xyz) - v.world);
    let bx = normalize(vec3f(g.vp[0].x, g.vp[1].x, g.vp[2].x));
    let by = normalize(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y));
    let spin = v.attrs.z - radians(g.flags.y) - g.lens.w * PI;
    let uv = face * cos(spin) + vec2f(-face.y, face.x) * sin(spin);
    let surf = normalize(n.z * view + uv.x * bx + uv.y * by);
    let reflected = reflect(-view, surf);
    let fresnel = .02 + .98 * pow(1. - sat(dot(view, surf)), 5.);
    let flash = pow(sat(dot(reflected, g.sun.xyz)), 34.);
    let rim = pow(sat(dot(-view, g.sun.xyz)), 4.) * (.11 + .63 * r2 * r2);
    let skyFill = skyTint() * (.19 + .57 * sat(.47 + .53 * reflected.y) + .39 * fresnel);
    let visibility = sprayLight(v.world);
    let sun = spraySunlight(v.world) * g.jetSpray.w * visibility * (.013 + .63 * flash + .41 * rim);
    c =
      mix(c, skyFill + sun + beadTint(finishTint()) * .18, ingredientShare(0.)) + spraySpectrum(
        view,
        visibility,
      );
    if (ingredientShare(2.) > 0.) {
      c = mix(c, silverBead(v.world, surf, view, visibility), ingredientShare(2.));
    }
  }
  if (kind == 0.) {
    if (dosed()) {
      c = phaseEffluent(g.dose, c, h, v.attrs.z, .18);
    } else if (isEffluent(g.scene.w)) {
      c = contaminated(g.scene.w, pouredTint(), c, h, v.attrs.z, .18);
    }
  }
  if (g.sugar.w > 0. && kind == 0.) {
    let syrup = syrupTint(batchShares());
    c = mix(c, syrup * (.32 + .67 * h) + g.coiling.w * (2.76 * gloss + .13 * r2), g.sugar.w);
  }
  let grains = finishShare(12.);
  if (grains > 0. && kind == 0.) {
    c =
      mix(
        c,
        pouredTint() * (.37 + .68 * h + .19 * noise(v.uv * 6. + v.attrs.z)) * (1. - .36 * g.sand.y),
        grains,
      );
  }
  let oil = finishShare(3.);
  if (oil > 0. && kind == 0.) {
    let film = slickFilm(g.resin.x * (1. + g.oilSkin.y * .11 * sin(v.attrs.z * 11.)), n.z);
    c =
      mix(
        c,
        pouredTint() * (.09 + .31 * h)
          + g.resin.y * film * (.055 + .18 * r2)
          + skyTint() * (.06 + .39 * r2 * r2) * g.oilSkin.w
          + gloss * 1.8,
        oil,
      );
  }
  if (abs(kind - 1.) < 0.5) {
    c = vec3f(0.078, 0.066, 0.055) * (0.5 + h) + gloss;
  }
  if (kind > 1.5) {
    c = vec3f(0.79, 0.39, 0.12) * (0.27 + h) + gloss * 0.3;
    if (abs(kind - 3.) < 0.5) {
      c = vec3f(0.86, 0.062, 0.024) * (0.28 + h) + gloss * 0.9;
    }
    if (abs(kind - 4.) < 0.5) {
      c = sky(reflect(vec3f(0., 0., -1.), n)) * 0.88 + gloss;
    }
    if (abs(kind - 5.) < 0.5) {
      c =
        select(
          vec3f(1., 0.87, 0.64),
          vec3f(0.05, 0.55, 0.94),
          sin(atan2(n.y, n.x) * 4. + v.attrs.z) > 0.,
        ) * (0.43 + h);
    }
    if (abs(kind - 6.) < 0.5) {
      c = vec3f(0.37, 0.16, 0.045) * (0.61 + 0.21 * sin(n.y * 26. + sin(n.x * 6.))) * (0.3 + h);
    }
  }
  c += fireLight(v.world, n, normalize(g.eye.xyz - v.world), c, 0.38);
  if (kind > 0.) {
    c *= 0.75 + 0.46 * noise(v.uv * 22. + v.attrs.z);
  }
  if (kind == 0.) {
    c += pouredTint() * 1.9 * finishShare(4.);
    let molten = finishShare(5.);
    if (molten > 0.) {
      c = mix(c, lavaBead(v.attrs.z, r2, sat(1. - v.world.y * .14)), molten);
    }
  }
  return
    vec4f(
      select(c, gradeTarget(c, g.waterGrade), kind == 0.),
      v.attrs.y * select(1., 0.61 + 0.38 * r2, kind == 0.),
    );
}

// Frozen close-ups use two analytic sphere intersections per user droplet.
// Rays leaving the camera frustum fall back to the procedural sky.
@group(1) @binding(0) var backdrop: texture_2d<f32>;

fn lensSample(p: vec3f, d: vec3f) -> vec3f {
  let coord = project(p + d * min(2.1, distance(p, g.eye.xyz) * 0.61));
  let edge = min(coord, 1. - coord);
  let weight = smoothstep(0., 0.08, min(edge.x, edge.y));
  let background = textureSampleLevel(backdrop, linear, clamp(coord, vec2f(0.002), vec2f(0.998)), 0.).rgb;
  return mix(sky(d), background, weight);
}

@fragment
fn lensFS(v: Particle) -> ZonePixel {
  var beadUV = v.uv;
  if (v.attrs.x == 0. && g.dropWave.z > 0.) {
    beadUV = dropUV(v.uv);
  }
  let wobble =
    1. + g.droplet.z * (0.095 * beadUV.y + 0.078 * sin(
      3. * atan2(beadUV.y, beadUV.x) + v.attrs.z + g.eye.w * 6.,
    ));
  let r2 = dot(beadUV, beadUV) * select(1., max(1., wobble), v.attrs.x < 0.5);
  if (v.attrs.x > 0.5 || r2 > 1.) {
    discard;
  }
  let p = v.world;
  let view = normalize(g.eye.xyz - p);
  let right = normalize(cross(vec3f(0., 1., 0.), view));
  let up = cross(view, right);
  let mu = sqrt(1. - r2);
  // The shape lies along the flight. A long drop is flatter that way, so its
  // highlight is a streak.
  let across = vec2f(cos(v.attrs.z), sin(v.attrs.z));
  let ahead = vec2f(-across.y, across.x);
  let slim = min(1., v.attrs.y);
  let bent = dropNormal(beadUV);
  let face = across * bent.x + ahead * bent.y * slim;
  let n = normalize(mu * view + face.x * right + face.y * up);
  let lamp = across * dot(vec2f(-.57, .68), across) + ahead * dot(vec2f(-.57, .68), ahead) * slim;
  let below = across * dot(vec2f(.65, -1.22), across) + ahead * dot(vec2f(.65, -1.22), ahead) * slim;
  let inside = refract(-view, n, 1. / g.fluid.w);
  let exitN = normalize(n - 2. * dot(n, inside) * inside);
  let outgoing = refract(inside, -exitN, g.fluid.w);
  let reflection = reflect(-view, n);
  let fresnel = schlick(pow((g.fluid.w - 1.) / (g.fluid.w + 1.), 2.), mu);
  var transmitted = lensSample(p, outgoing);
  if (g.reveal.x == 1.) {
    let amount = zoneStrength(Z_SPRAY, p.y, 1., v.speed);
    if (amount > 0.) {
      let hit = project(p + outgoing * min(2.1, distance(p, g.eye.xyz) * .61));
      transmitted = mix(transmitted, partnerLight(windowUV(v.pos.xy), hit), amount);
    }
  }
  let reflected = lensSample(p, reflection);
  var c = mix(transmitted, beadTint(pouredTint()), clamp(g.tint.w * 0.24, 0., 0.89));
  c *= 0.32 + 0.64 * mu;
  c = mix(c, reflected, fresnel);
  let oil = finishShare(3.);
  if (oil > 0.) {
    let film = slickFilm(g.resin.x * (1. + g.oilSkin.y * .11 * sin(v.attrs.z * 11.)), mu);
    c =
      mix(
        c,
        mix(
          pouredTint() * .22 + .08 * transmitted + film * g.resin.y * .14,
          reflected,
          sat((.1 + fresnel) * g.oilSkin.w),
        ),
        oil,
      );
  }
  let rim = pow(sat(1. - mu), 2.);
  let spec = pow(sat(dot(n, normalize(view + up * lamp.y + right * lamp.x))), 116.) * mix(.35, 1., slim);
  let caustic = pow(sat(dot(n, normalize(view + up * below.y + right * below.x))), 15.);
  c += skyTint() * (rim * mix(.35, .75, slim) + spec * 4. + caustic * 0.67);
  if (ingredientShare(2.) > 0.) {
    c = mix(c, silverLight(p, n, view, g.quicksilver.y, reflected, sprayLight(p)), ingredientShare(2.));
  }
  c += pouredTint() * 1.2 * (finishShare(4.) + finishShare(5.));
  let paste = finishShare(6.) + finishShare(8.) + finishShare(11.);
  if (paste > 0.) {
    c = mix(c, pouredTint() * .67, .92 * paste) + spec * paste;
  }
  if (dosed()) {
    c = phaseEffluent(g.dose, c, mu, .43, .07) + spec * (finishShare(13.) + finishShare(14.));
  } else if (isEffluent(g.scene.w)) {
    c = contaminated(g.scene.w, pouredTint(), c, mu, .43, .07) + spec;
  }
  let grains = finishShare(12.);
  if (grains > 0.) {
    c =
      mix(
        c,
        pouredTint() * (.42 + .48 * mu + .23 * noise(v.uv * 12. + v.attrs.z)) * (1. - .35 * g.sand.y),
        grains,
      );
  }
  if (g.sugar.w > 0.) {
    let hue = syrupTint(batchShares());
    let path = 2.4 * abs(dot(n, inside));
    let clear = syrupFilter(path);
    let bead = mix(.21 * hue, transmitted + g.sugar.x * .84 * caustic, clear);
    let glaze =
      mix(bead, reflected, sat(fresnel * g.coiling.w)) + g.coiling.w * skyTint() * (.16 * rim + 3.7 * spec);
    c = mix(c, glaze, g.sugar.w);
  }
  return gradeSample(vec4f(gradeTarget(c, g.waterGrade), 109.), Z_SPRAY, v.world.y, 1., v.speed, v.pos.xy);
}

struct Solid {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) local: vec3f,
  @location(3) @interpolate(flat) kind: f32,
  @location(4) @interpolate(flat) stoneTint: vec3f,
  @location(5) @interpolate(flat) speed: f32,
}

@vertex
fn solidVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Solid {
  let b = bodies[i];
  let cell = id / 6u;
  let uv = (vec2f(f32(cell % 32u), f32(cell / 32u)) + corner(id)) / vec2f(32., 18.);
  let u = uv.x * 2. * PI;
  let v = uv.y * PI;
  let n = vec3f(sin(v) * cos(u), cos(v), sin(v) * sin(u));
  let stone = b.info.x == 1.;
  let a = b.info.y;
  let rot = mat3x3f(vec3f(cos(a), 0., sin(a)), vec3f(0., 1., 0.), vec3f(-sin(a), 0., cos(a)));
  if (b.info.x > 13.) {
    return debrisVS(id, b, rot);
  }
  if (b.info.x == 13.) {
    return rubberDuckVS(id, b.p, rot, b.info.z, u32(b.info.w), length(b.v.xyz));
  }
  if (b.info.x == 12.) {
    // A revolved open barrel. Independent normals at the mouth preserve
    // its rolled edge and recessed fuel surface in the mirror pass.
    let profile =
      array<vec2f, 19>(
        vec2f(0., .837),
        vec2f(.299, .837),
        vec2f(.299, .902),
        vec2f(.302, .92),
        vec2f(.324, .92),
        vec2f(.329, .896),
        vec2f(.31, .882),
        vec2f(.31, .643),
        vec2f(.324, .629),
        vec2f(.324, .606),
        vec2f(.31, .593),
        vec2f(.31, .327),
        vec2f(.324, .314),
        vec2f(.324, .291),
        vec2f(.31, .277),
        vec2f(.31, .035),
        vec2f(.324, .024),
        vec2f(.324, 0.),
        vec2f(0., 0.),
      );
    let row = cell / 32u;
    let edge = profile[row + 1u] - profile[row];
    let section = profile[row] + corner(id).y * edge;
    let radial = vec3f(cos(u), 0., sin(u));
    let materialPt = radial * section.x + vec3f(0., section.y, 0.);
    let normal = normalize(-radial * edge.y + vec3f(0., edge.x, 0.));
    let part =
      select(select(1., 0., row == 6u || row == 10u || row == 14u), select(2., 3., row == 0u), row < 3u);
    let p = warp(b.p.xyz + rot * (materialPt - vec3f(0., .46, 0.)) * (b.p.w / .32));
    return Solid(clip(p), p, rot * normal, materialPt, 12., vec3f(b.info.z, part, b.p.w), length(b.v.xyz));
  }
  if (b.info.x == 7. || b.info.x == 8.) {
    let quad = id / 6u;
    let face = quad / 96u;
    let ij = vec2f(f32(quad % 12u), f32(quad % 96u / 12u));
    let st = 2. * (ij + corner(id)) / vec2f(12., 8.) - 1.;
    let side = select(-1., 1., face % 2u == 1u);
    var axis = vec3f(side, 0., 0.);
    var local = vec3f(side, st);
    if (face >= 2u) {
      axis = vec3f(0., side, 0.);
      local = vec3f(st.x, side, st.y);
    }
    if (face >= 4u) {
      axis = vec3f(0., 0., side);
      local = vec3f(st, side);
    }
    let shape = select(vec3f(.8), vec3f(.8, .093, 1.68), b.info.x == 7.);
    let pos = warp(b.p.xyz + rot * (local * shape) * b.p.w);
    return Solid(clip(pos), pos, rot * axis, local, b.info.x, vec3f(0.), length(b.v.xyz));
  }
  var local = n;
  var normal = n;
  var stoneTint = vec3f(0.);
  if (stone) {
    let mesh = b.info.z;
    stoneTint = pow(unpack4x8unorm(u32(b.info.w)).bgr, vec3f(2.2));
    var scale = vec3f(1.08, .37, .88) * (.92 + .14 * fbm(n.xy * 3. + n.z));
    if (mesh == 1.) {
      scale = vec3f(1.05, .16, 1.05);
    } // disc
    if (mesh == 2.) {
      scale = vec3f(1.28, .32, .59);
    } // oval
    if (mesh == 3.) {
      // taper the wedge and transform its normal by the inverse transpose
      scale = vec3f(1.1, .41, 1.02);
      let taper = .78 - .58 * n.x;
      local.z = n.z * taper;
      normal.z = n.z / taper;
      normal.x = n.x + .58 * n.z * normal.z;
    }
    if (mesh == 4.) {
      // rounded tile
      scale = vec3f(.89, .24, .89);
      let root = sqrt(abs(n));
      local = sign(n) * root;
      normal = n * root;
    }
    if (mesh == 5.) {
      scale = vec3f(.93, .78, .86) * (.89 + .2 * fbm(n.zy * 2. + n.x));
    } // cobble
    local *= scale;
    normal /= scale;
  }
  let q = rot * local;
  let p = warp(b.p.xyz + q * b.p.w);
  return Solid(clip(p), p, normalize(rot * normal), n, b.info.x, stoneTint, length(b.v.xyz));
}

@fragment
fn solidFS(v: Solid) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let view = normalize(g.eye.xyz - v.p);
  let q = v.local;
  let drumPixel = length(fwidth(q)) * g.sampling.x;
  if (v.kind == 13.) {
    let color = duckColor(v, view, drumPixel);
    return
      gradeSample(
        vec4f(atmospheric(v.p, color), 83.),
        Z_PROPS,
        v.p.y,
        1. - smoothstep(.03, .32, v.p.y - poolStage()),
        v.speed,
        v.pos.xy,
      );
  }
  if (v.kind == 12.) {
    let wet = 1. - smoothstep(.04, .34, v.p.y - poolStage());
    let steel = drumMetal(q, normalize(v.n), wet, drumPixel, v.stoneTint.x, i32(v.stoneTint.y));
    let l = shadow(v.p + v.n * .012);
    let c = steel.base;
    let n = steel.normal;
    let skyLight = skyTint() * (.24 + .16 * n.y);
    let spec = ggx(n, view, steel.rough, mix(.04, .54, steel.metalness));
    let factor = schlick(.04, dot(n, view)) * (.39 + steel.metalness);
    let lit =
      c * (skyLight + lightColor() * l * .32 * sat(dot(n, g.sun.xyz))) + lightColor() * spec * l * .48;
    let metal = lit + factor * environment(reflect(-view, n), steel.rough) + steel.glow;
    return
      gradeSample(
        vec4f(atmospheric(v.p, metal + fireLight(v.p, n, view, c, steel.rough)), 82.),
        Z_PROPS,
        v.p.y,
        wet,
        v.speed,
        v.pos.xy,
      );
  }
  let uv = vec2f(atan2(q.z, q.x) / PI, asin(clamp(q.y, -1., 1.)) / PI);
  let grainMask = fbm(q.xy * 83. + q.z * 13.);
  let n =
    normalize(
      v.n + select(.017, .129, v.kind < 2.5) * (textureSampleLevel(grain, linear, uv * 1.4, 0.).rgb - .5),
    );
  var base = vec3f(.43, .21, .072) * (.24 + grainMask * grainMask * 2.61);
  var rough = .49;
  if (v.kind == 1.) {
    let rock = material(q.xz * .18 + q.y * .12, 0, 1.).rgb;
    let band = 1. - smoothstep(.012, .042, abs(q.z + q.y * .28 + .064 * grainMask + .14));
    base = pow(rock, vec3f(2.2)) * .56;
    if (any(v.stoneTint > vec3f(0.))) {
      let mineral = dot(rock, vec3f(.21, .72, .07));
      base = v.stoneTint * (.48 + .72 * mineral + .27 * grainMask);
    }
    base += vec3f(.15, .119, .086) * band;
    rough = .23;
  }
  if (v.kind == 3.) {
    base = vec3f(.56, .017, .008) * (.72 + grainMask * .51);
    rough = .36;
  }
  if (v.kind == 4.) {
    base = vec3f(.04);
    rough = .125;
  }
  if (v.kind == 5.) {
    let panels =
      array<vec3f, 6>(
        vec3f(.96, .02, .012),
        vec3f(1.),
        vec3f(.026, .36, .88),
        vec3f(.95),
        vec3f(1., .71, .025),
        vec3f(.97),
      );
    let seam = fract((uv.x + 1.) * 3.);
    base = panels[min(5u, u32((uv.x + 1.) * 3.))] * mix(.49, 1., smoothstep(.0, .019, min(seam, 1. - seam)));
    if (abs(q.y) > .975) {
      base = vec3f(.89);
    }
    rough = .22;
  }
  if (v.kind == 6.) {
    let ring = sin(133. * length(q.xy + vec2f(.4, .12)) + .85 * grainMask + 2. * sin(7. * q.z));
    base = vec3f(.31, .121, .035) * (.75 + .19 * ring + .21 * grainMask);
  }
  if (v.kind == 7. || v.kind == 8.) {
    let door = v.kind == 7.;
    let st = select(select(q.zy, q.xy, abs(q.z) > .999), q.xz, abs(q.y) > .999);
    let rings = sin(85. * st.x + sin(st.y * 4.) + fbm(st * vec2f(19., 2.)) * 12.);
    let oak = vec3f(.32, .134, .041) * (.62 + .38 * grainMask + .16 * rings);
    let frame = max(abs(st.x), abs(st.y));
    let raised = abs(fract(st * vec2f(1., 1.5) + vec2f(0., .5)) - .5);
    let panel = max(raised.x, raised.y);
    let joint = abs(panel - .36);
    let brass = door && distance(st, vec2f(.84, -.02)) < .091;
    let brace = frame > .85 || abs(abs(st.x) - abs(st.y)) < .1;
    base =
      select(
        select(oak, vec3f(.12, .065, .026), brace),
        oak * (.37 + .65 * smoothstep(.002, .048, joint) + .42 * smoothstep(.37, .41, panel)),
        door,
      );
    if (brass) {
      base = vec3f(.96, .47, .074);
      rough = .14;
    }
    if (frame > .975) {
      base *= .41;
    }
  }
  if (v.kind == 9.) {
    let seam = abs(q.z - .62 * cos(2. * atan2(q.y, q.x)));
    base = mix(vec3f(.92), vec3f(.53, .78, .015), smoothstep(.027, .05, seam)) * (.65 + grainMask * .73);
    rough = .81;
  }
  if (v.kind == 10.) {
    let seam = min(min(abs(q.x), abs(q.y)), min(abs(q.z + .35 * cos(2. * atan2(q.y, q.x))), abs(q.z - .63)));
    base = mix(vec3f(.016), vec3f(.73, .129, .019), smoothstep(.018, .035, seam)) * (.64 + .76 * grainMask);
  }
  if (v.kind == 11.) {
    base = vec3f(.032, .18, .79);
    rough = .17;
  }
  if (v.kind > 13.) {
    base = debrisColor(v, grainMask, drumPixel);
    rough = select(.57, .26, v.kind == 18.);
  }
  var wet = 1. - smoothstep(.03, .32, v.p.y - poolStage());
  if (g.checkTone.y > 0.) {
    let cell = floorSample(v.p.xz);
    wet = smoothstep(.0, .01, cell.y) * (1. - smoothstep(.03, .32, v.p.y - cell.x - cell.y));
  }
  rough = mix(rough, .16, wet);
  let l = shadow(v.p + n * .01);
  let spec = ggx(n, view, rough, .042);
  let r = reflect(-view, n);
  let env = mix(sky(r), poolTint(poolPigment(pouredTint())) * .47, smoothstep(.02, .42, -r.y));
  var color = base * (skyTint() * (.26 + .18 * n.y) + lightColor() * sat(dot(n, g.sun.xyz)) * l * .29);
  color += lightColor() * l * spec * .53 + env * select(schlick(.04, dot(n, view)), .88, v.kind == 4.);
  color += fireLight(v.p, n, view, base, rough);
  return
    gradeSample(
      vec4f(atmospheric(v.p, color), select(50., 70., v.kind >= 11.) + v.kind),
      Z_PROPS,
      v.p.y,
      wet,
      v.speed,
      v.pos.xy,
    );
}

@vertex
fn litDrumVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> DrumPatch {
  let b = bodies[i];
  let mouth = warp(b.p.xyz + vec3f(0., b.p.w * 1.4375, 0.));
  let burn = select(0., b.info.z, b.info.x == 12.);
  return drumPatch(id, mouth, b.p.w / .32, burn, f32(i));
}

@vertex
fn crownVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Particle {
  let ring = g.rings[i];
  let uv = corner(id);
  let a = 2. * PI * (f32(id / 6u) + uv.x) / 96.;
  let size = ring.w * g.spray.z;
  let age = sat((g.eye.w - ring.z) * sqrt(g.physics.x / 9.81) / max(.05, .46 * sqrt(size)));
  let height = .46 + .21 * sin(a * 13.) + .32 * noise(vec2f(cos(a), sin(a)) * 13.);
  let peak = height * sin(PI * age);
  let radius = (.18 + age * .69 + uv.y * .154 + peak * .072) * sqrt(size);
  var p = vec3f(ring.x + cos(a) * radius, uv.y * peak * size - .024, ring.y + sin(a) * radius);
  if (g.checkTone.y > 0.) {
    p.y += floorLevel(p.xz);
  } else {
    p.y += whirlSurface(p.xz).x;
  }
  let slope = PI * height * cos(PI * age);
  let rate = sqrt(g.physics.x / 9.81) / max(.05, .46 * sqrt(size));
  let speed = rate * length(vec2f((.69 + slope * .072) * sqrt(size), uv.y * size * slope));
  return Particle(clip(warp(p)), p, vec2f(a, uv.y), vec3f(age, size, peak), speed);
}

@fragment
fn crownFS(v: Particle) -> ZonePixel {
  if (v.attrs.y < .001 || v.attrs.x >= 1.) {
    discard;
  }
  let froth = fbm(v.uv * vec2f(12., 5.));
  let rim = smoothstep(.77, 1., v.uv.y);
  if (froth < .29 && rim < .35) {
    discard;
  }
  let lit = mix(beadTint(pouredTint()) * .41, skyTint() * 1.65, sat(froth * .77 + rim * .89));
  if (g.sugar.w > 0.) {
    let syrup = syrupTint(batchShares());
    let skin = syrup * (.21 + .36 * froth) + .21 * g.coiling.w * rim * skyTint();
    let wet = mix(1., g.sugar.z, g.sugar.w);
    return
      gradeSample(
        vec4f(mix(lit, skin, g.sugar.w), wet * (.38 + .55 * rim) * sin(PI * v.attrs.x)),
        Z_SPRAY,
        v.world.y,
        1.,
        v.speed,
        v.pos.xy,
      );
  }
  return
    gradeSample(
      vec4f(lit, (.38 + .55 * rim) * sin(PI * v.attrs.x)),
      Z_SPRAY,
      v.world.y,
      1.,
      v.speed,
      v.pos.xy,
    );
}

// Fixed seeds build a rigid ice fringe. Only the separated tip droplets
// move, with distance below the stalactite proportional to g t² / 2.
@vertex
fn iceVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> Flora {
  let ring = id / 72u;
  let uv = (vec2f(f32((id / 6u) % 12u), f32(ring)) + corner(id)) / vec2f(12., 16.);
  let seed = f32(i) * 4.863;
  let a = hash(seed + 13.);
  let b = hash(seed + 18.);
  let c = hash(seed + 7.);
  let s = stream(select(0u, 1u + i % 4u, i >= 108u));
  let across = select((f32(i) + a) / 108. - .5, b - .5, i >= 108u);
  let edge = smoothstep(.21, .49, abs(across));
  let river = g.channel.x > 0.;
  let x = s.x + across * select(s.y, 3.9, i < 108u) * g.cascade.y;
  var root = vec3f(x, s.z, s.w);
  var cover = smoothstep(a * .89, a * .89 + .1, g.ice.x * (.83 + .17 * edge));
  // Register the fringe with the same rim and bank toes as the liquid.
  if (river) {
    let u = (x - BRINK.x) / (3.9 * g.cascade.y);
    root = channelHead(u);
    let margin = 3. - 6. * abs(u) - bankRift(root.x, BRINK.z);
    cover *= smoothstep(.43, .75, margin);
  } else if (i < 108u) {
    root += siteCrest(across, 0.);
    root.z += .115 * sillGroove(root.x);
  }
  let cluster = noise(vec2f(13. * across + s.x * 3., 17.));
  // Grow an attached shoulder under each wet bank. Neighbours share
  // the cold ledge, but each taper has its own length, fluting and tip.
  let shoulder = select(0., edge * smoothstep(.13, .67, g.ice.x) * (.42 + .58 * cluster), i < 108u);
  let group = smoothstep(.21, .81, noise(vec2f(across * 8.4 + 5.31, 7.09)));
  let mass = shoulder * (.66 + .84 * group);
  cover = max(cover, sat(1.68 * mass));
  let rod = .22 + s.z * (.07 + .7 * c * c) * (.26 + cluster);
  let skirt = s.z * mass * (.47 + .52 * c);
  let lengthIce = min(s.z + .3, (rod + skirt) * g.ice.y * sqrt(g.ice.x) * cover);
  let angle = uv.x * 2. * PI;
  let direction = vec3f(cos(angle), 0., sin(angle));
  let t = min(1., uv.y);
  let core = (.045 + .122 * b) * g.frost.x * cover * sqrt(g.ice.x);
  let width = core * (1. + 1.23 * mass);
  let shelf = smoothstep(.49, .91, cluster);
  let mantle = smoothstep(.09, .28, width) * smoothstep(.06, .48, mass);
  // Freeze the ribs into the surface. Different diameters change the
  // spacing of the bulges down each taper, even at full coverage.
  let relief = .08 * sin((22. + 9. * b) * t + seed) + .06 * sin((9. + 6. * a) * t + seed);
  let ribs = .13 * sin(4. * angle + 2. * t + seed) + .05 * sin(3. * angle - 3. * t + b);
  let ridges = 1. + ribs + .4 * shelf * (1. - t) + smoothstep(0., .2, t) * relief;
  // A fused collar and partial refreezing leave thicker tapered ice.
  let taper = pow(1. - t, mix(.52 + .32 * b, .31, sat(mass)));
  let collar = 1. + .32 * mass * (1. - smoothstep(.0, .38, t));
  var radius = width * (.011 + taper) * ridges * collar;
  // Bury the first ring, then round the stone before hanging vertically.
  let turn = smoothstep(0., .17 + .045 * mantle, t);
  let projection = .168 + .28 * b + .104 * sin(11. * across) + mass * (.52 + .69 * g.cascade.z);
  let depth = mix(-.06 - width * (1.2 + .46 * shelf + .6 * mass), projection, turn);
  let height =
    select(.118 - .26 * turn * (1. - turn), .048, river)
      + .034 * (1. - cluster)
      + lengthIce * t * mix(.13, 1., turn);
  let bow = width * t * (1. - t) * sin(8. * t + seed);
  var p =
    root + vec3f(.16 * t * (a - .5) + bow, -height, depth + .08 * t * t + .018 * sin(6. * t + seed) * t);
  // A broad deposit hangs from its frozen underside. Flatten the
  // inner shoulder against the shelf while the exposed lobes build up.
  if (mantle > 0. && t < 1.) {
    let skirtDepth = mantle * smoothstep(0., .0625, t) * (1. - smoothstep(.52, .98, t));
    let knuckle = skirtDepth * (1. - smoothstep(.12, .43, t));
    let wave = sin(12. * t + seed) + .6 * sin(5. * t + 9. * b);
    radius *= 1. + .12 * skirtDepth * wave + .082 * knuckle;
    p.z += skirtDepth * (radius * (.21 * direction.z + .51 * min(0., direction.z)) + .059 * wave);
    p.y += knuckle * min(.119, .46 * radius) * direction.z;
    p.x += skirtDepth * .047 * sin(t * 12. + seed * 2.);
  }
  // Drips have their own radius. A dry tip should leave no loose facets.
  if (ring >= 16u) {
    let age = fract((.31 + .63 * c) * paceCome(g.frost.z * weightPace(), PACE_DRIPS) + seed);
    let drip = select(.023 * cover * (1. - g.ice.x), 0., g.frost.z == 0.);
    let v = (uv.y - 1.) * 16. - 1.;
    p.y += drip * 1.74 * v - .5 * 9.81 * age * age;
    radius = drip * (1. - abs(v));
  }
  p = warp(p + direction * radius);
  return Flora(clip(p), p, uv, vec3f(b, radius, lengthIce));
}

@fragment
fn iceFS(v: Flora) -> ZonePixel {
  let geom = cross(dpdx(v.p), dpdy(v.p));
  let spatial = v.p / g.crystal.x;
  let pixel = length(fwidth(spatial)) * g.sampling.x;
  let arc = fwidth(v.uv.x) * g.sampling.x;
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let axis = normalize(geom + 1e-10);
  let face = axis * select(-1., 1., dot(view, axis) > 0.);
  let striae = fbm(vec2f((spatial.x + spatial.z * .65) * 24. + v.info.x * 3., spatial.y * 2.5));
  let cut = fbm(vec2f(18. * spatial.x - 14. * spatial.z, 8.3 * spatial.y) + striae * .84 + 31. * v.info.x);
  // Broaden unresolved fractures while preserving their integrated light.
  let blur = min(.14, .27 * g.sampling.x * fwidth(cut));
  let cracks = g.crystal.y * exp(-abs(cut - .5) / (.01 + blur)) * (.01 / (.01 + blur));
  if (v.info.y < .0001 || v.info.z < .001 || v.p.y < poolStage()) {
    discard;
  }
  let phase = 2. * PI * v.uv.x;
  let flutes = sin(5. * phase + v.info.x * 18. + spatial.y * .63);
  let fluteDetail = 1. - smoothstep(.01, .13, arc);
  let grainDetail = 1. - smoothstep(.016, .079, pixel);
  let grain = (striae - .5) * 1.28 * grainDetail + .23 * flutes * fluteDetail;
  // Round the wide flutes between facets without rounding the silhouette.
  let packed = smoothstep(.045, .29, v.info.y);
  let radial = vec3f(cos(phase), 0., sin(phase));
  let contour = radial * length(face.xz) + vec3f(0., face.y, 0.);
  let rounded = normalize(mix(face, contour, .62 * packed * sat(dot(contour, face))));
  let n = normalize(rounded + vec3f(rounded.z * grain, .086 * (cut - .5) + cracks * .16, -rounded.x * grain));
  let mu = sat(dot(n, view));
  let sun = shadow(v.p);
  let fres = schlick(.018, mu);
  // Chord length through the local cylinder, limited at near-axial views.
  let thickness = 2. * v.info.y * mu / max(.21, dot(view.xz, view.xz));
  let blue = exp(-vec3f(8.1, 3.04, 1.13) * thickness * g.crystal.z * (.64 + .85 * striae));
  let prismatic = environment(refract(-view, n, 1. / 1.31), .16);
  let bands = .5 + .5 * sin(spatial.y * 34. + 6. * striae + v.info.x * 24.);
  let frost = smoothstep(.39, .76, striae + .06 * bands * grainDetail);
  let air =
    sat(
      g.frost.y * (cracks * .79
        + frost * .57
        + .09 * bands * bands * grainDetail
        + .21 * packed) + g.ice.z * .15,
    );
  let scattered = blue * vec3f(.12, .36, .52) + vec3f(.08, .24, .32) * (1. - blue) * (.44 + .56 * packed);
  let ice = mix(scattered, vec3f(.77, .95, 1.), air);
  let diffuse =
    ice * (skyTint() * (.26 + .33 * mu) + sun * lightColor() * (.038 + .2 * sat(dot(n, g.sun.xyz))));
  // Trapped air and fresh snow broaden the highlight across a shoulder.
  let cap =
    packed * g.ice.z * (1. - smoothstep(.08, .39, v.uv.y)) * sat(.36 + .94 * n.y + .54 * (striae - .5));
  let gloss = .066 + air * .18 + .1 * (1. - fluteDetail);
  let rough = sqrt(gloss * gloss + .023 * packed + .11 * cap);
  let glint = ggx(n, view, rough, .018) * sun * lightColor();
  let scatter = blue * (prismatic * .43 + vec3f(.043, .092, .159)) * g.ice.w * (1. - air);
  let fractureLight = vec3f(.56, .84, 1.) * cracks * (.21 + .38 * sun);
  let reflection = environment(reflect(-view, n), rough * .83);
  let body =
    (diffuse + scatter) * (1. + .55
      * packed
      * (.78 * flutes + .22 * (striae - .5))
      * fluteDetail) + fractureLight;
  // Narrow strands sit deeper in the cluster. They recover the sky as
  // the surrounding tapers recede toward the tips.
  let occlusion = .41 + .59 * smoothstep(.06, .86, v.info.x + .18 * (striae - .5) + .47 * v.uv.y);
  let bounce = rig(v.p, n, view, ice, rough) + fireLight(v.p, n, view, ice, rough);
  let color = (mix(body, reflection, .057 + fres * .89) + bounce) * occlusion + glint;
  let skin = mix(color, skyTint() * vec3f(.68, .85, .96) * (.73 + .32 * striae), cap);
  return
    gradeSample(
      vec4f(atmospheric(v.p, skin), 1. - .72 * g.ice.w * (1. - fres) * (1. - air) * (1. - cap)),
      Z_SHEET,
      v.p.y,
      1.,
      0.,
      v.pos.xy,
    );
}
