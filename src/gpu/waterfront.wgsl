// Materials 5.25 to 5.9375 are model-space vertices. Use one transform
// for the camera, the reflection, the shadow and the associated normals.
fn isleTurn(q: vec2f, a: f32) -> vec2f {
  let c = cos(a);
  let s = sin(a);
  return vec2f(c * q.x + s * q.y, c * q.y - s * q.x);
}

fn isleWater(p: vec2f) -> f32 {
  let amplitude = g.waves.x * (1. - g.crystal.w * smoothstep(.35, .96, g.ice.x));
  return poolSwell(p).x * amplitude + whirlSurface(p).x;
}

// Fit one rigid frame through four points on the waterline. Short waves
// cancel across the hull. A broad crest lifts, pitches and rolls the boat.
fn skiffMotion(v: vec3f, point: bool) -> vec3f {
  let site = g.isleSkiff;
  let side = isleTurn(vec2f(1., 0.), site.w);
  let keel = isleTurn(vec2f(0., 1.), site.w);
  let fore = isleWater(site.xy - 1.13 * site.z * keel);
  let aft = isleWater(site.xy + 1.13 * site.z * keel);
  let port = isleWater(site.xy - .49 * site.z * side);
  let starboard = isleWater(site.xy + .49 * site.z * side);
  let rise = (fore + aft + port + starboard) * .25;
  let slope =
    clamp(
      vec2f(starboard - port, aft - fore) / (max(.01, site.z) * vec2f(.98, 2.26)),
      vec2f(-.24),
      vec2f(.24),
    );
  let beam = normalize(vec3f(side.x, slope.x, side.y));
  let up = normalize(cross(vec3f(keel.x, slope.y, keel.y), beam));
  let q = mat3x3f(beam, up, cross(beam, up)) * v;
  return select(q, vec3f(site.x, rise, site.y) + site.z * q, point);
}

// Where the lantern hangs over the bow seat, in boat space. Its flame
// stands .198 lower. Matches skiff.ts and storm-lamp.ts.
fn skiffHook() -> vec3f {
  return vec3f(0., .639, -1.576) + g.isleTurn.w * vec3f(0., .385, .236);
}

// Sample the time since a paddle lip passed a given release angle. Keep
// the velocity tangent to the wheel, then let gravity pull the bead down.
fn paddleDrop(v: vec3f, point: bool) -> vec3f {
  let bearing = g.isleTurn.x;
  if (!point) {
    let normal = isleTurn(v.xz, bearing);
    return vec3f(normal.x, v.y, normal.y);
  }
  let drive = g.isleTurn.z;
  let speed = abs(drive);
  let hub = g.wheelHub;
  let hidden = vec3f(0., -80., 0.);
  if (speed < .004 || g.ice.x >= 1. || hub.w <= 0.) {
    return hidden;
  }
  let id = round(v.x);
  let radius = 1.79 * hub.w;
  let direction = sign(drive);
  let release = acos(sat(hub.y / radius)) + .06 + .74 * hash(18.2 + id * 2.37);
  let pitch = 2. * PI / 24.;
  let arc = vec2f(sin(release), cos(release)) * radius;
  let lift = arc.x * speed;
  // Give each drop enough whole paddle periods to land before reusing
  // it, even on fast wheels or in low gravity. The lip leads by .034 rad.
  let flight = (lift + sqrt(lift * lift + 2. * g.physics.x * (hub.y - arc.y + .14))) / g.physics.x;
  let periods = max(1., ceil(flight * speed / pitch));
  let slot = floor(hash(41.7 + id) * periods);
  let travel = select(speed * g.eye.w, g.forgeGear.x * direction, g.forgeBase.w > 0.);
  let phase = (travel - .034 * direction - release) / pitch;
  let age = fract((phase + slot) / periods) * periods * pitch / speed;
  let height = hub.y - arc.y + age * (lift - .5 * g.physics.x * age);
  if (height < -.14) {
    return hidden;
  }
  let lateral = hash(82.4 + id * 9.63) - .5;
  let x = direction * (arc.x + age * speed * (arc.y + .36 * hub.w * hash(12.5 + id)));
  let z = lateral * (.76 + .93 * age * speed) * hub.w;
  let size = hub.w * sat(speed * 6.) * (1. - g.ice.x) * smoothstep(-.14, .02, height);
  let offset = (v - vec3f(id, 0., 0.)) * size;
  let xz = hub.xz + isleTurn(vec2f(x, z) + offset.xz, bearing);
  return vec3f(xz.x, height + offset.y * (1. + .31 * abs(lift - g.physics.x * age)), xz.y);
}

fn waterfrontMotion(v: vec3f, part: f32, point: bool) -> vec3f {
  let lamp = part == 5.90625;
  let line = part == 5.28125;
  if (part == 5.9375 || lamp || line) {
    // One call site for the four samples that orient the boat. The hull,
    // the lantern hook and the mooring all ride the same moving plane.
    let site = g.isleSkiff;
    let hook = skiffHook();
    var offset = vec3f(0.);
    if (lamp) {
      // The lantern hangs plumb from its hook while the boat rolls under it.
      let live = min(1., g.waves.x) * (1. - g.ice.x);
      let sway = live * (vec2f(.05, .034) * sin(g.eye.w * vec2f(2.3, 1.7)) + .013 * sin(g.eye.w * 6.9));
      let q = select(v, v - hook, point);
      let hung = vec3f(q.x - sway.x * q.y, q.y + dot(sway, q.xz), q.z - sway.y * q.y);
      let xz = isleTurn(hung.xz, site.w);
      offset = vec3f(xz.x, hung.y, xz.y);
    } else if (line) {
      let xz = isleTurn(v.xz, site.w);
      offset = vec3f(xz.x, v.y, xz.y);
    }
    if (!point && (lamp || line)) {
      return offset;
    }
    let boat = skiffMotion(select(v, hook, lamp), point);
    if (lamp) {
      return boat + site.z * offset;
    }
    if (line) {
      // Hold the dock end still. Only the far end follows the stem.
      let across = (v.x + .28) * site.z / (.31 + .44 * site.z);
      let dock = vec3f(site.x, 0., site.y) + site.z * offset;
      return mix(dock, boat, smoothstep(-.95, -.05, across));
    }
    return boat;
  }
  if (part == 5.265625) {
    return paddleDrop(v, point);
  }
  let hub = g.wheelHub;
  let bearing = g.isleTurn.x;
  let a = select(g.eye.w * g.isleTurn.z, g.forgeGear.x, g.forgeBase.w > 0.);
  let q = vec3f(isleTurn(v.xy, -a), v.z);
  let xz = isleTurn(q.xz, bearing);
  let rotated = vec3f(xz.x, q.y, xz.y);
  return select(rotated, hub.xyz + hub.w * rotated, point);
}

struct WaterfrontSurface {
  base: vec3f,
  normal: vec3f,
  rough: f32,
  metalness: f32,
  glow: vec3f,
}

// Metres across (x) and along (z) the jetty.
fn jettySpace(local: vec3f) -> vec3f {
  let site = g.isleSkiff;
  let offset = select(vec2f(0.), vec2f(1.1 + .72 * site.z, .34 + 1.78 * site.z), g.isleTurn.y > 0.);
  let xz = isleTurn(local.xz - site.xy, -site.w) + offset;
  return vec3f(xz.x, local.y, xz.y);
}

// Light comes back up from the pool onto the turn of the hull.
fn poolBounce(n: vec3f) -> vec3f {
  return (.3 * g.ambient.x * skyTint() + .05 * lightColor()) * sat(.5 - .7 * n.y);
}

fn wickFlicker() -> f32 {
  return 1. + .05 * sin(9.1 * g.eye.w) + .04 * sin(14.7 * g.eye.w + 1.3);
}

// One small flame. It reaches the seat beside it, not the far bank.
fn wickLight(d: vec3f, n: vec3f, power: f32) -> f32 {
  let r2 = dot(d, d);
  let r = sqrt(r2);
  return
    .036
      * power
      * max(.06, .26 + .74 * dot(n, d) / max(.001, r))
      / (r2 + .03)
      * (1. - smoothstep(.9, 2.6, r / sqrt(power)));
}

fn lampLight(local: vec3f, n: vec3f, afloat: bool) -> f32 {
  let site = g.isleSkiff;
  let turned = isleTurn(n.xz, -site.w);
  let facing = vec3f(turned.x, n.y, turned.y);
  var sum = 0.;
  var q = local;
  if (afloat) {
    if (g.isleTurn.w > 0.) {
      sum =
        wickLight(
          site.z * (skiffHook() - vec3f(0., .198 * g.isleTurn.w, 0.) - local),
          facing,
          min(1., g.isleTurn.w),
        );
    }
    q = site.z * local + vec3f(1.1 + .72 * site.z, 0., .34 + 1.78 * site.z);
  } else {
    q = jettySpace(local);
  }
  if (g.isleTurn.y > 0.) {
    let bays = max(1., round(g.isleTurn.y / 2.15));
    let pitch = 2. * g.isleTurn.y / bays;
    let z = clamp(round(q.z / pitch), 0., floor(.5 * bays)) * pitch;
    for (var side = -1.; side < 2.; side += 2.) {
      sum += wickLight(vec3f(1.08 * side, 1.498, z) - q, facing, 3.4);
    }
  }
  return sum * wickFlicker();
}

// See through the globe, except at its rim and in one window of sky.
// Far away the flame is thinner than a pixel, so the glass glows instead.
fn clearGlass(p: vec3f, normal: vec3f, px: f32) -> bool {
  let n = normalize(normal);
  let view = normalize(scenePoint(g.eye.xyz) - p);
  let side = normalize(vec3f(view.z, 0., -view.x) + vec3f(0., .00001, 0.));
  let glint = abs(dot(n, side) + .52) < .07 && abs(n.y) < .5;
  return !glint && abs(dot(n, view)) > mix(.34, 1.1, smoothstep(.0035, .008, px));
}

// The lighthouse. `shade` is .03 for dressed stone, .07 to .17 for the rough
// stones of the pier, and runs from .2 at the foot of the wall to .45 under the gallery.
fn towerStone(local: vec3f, n: vec3f, shade: f32, mottling: f32, fine: f32, detail: f32) -> vec3f {
  let level = local.y + .12 * (mottling - .5);
  let damp = 1. - smoothstep(.15, .6, level);
  let weed = .85 * (1. - smoothstep(.04, .24, level));
  if (shade < .19) {
    let rock =
      mix(
        vec3f(.085, .08, .073),
        vec3f(.34, .315, .27),
        sat(.55 * mottling + .3 * fine * detail + 3.6 * (shade - .12) + .1),
      );
    let dressed = mix(vec3f(.25, .215, .17), vec3f(.5, .44, .35), mottling);
    return
      mix(
        select(dressed, rock, shade > .05) * (1. - .45 * damp),
        vec3f(.045, .062, .018) * (.6 + .8 * fine),
        weed,
      );
  }
  // Limewash over courses of cut stone. The angle around the tower counts the
  // stones, so they narrow with the wall.
  let up = sat((shade - .2) / .25);
  let way = atan2(n.x, n.z + .00001);
  let units = vec2f(way * 20. / (2. * PI), local.y / .3) + .02 * (fine - .5);
  let grid = units + vec2f(.5 * floor(units.y), 0.);
  let edge = abs(fract(grid) - .5);
  let block = hash(dot(floor(grid), vec2f(37.4, 67.2)));
  let bare = smoothstep(.56, .72, .6 * mottling + .22 * block + .2 * fine * detail + .16 * (1. - up));
  var color =
    mix(
      vec3f(.7, .66, .575) * (.8 + .32 * mottling),
      mix(vec3f(.27, .225, .17), vec3f(.48, .42, .33), block),
      bare,
    );
  color *= 1. - mix(.16, .4, bare) * smoothstep(.45, .5, max(edge.x, edge.y)) * detail;
  // Rain carries rust and soot down from the gallery.
  let run = noise(vec2f(way * 13., .35 * local.y + 3.)) * .65 + .35 * noise(vec2f(way * 37., .8 * local.y));
  color = mix(color, vec3f(.21, .115, .055), .72 * smoothstep(.42, .72, run) * smoothstep(.3, 1., up));
  return mix(color * (1. - .4 * damp), vec3f(.05, .068, .02), weed);
}

fn waterfrontFinish(
  local: vec3f,
  p: vec3f,
  n: vec3f,
  v: vec3f,
  finish: i32,
  shade: f32,
  wet: f32,
  px: f32,
) -> WaterfrontSurface {
  // Grain stays attached to the paddles as they turn.
  let uv = local.xy + vec2f(.73, .57) * local.z;
  let mottling = fbm(uv * 2.7);
  var fine = noise(uv * 153.);
  let detail = 1. - smoothstep(.012, .085, px);
  let patina = g.isleSignal.z;
  let signal = abs(fract(g.isleSignal.x / (2. * PI) + vec3f(0., .66667, .33333)) * 6. - 3.) - 1.;
  let lamp = (.046 + .954 * pow(clamp(signal, vec3f(0.), vec3f(1.)), vec3f(1.65))) * g.isleSignal.y;
  let facing = sat(dot(n, v));
  var color = vec3f(.017, .043, .059);
  var rough = .36;
  var metal = .19;
  var glow = vec3f(0.);
  if (finish == 26 || finish == 27) {
    // Split oak runs along each paddle, then radially through the
    // spokes and around the curved cheeks. Worn edges show lighter wood.
    let radius = length(local.xy);
    let angle = atan2(local.x, local.y);
    let shaft = radius < 1.35;
    let radialGrain = vec2f(radius, .5 * atan2(sin(12. * angle), cos(12. * angle)) / 6.);
    let rimGrain = vec2f(angle, radius);
    let timber = select(select(rimGrain, radialGrain, shaft), vec2f(local.z, radius), finish == 26);
    let grain = fbm(timber * vec2f(2.3, 52.) + mottling * 2.8);
    let pits = smoothstep(.53, .87, fine) * smoothstep(.2, .81, grain) * detail;
    let tone = sat(.63 * grain + .34 * mottling + .23 * detail * sin(32. * grain) - .34 * pits);
    let wash = select(.16, .94, finish == 26);
    let damp = sat(wash * wet + .31 * (1. - smoothstep(.06, 1.4, p.y)));
    color = mix(vec3f(.055, .011, .005), vec3f(.58, .245, .062), tone) * (1. - .37 * damp);
    rough = .59 - .32 * damp;
    metal = 0.;
  } else if (finish == 28) {
    color = mix(vec3f(.012, .027, .033), vec3f(.105, .146, .177), mottling);
    metal = .68;
    rough = .31 + .11 * fine;
  } else if (finish == 29) {
    let rings = sin(211. * length(local.xy)) * detail;
    glow = lamp * (1.15 + 2.25 * facing * facing + .54 * rings);
    rough = .12;
  } else if (finish == 30) {
    color = .55 * skyTint() + .18 * finishTint();
    glow = skyTint() * (.33 + .69 * (1. - facing));
    metal = .08;
    rough = .14;
  } else if (finish == 10) {
    // Staggered limestone, cut into diminishing courses on the tower.
    let side = select(local.x, local.z, abs(n.x) > abs(n.z));
    let pos = select(vec2f(side, local.y), local.xz, abs(n.y) > .7);
    let units = pos / vec2f(.78, .34) + .013 * (fine - .5);
    let grid = units + vec2f(.5 * floor(units.y), 0.);
    let edge = abs(fract(grid) - .5);
    let joint = smoothstep(.449, .5, max(edge.x, edge.y)) * detail;
    let block = hash(dot(floor(grid), vec2f(37.4, 67.2)));
    color = mix(vec3f(.24, .176, .123), vec3f(.6, .486, .342), .52 * block + .48 * mottling);
    color *= 1. - .61 * joint;
    rough = .72;
    metal = 0.;
    if (abs(shade) > .01) {
      color = towerStone(local, n, shade, mottling, fine, detail);
    }
  } else if (finish == 11 || finish == 12) {
    let gilt = finish == 11;
    let tarnish =
      smoothstep(.52, .77, mottling + .14 * fine + .46 * patina - select(.22, .48, gilt)) * patina;
    let alloy = select(vec3f(.55, .188, .057), vec3f(.97, .563, .172), gilt);
    let oxide = mix(vec3f(.011, .092, .089), vec3f(.103, .35, .22), mottling);
    color = mix(alloy * (.63 + .47 * mottling), oxide, tarnish);
    rough = .22 + .34 * tarnish;
    metal = .59 - .45 * tarnish;
    // Warm grazing returns keep the thin strips legible in shade.
    glow = color * (.049 + .29 * pow(1. - facing, 2.)) * (.3 + g.ambient.x);
  } else if (finish == 14) {
    let grain = fbm(vec2f(local.x * 1.54, local.z * 32. + local.y * 17.) + mottling * 4.);
    let fibers = sin(local.x * 6. + grain * 24.) * detail;
    let oak = mix(vec3f(.091, .031, .012), vec3f(.427, .194, .076), grain);
    color = oak * (.81 + .17 * fibers + .33 * mottling);
    rough = .72;
    metal = 0.;
  } else if (finish == 18) {
    // Tarred hemp, laid in three strands.
    let q = jettySpace(local);
    let lay = sin(145. * (q.x + q.z) + 190. * q.y) * (1. - smoothstep(.004, .02, px));
    color = mix(vec3f(.17, .115, .066), vec3f(.49, .375, .235), .5 + .38 * lay + .5 * (mottling - .5));
    rough = .86;
    metal = 0.;
  } else if (finish == 17 || finish == 21) {
    // Weathered boards laid across the jetty, and standing trunks.
    let q = jettySpace(local);
    let trunk = finish == 21;
    let turned = isleTurn(n.xz, -g.isleSkiff.w);
    let girth = .11 * atan2(turned.y, turned.x + .00001);
    let fibre =
      select(
        vec2f(q.x * 1.6 + 31. * shade, (q.z + q.y) * 42.),
        vec2f(q.y * 1.3 + 31. * shade, girth * 36.),
        trunk,
      );
    // Fine grain gives way to broad streaks before it is thinner than a pixel.
    let close = 1. - smoothstep(.008, .026, px);
    let grain = mix(.24 + .48 * noise(.26 * fibre), fbm(fibre), close);
    let split = mix(.2, smoothstep(.6, .72, noise(fibre * vec2f(.8, 1.9) + 7.)), close);
    color = mix(vec3f(.12, .05, .02), select(vec3f(.47, .235, .1), vec3f(.46, .265, .14), trunk), grain);
    color *= (1. + .8 * shade) * (1. - .55 * split);
    if (!trunk && n.y <= .5) {
      color *= .5;
    }
    if (!trunk && n.y > .5) {
      color *= 1. + .22 * (1. - smoothstep(.15, .6, abs(q.x)));
      // Normals lean toward both joints of a board. A joint is 12 mm wide
      // and darkens a pixel by the share it covers.
      let away = .095 * (1. - min(1., abs(turned.y) / (.15 * n.y)));
      let inner = max(0., .006 - 1.25 * px);
      let outer = .006 + 1.25 * px;
      color *= 1. - .85 * (1. - smoothstep(inner, outer, away)) * min(1., .012 / (inner + outer));
    }
    // Weed and a dark wet band stand at the waterline.
    let line = p.y + .09 * (noise(vec2f(girth * 9., q.y * 5.)) - .5);
    let damp = 1. - smoothstep(.12, .36, line);
    let weed = 1. - smoothstep(.04, .17, line);
    color =
      mix(color * (1. - .52 * damp), mix(vec3f(.018, .027, .008), vec3f(.075, .105, .024), fine), .88 * weed);
    rough = mix(.82, .34, damp);
    metal = 0.;
  } else if (finish == 19 || finish == 20) {
    // Painted clinker planks. `shade` runs from the lower edge of each
    // plank to the upper edge, which sits in the shadow of the next.
    let trim = finish == 19;
    let up = sat(shade / .8 + .5);
    let grain = fbm(vec2f(local.z * 2.1, (local.y + abs(local.x)) * 46.));
    let wood = mix(vec3f(.14, .07, .032), vec3f(.44, .27, .14), grain);
    let edge = 1. - smoothstep(.0, .2, up);
    let bare = smoothstep(.62, .78, .52 * grain + .32 * mottling + .16 * fine + .24 * edge);
    let paint = select(vec3f(.03, .165, .32), vec3f(.75, .65, .47), trim);
    color = mix(paint * (.66 + .62 * mottling + .35 * edge), wood, .8 * bare);
    color *= 1. - .62 * smoothstep(.8, 1., up);
    if (!trim) {
      // Boot top: a pale line above red lead, stained where it floats.
      let level = local.y + .012 * (noise(vec2f(local.z * 7., 3.)) - .5);
      let soft = max(.006, px);
      color =
        mix(
          vec3f(.17, .034, .018) * (.6 + .8 * mottling),
          color,
          smoothstep(.075 - soft, .075 + soft, level),
        );
      let line = smoothstep(.075 - soft, .075 + soft, level) * (1. - smoothstep(.1 - soft, .1 + soft, level));
      color = mix(color, vec3f(.6, .51, .36) * (.7 + .5 * mottling), line);
      color *= 1. - .5 * (1. - smoothstep(-.01, .06, level));
    }
    rough = .42 + .3 * bare;
    metal = 0.;
    glow = color * poolBounce(n);
  } else if (finish == 22 || finish == 23) {
    // Oiled wood in the boat, its grain along or across the keel.
    let ways = select(local.zx, local.xz, finish == 23);
    let grain = fbm(vec2f(ways.x * 1.7 + 9. * shade, (ways.y + .8 * local.y) * 40.) + mottling * 1.4);
    color = mix(vec3f(.115, .047, .018), vec3f(.52, .285, .12), grain) * (1. + .95 * shade);
    color = mix(color, vec3f(.4, .34, .26) * (.6 + .7 * grain), .34 * sat(n.y) * mottling);
    // Hands, ropes and oars have worn the gunwale pale.
    if (shade > .4) {
      color = mix(color, vec3f(.72, .58, .39) * (.72 + .5 * grain), .72);
      glow = color * (.06 + .2 * pow(1. - facing, 2.)) * (.3 + g.ambient.x);
    }
    // Little sky reaches the bilge. The keel below it stands in the water.
    color *= mix(.34, 1., smoothstep(.07, .4, local.y));
    if (local.y < .07 || (finish == 23 && shade > .3)) {
      glow = color * 2. * poolBounce(n);
    }
    rough = .52;
    metal = 0.;
  } else if (finish == 24) {
    let core = pow(facing, 1.4);
    glow = (lamp * (1.4 + 2.2 * core) + vec3f(1., .8, .5) * g.isleSignal.y * 3.2 * core) * wickFlicker();
    color = vec3f(.02);
    metal = 0.;
  } else if (finish == 25) {
    let far = smoothstep(.0035, .008, px);
    glow =
      mix(
        lamp * .2 + skyTint() * g.ambient.x * .14,
        lamp * (.9 + 1.7 * facing * facing) * wickFlicker(),
        far,
      );
    color = vec3f(.02, .026, .026);
    if (shade > .2) {
      color = vec3f(.16, .15, .13);
      glow = mix(color * lamp, glow, far);
    }
    rough = .13;
    metal = 0.;
  } else if (finish == 31) {
    // From afar a lamp shines like brass, so it keeps its body. Its arm stays darker.
    let tin = mix(vec3f(.069, .064, .057), vec3f(.23, .216, .184), mottling);
    let brass = select(vec3f(.62, .29, .08), vec3f(.3, .12, .035), shade < -.2);
    color = mix(tin, brass, smoothstep(.0035, .009, px));
    fine = .5;
    metal = .46;
    rough = .42;
  } else if (finish == 15) {
    color = vec3f(.037, .032, .024);
    metal = .42;
  } else if (finish == 16) {
    color = vec3f(.024, .047, .052);
    rough = .129;
    metal = .12;
    let glass = 1.2 + .42 * mottling + .26 * detail * sin(116. * local.y);
    glow = lamp * glass * (.54 + 1.33 * facing * facing);
    // The lens gathers the lamp into its belt and sends it out level.
    if (shade > .1) {
      glow = lamp * (1.6 + 2.9 * pow(facing, 3.));
    }
  }
  // The lighthouse's metal carries its share of the lamp in the fraction.
  if (finish >= 11 && finish <= 15 && shade > .002) {
    glow += color * lamp * shade * 9.;
  }
  if ((finish >= 17 && finish <= 23) || finish == 31) {
    let afloat =
      finish == 19
        || finish == 20
        || finish == 22
        || finish == 23
        || (shade > .2 && (finish == 18 || finish == 31));
    glow += color * lamp * lampLight(local, n, afloat);
  }
  // Speckle on the boat and jetty is 6 mm across, so it goes first.
  let grit = select(detail, 1. - smoothstep(.003, .011, px), finish >= 17 && finish <= 23);
  let surface = normalize(n + vec3f(fine - .5, mottling - .5, .32 - fine) * .128 * grit * rough);
  color *= max(.15, 1. + .49 * (mottling - .5) + .31 * grit * (fine - .5) - .23 * wet);
  return WaterfrontSurface(color, surface, max(.13, rough + g.finish.w - .17 * wet), metal, glow);
}
