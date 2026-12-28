// The same circuits drive each room, its spill onto the surrounding masonry
// and the reflected view. No screen-space light positions are needed.
fn stationColor(kelvin: f32) -> vec3f {
  let rgb = glowColor(kelvin);
  return rgb / max(1., max(rgb.g, rgb.b));
}

fn bayPower(id: f32) -> vec3f {
  let level = g.stationLight;
  // A low-discrepancy order avoids losing a whole wing at half load.
  let start = .91 * fract(id * .381966 + .59);
  let on = smoothstep(start, start + .09, level.x);
  let variance = (hash(12.31 * id) - .5) * level.z;
  let lamp = stationColor(level.y * exp(variance * 1.04));
  let gain = 1. + level.z * (hash(id + 12.75) - .5) * 1.16;
  return lamp * (g.drops.w * on * gain);
}

// A box sample of a very fine wire still jumps between pixels. Integrate
// a smooth kernel across its two edges, conserving its width at any phase.
fn stationWire(d: f32, width: f32, px: f32) -> f32 {
  return smoothstep(-px, px, d + .5 * width) - smoothstep(-px, px, d - .5 * width);
}

// Include the neighbouring bar when a filter spans both sides of a
// narrow slot. Past Nyquist keep the blocked fraction at every phase.
fn stationGrid(q: f32, pitch: f32, width: f32, px: f32) -> f32 {
  let d = (fract(q / pitch + .5) - .5) * pitch;
  let line = stationWire(d, width, px) + stationWire(pitch - abs(d), width, px);
  let unresolved = smoothstep(.29, .5, px / pitch);
  return mix(line, sat(width / pitch), unresolved);
}

fn stationPixel(center: vec3f) -> f32 {
  let forward = vec3f(g.vp[0].w, g.vp[1].w, g.vp[2].w);
  let up = vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y);
  let depth = dot(center, forward) + g.vp[3].w;
  // Reject the off-axis film shift before measuring the focal length.
  let focal = .5 * g.screen.y * length(cross(up, forward)) / g.photoUV.y;
  return depth / max(1., focal);
}

// All the vertices of a ladder use the same projected scale. Recess the
// steel into the flue while its 28 mm rungs are still several pixels high.
// Only rockVS moves the steel. The cached sunlight pass stays camera-free.
fn stationRecess(p: vec3f) -> f32 {
  if (g.detail.z > 0.) {
    return 1.;
  }
  let front = p.z > -14.;
  let x = g.stationSite.x + sign(p.x - g.stationSite.x) * select(5.61, 7.54, front);
  let center = vec3f(x, .5 * (12.3 + g.stationSite.z), select(-17.32, -10.24, front) + .9);
  return smoothstep(.005, .014, stationPixel(center));
}

// The rung count, half-pitch at each end and stringer centres match the
// physical ladder. Up close, project the steel along the eye ray so the
// edge coverage lands just behind the real bars, including their depth.
fn stationLadder(p: vec3f, eye: vec3f, pos: vec2f, y: f32, run: f32, span: vec2f) -> f32 {
  let recess = stationRecess(p);
  let parallax = smoothstep(.38, .75, eye.z) * (1. - smoothstep(.58, .87, recess));
  let shift = eye.xy * (parallax / max(.34, eye.z + eye.y * .4 / run));
  let gap = max(0., 1.065 - .4 * y / run - .19 * recess - pos.y);
  let at = vec2f(pos.x, y) + shift * gap;
  let pitch = run / round(run / .31);
  let offset = (fract(at.y / pitch) - .5) * pitch;
  let bar = stationWire(offset, .028 + .03 * abs(shift.y), span.y * 1.32);
  // At Nyquist a moving grid must already have its mean transmittance.
  let rung = mix(bar, .028 / pitch, smoothstep(.23, .5, span.y / pitch));
  let width = .042 * sqrt(1. + shift.x * shift.x);
  let rail = stationWire(at.x - .16, width, span.x) + stationWire(at.x + .16, width, span.x);
  let exposure = max(parallax, smoothstep(.43, .56, recess));
  return exposure * (rail + (1. - rail) * stationWire(at.x, .32, span.x) * rung);
}

fn stackOffset(p: vec3f) -> vec2f {
  let x = p.x - g.stationSite.x;
  let rear = p.z < -14.;
  return vec2f(x - sign(x) * select(7.54, 5.61, rear), p.z + select(10.24, 17.32, rear));
}

fn stackId(p: vec3f) -> f32 {
  let side = sign(p.x - g.stationSite.x);
  return select(17. + 4. * side, 84. + 2. * side, p.z < -14.);
}

fn stackLamp(p: vec3f) -> vec3f {
  return bayPower(stackId(p));
}

struct StationBay {
  pos: vec2f, // x from axis of bay, y above sill
  size: vec2f,
  offset: f32, // perpendicular distance from wall
  pitch: f32,
  id: f32,
  index: f32,
  extent: f32,
  level: f32, // world height
  right: vec3f,
  outward: vec3f,
}

fn stationBay(p: vec3f) -> StationBay {
  let x = p.x - g.stationSite.x;
  let wing = abs(x) > 7.54;
  let end = wing && abs(x) > 12.04 && p.z < -8.14 && p.z > -18.16;
  let rear = p.z < -14. && !end;
  let row = select(select(0u, 1u, p.y > g.stationHalls[0].z + .46), 2u, wing);
  let hall = g.stationHalls[row];
  let side = sign(x);
  let origin = select(0., side * g.stationSite.y, wing);
  let plane = select(hall.w, -18.6, rear);
  let normal = select(vec3f(0., 0., select(1., -1., rear)), vec3f(side, 0., 0.), end);
  let right = vec3f(normal.z, 0., -normal.x);
  let delta =
    select(vec3f(x - origin, 0., p.z - plane), vec3f(x - origin - side * 1.99, 0., p.z + 13.16), end);
  let u = dot(delta, right);
  let extent = select(select(select(2., 1., rear), 2., row == 1u), select(1., 5., end), wing);
  let k = clamp(round(u / hall.x), -extent, extent);
  let seed =
    17. + f32(row) * 20. + select(0., side * 9., wing) + select(0., 67., rear) + select(0., 128., end);
  return
    StationBay(
      vec2f(u - k * hall.x, p.y - hall.y),
      vec2f(.74 * hall.x, hall.z - hall.y),
      dot(delta, normal),
      hall.x,
      seed + k,
      k,
      extent,
      p.y,
      right,
      normal,
    );
}

fn archRise(size: vec2f) -> f32 {
  return min(.42 * size.x, .3 * size.y);
}

// The great hall. Turbine casings stand on the floor in front of a lit rear
// wall, under a crane girder. They keep their places from bay to bay, so
// they slide behind the piers as the camera passes.
fn turbineHall(b: StationBay, eye: vec3f, px: f32) -> vec3f {
  let slope = -vec2f(dot(eye, b.right), eye.y) / max(.12, dot(eye, b.outward));
  let depth = g.stationGlass.x;
  let u = vec2f(b.pos.x + b.pitch * b.index, b.pos.y);
  let back = u + depth * slope;
  let bay = (fract(back.x / 2.4 + .5) - .5) * 2.4;
  // Lamps along the rear wall throw cones down between its columns.
  let drop = 1.9 - back.y;
  let cone =
    (1. - smoothstep(0., .16 + .62 * max(0., drop), abs(bay))) * step(0., drop) * exp(-.5 * max(0., drop));
  var light = .3 + .9 * cone + .2 * (1. - smoothstep(1.2, 2.6, back.y));
  light *= 1. - .55 * stationWire(abs(bay) - 1.2, .2, px);
  let crane = u + .55 * depth * slope;
  let truss = abs(fract(crane.x / .5) - .5) * .5;
  let steel =
    max(
      stationWire(crane.y - 1.93, .1, px),
      max(
        stationWire(crane.y - 2.25, .07, px),
        stationWire(crane.y - 1.95 - truss, .05, px) * step(1.9, crane.y) * step(crane.y, 2.27),
      ),
    );
  light *= 1. - .85 * steel;
  // The casings stand on a raised deck, so they show above the sill from
  // the pool.
  let q = u + .22 * depth * slope - vec2f(0., .28);
  let m = (fract(q.x / 3.3 + .22) - .5) * 3.3;
  let shell = length(vec2f(m / 1.12, q.y / 1.16)) - 1.;
  let casing =
    max(
      1. - smoothstep(-px, px, shell),
      max(
        (1. - smoothstep(-px, px, abs(m) - 1.42)) * (1. - smoothstep(-px, px, q.y - .52)),
        stationWire(abs(m) - .62, .17, px) * (1. - smoothstep(-px, px, q.y - 1.5)),
      ),
    );
  // The lamps catch the crown and the bolted ribs of each casing.
  let crown = smoothstep(-.17, -.05, shell) * smoothstep(.5, 1.1, q.y);
  let ribs = stationGrid(m, .37, .06, px) * smoothstep(.2, 1., q.y);
  return mix(vec3f(light), vec3f(.36, .42, .36) * (.09 + .6 * crown + .12 * ribs), casing);
}

// Ray from the pane into a workshop. The ceiling, back wall, overhead
// crane, pendant and switchgear are at separate depths, so their relative
// positions change when the camera passes a window.
fn turbineRoom(b: StationBay, eye: vec3f, px: f32, haze: f32) -> vec3f {
  let power = bayPower(b.id);
  if (max(power.r, power.b) <= 0.) {
    return vec3f(0.);
  }
  let height = b.size.y;
  if (b.pitch > 2.) {
    let clear = turbineHall(b, eye, px);
    return power * mix(clear, vec3f(.5), .42 * haze) * 1.5;
  }
  let slope = -vec2f(dot(eye, b.right), eye.y) / max(.12, dot(eye, b.outward));
  let depth = g.stationGlass.x;
  let travel =
    min(
      depth,
      max(
        0.,
        select(
          (b.pos.y + .18) / max(.001, -slope.y),
          (height + .16 - b.pos.y) / max(.001, slope.y),
          slope.y >= 0.,
        ),
      ),
    );
  let rear = b.pos + travel * slope;
  let wall = vec2f(rear.x, rear.y / height);
  let rhythm = hash(19.7 * b.id);
  let falloff = exp(-4.5 * abs(wall.y - .55));
  let texture = fbm(vec2f(rear.x * 3.6, b.id + rear.y * .97));
  var radiance = .028 + .26 * falloff + .15 * texture;
  radiance *= 1. - .64 * stationGrid(wall.x + .47, 1.66, .113, px);
  if (travel < depth) {
    let ribs = stationGrid(travel, .95, .092, px);
    radiance = mix(.23, .041 + .056 * rhythm, step(0., slope.y)) * (1. - .68 * ribs);
  }

  // Pendant cut-off, porcelain shade and a bright strip inside the bell.
  let pendant = b.pos + .16 * depth * slope - vec2f((rhythm - .5) * .33, (.7 + .14 * rhythm) * height);
  let a = pendant / vec2f(.32, .24);
  let pool = exp(-dot(a, a));
  let lampWidth = .091 + .125 * rhythm;
  let cap =
    stationWire(pendant.y - .052, .093, px) * stationWire(
      pendant.x,
      max(0., lampWidth + .087 - .79 * pendant.y),
      px,
    );
  let lead = stationWire(pendant.x, .019, px) * smoothstep(.08, .1, pendant.y);
  let bulb = stationWire(pendant.x, lampWidth + .086, px) * stationWire(pendant.y + .012, .036, px);
  let cone = smoothstep(-.18, .16, -pendant.y * .67 - abs(pendant.x) + .09);
  let penumbra = cone * exp(-1.58 * abs(pendant.y));
  radiance += (pool * .83 + 2.45 * penumbra) * (.74 + .52 * texture);
  radiance *= 1. - .935 * max(cap, lead) * (1. - .49 * haze);

  // Moving the viewpoint reveals different portions of the girder, cable
  // drops, rails and alternator housings through neighbouring frames.
  let near = b.pos + .072 * depth * slope;
  let q = vec2f(near.x + 2.07 * rhythm, near.y / height);
  let girder = near.y - .42 * height;
  let rail = max(stationWire(girder, .057, px), stationWire(girder - .216, .026, px));
  let pipe = stationGrid(q.x, 1.2, .072, px);
  let brace = abs(fract(q.x / .54) - .5) * .432;
  let tie = stationWire(girder - brace, .028, px);
  let body = vec2f((fract(q.x / .92) - .5) * .92, near.y - .12);
  let radius = .18 + .26 * rhythm;
  let rim = length(body);
  let housing = 1. - smoothstep(-px, px, rim - radius);
  let boxHeight = .37 + .16 * rhythm;
  let panel =
    (1. - smoothstep(.28 - px, .28 + px, abs(body.x))) * (1. - smoothstep(
      boxHeight - px,
      boxHeight + px,
      near.y,
    ));
  let cabinet = rhythm > .47;
  let machinery = max(max(pipe, max(tie, rail)), select(housing, panel, cabinet));
  let structure = 1. - .94 * machinery * (1. - .49 * haze);
  let vapor = .42 + 1.08 * exp(-dot(a, a) * .23);
  let diffuse = mix(radiance, vapor, haze * .78);
  // Catch the pendant in the rolled steel rims, the hub and the raised
  // edge of each relay cabinet. Keep the faces in silhouette.
  let pilot = stationGrid(body.x, .084, .019, px) * stationWire(near.y - (boxHeight - .083), .017, px);
  let vents = stationGrid(near.y, .041, .009, px) * stationWire(near.y - .19, .123, px);
  let trim = stationWire(near.y - boxHeight + .01, .022, px) + .6 * stationWire(abs(body.x) - .267, .018, px);
  let lights = panel * (.45 * pilot + .064 * vents + .099 * trim);
  let dial = stationWire(rim - .83 * radius, .018, px) + stationWire(rim - .33 * radius, .027, px);
  let dialRim = stationWire(rim - radius + .012, .023, px);
  let wheel = housing * (.084 * dial + .21 * dialRim) * sat(.55 + 1.8 * body.y);
  let indicators = select(wheel, lights, cabinet) * (1. - .71 * haze);
  return
    (power * diffuse + sqrt(power) * bulb * 6.8 * (1. - haze * .81)) * structure + sqrt(power) * indicators;
}

fn stationWindow(b: StationBay, eye: vec3f, px: f32, wet: f32) -> vec3f {
  let width = b.size.x;
  let height = b.size.y;
  let radius = .5 * width;
  let rise = archRise(b.size);
  let spring = height - rise;
  let stepX = width / max(3., round(width / .3));
  let stepY = spring / max(1., round(spring / .395));
  let u = b.pos.x + radius;
  let sash = g.stationGlass.w;
  let up = stationGrid(u, stepX, sash, px);
  let across = stationGrid(b.pos.y, stepY, sash, px) * step(b.pos.y, spring + stepY * .51);
  let pane = vec2f(u / stepX, b.pos.y / stepY);
  let transom = stationWire(b.pos.y - spring, 1.63 * sash, px);
  // Two heavy mullions and the transom divide the great windows.
  let main = select(0., stationWire(abs(b.pos.x) - width / 6., .075, px), width > 1.4) * step(.001, sash);
  var bars = max(main, max(transom, 1. - (1. - up) * (1. - across)));
  let perimeter =
    min(
      radius - abs(b.pos.x),
      min(b.pos.y, height - rise * (1. - sqrt(max(0., 1. - pow(b.pos.x / radius, 2.)))) - b.pos.y),
    );
  bars = max(bars, 1. - smoothstep(.042, .046 + 1.5 * px, perimeter));
  let occlusion = .47 + .53 * smoothstep(.0, .092, perimeter);
  let seed = dot(floor(pane), vec2f(53.74, 21.85)) + b.id * 7.6;
  // Dust flecks disappear before the rain trails. Keep broad streaks
  // visible after their fine edges and the individual panes fall away.
  let resolved = 1. - smoothstep(.029, .136, px);
  let paneSeed = mix(.5, hash(seed), resolved);
  let tracks = mix(fbm(vec2f(b.pos.x * 22., b.pos.y * 1.46) + b.id), .5, smoothstep(.011, .049, px));
  let grit = mix(noise(b.pos * 126.), .5, smoothstep(.002, .009, px));
  let ledge = stationGrid(b.pos.y, stepY, stepY * .136, px);
  let grime = .12 * paneSeed + .54 * tracks + .16 * grit + .18 * ledge;
  let haze = sat(g.stationGlass.y * (.46 + grime * .94) + wet * .12 * grime);
  let paneNormal =
    normalize(
      b.outward
        + b.right * (.093 * (paneSeed - .5) + .052 * (tracks - .5))
        + vec3f(0., .075 * (hash(seed + .96) - .5) * resolved, 0.),
    );
  let fresnel = schlick(.054, dot(paneNormal, eye));
  let dir = reflect(-eye, paneNormal);
  // Cool skylight in the rolled glass still picks out the sash and the
  // changing pane angles when the room behind it is unlit.
  let dome =
    skyTint()
      * g.ambient.x
      * vec3f(.57, .92, 1.26)
      * (.17 + .42 * smoothstep(-.16, .2, dir.y))
      * mix(1., .3 + 1.7 * hash(seed + 4.1), resolved);
  let sky = environment(dir, .064 + .28 * haze) + dome;
  let reflected = sat(fresnel * g.stationGlass.z * (.74 + .61 * wet + .96 * grime));
  let room = turbineRoom(b, eye, px, haze);
  let transmission = (1. - reflected) * (.81 + .37 * paneSeed - .57 * grime) * occlusion;
  return (sky * reflected + room * transmission) * (1. - .963 * bars);
}

// Approximate each nearest luminous opening as a clipped rectangle. The
// next opening contributes across shared pillars, even if one room is dark.
fn stationSpill(b: StationBay, n: vec3f, albedo: vec3f) -> vec3f {
  if (g.stationLight.w * g.drops.w <= 0. || b.offset < -.45 || b.offset > 5.) {
    return vec3f(0.);
  }
  let next = select(-1., 1., b.pos.x > 0.);
  var light = vec3f(0.);
  for (var i = 0; i < 2; i++) {
    let shift = f32(i) * next;
    if (abs(b.index + shift) > b.extent) {
      continue;
    }
    let q = b.pos - vec2f(b.pitch * shift, 0.);
    let nearest = clamp(q, vec2f(-.39 * b.size.x, .08), vec2f(.39 * b.size.x, b.size.y - .14));
    let d = nearest - q;
    let v = b.right * d.x + vec3f(0., d.y, 0.) - b.outward * (b.offset + .42);
    let d2 = dot(v, v);
    let facing = sat(dot(n, v) * inverseSqrt(.001 + d2));
    let area = b.size.x * b.size.y;
    let falloff = area / (area + .5 + 5.8 * d2);
    let local = .09 / (1. + 13. * d2);
    light +=
      select(smoothstep(0., .35 * b.pitch, abs(b.pos.x)), 1., i == 0)
        * bayPower(b.id + shift)
        * falloff
        * (local + albedo * (.48 + 2.35 * facing));
  }
  let reach =
    smoothstep(-.45, -.41, b.offset)
      * (1. - smoothstep(4.45, 5., b.offset))
      * smoothstep(5.8, 6.5, b.level)
      * (1. - smoothstep(12., 12.45, b.level));
  return light * g.stationLight.w * reach;
}

// Hooded lamps on the piers and truss. A soft cone lights wet concrete
// and the aerated sheet. The virtual sources coincide with the mesh lenses.
fn sluiceLight(p: vec3f, n: vec3f, eye: vec3f, base: vec3f, rough: f32, water: bool) -> vec3f {
  if (g.stationYard.x <= 0. || p.y > g.stationSite.w + .35 || p.z < -5.3 || p.z > 3.) {
    return vec3f(0.);
  }
  let x = p.x - g.stationSite.x;
  let side = select(-1., 1., x > 0.);
  var light = vec3f(0.);
  for (var i = 0u; i < 3u; i++) {
    let lamp = g.gateLamps[i];
    let v = vec3f(side * lamp.x - x, lamp.y - p.y, lamp.z - p.z);
    let d2 = dot(v, v);
    let dir = v * inverseSqrt(max(.0001, d2));
    let spread = smoothstep(.38, .94, dir.y);
    let power = (spread + .052) * lamp.w * lamp.w / (.31 + d2);
    let gloss = pow(sat(dot(reflect(-eye, n), dir)), mix(38., 4., rough));
    let diffuse = select(base * (.154 + sat(dot(dir, n))), .44 * base + .082, water);
    light += power * (diffuse + .19 * gloss * (1. - rough)) + .039 * exp(-5. * d2);
  }
  let reach = smoothstep(-5.3, -4.53, p.z) * (1. - smoothstep(1.63, 3., p.z));
  let hood = 1. - smoothstep(.03, .35, p.y - g.stationSite.w);
  return light * g.stationYard.x * stationColor(g.stationYard.y) * 3.15 * reach * hood;
}

// Contact shade on a facade: under the cornice, in the corners of the piers
// and back along the window reveals.
fn stationShade(b: StationBay, up: f32) -> f32 {
  let eave = b.size.y + .26 - b.pos.y;
  // Seen from below, a window-lit soffit is one bright pixel that flickers.
  if (up < -.7 && b.offset < .26 && eave > -.02 && eave < .22) {
    return .27;
  }
  if (b.offset < -.45 || b.offset > .1 || eave < 0. || b.pos.y < -.3) {
    return 1.;
  }
  let corner = max(0., .41 * b.pitch - abs(b.pos.x));
  return
    (1. - .62 * exp(-5. * eave))
      * (1. - .5 * exp(-9. * corner / b.pitch))
      * mix(.42, 1., smoothstep(-.42, .02, b.offset));
}

// Floodlights stand at the foot of each tower and on its parapet, and one
// at the foot of every pier of the great hall. Their light fades upward.
fn stationFlood(p: vec3f, n: vec3f, bay: f32) -> vec3f {
  let q = stackOffset(p);
  let tower = abs(q.x) < 1.78 && p.z < -6.95;
  let hall = n.z > .7 && abs(p.x - g.stationSite.x) < 6.2 && p.z > -7.3 && p.z < -7.1;
  if (!(tower || hall) || abs(n.y) > .7 || p.y < 7.1) {
    return vec3f(0.);
  }
  let high = p.y > 11.38;
  let climb = select(p.y - 7.3, p.y - 11.3, high);
  let scallop = .62 + .38 * cos(select(q.x, q.y, abs(n.x) > .7) * PI / .67 + PI);
  let beam = scallop * select(2.3 * exp(-.42 * climb), 2. * exp(-1.3 * climb), high);
  let light = select(1.5 * exp(-.75 * max(0., p.y - 7.9)), beam, tower);
  return bayPower(select(bay, stackId(p), tower)) * light * g.stationLight.w;
}

struct StationFinish {
  base: vec3f,
  normal: vec3f,
  rough: f32,
  metalness: f32,
  glow: vec3f,
}

fn stationFinish(
  p: vec3f,
  n: vec3f,
  eye: vec3f,
  finish: i32,
  footprint: f32,
  span: vec2f,
  wet: f32,
  fine: f32,
  blotch: f32,
) -> StationFinish {
  let px = max(.0004, min(.38, footprint));
  if (finish == 4) {
    let b = stationBay(p);
    return StationFinish(vec3f(.009, .018, .025), n, .19, 0., stationWindow(b, eye, px, wet));
  }
  let deck = abs(n.y) > .72;
  let uv = select(vec2f(select(p.x, p.z, abs(n.x) > abs(n.z)), p.y), p.xz, deck);
  let streak = fbm(uv * select(vec2f(9.45, .52), vec2f(3.76, 2.44), deck) + blotch * .37);
  let age = g.stationYard.w;
  let stain = age * smoothstep(.37, .81, streak + .12 * blotch);
  let grit = mix(noise(uv * 78.), .5, smoothstep(.004, .032, px));
  let grain = (fine - .5) * (1. - smoothstep(.025, .091, px));
  let detail = 1. - smoothstep(.046, .19, px);
  var glow = vec3f(0.);
  var color = vec3f(.29, .272, .228);
  var rough = .72;
  var metalness = 0.;
  var bevel = vec2f(0.);
  var face = n;
  // Broad weathering on the concrete, and by the plate on the penstocks.
  var soiled = 0.;
  if (finish == 2 || finish == 17) {
    let plate = vec2f(p.x * 2.1, p.y * 1.3 + floor((p.y - .6) / 1.05) * 3.7);
    soiled = fbm(select(vec2f(uv.x * 1.3, uv.y * .5), plate, finish == 17) + 3.7);
  }
  if (finish == 1) {
    // Alternate exposed ends and long faces of stock bricks. Fade the
    // course relief first, leaving broad fired patches and soot runoff.
    let q = uv + vec2f(grain, grit - .5) * .006;
    let header = fract(q.y / .15) < .5;
    let course = vec2f(select(.225, .1125, header), .075);
    let block = q / course + vec2f(select(0., .5, header), 0.);
    let joint = (fract(block) - .5) * course;
    let distance = .5 * course - abs(joint);
    let fired = hash(dot(floor(block), vec2f(1.57, 29.43)));
    let resolve = 1. - smoothstep(.018, .08, px);
    let mortar = max(stationWire(distance.x, .009, px), stationWire(distance.y, .009, px));
    // Most bricks share a tone. A few overburnt headers are nearly black.
    let tone = .45 + .62 * (blotch - .45) + .34 * resolve * (fired - .5) - .5 * resolve * step(.91, fired);
    color = mix(vec3f(.1, .041, .032), vec3f(.36, .142, .078), sat(tone));
    color = mix(color, vec3f(.205, .178, .14), mix(.12, .8 * mortar, resolve));
    // Rain carries soot down from the cornices and the ends of the sills.
    color *= 1. - .55 * stain + .3 * grain;
    bevel = sign(joint) * (1. - smoothstep(vec2f(0.), vec2f(.014), distance)) * .34 * resolve;
  } else if (finish == 2) {
    let form = uv / vec2f(1.52, .79);
    let panel = hash(dot(floor(form), vec2f(1.74, 58.29)));
    let lift = hash(floor(form.y) * 7.13);
    let joints = max(stationGrid(uv.x, 1.52, .017, px), stationGrid(uv.y, .79, .03, px));
    let ties = (abs(fract(form) - .5) - .34) * vec2f(1.52, .79);
    let hole = 1. - smoothstep(.014, .026 + px * .3, length(ties));
    // Pale cast concrete. Each lift set a little lighter or darker.
    color =
      vec3f(.47, .435, .355) * (.74 + .16 * panel + .22 * lift + .5 * (blotch - .5) + .095 * detail * grit);
    color *= (1. - .4 * joints - .49 * hole * detail) * select(1., .6, deck);
    // Weather gathers under the copings in broad patches, not in stripes.
    let reach = abs(p.x - g.stationSite.x);
    let coping = select(select(7.2, 6.92, reach < 7.95), 7.62, reach < 4.8);
    let below = select(9., coping - p.y, p.y < coping);
    let dirt = smoothstep(.3, .75, soiled + .45 * exp(-1.1 * below));
    color = mix(color, vec3f(.085, .076, .058), select(.85 * age, .45 * age, deck) * dirt);
    // Spray keeps the wall round the falls black and green. The wet edge
    // widens towards the pool.
    let edge = reach - (3.35 + .17 * max(0., 6.4 - p.y)) + 1.3 * (soiled - .5) + .5 * (streak - .5);
    let soaked = step(-5., p.z) * (1. - smoothstep(-.35, .45, edge)) * (1. - smoothstep(6.3, 6.9, p.y));
    let slime = mix(vec3f(.03, .034, .026), vec3f(.045, .085, .024), smoothstep(.35, .7, streak));
    color = mix(color, slime, .92 * soaked);
    rough = mix(rough, .34, soaked);
    // Weed marks the splash zone with a ragged edge.
    let tide = p.y - poolStage() - 1.9 * streak;
    color = mix(color, vec3f(.021, .034, .016), .82 * (1. - smoothstep(-.45, .3, tide)));
    // Splash off the deck keeps the foot of the front towers dark, behind
    // the railing.
    let foot = step(abs(reach - 7.54), 1.75) * step(-13., p.z) * step(p.z, -6.9) * step(7.1, p.y);
    color *= 1. - .64 * foot * (1. - smoothstep(7.42, 7.5, p.y));
    // White and oxide-red staff gauges on the two gate piers. Higher
    // marks survive the waterline better than paint in the splash zone.
    let u = abs(p.x - g.stationSite.x) - 3.984;
    if (abs(u) < .21 && n.z > .92 && p.z > -2.89 && p.y < 6.6 && p.y > 0.) {
      let plate = stationWire(u, .18, span.x);
      let major = stationGrid(p.y, 1., .085, span.y);
      let half = stationGrid(p.y, .5, .044, span.y) * stationWire(u - .026, .117, span.x);
      let tick = stationGrid(p.y, .1, .026, span.y) * stationWire(u - .047, .075, span.x);
      let paint = mix(vec3f(.66, .587, .391), vec3f(.258, .033, .013), max(major, max(half, tick)));
      let wear = sat(1. - .94 * stain + .32 * grain - .44 * wet);
      color = mix(color, paint, plate * wear);
    }
  } else if (finish == 3 || finish == 9) {
    let oxide = smoothstep(.26, .75, stain + .31 * grain + .057 * grit);
    let plate = select(vec3f(.074, .098, .102), vec3f(.27, .139, .052), finish == 9);
    let rust = select(vec3f(.176, .058, .025), vec3f(.05, .135, .108), finish == 9);
    color = mix(plate, rust, oxide);
    rough = .4 + .32 * oxide;
    metalness = .27 * (1. - oxide);
  } else if (finish == 10) {
    let oxide = smoothstep(.42, .79, stain + .17 * grain);
    color = mix(vec3f(.04, .055, .06), vec3f(.18, .059, .018), oxide);
    rough = .63;
    metalness = .068;
    // Warm reflected light along the rolled edges of each tread.
    let run = g.stationSite.z - 13.8;
    let pitch = run / round(run / .31);
    let y = p.y - 12.7;
    let rim = smoothstep(.006, .014, abs(fract(y / pitch) - .5) * pitch);
    let tread = 1. - smoothstep(.12, .144, abs(stackOffset(p).x));
    let edge = mix(.21 + .32 * abs(n.x), .08 + .92 * rim, tread);
    glow = sqrt(stackLamp(p) * g.stationLight.w) * edge * (.04 + .125 * exp(-1.77 * y / run));
  } else if (finish == 11) {
    // Oxidised zinc roofs, standing seams and staggered transverse laps.
    let x = p.x - g.stationSite.x;
    let seam = stationGrid(x, .411, .032, px);
    let lap = stationGrid(p.z + .74 * floor(x / .411), 2.31, .036, px);
    let sheet = hash(floor(x / .411));
    color = mix(vec3f(.052, .081, .097), vec3f(.133, .228, .184), stain);
    color *= (.83 + .33 * sheet) * (1. + .82 * seam - .34 * lap);
    rough = .54;
    metalness = .13;
  } else if (finish == 12) {
    // Tall slots of obscured glass. Every storey of every slot has its own
    // lamp, so the share of lit windows holds here too.
    let x = p.x - g.stationSite.x;
    let landing = floor((p.y - 7.2) / 1.3);
    let storey = fract((p.y - 7.2) / 1.3) - .5;
    var id = select(37. + round(x / .42), 300. + 8. * sign(x) + landing, abs(x) > 2.);
    var bars = max(stationGrid(p.y - 7.2, 1.3, .17, span.y), .8 * stationGrid(p.y - 7.2, .325, .035, span.y));
    var level = .4 + .9 * exp(-7. * pow(storey - .2, 2.));
    if (abs(x) > 2. && abs(x) < 11.) {
      // The towers hold the stairs. The flights cross behind the glass.
      let q = stackOffset(p);
      let turned = abs(n.x) > .7;
      let u = select(q.x, q.y, turned);
      let climb = u / 2.16 * select(-1., 1., fract(landing * .5) < .25);
      level *= 1. - .72 * (1. - smoothstep(.07, .13 + span.y, abs(storey - climb)));
      bars = max(bars, stationWire((fract(u / .54) - .5) * .54, .045, max(span.x, px)));
      id = 200. + 64. * sign(x) + select(0., 16., turned) + landing * 4. + floor(u / .54);
    }
    color = vec3f(.02, .026, .03);
    glow = (bayPower(id) * level + skyTint() * g.ambient.x * vec3f(.02, .034, .046)) * (1. - .93 * bars);
    rough = .3;
  } else if (finish == 17) {
    // Riveted penstocks in red lead, round in the light of the gate lamps.
    let off = abs(p.x - g.stationSite.x) - 6.26;
    let across = clamp((off - .75 * sign(off)) / .36, -1., 1.) * sign(p.x - g.stationSite.x);
    face = normalize(vec3f(across, .12, sqrt(max(.02, 1. - across * across))));
    // Plates lap at every coupling, with a row of rivets on either side.
    // Rust spreads in patches and runs a short way down from the joints.
    let lift = (p.y - .6) / 1.05;
    let below = 1. - fract(lift);
    let around = .36 * asin(across);
    let rows = vec2f((fract(around / .094 + .5) - .5) * .094, (.5 - abs(fract(lift) - .5)) * 1.05 - .125);
    let rivet = (1. - smoothstep(.011, .019 + .5 * px, length(rows))) * (1. - smoothstep(.02, .05, px));
    let runs = noise(vec2f(around * 14. + off * 3., p.y * .6));
    let rust = smoothstep(.42, .62, soiled + .22 * (runs - .5) + .16 * exp(-3. * below));
    let plate = .86 + .28 * hash(floor(lift) * 5.3 + sign(off) + sign(p.x) * 2.);
    color = mix(vec3f(.2, .05, .029) * plate, vec3f(.12, .058, .032) * (.7 + .6 * grit), rust);
    color = mix(color, vec3f(.3, .25, .19), .38 * smoothstep(.66, .9, runs) * exp(-3.4 * below) * age);
    color *= (1. - .45 * exp(-9. * below)) * (1. - .45 * across * across) * (1. + .55 * rivet);
    color = mix(color, vec3f(.026, .036, .018), .85 * (1. - smoothstep(.4, 2.6, p.y + 2.4 * (soiled - .5))));
    rough = mix(.36, .7, rust);
    metalness = .1;
  } else if (finish == 14) {
    // The taller lanterns sit above the central hall. The two roofs of
    // each lantern share their room beneath the ridge.
    let central = p.y > 11.;
    let x = p.x - g.stationSite.x;
    let offset = select(x - sign(x) * g.stationSite.y, x, central);
    let h = p.y - select(9.482, 12.982, central);
    let row = round((-p.z - select(13.1, 11.4, central)) / select(2.1, 2.9, central));
    let id = select(57. + sign(x) * 9., 37., central) + round(offset / 1.26) + row * 6.;
    let bars = max(stationGrid(offset, .396, .047, px), stationGrid(h, .241, .026, span.y));
    let scatter = .34 + .5 * stain + .15 * g.stationGlass.y;
    let reflection =
      environment(reflect(-eye, n), .12 + .46 * scatter)
        * g.stationGlass.z
        * (.13 + 2. * schlick(.05, dot(n, eye)));
    let light = bayPower(id) * (.21 + .14 * scatter);
    glow = (1. - .944 * bars) * (light + reflection * (1. + wet));
    color = vec3f(.016, .024, .033);
    rough = .43;
  } else if (finish == 15) {
    let cable = stationGrid(p.x - g.stationSite.x, .04, .012, span.x);
    color = vec3f(.25, .221, .166) * (1. - .74 * cable) * (1. - .38 * stain);
    rough = .46;
    metalness = .29;
  } else if (finish == 16) {
    let vertical = stationGrid(p.x - g.stationSite.x, .092, .036, span.x);
    let frame = stationGrid(p.y, .864, .127, span.y);
    color = mix(vec3f(.013, .018, .022), vec3f(.084, .122, .129), max(vertical, frame));
    color = mix(color, vec3f(.157, .07, .031), stain * .67);
    rough = .57;
    metalness = .12;
  } else if (finish == 5 || finish == 13) {
    let cap = g.stationSite.z - p.y;
    let pos = stackOffset(p);
    let radial = normalize(pos);
    let run = g.stationSite.z - 13.8;
    let y = p.y - 12.7;
    let up = sat(y / run);
    let lamp = stackLamp(p) * g.stationLight.w;
    let angle = atan2(radial.x, radial.y);
    // Floodlights round the foot. The beams spread and fade up the shaft.
    let beams = .5 * exp(-2.6 * up) * cos(angle * 8.);
    let wash = (.09 + 1.25 * exp(-1.9 * up) + beams) * sqrt(lamp);
    let tracks = mix(noise(radial * 13.2 + p.y * .259), .5, smoothstep(.02, .117, px));
    let runoff = age * smoothstep(.41, .87, tracks + .14 * streak) * exp(-.89 * cap);
    // Smoke rolls back over the lip and washes down in uneven tongues.
    let tongue = noise(radial * 3.7 + 9.);
    let smoke = sat((.55 + .75 * age) * exp(-max(0., cap - .3) / (.3 + 3. * tongue * tongue)));
    color =
      vec3f(.66, .62, .52) * max(.18, 1. - .34 * stain - .53 * runoff) * (.9 + .14 * hash(floor(y / .436)));
    color = mix(color, vec3f(.085, .073, .064), .88 * smoke);
    // The railed gallery shades the shaft beneath it and the drum behind.
    color *= 1. - .6 * select(exp(9. * (cap - .8)), exp(-3.6 * max(0., cap - 1.02)), cap > .8);
    if (finish == 5 && y > 0.) {
      // Match the sixteen flutes of the mesh. Fade their normals before
      // they can beat against the pixel grid.
      let a = angle * 16.;
      let turn = px * (16. / (2. * PI)) / length(pos);
      let grooves = 1. - smoothstep(.2, .5, turn);
      let slope = -.62 * sin(a) * grooves;
      let normal = radial + vec2f(radial.y, -radial.x) * slope;
      face = normalize(vec3f(normal.x, .4 / run, normal.y));
      let joint = stationWire((fract(y / .872 + .5) - .5) * .872, .03, 1.3 * span.y);
      color *= (1. - .5 * pow(.5 - .5 * cos(a), 1.5) * mix(.6, 1., grooves)) * (1. - .23 * joint);
      if (radial.y > 0. && abs(pos.x) < .48 + span.x) {
        color *= 1. - .74 * stationLadder(p, eye, pos, y, run, span);
      }
    }
    glow = wash * color;
    let dx = pos.x - .33 * sign((p.x - g.stationSite.x) * pos.y);
    glow += vec3f(.32, .006, .001) * g.stationYard.z * exp(-8. * abs(cap - .3) - 22. * dx * dx);
  } else {
    color = vec3f(.007, .011, .013);
    if (finish == 7) {
      glow = stationColor(g.stationYard.y) * g.stationYard.x * (3.4 + 3.3 * sat(dot(n, eye)));
    } else if (finish == 8) {
      let ribs = stationGrid(p.y - g.stationSite.z, .031, .009, span.y);
      glow = vec3f(9., .105, .018) * g.stationYard.z * (.93 + .29 * sat(dot(n, eye)) - .44 * ribs);
    }
  }
  if (finish < 3) {
    let b = stationBay(p);
    color *= stationShade(b, n.y);
    glow = select(.4 * color + .004, color + .012, finish == 1) * stationFlood(p, n, b.id);
  }
  color *= max(.18, .875 + .27 * blotch + .25 * grain + .18 * (grit - .5) * detail - .23 * wet);
  let tangent = select(vec3f(1., 0., 0.), vec3f(0., 0., 1.), abs(n.x) > abs(n.z));
  let normal =
    normalize(
      face
        + tangent * bevel.x
        + vec3f(.083 * grain, bevel.y + .11 * grain, .12 * (streak - .5)) * g.finishDetail.x,
    );
  return StationFinish(color, normal, clamp(rough - .17 * wet + g.finish.w, .09, 1.), metalness, glow);
}
