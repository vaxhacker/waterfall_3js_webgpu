struct FoundrySurface {
  base: vec3f,
  normal: vec3f,
  rough: f32,
  metalness: f32,
  glow: vec3f,
}

fn cityColor(hue: f32) -> vec3f {
  let c =
    clamp(abs(fract(hue / (2. * PI) + vec3f(0., 2. / 3., 1. / 3.)) * 6. - 3.) - 1., vec3f(0.), vec3f(1.));
  return .007 + .993 * c * c;
}

fn drumPulse(seed: f32) -> f32 {
  let t = g.eye.w * 5. + seed * 17.3;
  return 1. + g.cityFuel.z * (.073 * sin(t) + .052 * sin(t * 2.71) + .21 * (noise(vec2f(t * .89, 31.)) - .5));
}

fn yardLight(delta: vec3f, n: vec3f, v: vec3f, c: vec3f, rough: f32, spread: f32) -> vec3f {
  let d2 = max(.0001, dot(delta, delta));
  let l = delta * inverseSqrt(d2);
  let h = normalize(v + l + vec3f(.00001));
  let spec = pow(sat(dot(n, h)), mix(138., 4., rough));
  let diffuse = sat(dot(n, l));
  return
    (c * (.09 + .82 * diffuse) + (.13 + schlick(.04, dot(v, n)))
      * spec
      * (1. - rough)) / (d2 + spread * spread);
}

// The radius shrinks by conservation of flow while a jet accelerates.
// Use the same speed for the dynamic mesh and the foam under its tip.
fn drainSpeed() -> f32 {
  let dt = sqrt(2. * (g.cityDrain.z + .28) / g.physics.x);
  return min((g.cityPlan.w - .93) / dt, .42 + 1.37 * g.cityDrain.w);
}

fn drainLanding() -> f32 {
  return g.cityPlan.w - .53 - drainSpeed() * sqrt(2. * g.cityDrain.z / g.physics.x);
}

fn drainCore() -> f32 {
  let u = drainSpeed();
  let impact = length(vec2f(u, sqrt(2. * g.cityDrain.z * g.physics.x)));
  return .435 * g.cityDrain.y * sqrt(u / impact) * min(1., sqrt(g.cityDrain.w));
}

// xy = slope, z = aeration, w = dark trough. The solver supplies the
// longer waves. Resolve the short, broken capillary front at pixel scale.
fn drainRing(p: vec2f, px: f32) -> vec4f {
  let row = max(0., round((p.y + .27) / 2.18));
  let side = step(-.72, p.x);
  let delta = p - vec2f(-.72 + (2. * side - 1.) * drainLanding(), 2.18 * row - .27);
  let d = length(delta);
  if (row * 2. + side >= g.cityDrain.x || d > 1.09) {
    return vec4f(0.);
  }
  let r = d - drainCore();
  let flow = delta / max(.001, d);
  let drift = weightTime() * (1. - g.ice.x);
  let fizz = fbm(delta * 18. - drift * flow * 2.8);
  let radial = r + .069 * (fizz - .5);
  let phase = radial * 29. - drift * 9.3 + 1.36 * side;
  let mask = (1. - smoothstep(.46, 1.086, d)) * sat(g.cityDrain.w * 1.74) * (1. - g.ice.x);
  let wave = cos(phase) * mask * (1. - smoothstep(.042, .13, px));
  let crown = 1. - smoothstep(.0, .34, abs(radial - .057));
  let bubbles = smoothstep(.32, .76, fizz + .15 * wave);
  let air = crown * mask * (.13 + .87 * bubbles);
  let trough = (1. - smoothstep(.044, .57, abs(radial - .27))) * (.62 - .37 * wave);
  return vec4f(flow * wave * (.081 + .14 * crown), air, mask * trough);
}

fn drainFroth(p: vec3f, n: vec3f) -> vec3f {
  let t = sqrt(2. * g.cityDrain.z / g.physics.x);
  let u = drainSpeed();
  let extent = drainLanding();
  let row = max(0., round((p.z + .27) / 2.18));
  let side = step(-.72, p.x);
  let offset = vec2f(abs(p.x + .72) - extent, p.z + .27 - row * 2.18);
  if (2. * row + side >= g.cityDrain.x || dot(offset, offset) > 1.53) {
    return vec3f(0.);
  }
  let speed = length(vec2f(u, g.physics.x * t));
  let width = .435 * g.cityDrain.y * sqrt(u / speed) * min(1., sqrt(g.cityDrain.w));
  let core = max(.071, width);
  let radial = length(offset);
  let drift = weightTime() * 1.27;
  let flow = offset / max(.001, radial);
  let spray = fbm(offset * 15. - drift * flow * 2.8);
  let radius = radial + core * (spray - .5);
  let ring = .55 + .45 * sin(37. * radius - drift * 12.);
  let front = 1. - smoothstep(.53 * core, 3. * core + .25, radius);
  let wave = ring * (1. - smoothstep(core, .82 + core, radius));
  let bubbles = smoothstep(.32, .68, spray + .13 * ring);
  let air = (front + .29 * wave) * (.13 + .87 * bubbles);
  let tint = pouredTint();
  let foam = .38 * skyTint() + .34 * tint + .074 * lightColor() + .127;
  let low = 1. - smoothstep(.11, .41, abs(p.y));
  return foam * air * sat(g.cityDrain.w * 1.8) * low * sat(n.y * 2.);
}

fn foundrySpill(p: vec3f, n: vec3f, v: vec3f, c: vec3f, rough: f32) -> vec3f {
  var result = vec3f(0.);
  if (g.cityHeat.x > 0. && g.cityHeat.z * g.cityHeat.w > 0.) {
    let hot = glowColor(g.cityFuel.x);
    let size = g.cityHeat.y;
    // Empty and extinguished slots carry zero fuel. A fixed bound avoids
    // a driver stall with divergent control flow on some software adapters.
    for (var i = 0u; i < 6u; i++) {
      let drum = g.barrels[i];
      if (drum.w > 0.) {
        let height = .92 * size + .26 * g.cityHeat.z * drum.w;
        let light = warp(drum.xyz + vec3f(.06 * g.physics.y, height, 0.));
        let weight = drumPulse(f32(i)) * drum.w * size * size;
        result += hot * weight * g.cityHeat.w * 8.7 * yardLight(light - p, n, v, c, rough, .52 * size);
      }
    }
  }
  if (g.cityDrain.x * g.cityDrain.w > 0.) {
    if (g.cityBuild.w == 0. && abs(p.y) < .41 && n.y > 0.) {
      result += drainFroth(p, n) * (1. - g.ice.x);
    }
    // A glowing liquid is a line source along the spillway. At each
    // elevation integrate the nearest point on the moving stream.
    let dye = ingredientShare(14.);
    let gate = g.cityBuild.w > 0.;
    if (dye > 0. && p.y > select(0., -.36, gate) && p.y < g.cityDrain.z + 2.) {
      let i = clamp(round((p.z + .27) / 2.18), 0., floor((g.cityDrain.x - 1.) * .5));
      let side = select(-1., 1., p.x > -.72 && i * 2. + 1. < g.cityDrain.x);
      let y = clamp(p.y, 0., g.cityDrain.z);
      let travel = drainSpeed() * sqrt(2. * (g.cityDrain.z - y) / g.physics.x);
      let origin = vec3f(-.72 + side * (g.cityPlan.w - .53 - travel), y, i * 2.18 - .27);
      let dyeLight = vec3f(.24, 1., .034) * g.cityDrain.y * dye * sat(g.cityDrain.w);
      let attenuation = select(1., smoothstep(-.36, .42, p.y) * (.18 + .38 * g.fluorescence.x), gate);
      result += dyeLight * g.cityLight.z * 1.93 * attenuation * yardLight(origin - p, n, v, c, rough, .97);
    }
  }
  let signs = g.cityBuild.z;
  if (g.cityBuild.w > 0. && p.z < .6 && p.y > 2. && p.y < 10.) {
    // Recessed work lamps skim the wet face of the crest. Keep the
    // centre neutral and let the side lights tint its outside shoulders.
    let source = vec3f(clamp(p.x, -2.84, 1.4), 6.58 + g.cityBuild.w, -3.04);
    let tint = cityColor(select(g.cityGlow.x, g.cityGlow.y, p.x > -.72));
    let lamp = mix(vec3f(.48, .76, 1.), tint, sat(abs(p.x + .72) * .26));
    result += lamp * g.cityGlow.z * g.cityLight.z * yardLight(source - p, n, v, c, rough, .88);
  }
  if (g.cityGlow.z * g.cityLight.z > 0. && (g.cityPlan.z > 0. || signs > 0.)) {
    // Integrate each strip at the nearest point on its length. Long
    // reflections then slide along the quay rather than following the eye.
    for (var j = 0; j < 2; j++) {
      let side = f32(j) * 2. - 1.;
      let neon = cityColor(select(g.cityGlow.x, g.cityGlow.y, j == 1));
      let t = g.eye.w * g.cityGlow.w;
      let wave = .83 + .17 * sin(t * 2.31 + side + p.z * 1.3);
      let wall = -.72 + side * g.cityPlan.w;
      var flux = vec3f(0.);
      if (g.cityPlan.z > 0.) {
        let low = vec3f(wall - side * .11, .42, clamp(p.z, -2., 7.));
        let high = vec3f(-.72 + side * select(3.23, 2.56, g.cityBuild.w > 0.), clamp(p.y, 1.5, 5.7), -2.);
        flux =
          1.9 * yardLight(low - p, n, v, c, rough, .86) + 3.4 * yardLight(high - p, n, v, c, rough, 1.13);
      }
      if (signs > f32(j)) {
        let y = select(4.85 + sin(f32(j) * 2.73) * 1.4, 5.17 + sin(f32(j) * 2.73) * .95, g.cityBuild.w > 0.);
        let x = select(wall, wall - side * .504, g.cityBuild.w > 0.);
        let delta = vec3f(x, clamp(p.y, y - 1.4, y + 1.4), select(-.82, .94, g.cityBuild.w > 0.)) - p;
        flux += 4.2 * yardLight(delta, n, v, c, rough, 1.07);
      }
      result += flux * neon * g.cityLight.z * g.cityGlow.z * wave;
    }
  }
  return result;
}

fn cityCloudBank(dir: vec3f) -> vec2f {
  let a = asin(clamp(dir.y, -1., 1.));
  let rise = g.cityCloud.y - a;
  let drift = vec2f(g.eye.w * .032 * g.cityCloud.z, 0.);
  let lateral = dir.xz + dir.y * vec2f(.27, 1.4);
  let p = lateral * 6.17 / g.cityCloud.w + drift;
  let billow = fbm(p + fbm(p * .64 + drift * .7));
  let edge = fbm(p * 4.21 + billow * 2.39 + drift * .37);
  let shadow = fbm(p * 2.18 + vec2f(.16, -.33) + edge * .8);
  let height = rise + .35 * (billow - .47) + .14 * (edge - .49);
  let cover = smoothstep(-.096, .078, height) * g.cityCloud.x;
  let shade = .32 + .52 * billow + .72 * edge - .51 * shadow + .53 * exp(-abs(height) * 11.);
  return vec2f(1. - exp(-1.52 * cover), shade);
}

fn foundryClouds(dir: vec3f, rough: f32, color: vec3f) -> vec3f {
  var result = color;
  let city = g.cityPlan.x + g.cityPlan.z + g.cityBuild.z;
  if (city > 0. && g.cityAir.x > 0.) {
    let fog = cityColor(g.cityAir.y) * .19 + .009;
    let fogHeight = exp(-abs(.22 - dir.y) * 3.2);
    result += fog * g.cityAir.x * fogHeight;
  }
  if (g.cityCloud.x <= 0. || rough > .42) {
    return result;
  }
  let cloud = cityCloudBank(dir);
  if (g.skyPort.x > 0.) {
    let far = skyTint() * .43 + lightColor() * .163;
    let veil = mix(result, far * cloud.y, .76 * cloud.x);
    let eye = scenePoint(g.eye.xyz);
    return mix(skyClouds(eye, dir, 150., veil), result, smoothstep(.19, .42, rough));
  }
  let sun = pow(sat(dot(dir, g.sun.xyz)), 4.);
  let tint = mix(skyTint(), cityColor(g.cityAir.y), .16);
  let scatter = tint * .51 + lightColor() * (.075 + .19 * sun);
  return mix(result, scatter * cloud.y, cloud.x * (1. - smoothstep(.19, .42, rough)));
}

// The cylinder is .92 m tall at unit scale. The same unscaled material
// frame is used on landing stages and on a freely moving oil drum.
fn drumMetal(local: vec3f, n: vec3f, wet: f32, px: f32, burn: f32, part: i32) -> FoundrySurface {
  let side = local.xz;
  let y = local.y;
  let detail = 1. - smoothstep(.015, .056, px);
  let pos = vec2f(atan2(side.x, side.y + .000001) * .32, y);
  let mottling = fbm(pos * 11.6);
  let grit = noise(pos * 188.);
  let coarse = fbm(pos * vec2f(38., 7.) + mottling * 2.);
  let decay = g.citySteel.x;
  let rim = smoothstep(.71, .92, y) + 1. - smoothstep(.01, .17, y);
  let damage = smoothstep(.51, .73, .61 * mottling + .39 * grit + .23 * rim + .69 * (decay - .56));
  let stripe = 1. - smoothstep(.046, .053, abs(abs(y - .46) - .166));
  let tilt = .8 * pos.x - y;
  let bars = smoothstep(.44, .51, fract(tilt * 9.));
  let orange = vec3f(.52, .117, .026);
  let enamel = mix(orange, vec3f(.71, .62, .31) * (.12 + .88 * bars), stripe * .92);
  var base = enamel;
  var metal = .54;
  var rough = .37;
  let fuel = burn * g.cityHeat.w * smoothstep(0., .18, g.cityHeat.z);
  var glow = vec3f(0.);
  if (part == 0) {
    // A faded safety diamond wraps with the curved shell.
    let signPos = vec2f(fract(.5 + pos.x / .67) - .5, y - .46) * vec2f(.67, 1.);
    let diamond = abs(signPos.x) + abs(signPos.y);
    let border = 1. - smoothstep(.103, .11, diamond);
    let icon = 1. - smoothstep(.04, .049, length((signPos + vec2f(.0, .016)) * vec2f(1.6, 1.)));
    base = mix(base, vec3f(.68, .58, .42), border * detail);
    base = mix(base, vec3f(.022, .016, .011), icon * detail);
  } else if (part == 1) {
    base = vec3f(.18, .194, .195);
    metal = .88;
    rough = .24;
  } else {
    base = vec3f(.014, .011, .01);
    metal = .19;
    rough = .68;
    glow = glowColor(g.cityFuel.x) * fuel * (.48 + grit) * select(.44, 2.8, part == 3);
  }
  let oxide = mix(vec3f(.062, .021, .007), vec3f(.36, .092, .016), grit);
  if (part < 2) {
    base = mix(base, oxide, damage);
    rough += damage * .32;
    base *= .56 + .34 * coarse + .16 * grit;
    base *= 1. - g.citySteel.z * (.23 * rim + .4 * coarse);
    glow += glowColor(g.cityFuel.x) * fuel * smoothstep(.81, .92, y) * .17;
  }
  let radial = normalize(vec3f(side.x, .00001, side.y));
  let smoothNormal = select(n, mix(n, radial, .69), part < 2 && abs(n.y) < .2);
  let bump = vec3f(grit - .5, .36 - mottling, coarse - .5) * detail * .21 * (.18 + damage);
  return FoundrySurface(base, normalize(smoothNormal + bump), max(.12, rough - .17 * wet), metal, glow);
}

// A random floor plan, venetian blinds and a shallow view-dependent
// interior. At distance the mullions and slats integrate into the glass.
fn cityWindow(q: vec2f, view: vec2f, glass: i32, px: f32) -> vec4f {
  let pitch = select(vec2f(.34, .43), vec2f(.62, .52), glass == 41 || glass == 42);
  let st = q / pitch;
  let id = floor(st);
  let r = dot(id, vec2f(71.4, 135.81)) + f32(glass) * 3.17;
  let light = hash(r + .45);
  let occupied = 1. - smoothstep(g.cityLight.x - .008, g.cityLight.x + .008, light + .009);
  let uv = fract(st) - .5;
  let aa = clamp(px * 1.34, .004, .17);
  let resolved = 1. - smoothstep(.093, .34, px);
  let shutter = .86 + .41 * hash(floor(id.y * 1.08) + .12);
  let border = max(abs(uv.x), abs(uv.y) * 1.37 * shutter);
  let opening = mix(.54, 1. - smoothstep(.397 - aa, .41 + aa, border), resolved);
  let back = uv + view * .18;
  let reveal = 1. - smoothstep(.28, .49, max(abs(back.x), abs(back.y)));
  let slats = mix(.77, .69 + .31 * sin(back.y * 57.), resolved * (1. - smoothstep(.016, .06, px)));
  let curtain = smoothstep(.11, .19, back.x + hash(r + 3.7));
  let tint = hash(r + .71);
  let warm = vec3f(1., .42, .173);
  let cool = vec3f(.26, .66, 1.);
  let lamp = mix(warm, cool, smoothstep(.31, .78, tint));
  let accent = cityColor(select(g.cityGlow.x, g.cityGlow.y, hash(id.y * 1.79) > .5));
  let lum = mix(lamp, accent, .88 * step(.81, tint));
  let block = hash(dot(floor(id / vec2f(4., 2.)), vec2f(5.91, 6.73)));
  let intensity = occupied * g.cityLight.y * (.15 + 1.35 * hash(r + 9.5)) * (.37 + .74 * block);
  let glow = lum * opening * intensity * slats * (.16 + .84 * reveal) * (.38 + .62 * curtain);
  return vec4f(glow, opening);
}

// Real floors with narrow mullions and groups of adjoining rooms. A
// shadowed spandrel and occasional lowered blinds separate the storeys.
fn districtGlass(q: vec2f, view: vec2f, finish: i32, px: f32) -> vec4f {
  let st = q / select(vec2f(.637, 2.82), vec2f(.831, 2.59), finish == 41 || finish == 42);
  let id = floor(st);
  let storey = floor(st.y);
  let cell = fract(st) - .5;
  let block = hash(dot(vec2f(floor(id.x * .214), storey), vec2f(31.4, 92.1)) + f32(finish));
  let pane = hash(dot(id, vec2f(77., 24.3)) + f32(finish));
  let aa = clamp(px * .53, .021, .2);
  let vertical = 1. - smoothstep(.413 - aa, .414 + aa, abs(cell.x));
  let mullion = mix(vertical, .81, smoothstep(.19, .47, px));
  let drop = mix(.28, .091, step(.77, block));
  let sill = 1. - smoothstep(drop - aa * .43, drop + aa * .43, abs(cell.y - .05));
  let window = sill * mullion;
  let rear = abs(fract(st.x * .272 + view.x * .324) - .5);
  let parallax = .36 + .64 * (1. - smoothstep(.31, .48, rear));
  let desk = smoothstep(.066, .17, cell.y + view.y * .21) * (.33 + pane);
  let hue = cityColor(select(g.cityGlow.x, g.cityGlow.y, hash(storey + 1.71) > .5));
  let temperature = mix(vec3f(1., .496, .214), vec3f(.279, .628, 1.), step(.48, hash(block * 42.)));
  let bulb = mix(temperature, hue, .72 * step(.72, hash(114. * block)));
  let room = step(.017 + .58 * block + .4 * pane, g.cityLight.x);
  let glow = bulb * room * window * (.14 + .98 * pane) * parallax * (.47 + desk) * g.cityLight.y;
  return vec4f(glow, window);
}

fn cityPanel(p: vec3f, px: f32) -> vec3f {
  let side = select(-1., 1., p.x > -.72);
  let locks = g.cityBuild.w > 0.;
  let row = clamp(round(select((p.z + .86) / 2.24, (p.z - .944) / 2.18, locks)), 0., 3.);
  let index = 2. * row + step(0., side);
  let y = 4.85 + sin(index * 2.73) * 1.4 + row * .51;
  let center = vec2f(-.72 + side * (g.cityPlan.w + .23 + .2 * (row % 2.)), y);
  var q = (p.xy - center) / vec2f(.41 + .14 * (index % 3.), 1.34 + .45 * (index % 2.));
  if (locks) {
    let at =
      vec2f(
        -.72 + side * (g.cityPlan.w - .504 - .089 * (row % 2.)),
        5.17 + sin(index * 2.73) * .95 + .58 * row,
      );
    q = (p.xy - at) / vec2f(.378 + .083 * (index % 3.), 1.196 + .183 * (index % 2.));
  }
  let clock = g.eye.w * g.cityGlow.w;
  let border = 1. - smoothstep(.89, .94, max(abs(q.x), abs(q.y)));
  let a = cityColor(select(g.cityGlow.x, g.cityGlow.y, side < 0.));
  let b = cityColor(select(g.cityGlow.y, g.cityGlow.x, side < 0.));
  let screen = sat(.47 + .41 * sin(clock + q.y + index));
  let scan = .79 + .21 * sin(q.y * 177. + clock * .87) * (1. - smoothstep(.005, .022, px));
  let delta = .016 + min(.06, px * 1.08);
  var ink = 0.;
  if (index % 3. < 1.) {
    // Cascading chevrons and diagonal exclusion stripes.
    let v = abs(fract(q.y * 2.26 + clock * .53 - .52 * abs(q.x)) - .5);
    ink = (1. - smoothstep(.09, .09 + delta, v)) * (1. - smoothstep(.61, .68, abs(q.x)));
    ink += .58 * step(.71, abs(q.x)) * step(.47, fract(q.y * 14. - q.x * 2.));
  } else if (index % 3. < 2.) {
    // An oscilloscope trace and drifting level meters.
    let v = abs(q.x - .49 * sin(q.y * 12. + clock) * cos(q.y * 8. - clock * .41));
    let grid = floor((q.y + .77) * 18.);
    let bar = .31 + .48 * hash(grid + 18.);
    ink = 1. - smoothstep(.043, .07 + delta, v);
    ink += step(abs(q.x), bar) * .43 * step(.33, fract(q.y * 18.));
  } else {
    // A column of offset, broken circles.
    let uv = vec2f(q.x, fract(q.y * 1.82 + .5) * 2. - 1.);
    let arc = abs(length(uv) - .57);
    let bearing = dot(uv, vec2f(cos(clock), sin(clock)));
    ink = (1. - smoothstep(.083, .083 + delta, arc)) * smoothstep(-.44, -.35, bearing);
    ink += 1. - smoothstep(.17, .21, length(uv));
  }
  return g.cityGlow.z * border * scan * (.083 * b + a * ink * (.78 + .52 * screen));
}

fn foundryFinish(
  local: vec3f,
  p: vec3f,
  n: vec3f,
  v: vec3f,
  finish: i32,
  wet: f32,
  px: f32,
) -> FoundrySurface {
  // The ground district and the sky port are mutually exclusive. Keep
  // the port's guide lights and pool tiles on their own finish path.
  if (g.cityBuild.w > 0. && (finish == 96 || finish == 97)) {
    let yellow = finish == 96;
    let coat = select(vec3f(.71, .82, .84), vec3f(.95, .36, .014), yellow);
    let shine = select(.51 + .62 * abs(dot(n, v)), .21, yellow);
    return FoundrySurface(coat, n, .52 - .17 * wet, .03, coat * shine);
  }
  if (finish >= 92 || (finish >= 56 && finish < 64)) {
    return portSurface(local, p, n, v, finish, wet, px);
  }
  if (finish >= 64) {
    let i = (finish - 64) / 4;
    let drum = g.barrels[i];
    return drumMetal((local - drum.xyz) / g.cityHeat.y, n, wet, px / g.cityHeat.y, drum.w, (finish - 64) % 4);
  }
  let side = abs(n.x) > abs(n.z);
  let wall = vec2f(select(local.x, local.z, side), local.y);
  let q = select(wall, local.xz, abs(n.y) > .79);
  let close = 1. - smoothstep(.023, .113, px);
  let t = g.eye.w * g.cityGlow.w;
  let grain = noise(q * 123.);
  let stains = fbm(q * vec2f(7., 1.2));
  let rust = fbm(q * 8. + stains * 1.43);
  let A = cityColor(g.cityGlow.x);
  let B = cityColor(g.cityGlow.y);
  let clock = .89 + .11 * sin(q.x * 1.41 + q.y * .68 + t * 2.7);
  var base = vec3f(.053, .07, .082);
  var metallic = .64;
  var rough = .36;
  var glow = vec3f(0.);
  var bump = vec3f(grain - .5, .4 - stains, rust - .46) * close * .12;
  let f = finish;
  if (f == 32 || f == 33) {
    let tile = fract(q / vec2f(1.59, .81));
    let line = max(abs(tile.x - .5), abs(tile.y - .5));
    let seam = smoothstep(.477, .497, line);
    let stud = smoothstep(.02, .038, length(abs(tile - .5) - vec2f(.418, .36)));
    let tileTone = hash(dot(floor(q / vec2f(1.59, .81)), vec2f(7.4, 37.2)));
    let brick = mix(vec3f(.128, .151, .16), vec3f(.225, .22, .19), tileTone);
    let scale = .71 + .62 * rust + .22 * grain;
    let clean = 1. - (.52 * seam + .51 * (1. - stud)) * close;
    let damp = smoothstep(.34, .72, stains - .09 * grain) * g.citySteel.y;
    base = brick * scale * clean * (1. - .71 * damp);
    if (f == 33) {
      base = mix(base, vec3f(.045, .057, .064), .53);
    }
    rough = .72 - .21 * damp;
    metallic = .06;
    bump *= 1. + 1.8 * g.citySteel.y;
  } else if (f == 34 || f == 53) {
    let grid = fract(q * vec2f(14., 12.));
    let bar = select(max(grid.x, grid.y), grid.y, f == 53);
    base *= mix(.52, smoothstep(.5, .78, bar), close);
    glow += A * g.cityGlow.z * .051 * (1. - grid.y) * select(.22, 1., f == 53);
  } else if (f >= 40 && f <= 43) {
    let parallax = vec2f(select(v.x, v.z, side), v.y);
    var room = vec4f(0.);
    if (g.cityBuild.w > 0. && local.z < -15.) {
      room = districtGlass(q, parallax, f, px);
    } else {
      let pitch = select(1., 1.74, g.cityBuild.w > 0.);
      room = cityWindow(q / pitch, parallax, f, px / pitch);
    }
    base = mix(vec3f(.057, .064, .083), vec3f(.009, .024, .043), room.w);
    rough = .37 - .23 * room.w;
    metallic = .23;
    if (abs(n.y) < .61) {
      glow = room.rgb;
    }
    bump *= .12;
  } else if (f == 49 || f == 50) {
    glow = cityPanel(local, px);
    base = vec3f(.026, .016, .04);
    rough = .16;
  } else if ((f >= 44 && f <= 48) || f == 52 || f == 55) {
    var color = select(A, B, f == 45);
    if (f == 46 || f == 47 || f == 48) {
      color = select(vec3f(1., .42, .078), vec3f(1., .024, .007), f == 48);
    }
    if (f == 52) {
      color = mix(vec3f(.57, .82, 1.), A, .44);
    }
    if (f == 55) {
      color = mix(A, B, sat(.5 + .5 * sin(t + p.x * 1.4)));
    }
    let blink = smoothstep(.44, .93, sin(t * 2.7 + p.x * .62 + p.z * .19));
    let gain = select(clock, .21 + .96 * blink, f == 47 || f == 48);
    glow = gain * color * select(g.cityGlow.z, g.cityLight.w, f == 48);
    if (f == 46) {
      glow *= .64;
    }
    if (f == 44 || f == 45) {
      let u = abs(n.x) > .5;
      let tile = select(q.x, local.z, u) * 1.32 + q.y * .14;
      let power = hash(floor(tile) + floor(q.y * .97) * 2.31);
      let dim = smoothstep(.01, .08, abs(fract(tile) - .5));
      glow *= (.31 + .54 * power) * (.31 + .69 * dim);
    }
    rough = .15;
  } else if (f == 39 || f == 54) {
    base = vec3f(.007, .008, .011);
    rough = .72;
  } else {
    if (f == 36) {
      base = vec3f(.165, .087, .052);
    }
    if (f == 37) {
      base = vec3f(.37, .42, .46);
      rough = .18;
      metallic = .87;
    }
    if (f == 38) {
      let band = fract(q.x * 3.7 + q.y * 3.4);
      base = mix(vec3f(.024, .017, .012), vec3f(.68, .33, .035), smoothstep(.47, .52, band));
    }
    let oxide = smoothstep(.46, .69, rust + .22 * (grain - .5) + .63 * (g.citySteel.x - .59));
    base = mix(base, vec3f(.28, .081, .013) * (.53 + stains), oxide);
    rough += oxide * .4;
    metallic *= 1. - .61 * oxide;
  }
  let oily = wet * g.citySteel.w;
  base *= 1. - .64 * g.citySteel.z * smoothstep(.17, .84, stains);
  base *= 1. - .28 * oily;
  rough = max(.1, rough - .22 * oily);
  let dist = distance(p, g.eye.xyz);
  let fog = 1. - exp(-max(0., dist - 12.) * g.cityAir.x * select(.028, .014, g.cityBuild.w > 0.));
  let air = .015 + .19 * cityColor(g.cityAir.y);
  glow = mix(glow, air * .83, fog);
  if (g.skyPort.x > 0. && p.z < -12.) {
    let eye = scenePoint(g.eye.xyz);
    glow = skyClouds(eye, -v, distance(eye, p), glow);
  } else if (g.cityCloud.x > 0. && p.z < -8.) {
    let eye = scenePoint(g.eye.xyz);
    let cloud = cityCloudBank(normalize(p - eye));
    let alpha = cloud.x * smoothstep(8., 27., -p.z);
    glow = mix(glow, (skyTint() * .54 + .13 * lightColor()) * cloud.y, alpha);
    base *= 1. - alpha;
  }
  return FoundrySurface(base, normalize(n + bump), rough, metallic, glow);
}

// Each oil fire samples a shallow volume attached to the open end of
// the drum. A dropped drum and a fixed drum can use the same entry point.
struct DrumPatch {
  @builtin(position) pos: vec4f,
  @location(0) st: vec2f,
  @location(1) @interpolate(flat) info: vec4f,
  @location(2) height: f32,
}

fn drumPatch(id: u32, mouth: vec3f, scale: f32, burn: f32, seed: f32) -> DrumPatch {
  let uv =
    array<vec2f, 6>(
      vec2f(-1., 0.),
      vec2f(1., 0.),
      vec2f(1., 1.),
      vec2f(-1., 0.),
      vec2f(1., 1.),
      vec2f(-1., 1.),
    )[id];
  let eye = scenePoint(g.eye.xyz);
  let right = normalize(cross(vec3f(0., 1., 0.), eye - mouth) + vec3f(.00001, 0., 0.));
  let height = max(.04, g.cityHeat.z * burn);
  let y = uv.y * (height * 2.36 + scale * .13) - scale * .13;
  let z = uv.x * (.59 * scale + .22 * height);
  let p = mouth + z * right + vec3f(.082 * g.physics.y * max(0., y), y, 0.);
  return DrumPatch(clip(p), vec2f(z / scale, y / height), vec4f(scale, burn, seed, height), p.y);
}

fn drumFlame(v: DrumPatch) -> vec4f {
  if (v.info.y <= 0. || g.cityHeat.w * g.cityHeat.z <= 0.) {
    discard;
  }
  let st = v.st;
  let seed = v.info.z;
  let burn = v.info.y;
  let phase = g.eye.w * sqrt(g.physics.x / max(.19, v.info.w)) * .61;
  let fuel = g.cityFuel.z;
  let wavering =
    sin(phase * 4.3 + seed - st.y * 5.4) * .043 + sin(phase * 2.34 + seed * 7. - st.y * 1.79) * .101;
  let x = st.x - st.y * fuel * wavering;
  let uv = vec2f(x * 3.1 + seed * 2.57, st.y * 2.44 - phase);
  let gust = fbm(uv * .82 + 3.7);
  let pulse = drumPulse(seed);
  let w = clamp(st.y, 0., 1.);
  let tint = glowColor(g.cityFuel.x);
  var sum = vec3f(0.);
  var alpha = 0.;
  for (var j = 0; j < 5; j++) {
    let z = f32(j) * .11 - .22;
    let swirl = fbm(uv * vec2f(1.78, 1.26) + vec2f(z * 2., 3.1 * z) + gust);
    let shape = fuel * (.43 * (swirl - .5) + .26 * (gust - .5));
    let radius = .244 * burn * (1. - w * .93) * pulse;
    let r = length(vec2f(x + shape * (.68 + w), z));
    // A gust curls the whole plume. Finer cellular gaps admit cool air
    // and divide the flame into separate, fast-moving tongues.
    let eddy = fbm(vec2f(x * 14. + shape * 4. + seed, st.y * 3.71 - phase * 2.31) + gust + z * .6);
    let split = fuel * (.36 + .42 * w) * (.37 * (eddy - .49) + .24 * (swirl - .49));
    let density = radius - r + shape * (.57 + .96 * w) + split;
    let plume = 1. - smoothstep(.17, .38, abs(x));
    let amount = plume * smoothstep(-.023, .084, density) * (1. - smoothstep(.28, 1.23, st.y));
    let temp = g.cityFuel.x * (.56 + .19 * (1. - w) + .54 * sat(density * 6.) + .37 * (eddy - .5));
    let flame = glowColor(temp) * (.31 + 4.3 * amount * amount) * g.cityHeat.w * pulse;
    sum += flame * amount * (1. - alpha);
    alpha += amount * (1. - alpha);
  }
  let soot = fbm(uv * .81 + gust * 1.36);
  let smoke = smoothstep(.32, .84, soot) * exp(-x * x * 6.) * smoothstep(.17, .74, st.y);
  let smokeA = sat(smoke * g.cityFuel.y * .69);
  sum += (1. - alpha) * smokeA * (vec3f(.042, .046, .059) + .067 * tint);
  alpha += smokeA * (1. - alpha);
  var sparks = 0.;
  for (var k = 0; k < 8; k++) {
    let i = seed * 21.3 + f32(k);
    let y = fract(hash(i) + phase * (.12 + .28 * hash(i + 72.)));
    let dx = .58 * (hash(i + 1.8) - .5) + .084 * sin(13. * y + seed + f32(k));
    let q = (st - vec2f(dx, .14 + 1.94 * y)) * vec2f(1., .53);
    sparks += exp(-dot(q, q) * 5120.) * (1. - y);
  }
  let shine = (.043 * exp(-dot(st, st) * 3.27) + sparks * g.cityFuel.w) * burn;
  sum += tint * shine * g.cityHeat.w * 2.4;
  alpha = sat(alpha + shine);
  let extent = .59 + .22 * v.info.w / v.info.x;
  let fade = (1. - smoothstep(1.44, 2.27, st.y)) * (1. - smoothstep(extent * .75, extent, abs(st.x)));
  return vec4f(sum / max(.001, alpha), alpha * fade * burn);
}

@vertex
fn barrelVS(@builtin(vertex_index) id: u32, @builtin(instance_index) i: u32) -> DrumPatch {
  let drum = g.barrels[i];
  let size = g.cityHeat.y;
  let mouth = warp(drum.xyz + vec3f(0., .92 * size, 0.));
  return drumPatch(id, mouth, size, drum.w, f32(i));
}

@fragment
fn barrelFS(v: DrumPatch) -> ZonePixel {
  return gradeSample(drumFlame(v), Z_PROPS, v.height, 0., 0., v.pos.xy);
}

// Constant discharge through a free jet. As gravity increases the speed,
// shrinking the radius by sqrt(u0/u) preserves the flow of liquid.
struct Jet {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) normal: vec3f,
  @location(2) st: vec2f,
}

// Redistribute the last four rows of the outlet mesh into short ballistic
// sheets of spray. The base follows the jet contraction at the waterline.
fn drainSplash(s: f32, t: f32, side: f32, z: f32) -> Jet {
  let a = 2. * PI * s;
  let spoke = vec3f(cos(a), 0., sin(a));
  let churn = fbm(spoke.xz * 2.31 + vec2f(z, weightTime() * 6.7 + side));
  let energy = sat(g.cityDrain.w) * sat(g.fx.z * 1.97) * (1. - g.ice.x);
  let rise = clamp(.09 + .048 * g.cityDrain.z, .1, .45) * energy * (.4 + churn);
  let radius = .76 * drainCore() + t * (.17 + .53 * rise + .23 * churn);
  let center = vec3f(-.72 + side * (drainLanding() - .24 * t * rise), 4. * rise * t * (1. - t) - .047, z);
  let p = warp(center + spoke * radius);
  return Jet(clip(p), p, spoke, vec2f(s + 2., t));
}

@vertex
fn outfallVS(@builtin(vertex_index) id: u32, @builtin(instance_index) index: u32) -> Jet {
  let q =
    array<vec2f, 6>(
      vec2f(0., 0.),
      vec2f(1., 0.),
      vec2f(1., 1.),
      vec2f(0., 0.),
      vec2f(1., 1.),
      vec2f(0., 1.),
    )[id % 6u];
  let step = id / 6u;
  var st = (vec2f(f32(step % 12u), f32(step / 12u)) + q) / vec2f(12., 24.);
  if (g.skyPort.x > 0. && index < 2u) {
    return portJet(st, index);
  }
  let side = select(-1., 1., index % 2u == 1u);
  let outlet = vec3f(-.72 + side * (g.cityPlan.w - .53), g.cityDrain.z, -.27 + f32(index / 2u) * 2.18);
  if (g.cityBuild.w > 0.) {
    if (step / 12u >= 20u) {
      return drainSplash(st.x, (f32(step / 12u - 20u) + q.y) * .25, side, outlet.z);
    }
    st.y *= 1.2;
  }
  let dt = sqrt(2. * (outlet.y + .28) / g.physics.x);
  let time = st.y * dt;
  let speed = drainSpeed();
  let velocity = vec3f(-side * speed, -g.physics.x * time, 0.);
  let center = outlet + vec3f(-side * speed * time, -g.physics.x * time * time * .5, 0.);
  let a = st.x * 2. * PI;
  let radial = normalize(vec3f(side * velocity.y, speed, 0.)) * cos(a) + vec3f(0., 0., sin(a));
  let drift = (time - g.eye.w * (1. - g.ice.x)) * 2. + f32(index);
  let crest = sin(5. * a + drift * 13.) * .052 + cos(3. * a - drift * 21.) * .087;
  let width = .435 * g.cityDrain.y * min(1., sqrt(g.cityDrain.w));
  let radius = width * sqrt(speed / length(velocity)) * (1. + st.y * crest);
  let p = warp(center + radius * radial);
  return Jet(clip(p), p, radial, vec2f(st.x, drift));
}

@fragment
fn outfallFS(v: Jet) -> ZonePixel {
  let speed = length(vec2f(drainSpeed(), sqrt(2. * g.physics.x * max(0., g.cityDrain.z - v.p.y))));
  let splash = v.st.x > 1. && g.skyPort.x == 0.;
  return gradeSample(outfallColor(v), select(Z_SHEET, Z_SPRAY, splash), v.p.y, 1., speed, v.pos.xy);
}

fn outfallColor(v: Jet) -> vec4f {
  if (g.cityDrain.w <= 0. || (g.detail.z > 0. && v.p.y < poolStage())) {
    discard;
  }
  if (g.skyPort.x > 0. && v.st.x > 1.) {
    return portJetColor(v);
  }
  let eye = scenePoint(g.eye.xyz);
  let view = normalize(eye - v.p);
  if (g.cityBuild.w > 0.) {
    let pigment = pouredTint();
    let poison = ingredientShare(14.);
    if (v.st.x > 1.) {
      let t = v.st.y;
      let air = sat(g.cityDrain.w * 1.6) * sat(1.87 * g.fx.z) * (1. - g.ice.x);
      let phase = t - weightTime() * 2.42;
      let froth = fbm(v.normal.xz * 13.4 + vec2f(phase * 2.73, phase * 3.11));
      let holes = fbm(v.p.xz * 26. + vec2f(phase * 5.18, froth * 1.72));
      let lace = (froth * .62 + holes * .38) * air - .18 * t;
      if (lace < .41) {
        discard;
      }
      let tint = pigment * (.68 + poison * g.fluorescence.x * .41);
      let white = (skyTint() * .68 + .43) * (.55 + .93 * holes);
      let color = mix(tint, white, sat(g.fx.y * 1.53 + froth - .48));
      return vec4f(atmospheric(v.p, waterPaint(color)), .78 + .19 * lace);
    }
    let drop = sat(1. - v.p.y / g.cityDrain.z);
    // A periodic cross section removes the texture seam at the back
    // of the cylinder. Fine strands stretch with the ballistic path.
    let angle = 2. * PI * v.st.x;
    let clock = v.st.y;
    let strands = vec2f(cos(angle), sin(angle)) * 8.2;
    let spine = fbm(strands + vec2f(0., clock * 1.13));
    let chip = fbm(strands * 2.47 + vec2f(clock * 3.17, clock * 6.32) + spine * 2.78);
    let churn = fbm(strands * 1.18 + vec2f(spine, clock) * 3.22);
    let n = normalize(v.normal + vec3f(spine - .5, chip - .5, churn - .5) * (.24 + .59 * drop));
    let fresnel = schlick(.026, abs(dot(n, view)));
    let accent = cityColor(select(g.cityGlow.x, g.cityGlow.y, v.p.x > -.72));
    let back = mix(skyTint(), accent * g.cityGlow.z, .26);
    let bubbles = smoothstep(.51, .75, .38 * churn + .49 * chip + .13 * spine) * (.35 + .65 * drop);
    let glow = poison * g.fluorescence.x * (.19 + .92 * spine + .27 * chip);
    let body = pigment * (.126 + .43 * spine + glow);
    let spec = pow(sat(dot(n, normalize(view + g.sun.xyz))), 42.);
    let rim = back * (.063 + .69 * fresnel) + lightColor() * (.037 + .73 * spec);
    let froth = (.51 * skyTint() + .23) * bubbles;
    let clear = mix(body + rim + froth, skyTint() * .64 + rim, g.ice.x);
    let color = clear + rig(v.p, n, view, pigment, .148) + fireLight(v.p, n, view, pigment, .148);
    return vec4f(atmospheric(v.p, waterPaint(color)), .66 + .22 * churn + .11 * fresnel);
  }
  let st = v.st * vec2f(23., 2.83);
  let thread = fbm(st * vec2f(2.73, .38));
  let spray = fbm(st * vec2f(1.59, .94) + thread * 1.8);
  let air = fbm(st + fbm(st * .84));
  let n = normalize(v.normal + vec3f(air - .5, thread - .5, spray - .5) * .58);
  let fresnel = schlick(.023, sat(dot(n, view)));
  let spec = pow(sat(dot(n, normalize(view + g.sun.xyz))), 52.);
  let base = pouredTint();
  let froth = (skyTint() + .28) * smoothstep(.52, .86, .59 * air + .41 * spray);
  let glint = lightColor() * (.02 + .71 * spec) + (.52 * skyTint() + .19) * fresnel;
  let toxic = ingredientShare(14.);
  let density = .23 + .47 * thread + .51 * toxic;
  let light = mix(base * density + glint + froth * .71, .72 * skyTint() + glint, g.ice.x);
  let color = light + rig(v.p, n, view, base, .17) + fireLight(v.p, n, view, base, .17);
  return vec4f(atmospheric(v.p, waterPaint(color)), .69 + .28 * spray);
}
