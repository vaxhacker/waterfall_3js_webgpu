// The parts and packed corners come from bamboo.ts: 1 culm, 2 twig, 3 leaf.
fn bambooAngle(code: u32) -> f32 {
  return f32((code >> 2u) & 7u) * PI / 4.;
}

fn bambooPoint(v: Geometry, speed: ptr<function, f32>) -> vec3f {
  return warp(bambooStand(v, speed));
}

// Where it stands before an effect bends the scene around it.
fn bambooStand(v: Geometry, speed: ptr<function, f32>) -> vec3f {
  let plant = fract(v.kind.x);
  let sprout = plantProgress(v.n, plant * 731.);
  if (plant >= g.forest.x || sprout <= 0.) {
    return vec3f(0., -80., 0.);
  }
  let code = u32(v.kind.y);
  var p = v.n + (v.p - v.n) * sprout;
  if ((code & 3u) == 1u) {
    let turn = bambooAngle(code);
    p += vec3f(cos(turn), 0., sin(turn)) * bambooShoot(v, sprout);
  }
  // The culm is held at the foot and swings furthest at the tip. Its
  // branches ride along. Only the leaves flutter on their own.
  let h = p.y - v.n.y;
  let sway = windSample(vec3f(v.n.x, p.y, v.n.z), .05 * h * h, plant * 5.);
  // Bend at a constant length, or a gale would stretch it.
  let keep = inverseSqrt(1. + dot(sway.xz, sway.xz) / max(h * h, .0001));
  p += vec3f(sway.x * keep, sway.y - h * (1. - keep), sway.z * keep);
  *speed = sway.w * keep;
  let corner = (code >> 13u) & 3u;
  if ((code & 3u) == 3u && corner != 0u) {
    let t = select(select(.34, .67, (code >> 23u) != 0u), 1., corner == 3u);
    let flap = windSample(p, t * t * .83 * sprout, f32((code >> 19u) & 15u));
    p += flap.xyz;
    *speed += flap.w;
  }
  return p;
}

// A shoot leaves the ground at its full thickness.
fn bambooShoot(v: Geometry, sprout: f32) -> f32 {
  return .045 * sprout * (1. - sprout) * (1. - sat((v.p.y - v.n.y) * .14));
}

// The size of an output pixel at a point, in scene units.
fn bambooPixel(at: vec3f) -> f32 {
  return 2. * g.sampling.x / g.screen.y * clip(at).w / length(vec3f(g.vp[0].y, g.vp[1].y, g.vp[2].y));
}

fn bambooCulm(v: Geometry, p: vec3f, out: vec3f, tri: vec3f, speed: f32) -> Varyings {
  let code = u32(v.kind.y);
  let foot = 1. - .6 * g.living.y * (1. - smoothstep(0., .36, v.p.y - v.n.y));
  let joint = f32((code >> 8u) & 63u) + .05 * (f32((code >> 6u) & 3u) - 1.);
  let local = vec3f(joint, f32((code >> 2u) & 15u) / 8., -1. - f32((code >> 14u) & 15u) / 15.);
  return Varyings(clip(p), p, out, vec2f(11., foot), local, tri, speed);
}

// The radius of a culm at this ring, for its soft outline. 0 without one.
fn bambooRadius(v: Geometry, size: f32) -> f32 {
  let r = f32(u32(v.kind.y) >> 18u) * .14 / 63.;
  return select(0., r * size + bambooShoot(v, size), r > 0. && bambooSoft());
}

fn bambooVertex(v: Geometry, at: vec3f, tri: vec3f, speed: f32) -> Varyings {
  let code = u32(v.kind.y);
  let part = code & 3u;
  let turn = select(f32((code >> 2u) & 63u) * PI / 32., bambooAngle(code), part == 1u);
  let out = vec3f(cos(turn), 0., sin(turn));
  let size = plantProgress(v.n, fract(v.kind.x) * 731.);
  let pixel = bambooPixel(at);
  if (part == 1u) {
    return bambooCulm(v, at - out * min(.75 * pixel, .5 * bambooRadius(v, size)), out, tri, speed);
  }
  let soft = bambooSoft();
  let pitch = (f32((code >> 8u) & 31u) / 31. - .5) * PI;
  let dir = out * cos(pitch) + vec3f(0., sin(pitch), 0.);
  let flat = vec3f(-out.z, 0., out.x);
  let corner = (code >> 13u) & 3u;
  let view = normalize(scenePoint(g.eye.xyz) - at);
  let slant = cross(view, dir);
  let across = slant * inverseSqrt(max(1e-10, dot(slant, slant)));
  let facing = dot(across, flat);
  var p = at;
  if (part == 2u) {
    let side = select(-1., 1., (code & 8192u) != 0u);
    let w = f32((code >> 14u) & 31u) * .0005 * size;
    let wide = max(w / pixel, .001);
    // Without soft edges, draw at least a pixel and darken it by the share
    // that the twig leaves open.
    let rim = select(max(wide, .5), wide + 1.2, soft);
    p += side * (across * rim * pixel - flat * w);
    let shade = .62 * select(mix(.2, 1., min(1., 2. * wide)), 1., soft);
    return
      Varyings(
        clip(p),
        p,
        normalize(vec3f(out.x, 1.5, out.z)),
        vec2f(bambooSpan(wide), shade),
        vec3f(.5, side * rim / wide, -.5),
        tri,
        speed,
      );
  }
  let seed = f32((code >> 19u) & 15u) / 15.;
  let distal = (code >> 23u) != 0u;
  let scale = select(1., .72, distal);
  let w = f32((code >> 15u) & 15u) * .002 * size;
  var local = vec3f(0., 0., .66 + .4 * seed);
  let arc = select(select(.34, .67, distal), f32(corner) / 3., corner == 0u || corner == 3u);
  let angle = pitch + .31 - .65 * arc;
  let normal = normalize(vec3f(0., cos(angle), 0.) - out * sin(angle) + (.26 + arc) * flat * (seed - .5));
  if (soft) {
    // The arch of a leaf shows when its blade is seen from the edge.
    let wide = max(w * sqrt(facing * facing + .07) / pixel, .001);
    let long = w / .076;
    let reach = pixel / max(length(slant), .2);
    if (corner == 0u) {
      p -= 1.5 * reach * dir;
      local.x = -1.5 * reach / max(long, .001);
    } else if (corner == 3u) {
      p += 2. * reach * dir;
      local.x = 1. + 2. * reach / max(long, .001);
    } else {
      // Room for the round belly of the leaf and the soft pixel around it.
      let side = select(-1., 1., corner == 2u);
      let rim = select(1.5, .87, distal) * wide + 1.2;
      p += side * (across * select(-1., 1., facing > 0.) * rim * pixel - flat * w * scale);
      local = vec3f(arc, side * rim / wide, local.z);
    }
    return Varyings(clip(p), p, normal, vec2f(bambooSpan(wide), local.z), local, tri, speed);
  }
  // Never thinner than a pixel, or a leaf seen from its edge breaks up. Dim
  // the rim of one that is a few pixels wide, or it flickers in motion.
  let cover = min(1., w * abs(facing) / (select(3., .5, corner == 0u) * pixel));
  if (corner == 3u) {
    local.x = 1.;
  } else if (corner != 0u) {
    local.x = arc;
    let side = select(-1., 1., corner == 2u);
    local.y = side * scale;
    p += across * side * select(-1., 1., facing > 0.) * max(0., .5 * pixel - w * scale * abs(facing));
  }
  return Varyings(clip(p), p, normal, vec2f(11., local.z * mix(.5, 1., cover)), local, tri, speed);
}

// The camera sees twigs and leaves with soft edges. The bank draws only the
// pixels they fill. The two passes in bamboo-edges.wgsl blend in the rest.
// Reflections and small views keep hard edges.
fn bambooSoft() -> bool {
  return g.detail.z == 0. && (g.sampling.z < 0. || g.sampling.z > 1.);
}

// Half the width in pixels travels with the kind.
fn bambooSpan(wide: f32) -> f32 {
  return 11.01 + min(wide, 31.) / 64.;
}

// The share of a soft pixel that lies left of an edge x pixels away.
fn bambooShare(x: f32) -> f32 {
  let u = clamp(x, -1., 1.);
  return .5 + u - .5 * u * abs(u);
}

// Pixels from the middle of a twig or leaf, and half its width there.
fn bambooSection(v: Varyings) -> vec2f {
  let wide = (v.kind.x - 11.01) * 64.;
  if (v.local.z < 0.) {
    return vec2f(abs(v.local.y), 1.) * wide;
  }
  let taper = sat(min(v.local.x / .34, (1. - v.local.x) / .66));
  return vec2f(abs(v.local.y), taper * (1.5 - .5 * taper * taper)) * wide;
}

// The share of the pixel that lies on it.
fn bambooCover(at: vec2f) -> f32 {
  return bambooShare(at.y - at.x) - bambooShare(-at.y - at.x);
}

// The drawn looks ink a line around whatever stands out in depth. A far leaf or
// twig, given its half width in pixels, is narrower than that line. It gets none.
fn bambooInk() -> f32 {
  if (g.style.x == 8.) {
    return 2.5 * g.outline.x * max(1., g.screen.y / 840.);
  }
  return select(0., 1., g.style.x >= 12.);
}

// The bank draws this pixel, with depth.
fn bambooWhole(v: Varyings, at: vec2f) -> bool {
  return bambooCover(at) >= .99 && (v.kind.x - 11.01) * 64. > bambooInk();
}

fn bambooGap(v: Varyings) -> bool {
  return bambooSoft() && !bambooWhole(v, bambooSection(v));
}

// x counts internodes, y turns once around the cane. Sample a full
// period of the grain texture around the circumference so the fibers
// meet at the seam. Filter each scale before it starts to shimmer.
fn bambooWood(
  local: vec3f,
  px: vec2f,
  n: ptr<function, vec3f>,
  wet: f32,
  rough: ptr<function, f32>,
) -> vec3f {
  if (local.z > -.75) {
    *rough = .81 - .18 * wet;
    return vec3f(.145, .182, .047) * (1. - .27 * wet);
  }
  let age = -1. - local.z;
  let axis = (*n).xz;
  let turn = local.y * 512. + age * 173.;
  let t = local.x;
  let mottle = noise(axis * 6. + vec2f(53. * age, t * 2.3));
  let clear = 1. - smoothstep(.015, .10, max(px.x, px.y));
  let grain = clear * (noise(axis * 18. + vec2f(t * 3.7, 87. * age)) - .5);
  let fine = 1. - smoothstep(.35, 1.4, max(px.y * 512., px.x * 23.));
  let fiber = fine * (noise(vec2f(turn + .64 * mottle, t * 23.)) - .5);
  let pores = (1. - smoothstep(.4, 1.6, max(px.y * 512., px.x * 256.))) * (noise(vec2f(turn, t * 256.)) - .5);
  let dye = sat(age * age + .23 * (mottle - .5) + .16 * grain);
  var wood = mix(vec3f(.055, .166, .052), vec3f(.24, .284, .071), dye);
  wood *= .88 + .24 * mottle + .31 * grain + .38 * fiber + .29 * pores;

  // A dark sheath scar below the lip and a broken line of wax above.
  // The small displacement is in cane coordinates, including in the mirror.
  let d = fract(t + .5 + .014 * grain + .006 * pores) - .5;
  let blur = px.x * .64;
  let close = 1. - smoothstep(.046, .27, px.x);
  let scar = close * (1. - smoothstep(.009, .026 + blur, abs(d + .008)));
  let stripe = close * (1. - smoothstep(.002, .012 + blur, abs(d - .023)));
  let wax = stripe * sat(.61 + .48 * grain + .74 * pores + .27 * mottle);
  let bloom = clear * (1. - smoothstep(.026, .125, abs(d - .028)));
  wood = mix(wood, vec3f(.49, .57, .34), (.69 * wax + .12 * bloom) * (1. - .57 * wet));
  wood *= 1. - .65 * scar;
  let seam = 1. - smoothstep(.002, .014, px.x);
  wood += seam * (1. - smoothstep(.0005, .003 + blur, abs(d))) * vec3f(.14, .152, .045);
  let edge = close * (1. - smoothstep(.009, .052 + blur, abs(d)));
  let slope = edge * clamp(d * 90., -1., 1.) * .46 + .23 * stripe - .19 * scar;
  let ridge = vec3f(-axis.y, 0., axis.x) * (.095 * grain + .11 * fiber + .12 * pores);
  *n = normalize(*n + vec3f(0., slope, 0.) + ridge * g.geometry.y);
  *rough = .48 + .14 * wax + .08 * grain - .21 * wet;
  return wood * (1. - wet * (.29 + .12 * grain));
}

// Small drops gather on the blade, away from its edge. Perturb the
// normal in blade space so the glint moves with the sun and camera.
fn bambooDew(uv: vec3f, px: vec2f, across: vec3f, wet: f32, n: ptr<function, vec3f>) -> f32 {
  let grid = vec2f(21., 3.2);
  let clear = 1. - smoothstep(.08, .38, max(px.x * grid.x, px.y * grid.y));
  if (clear <= 0. || wet <= .12) {
    return 0.;
  }
  let p = uv.xy * grid + uv.z * 61.;
  let id = floor(p);
  let drop = noise(id + .5);
  let radius = .12 + .19 * noise(id + 33.5);
  let q = (fract(p) - .5 + .17 * vec2f(drop - .5, noise(id + 71.5) - .5)) / radius;
  let r = dot(q, q);
  let mask = smoothstep(1., 1.09, drop + .39 * wet) * (1. - smoothstep(.62, 1., r));
  let bead =
    mask
      * clear
      * (1. - smoothstep(.42, .79, abs(uv.y)))
      * smoothstep(.08, .31, uv.x)
      * (1. - smoothstep(.66, .86, uv.x));
  let w = across * inverseSqrt(max(1e-20, dot(across, across)));
  *n = normalize(*n + bead * (q.y * w + q.x * cross(w, *n)));
  return bead;
}
