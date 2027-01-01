// Water drains in the image plane after an exit. Keep the lens pinned
// to the film, including Photo's interleaved samples and camera rolls.
fn dripLayer(uv: vec2f, tiles: f32, seed: f32, age: f32) -> vec3f {
  let grid = uv * tiles;
  let lane = floor(grid.x);
  let slip = hash(lane * .95 + seed);
  let fall = (.044 + .66 * slip * slip) * age / (1. + .24 * age);
  let q = grid - vec2f(0., fall * tiles);
  let cell = floor(q);
  let key = cell.x * 23.14 + cell.y * 87.37 + seed;
  let salt = hash(key);
  if (salt < .49) {
    return vec3f(0.);
  }
  let radius = .048 + .188 * pow(hash(key + 3.), 2.);
  let stretch = 1. + .77 * slip;
  // Keep the full stretched contour in its cell as the drop drains.
  let margin = vec2f(1., stretch) * radius + .012;
  let offset = margin + vec2f(hash(key + 2.), hash(key + 5.)) * (1. - 2. * margin);
  let delta = fract(q) - offset;
  let p = delta * vec2f(1., 1. / stretch) / radius;
  let d = length(p);
  let edge = smoothstep(.06, .79, 1. - d);
  let lip = 1. - smoothstep(.0, .16, abs(d - .78));
  let power = (salt - .49) * 1.9;
  let normal = p * (.68 * edge + .42 * lip) * power;
  let glint = lip * power * max(0., dot(p, vec2f(-.31, -.96)));
  return vec3f(-normal * radius / tiles, glint * .68);
}

fn drainingFilm(uv: vec2f) -> vec3f {
  let age = g.diveGlass.y;
  let amount = g.diveGlass.x * (1. - g.dive.w);
  let aspect = vec2f(g.screen.x / g.screen.y, 1.);
  let xy = uv * aspect;
  let fine = dripLayer(xy, 22., 873., age);
  let coarse = dripLayer(xy, 9., 41., age);
  let streak = exp(-age * 3.8);
  let flow = xy * vec2f(31., 11.) - vec2f(.1, 11.) * age;
  let film = vec2f(noise(flow), noise(flow + 43.)) - .5;
  return
    amount * vec3f(
      (fine.xy + coarse.xy * 1.22 + .016 * film * streak) / aspect,
      (fine.z + coarse.z) * (.12 + .62 * g.droplet.w),
    );
}

// Distance through a locally flat optical boundary. The actual exit
// direction comes from the tessellated mesh, not this path estimate.
fn waterPath(signedDepth: f32, up: f32, range: f32) -> f32 {
  if (signedDepth <= 0.) {
    return 0.;
  }
  if (up <= 0.) {
    return range;
  }
  // The ray rises by up metres per metre travelled. From .5 m down at up = .25 it
  // reaches air after 2 m, unless a nearer object ends the path.
  return min(range, signedDepth / up);
}

// Intersect the moving long waves with the *near plane*. Reconstructing
// the lens from the inverse projection also follows camera roll and crops.
// x = water above the glass in metres, yz = bend in full-frame UV.
fn wetEdge(uv: vec2f) -> vec3f {
  let samplePoint = passUV(uv);
  let p = g.inv * vec4f(samplePoint * vec2f(2., -2.) + vec2f(-1., 1.), 0., 1.);
  let glass = p.xyz / p.w;
  let pin = g.eye.xz;
  let scale = g.waves.x * (1. - g.crystal.w * smoothstep(.35, .96, g.ice.x));
  let local = whirlSurface(glass.xz) + scale * poolSwell(glass.xz);
  let eye = whirlSurface(pin).x + scale * poolSwell(pin).x;
  // The listener includes large wakes. Keep that level as the origin
  // and compute only the change along the small patch swept by the lens.
  let delta = clamp(local.x - eye, -.047, .047);
  let line = g.dive.y + delta - glass.y;
  if (abs(line) > .008) {
    return vec3f(line, 0., 0.);
  }
  let ripple = noise(glass.xz * 96. + vec2f(.66, .24) * g.eye.w);
  let distance = line + (ripple - .5) * .00165;
  let edge = 1. - smoothstep(.0004, .0066, abs(distance));
  let normal = normalize(vec3f(-local.y, 1., -local.z));
  let direction = vec2f(-dot(g.inv[0].xyz, normal), dot(g.inv[1].xyz, normal));
  let axis = direction / max(length(direction), .06);
  let shift = (.028 + .022 * ripple) * edge * tanh(790. * distance) * sat(3. * (g.fluid.w - 1.));
  return vec3f(distance, shift * axis * vec2f(g.screen.y / g.screen.x, 1.));
}

// Follow a short segment through a drifting lattice of suspended grains.
// Test the closest approach of each mote to the viewing ray. The depth
// limit keeps them in the water between the lens and the first surface.
fn suspendedLight(dir: vec3f, path: f32) -> f32 {
  let linked = g.subDust.x < 0.;
  let amount = select(g.subDust.x, g.diveGlass.z, linked);
  if (amount <= 0. || path < .08) {
    return 0.;
  }
  // The pool's integrated displacement wraps after 100 lattice periods.
  let eye = g.eye.xyz * 4. + 64. * fract(g.subTravel.xyz / 64.);
  // Walk the cells actually crossed by the ray. Midpoint samples can
  // skip a neighbouring cell halfway through a particle's projected disc.
  var cell = floor(eye);
  let stepDir = select(vec3f(-1.), vec3f(1.), dir >= vec3f(0.));
  // The lattice has four cells per metre. Along each axis, 1/|dir| is the ray
  // distance between faces in cell units. From a cell centre on the (1,1,1)
  // diagonal the first corner is √3/2 units away.
  let interval = 1. / max(abs(dir), vec3f(.000001));
  var boundary = (.5 + stepDir * (cell + .5 - eye)) * interval;
  let reach = min(2.5, path) * 4.;
  var light = 0.;
  for (var i = 0; i < 10; i++) {
    if (f32(i) >= g.subDust.w) {
      break;
    }
    let seed = dot(64. * fract(cell / 64.), vec3f(11.7, 37.8, 73.5));
    if (linked || hash(seed + 92.) < amount) {
      // Keep the entire soft footprint inside its own cell, including at 4x.
      let offset = cell + .22 + .56 * vec3f(hash(seed), hash(seed + 18.), hash(seed + 55.)) - eye;
      let z = dot(offset, dir);
      if (z > .3 && z < reach) {
        let radial = length(offset - z * dir);
        let spread = (.012 + .002 * z) * g.subDust.y;
        let fade = smoothstep(.3, 1., z) * (1. - smoothstep(3., 10., z)) * smoothstep(0., .18, reach - z);
        light += exp(-radial * radial / (spread * spread)) * (1. - smoothstep(.16, .22, radial)) * fade;
      }
    }
    let next = min(boundary.x, min(boundary.y, boundary.z));
    if (next >= reach) {
      break;
    }
    // At that corner all three distances tie. Step all three axes together or the
    // loop spends two of its visits in cells the ray only touches.
    let crossed = boundary <= vec3f(next);
    cell += select(vec3f(0.), stepDir, crossed);
    boundary += select(vec3f(0.), interval, crossed);
  }
  return light * select(1., amount, linked);
}

// The weakest channel is the remaining natural tint. Recolour the rest
// from the brightest channel so warm sediment can replace a turquoise hue.
fn tintScatter(scatter: vec3f, tone: vec3f) -> vec3f {
  let keep = min(tone.r, min(tone.g, tone.b));
  let peak = max(scatter.r, max(scatter.g, scatter.b));
  return scatter * keep + peak * (tone - keep);
}

fn divePath(c: vec3f, uv: vec2f, line: f32) -> vec3f {
  let samplePoint = passUV(uv);
  let direction = ray(samplePoint);
  let z = sampleZ(uv);
  let hit = g.inv * vec4f(samplePoint * vec2f(2., -2.) + vec2f(-1., 1.), z, 1.);
  let range = min(50., distance(g.eye.xyz, hit.xyz / max(.00001, hit.w)));
  let depth = g.dive.z;
  let meniscus = 1. - smoothstep(.00015, .00165, abs(line));
  // The camera's 7 cm near plane can straddle the surface. Smooth only
  // the narrow strip cut by the glass, leaving distant detail intact.
  let submerged = smoothstep(-.0021, .0021, line);
  let path = waterPath(max(.0, max(line, depth)), direction.y, range);
  let pigment = poolPigment(pouredTint());
  let density = g.tint.w / max(.05, g.surface.y);
  let absorption = vec3f(1.17, .495, .458) - min(pigment, vec3f(.72)) * .52;
  let rayLight = vec3f(.045, .063, .065);
  // Each metre passes the same fraction of the remaining light. With total loss k
  // per metre, T(a+b) = T(a)T(b) = exp(−k(a+b)). At k = .35, 1 m passes .7047 and
  // 2 m passes .4966. This applies separately to R, G and B before the stain.
  var trans = exp(-path * (absorption * density * g.subWater.x + rayLight * g.subWater.y + g.subWater.z));
  let head = sat(dot(direction, g.sun.xyz));
  let level = g.dive.y;
  let floor = exp(-.22 * g.subWater.w * max(0., level - g.eye.y));
  var scatter = vec3f(.009, .044, .058) + (.17 * g.droplet.w + .094) * pigment;
  if (stainedPool()) {
    // Light also crosses the water on its way down to the eye.
    trans *= mix(vec3f(1.), stainClear(path), g.stainForm.w);
    // Water throws far more light forward than back, so brown water glows red
    // towards the surface where water seen from above is black.
    let over = .5 * max(0., level - g.eye.y);
    // Clay blurs the view long before it stops the light: here only light counts.
    let fade = sqrt(g.stain.rgb * (g.stain.rgb + 2. * g.stain.w));
    let glow =
      stainDeep() * max(.8 * exp(-over * fade), vec3f(.12)) + .2
        * exp(-(over + .3) * (fade + g.stain.w))
        * (.25 + sat(direction.y + .3));
    scatter = mix(scatter, glow, stainPool());
  }
  let light = (.54 + .46 * floor) * (.53 + .64 * sat(direction.y + .42)) * (.38 + g.droplet.w);
  var shafts = vec3f(0.);
  if (g.sun.y > .025 && path > .02 && g.subBeam.x > 0.) {
    // Keep the full path at each live budget, sampling the midpoint at
    // the lowest tier. Fixed captures retain the original three points.
    let taps = select(select(1, 2, g.subDust.w >= 6.), 3, g.subDust.w >= 10.);
    let edge = .4 - .115 * log2(g.subBeam.y);
    let sunray = refract(-normalize(g.sun.xyz), vec3f(0., 1., 0.), 1. / g.fluid.w);
    let axis = sunray.xz / min(-.16, sunray.y);
    var weight = 0.;
    for (var i = 0; i < taps; i++) {
      let at = select((f32(i) + .5) / f32(taps), .156 + .344 * f32(i), taps == 3);
      let p = g.eye.xyz + direction * min(11., path) * at;
      let crossing = p.xz + (level - p.y) * axis;
      let offset = poolSwell(crossing).yz;
      let light = fbm(crossing * 1.65 + offset * 1.12 + .044 * g.eye.w);
      let distanceBelow = max(.0, level - p.y);
      // Occlude shafts where the refracted beam enters the pool.
      let atSurface = vec3f(crossing.x, level, crossing.y);
      let visibility = shadow(atSurface) * (1. - g.ice.x * (1. - sat(g.ice.w)));
      weight += visibility * smoothstep(edge, edge + .32, light) * exp(-.45 * distanceBelow / g.subBeam.z);
    }
    // All three sets of points have mean position ½. Multiplying by 3/taps makes
    // constant and linearly varying light agree across quality levels. A narrow
    // shadow can still fall between samples.
    shafts =
      weight
        * (3. / f32(taps))
        * (.002 + .016 * pow(head, 10.))
        * g.subBeam.x
        * sat(4. * g.sun.y)
        * lightColor()
        * vec3f(.19, .77, .99)
        * floor;
    if (stainedPool()) {
      shafts = mix(shafts, stainDeep() * shafts.g * stainClear(.5 * max(0., level - g.eye.y)), stainPool());
    }
  }
  if (g.cinemaSurface.y > 0. && path > .02) {
    shafts += submergedColumns(g.eye.xyz, direction, path);
  }
  // The same visibility loss dims light reaching the grains from above.
  let haze = exp(-g.subWater.z * max(0., level - g.eye.y));
  let grains =
    suspendedLight(direction, path) * (.045 * skyTint() + .12 * head * lightColor()) * floor * haze;
  let tone = g.subTone.rgb;
  let scattered = tintScatter(scatter, tone) * light * g.subTone.w * g.subWater.y;
  let color = c * trans + (1. - trans) * (scattered + shafts * tone) + grains * tone;
  return mix(c, color, submerged) * (1. - .42 * meniscus) + meniscus * vec3f(.027, .1, .105);
}
