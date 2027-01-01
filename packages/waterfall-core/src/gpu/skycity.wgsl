// Drifting banks between the basin and the skyline. Intersect the viewing
// ray with three world-space layers so a nearer island can occlude the bank
// while its neighbour across the gap disappears into it. The directional
// cloud sea above the horizon still follows Cloud deck altitude.
fn skyClouds(eye: vec3f, dir: vec3f, reach: f32, background: vec3f) -> vec3f {
  if (g.cityCloud.x <= 0. || dir.y > .46 || reach < 10.) {
    return background;
  }
  let sun = pow(sat(dot(dir, g.sun.xyz)), 4.);
  let wind = g.eye.w * g.cityCloud.z;
  let dusk = select(0., 1., g.scene.y == 1.);
  let tint = cityColor(g.cityAir.y);
  let cold = mix(vec3f(.048, .102, .248), vec3f(.123, .089, .172), dusk) + .11 * tint;
  let warm = skyTint() * .46 + (.098 + .16 * sun) * lightColor();
  var color = background;
  for (var i = 0; i < 3; i++) {
    // Intersect nested cylindrical banks centred on the quay. Heights
    // stay in world metres and the two cameras share each bank.
    let k = f32(i);
    let radius = 79. - k * (31. - k * 1.7);
    let unit = dir.xz / max(.001, length(dir.xz));
    let b = dot(eye.xz, unit);
    let disc = b * b - dot(eye.xz, eye.xz) + radius * radius;
    if (disc <= 0.) {
      continue;
    }
    let t = (-b + sqrt(disc)) / max(.001, length(dir.xz));
    let range = smoothstep(t - 4., t + 3., reach) * smoothstep(3., 15., t);
    if (range <= 0.) {
      continue;
    }
    let p = eye + dir * t;
    let scale = g.cityCloud.w * (14. - k * 2.2);
    let arc = abs(atan2(-p.z, p.x + .0001)) * radius + .22 * p.z;
    let uv = (vec2f(arc, p.y) + vec2f(.24 * wind, 23. * k)) / scale;
    let billow = fbm(uv * .85 + .17);
    let q = uv * 2.36 + billow * 1.47 + vec2f(.005 * wind, .173 * k);
    let tuft = fbm(q);
    let curl = fbm(q * 3.96 + 1.63 * tuft);
    let grain = fbm(q * 11.2 + curl * 1.27);
    let height =
      1.41 - 1.43 * k + g.cityCloud.y * 22. + (billow - .41) * 26. + (tuft - .5) * 8. + (curl - .5) * 2.74;
    let cap = smoothstep(-1.2, 1.1, height - p.y + .69 * (grain - .5));
    let cover = cap * smoothstep(.26, .45, billow + .15 * tuft + .06 * curl - .056 * k);
    let rim = exp(-.41 * abs(height - p.y));
    let density = .56 * billow + .29 * tuft + .11 * curl + .04 * grain;
    let lightward = fbm(q + vec2f(g.sun.x * .54, .51));
    let light = smoothstep(.26, .85, density + .39 * (tuft - lightward) + .09 * (grain - .5));
    let shade = mix(.31, 1., smoothstep(-.91, -.05, dir.y)) * (1. - .17 * k);
    let silver = rim * (.24 + .42 * sun) * (.61 + .56 * grain);
    let scatter = mix(cold, warm, sat(.12 + light * .89)) * shade + silver * warm;
    color = mix(color, scatter, range * (1. - exp(-1.74 * g.cityCloud.x * cover)));
  }
  return color;
}

fn portSurface(local: vec3f, p: vec3f, n: vec3f, v: vec3f, f: i32, wet: f32, px: f32) -> FoundrySurface {
  let eye = scenePoint(g.eye.xyz);
  let district = smoothstep(12., 29., -p.z);
  let side = abs(n.x) > abs(n.z);
  let point = select(local, p, f == 95);
  let wall = vec2f(select(point.x, point.z, side), point.y);
  let q = select(wall, point.xz, abs(n.y) > .72);
  let seed = fbm(q * .83);
  let stain = fbm(q * vec2f(6., 1.7) + seed);
  let grit = noise(q * 93.);
  let fine = 1. - smoothstep(.033, .151, px);
  let weather = .82 + .34 * seed + .12 * stain + .091 * grit;
  let wear = g.citySteel.y * smoothstep(.33, .77, stain + .23 * grit);
  let oxidised = vec3f(.037, .214, .201);
  let gold = vec3f(.68, .227, .069);
  let pale = vec3f(.61, .617, .526);
  let blue = vec3f(.016, .054, .113);
  let red = vec3f(.64, .031, .009);
  let warm = vec3f(1., .53, .177);
  var albedo = pale;
  var metal = .11;
  var rough = .44;
  var emission = vec3f(0.);
  var normal = n;
  if (f == 57 || f == 95 || f == 93 || f == 60) {
    albedo = select(gold, oxidised, f == 60);
    let seam = smoothstep(.43, .48, abs(fract(q.x * 2.24) - .5));
    albedo *= 1. - .25 * seam * fine;
    let rust = smoothstep(.47, .72, stain + .56 * (g.citySteel.x - .36));
    albedo = mix(albedo, select(oxidised, gold, f == 60), rust);
    metal = .66;
    rough = .24 + .31 * rust;
  } else if (f == 58 || f == 97 || f == 94) {
    albedo = blue;
    let tile = abs(fract(q * vec2f(.78, 1.51)) - .5);
    let joint = smoothstep(.473, .499, max(tile.x, tile.y));
    albedo *= 1. - fine * joint * .49;
    if (f == 97) {
      albedo = mix(vec3f(.055, .243, .26), vec3f(.102, .438, .42), stain);
      albedo *= 1. - .58 * smoothstep(.47, .5, max(tile.x, tile.y));
    }
    rough = .38;
  } else if (f == 59 || f == 92) {
    albedo = red;
    if (f == 92) {
      albedo = vec3f(.62, .245, .045) * (.55 + .46 * smoothstep(.01, .18, fract(q.x * 6.4)));
    }
    rough = .3;
  } else if (f == 61 || f == 99) {
    let room = q * vec2f(1.42, 1.08);
    let cell = floor(room);
    let fade = 1. - smoothstep(.097, .32, px);
    let uv = abs(fract(room) - .5);
    let opening = 1. - smoothstep(.37, .44, max(uv.x, uv.y * 1.43));
    let block = hash(dot(floor(cell / vec2f(3., 1.)), vec2f(57.4, 17.31)) + .12);
    let tenant = hash(dot(cell, vec2f(32.17, 23.57)));
    // Adjacent rooms share a landing. Vary the shutters independently.
    let occupied =
      1. - smoothstep(g.cityLight.x - .008, g.cityLight.x + .008, .66 * block + .34 * tenant + .009);
    let light = mix(warm, vec3f(.29, .68, .93), step(.72, tenant));
    let glass = mix(.55, opening, fade);
    let color = select(blue, pale * .64, f == 99);
    albedo = mix(color, vec3f(.019, .074, .104), glass);
    rough = .27 - .136 * glass;
    metal = .23;
    let slat = .73 + .27 * cos(39. * q.y);
    let shade = mix(1., slat, fine) * (.34 + .66 * smoothstep(.11, .73, fract(room.x) + tenant * .38));
    emission = light * glass * occupied * g.cityLight.y * (.23 + 1.26 * tenant) * shade;
  } else if (f == 62) {
    let clock = g.eye.w * (1. - g.ice.x);
    let speed = select(g.fluid.x * .13, g.cityDrain.w, g.cityDrain.x > 0.);
    // Lines of current turn out from the centre of the crescent before
    // crossing a straight sill. The sheltered berth has almost no drift.
    let toward = 1. - smoothstep(-6., -3.8, p.z);
    let distance = abs(p.x + .72);
    let path = q.y + distance * toward * .36;
    let x = mix(distance * .67 - .49 * toward * q.y, distance, 1. - toward);
    let uv = vec2f(x, path - clock * speed);
    let ripple = fbm(uv * vec2f(3.6, 1.4));
    let crest = fbm(uv * vec2f(13., 6.) + ripple * 1.83);
    normal = normalize(vec3f(.26 * (crest - .51), 1., .37 * (ripple - .52)));
    let tint = pouredTint();
    albedo = tint * .62;
    emission = (.14 * tint + vec3f(.01, .067, .075)) * (.56 + .87 * crest);
    let release = smoothstep(-4.53, -2.29, p.z);
    let foam = smoothstep(.63 - .16 * release, .81, .71 * crest + .29 * ripple);
    emission += skyTint() * (.61 + .52 * release) * foam * sat(speed);
    rough = .14;
    metal = .39;
  } else if (f == 96 || f == 63) {
    emission = warm * g.cityLight.y * 1.3;
    if (f == 96) {
      emission = cityColor(g.cityGlow.x) * g.cityGlow.z;
    }
  } else if (f == 98) {
    let cells = fract(q * vec2f(17., 11.));
    albedo = oxidised * (.42 + .91 * max(cells.x, cells.y));
    let weep = smoothstep(.85, .99, fract(q.y * .71 + weightTime() * .79 + stain));
    emission = skyTint() * weep * .24;
  }
  let damp = wet * g.citySteel.w;
  rough = max(.1, rough - .086 * damp);
  albedo *= weather * (1. - .36 * wear - .16 * damp);
  albedo *= 1. - g.citySteel.z * (.37 * stain + .24 * seed);
  // Soft sky fill on the shaded side. Pass the same near wisps through
  // the visible and reflected skyline, including self-lit rooms.
  let air = 1. - exp(-max(0., distance(eye, p) - 18.) * g.cityAir.x * .038);
  let skyLight = .22 * skyTint() + .036 * lightColor();
  emission += albedo * (.13 + .056 * n.y) * skyTint();
  emission = mix(emission, skyLight, air);
  albedo *= 1. - .78 * air;
  if (district > 0.) {
    emission = skyClouds(eye, -v, distance(eye, p), emission);
  }
  return FoundrySurface(albedo, normal, rough, metal, emission);
}

// The first two outlets on a floating basin are open chutes. Keep the
// transverse velocity of the drain model. Their forward speed carries
// them from the sill z=-2.32 to the same z=-.27 solver contacts.
fn portJet(st: vec2f, index: u32) -> Jet {
  let side = select(-1., 1., index == 1u);
  let h = g.cityDrain.z;
  let g0 = g.physics.x;
  let dt = sqrt(2. * (h + .28) / g0);
  let t = dt * st.y;
  let speed = drainSpeed();
  let forward = 2.05 / sqrt(2. * h / g0);
  let velocity = vec3f(-side * speed, -g0 * t, forward);
  let center =
    vec3f(-.72 + side * (g.cityPlan.w - .53 - speed * t), h - .5 * g0 * t * t, -2.32 + forward * t);
  // A reduced flow contracts below the sill, keeping the upper edge
  // flush with the reservoir as the live flow control changes.
  let width = g.cityDrain.y * mix(1., min(1., sqrt(g.cityDrain.w)), smoothstep(0., .18, st.y));
  let drift = t - g.eye.w * (1. - g.ice.x);
  let x = st.x * 2. - 1.;
  let turbulence = sin(13. * x + drift * 11.) + .52 * sin(9. * x - drift * 14.);
  let n = normalize(vec3f(.18 * side * st.y, forward, g0 * t));
  let compression = length(velocity.xz) / length(velocity);
  let along = vec3f(1., 0., .13 * side * st.y);
  let spread = .84 * width * x * (1. - .13 * sin(st.y * PI) + .06 * st.y * turbulence);
  let path = (.2 * width * compression + .143 * turbulence * st.y) * smoothstep(-.02, .62, center.y);
  let p = warp(center + along * spread + n * path);
  return Jet(clip(p), p, n, vec2f(2. + st.x, drift));
}

fn portJetColor(j: Jet) -> vec4f {
  let eye = scenePoint(g.eye.xyz);
  let view = normalize(eye - j.p);
  let fall = sat(1. - j.p.y / g.cityDrain.z);
  let drift = j.st.y * 4.63;
  let lobe = fbm(vec2f(6.7 * j.st.x, drift * .82));
  let across = (j.st.x - 2.) * 8.3 + fall * 1.71 * (lobe - .5);
  let uv = vec2f(across, drift);
  let stripe = fbm(uv * vec2f(2.04, .63));
  let tuft = fbm(uv * vec2f(4., 1.73) + stripe);
  let speck = fbm(uv * vec2f(8.2, 4.6) + tuft * 1.1);
  let air = .14 * stripe + .47 * tuft + .17 * speck + .22 * lobe;
  let height = sat(1. - j.p.y / g.cityDrain.z);
  let froth = smoothstep(.39, .71, air + .13 * height);
  let water = pouredTint();
  let n = normalize(j.normal + vec3f(stripe - .51, tuft - .48, speck - .51) * 1.32);
  let reflection = environment(reflect(-view, n), .12);
  let fresnel = schlick(.032, dot(n, view));
  let scatter = skyTint() * (.87 + .74 * stripe) + .15 * lightColor() + .21;
  let hue = mix(.47 * water + .17 * skyTint(), scatter, froth);
  let color =
    mix(hue, reflection, sat(.07 + .61 * fresnel)) + lightColor()
      * .48
      * pow(sat(dot(n, normalize(view + g.sun.xyz))), 48.);
  let edge = smoothstep(.32, .49, abs(fract(j.st.x + .0001) - .5));
  let alpha = sat(.78 + .24 * tuft - .48 * edge * (1. - lobe) - .57 * (1. - tuft) * height * height);
  return vec4f(atmospheric(j.p, waterPaint(color)), alpha);
}

// A decaying tongue of bubbles turns towards the intake downstream of
// either landing. Keep clear water between the two spillways.
fn portCurrent(p: vec2f, impact: vec2f, feed: f32) -> f32 {
  let t = g.eye.w * (1. - g.ice.x);
  let span = g.skyPort.x;
  let run = sat((p.y + .8) / span);
  var x = p.x + .72 - run * run * (g.cityPlan.w + .31);
  var power = sat(feed * .15);
  var lane = abs(x) / max(.1, g.jetSection.x * .5);
  var along = impact.y;
  if (g.cityDrain.x > 0.) {
    let offset = drainLanding();
    x = abs(p.x + .72) - offset;
    along = p.y + .27;
    lane = abs(x - .4 * run) / max(.23, .97 * g.cityDrain.y);
    power = sat(g.cityDrain.w);
    if (p.x > -.72 && g.cityDrain.x < 2.) {
      power = 0.;
    }
  }
  if (lane > 1.9 || along < -1.6) {
    return 0.;
  }
  let cell = vec2f(x * 3.3, along * 2.18 - t * 2.61);
  let ripple = fbm(cell);
  let streak = fbm(cell * 2.23 + ripple * 1.37);
  let edge = lane + .51 * (ripple - .5);
  let width = 1. - smoothstep(.41, 1.24, edge);
  let wake = exp(-.43 * abs(along - .24)) * (1. - smoothstep(.27, 1.4, -along));
  let raft = smoothstep(.37, .69, .41 * ripple + .59 * streak);
  return sat(power * width * wake * (.41 + .98 * raft));
}
