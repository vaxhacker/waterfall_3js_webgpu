// Interference tint is driven by optical distance at three wavelengths.
// The transmitted image is the linear HDR waterfall behind each lens.
fn soapFilm(base: vec3f, p: vec2f, uv: vec2f, t: f32) -> vec3f {
  var c = base;
  let aspect = vec2f(g.screen.y / g.screen.x, 1.);
  for (var i = 0; i < i32(g.soap.z); i++) {
    let level = f32(i);
    let cellSize = g.soap.w * 4.46 / (1. + level * .49);
    let x = p.x / cellSize + .71 * level;
    let col = floor(x);
    let seed = hash(col + level * 76.3);
    let y = (p.y + g.lensFilm.x * t * (.63 + .71 * seed)) / cellSize + seed;
    let k = 101. * col + floor(y) * 17. + 514. * level;
    let rnd = hash(k + 1.);
    // Magnified film. Convert the screen radius to a physical radius
    // before applying the same pressure balance as the pool bubbles.
    let radius = cellSize * (.106 + .133 * hash(k + .2));
    let strain = bubbleStrain(.088 * radius, .19 * abs(g.lensFilm.x));
    let wobble = g.plasma.x * sin(t * (2.43 - 1.57 * strain) + k);
    let axis = 1. + strain * (.117 + .147 * wobble);
    let margin = .012 + vec2f(axis, 1. / axis) * radius / cellSize;
    let center = clamp(vec2f(.28 + .44 * rnd + .082 * wobble, .26 + .48 * hash(k + 4.)), margin, 1. - margin);
    let q = (fract(vec2f(x, y)) - center) * cellSize / radius * vec2f(1. / axis, axis);
    let d = dot(q, q);
    if (d >= 1.) {
      continue;
    }
    let mu = sqrt(max(0., 1. - d));
    let shell = .021 + .72 * pow(1. - mu, 3.);
    let thickness =
      g.lensFilm.w * (1. + .14 * sin(t * .72 + 5. * q.y + rnd * 12.) + (.12 + .22 * strain) * q.y);
    let bands = .5 + .5 * cos(16.713 * thickness * sqrt(.44 + .56 * mu * mu) / vec3f(.65, .55, .45));
    let normal = normalize(vec3f(q.x / axis, q.y * axis, mu));
    let lens = sampleHDR(uv - g.lensFilm.y * q * aspect * radius * (.82 - .41 * mu));
    let reflected = reflect(vec3f(0., 0., -1.), normal);
    let world = ray(uv + .35 * reflected.xy * aspect);
    let image = environment(world, .11);
    let sparkle = pow(sat(dot(normal, normalize(vec3f(-.44, -.57, .67)))), 194.);
    let highlight = exp(-81. * abs(mu - .37)) * (.48 - .42 * q.y) + 2.75 * sparkle;
    let bent = mix(c, lens, .61 + .32 * abs(g.lensFilm.y));
    let film = bent * (1. - shell) + g.lensFilm.z * bands * ((.23 + image) * shell + .05) + highlight;
    c = mix(c, film, g.soap.y * smoothstep(0., 2.4 / (g.screen.y * radius), 1. - d));
  }
  return c;
}

fn plasmaField(base: vec3f, p: vec2f, uv: vec2f, t: f32) -> vec3f {
  let phase = t * g.plasma.w * 6.283185;
  // Anchor the two fields at the spillway. Follow the bank profile with
  // scene depth, easing into a smooth projection over the distant sky.
  let depth = sampleZ(uv);
  let point = g.inv * vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), depth, 1.);
  let world = point.xyz / point.w;
  let stage = vec2f(world.x + .72, 3.31 - world.y + .23 * world.z);
  let distance = length(g.eye.xyz - world);
  let near = 1. - smoothstep(19., 28., distance);
  let pos = mix(p, stage * .068, .38 * near);
  let v = 6.283185 * g.plasma.z * pos;
  let radius = 6.283185 * g.plasma.z * g.contours.y;
  let left = length(v - radius * vec2f(cos(phase * .61), .61 * sin(phase * .79)));
  let right = length(v + radius * vec2f(cos(phase * .37), .61 * sin(phase * .41)));
  let wave =
    .43 * sin(left - phase) + .43 * cos(right + phase) + .14 * sin(.71 * v.y + 2. * cos(v.x * .19 + phase));
  let quant = max(1., g.contours.w);
  let ramp = .42 * wave + .21 * phase;
  let bands = select(ramp, round(quant * ramp) / quant, g.contours.w > 0.);
  let ink = terminalInk(g.oscillo.x + 6.283185 * bands * g.oscillo.y);
  let gate = pow(sat(1. - abs(wave)), .41 + 8. * g.contours.x);
  let channel = smoothstep(1.91, 5.87, abs(world.x + .72));
  let waterline = smoothstep(.0, 1.8, world.y);
  let mask = mix(.84, .038 + .78 * channel, near) * (.28 + .72 * waterline);
  var layer = base;
  if (g.contours.z > 0.) {
    let bend = vec2f(sin(left), cos(right)) * g.contours.z * (.007 + .029 * mask);
    layer = mix(base, sampleHDR(uv + bend), g.contours.z);
  }
  return layer + ink * gate * g.plasma.y * mask * (.46 + .55 * sat(luma(base) * 2.9));
}

// Follow the actual depth of the rocks and water with a moving pool of
// light. The broad halo lags the sharp centre where the cone grazes a bank.
fn patrolLight(base: vec3f, uv: vec2f, t: f32) -> vec3f {
  let position = g.inv * vec4f(uv * vec2f(2., -2.) + vec2f(-1., 1.), sampleZ(uv), 1.);
  let eye = vec3f(2.4, 10.87, 7.41);
  let aim = vec3f(-.7 + 6.1 * cos(t * 1.37), 4.51 + 3.39 * sin(t * 1.85), -2.);
  let direction = normalize(aim - eye);
  let local = position.xyz / position.w - eye;
  let d = dot(local, direction);
  let radius = length(local - d * direction) / max(.01, .17 * d);
  let range = smoothstep(0., 4., d) * (1. - smoothstep(15., 25., d));
  let spot = range * (1. - smoothstep(.78, 1., radius) + .32 * exp(-radius * radius * .82));
  let light = vec3f(1.1, .87, .56) * spot;
  return mix(base, .52 * base + light * (.083 + base * 2.16), g.saver.y);
}
