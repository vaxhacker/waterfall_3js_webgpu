// Welding sparks are short streaks at successive ages along ballistic paths.
// Their initial Y encodes time along the streak.
// displace() runs this same function in shadow, camera and reflection passes.
fn weldSpark(local: vec3f, finish: f32) -> vec3f {
  let cycles = g.eye.w * g.machineDrive.w;
  let src = g.machinePlan;
  let side = sign(local.x + .72);
  let seed = round(fract(finish) * 256.) + 49. * side;
  let age = fract(6. * cycles + seed * .618034);
  let t = max(0., .67 * age + local.y - src.y);
  let speed = vec3f(7.7 * (hash(seed) - .5), .92 + hash(seed + 19.) * 3.12, 4.4 * (hash(seed + 218.) - .4));
  let path = speed * t - vec3f(0., .5 * g.physics.x * t * t, 0.);
  return vec3f(local.x, src.y, local.z) + path;
}

// The inspection lamps pulse together. Welding adds a shorter, cool arc
// flicker. Both affect the surface of the pool as well as the workpiece.
fn machineRadiance() -> vec3f {
  let phase = g.eye.w * 2. * PI * g.machineLight.w;
  let level = g.machineLight.y * (.84 + .16 * cos(phase));
  return cityColor(g.machineLight.x) * level;
}

fn weldRadiance() -> vec3f {
  let cycle = 2. * PI * g.eye.w * g.machineDrive.w;
  let arc = .85 + .10 * sin(13. * cycle) + .05 * sin(27. * cycle);
  return vec3f(.42, .79, 1.) * arc * g.machineLight.y;
}

fn machineSpill(p: vec3f, n: vec3f, v: vec3f, c: vec3f, rough: f32) -> vec3f {
  if (g.machineLight.y * g.machineLight.z <= 0. || g.machinePlan.w < 0.) {
    return vec3f(0.);
  }
  let plan = g.machinePlan;
  let pos = vec3f(-.72 - plan.x, plan.yz);
  let welding = plan.w >= 2.;
  let width = select(.67, .45, welding);
  var light = yardLight(warp(pos) - p, n, v, c, rough, width);
  if (plan.w == 1. || plan.w == 3.) {
    light += yardLight(warp(pos + vec3f(2. * plan.x, 0., 0.)) - p, n, v, c, rough, width);
  }
  let color = select(machineRadiance(), weldRadiance(), welding);
  return light * color * g.machineLight.z * 6.3;
}

fn machineFinish(
  local: vec3f,
  p: vec3f,
  n: vec3f,
  v: vec3f,
  finish: i32,
  wet: f32,
  px: f32,
) -> FoundrySurface {
  let paint = cityColor(g.machineSkin.x);
  let oil = g.machineSkin.z;
  let q = local.xy + vec2f(.62, -.27) * local.z;
  let detail = 1. - smoothstep(.019, .076, px);
  let grain = noise(q * 96.);
  let stain = noise(q * vec2f(6.1, 1.7));
  let rust = noise(q * 13. + stain);
  let corrosion =
    smoothstep(.58, .82, .45 * rust + .33 * grain + .22 * stain + .71 * (g.machineSkin.y - .52));
  let ridge = sin(51. * (q.x + .42 * q.y) + stain * 3.);
  let grooves = detail * g.machineSkin.w;
  let bump = vec3f(grain - .5, rust - .5, stain - .5) * detail;
  let rim = 1. - sat(dot(n, v));
  let f = finish;
  if (f < 140) {
    // Vary film thickness across the shell to break up grazing reflections.
    let bands = sin(56. * q.y + 2.8 * stain);
    var base = vec3f(.145, .167, .173) + .059 * paint;
    if (f == 121) {
      base = vec3f(.007, .008, .011);
    }
    if (f == 122) {
      base = vec3f(.031, .038, .041);
    }
    if (f == 123) {
      base = vec3f(.41, .39, .341) + .125 * paint;
    }
    if (f == 126) {
      base = vec3f(.16, .108, .067) + .17 * paint;
    }
    let relief = select(.42 * ridge, bands, f == 121 || f == 126) * grooves;
    let etch = select(.08, .47, f == 121);
    base *= .74 + .43 * stain + .18 * grain + etch * relief;
    base = mix(base, vec3f(.124, .064, .03), .52 * corrosion);
    let normal = normalize(n + bump * .091 + vec3f(.113, .061, .027) * relief);
    let film = .69 + .31 * cos(13. * rim + 5. * stain + vec3f(.1, 2.1, 4.2));
    let reflected = reflect(-v, normal);
    let streak = pow(sat(.98 * reflected.y - .17 * reflected.x), 8.);
    var emission = oil * film * (.073 * rim * rim + streak * (.09 + .31 * rim));
    if (f == 124) {
      emission += machineRadiance() * 3.41;
    }
    if (f == 127) {
      let beat = .5 + .5 * cos(1.34 * local.z + .94 * local.y - g.eye.w * 2. * PI * g.machineLight.w);
      emission += machineRadiance() * (.28 + 3.5 * beat * beat * beat);
    }
    let rough = .35 + .13 * corrosion - .153 * oil - .06 * wet;
    return FoundrySurface(base, normal, rough, .78, emission);
  }
  if (f == 163) {
    return FoundrySurface(vec3f(.9), n, .35, .12, 42. * weldRadiance());
  }
  if (f == 170) {
    let heat = smoothstep(.05, 1.13, p.y);
    let hot = vec3f(1., .12 + .25 * heat, .014 * heat) * g.machineLight.y * heat * 16.;
    return FoundrySurface(vec3f(.02), n, .62, .02, hot);
  }
  var base = vec3f(.058, .074, .082);
  var glow = vec3f(0.);
  var rough = .39;
  var metal = .57;
  let uv = select(select(local.xy, local.zy, abs(n.x) > abs(n.z)), local.xz, abs(n.y) > .81);
  if (f == 141) {
    base = .64 * paint + .044;
  }
  if (f == 142) {
    base = vec3f(.39, .428, .47);
    rough = .23;
  }
  if (f == 143) {
    base = vec3f(.008, .011, .013) * (.84 + .36 * grooves * ridge);
    metal = .09;
    rough = .61;
  }
  if (f == 144) {
    let stripe = smoothstep(-.07, .07, sin(dot(uv, vec2f(17., -14.))));
    base = mix(vec3f(.011, .009, .005), vec3f(.83, .49, .032), mix(.5, stripe, detail));
  }
  if (f == 145) {
    glow = machineRadiance() * 5.27;
  }
  if (f == 146) {
    glow = g.machineLight.y * vec3f(2.79, .037, .006);
  }
  if (f == 147) {
    base = vec3f(.71, .674, .543);
  }
  if (f == 148) {
    base *= .63 + .42 * grooves * sin(36. * uv.y);
  }
  if (f == 149) {
    base = vec3f(.021, .052, .076);
    rough = .15;
    glow = machineRadiance() * .28;
  }
  if (f == 150) {
    base = vec3f(.69, .034, .008);
  }
  if (f == 151) {
    base *= .72 + .31 * grooves * sin(54. * uv.x);
  }
  if (f == 152) {
    base = vec3f(.91, .138, .017);
    rough = .57;
    metal = .08;
  }
  if (f == 153) {
    base = vec3f(.016, .036, .044);
    rough = .16;
  }
  if (f == 154) {
    base = .49 * paint + vec3f(.1, .104, .097);
  }
  if (f == 155) {
    base = vec3f(.33, .34, .31);
    rough = .78;
    metal = .04;
  }
  if (f == 156) {
    base = vec3f(.44, .179, .052);
    metal = .79;
  }
  if (f == 157) {
    glow = g.machineLight.y * vec3f(1.91, 3.23, 2.99);
  }
  if (f == 158) {
    let cell = floor(uv * vec2f(.95, 1.37));
    let power = hash(dot(cell, vec2f(37., 59.)));
    base = vec3f(.012, .021, .03);
    rough = .17;
    glow = vec3f(.51, .81, .79) * select(.03, .23 + .56 * power, power > .43) * g.machineLight.y;
  }
  if (f == 159) {
    base = vec3f(.45, .048, .019);
  }
  if (f == 160) {
    glow = g.machineLight.y * vec3f(.043, 2.3, .98);
  }
  if (f == 161) {
    base = vec3f(.119, .145, .16);
  }
  if (f == 162) {
    base = vec3f(.68, .675, .59);
  }
  let wall = f == 154 || f == 155 || f == 159 || f == 161 || f == 162;
  // Rolled plates have staggered seams and rivets. Concrete uses the same
  // grid for formwork with recessed tie holes. Integrate the thin lines as
  // they pass below the pixel footprint instead of letting them sparkle.
  var edge = 0.;
  if (wall) {
    let joint = uv / vec2f(2.73, 1.37);
    let grid = joint + vec2f(fract(floor(joint.y) * .5), 0.);
    let tile = floor(grid);
    let d = (.5 - abs(fract(grid) - .5)) * vec2f(2.73, 1.37);
    let inset = min(d.x, d.y);
    let blur = clamp(px, .005, .12);
    let line = 1. - smoothstep(.0, .015 + blur, inset);
    let peg = 1. - smoothstep(.018, .035 + blur, length(d - .097));
    let hard = 1. - smoothstep(.045, .19, px);
    base *= .87 + .21 * hash(dot(tile, vec2f(31.8, 47.19)));
    base *= 1. - hard * (.71 * line + select(-.53, .79, f == 155) * peg);
    edge = 1. - smoothstep(.01, .14, inset);
  }
  let drip = noise(uv * vec2f(20., 1.39) + .21 * stain);
  let tide = 1. - smoothstep(.01, .63, local.y + .17 * (rust - .5));
  let age = g.machineSkin.y;
  let bloom =
    smoothstep(
      .58,
      .77,
      .48 * drip + .17 * rust + .18 * stain + .17 * grain + age * (.69 + .29 * edge + .18 * tide) - .36,
    );
  let chip = max(corrosion, bloom);
  let varnished = f == 142 || f == 143 || f == 149 || f == 152 || f == 153 || f == 158;
  let chipped = select(chip, .12 * corrosion, varnished);
  let oxide = select(vec3f(.228, .071, .021), vec3f(.157, .144, .108), f == 155);
  base = mix(base, oxide * (.39 + stain), chipped);
  base *= (.54 + .39 * stain + .24 * grain + .09 * drip) * (1. - .54 * tide);
  let film = oil * sat(.27 + wet + .2 * rust);
  let normal = normalize(n + bump * (.071 + .23 * chipped));
  return
    FoundrySurface(
      base,
      normal,
      min(.97, rough + .26 * chipped - .09 * film),
      metal * (1. - .62 * chipped),
      glow,
    );
}
