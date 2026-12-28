// Transforms are evaluated once per vertex in both the primary and mirror views.
struct ArchiveVertex {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) @interpolate(flat) kind: vec3f,
  @location(3) tri: vec3f,
  @location(4) local: vec3f,
}

@vertex
fn archiveVS(
  @location(0) point: vec3f,
  @location(1) normal: vec3f,
  @location(2) fields: vec2f,
  @builtin(vertex_index) id: u32,
  @builtin(instance_index) index: u32,
) -> ArchiveVertex {
  let group = fields.y;
  let channel = floor(group / 10.);
  var p = point;
  var n = normal;
  var heading = g.webMotion.w;
  var origin = vec3f(g.webShrine.x, 0., g.webShrine.y);
  var scale = g.webShrine.z;
  var tag = 96.;
  if (channel == 0.) {
    if (group > 0.) {
      origin = webOrb();
      scale *= g.webShrine.w;
      heading += select(webSpin(), -.63 * webSpin(), group == 2.);
    }
  } else if (channel == 1.) {
    tag = 97.;
    origin = vec3f(g.webMill.x, 0., g.webMill.y);
    scale = g.webMill.z;
    if (group == 11.) {
      if (fields.x == 12. || fields.x == 13.) {
        let sailUV = sailFrame(point.xy);
        let fraction = (sailUV.y - .72) / 2.2;
        let width = .5 + .057 * fraction;
        let u = sat((sailUV.x / width - .04) / .94);
        let direction = select(vec2f(sign(p.y), 0.), vec2f(0., -sign(p.x)), abs(p.x) > abs(p.y));
        let pressure =
          .61 + .17 * sin(fraction * 4.9 - 1.5 * g.eye.w) + .22 * dot(webRotor() * direction, vec2f(.6, .8));
        let cover = g.sail.y;
        let xx = width * (.04 + .94 * cover * u);
        p =
          vec3f(
            p.xy + direction * (xx - sailUV.x),
            xx * (.26 - .24 * fraction) + .028 + sin(PI * u) * cover * .151 * pressure * g.sail.z,
          );
        if (cover < .001) {
          scale = 0.;
        }
      }
      let spin = webRotor();
      let tilt = webShaft();
      p = vec3f(spin * p.xy, p.z);
      n = vec3f(spin * n.xy, n.z);
      p = vec3f(p.x, tilt * p.yz) + MILL_HUB;
      n = vec3f(n.x, tilt * n.yz);
    } else if (group == 12.) {
      let path = webTurn(PI * .25) * p.xz;
      let along = webTurn(-PI * .25) * vec2f(path.x, dockReach(path.y));
      p = vec3f(along.x, p.y, along.y);
    }
  } else if (channel == 2.) {
    tag = 98.;
    let craft = webShip(f32(index));
    origin = craft.origin;
    heading = craft.angle;
    let bank = webTurn(.24 * sin(3. * heading + .46) + .13);
    if (g.webForm.z > 0.) {
      let roll = webTurn(.41 + .15 * cos(2. * heading));
      p = vec3f(p.x, roll * p.yz);
      n = vec3f(n.x, roll * n.yz);
    }
    p = vec3f(bank * p.xy, p.z);
    n = vec3f(bank * n.xy, n.z);
    scale = craft.size;
  } else if (group < 49.) {
    tag = 99.;
    let step = f32(index / 2u);
    origin = vec3f(select(-1., 1., index % 2u > 0u) * g.webCity.y - .52, 0., g.webCity.w + step * g.webInk.w);
    heading = .14 * step + g.webMotion.w;
    scale = g.webCity.z;
    let floors = round(g.webCity.x);
    if (group == 41.) {
      p.y += .19 + .683 * floors;
    } else if (group > floors + 30.) {
      scale = 0.;
    }
  } else {
    tag = 100.;
    heading += webSpin();
    origin = webStudy();
    scale = g.webStudy.y;
  }
  let yaw = webTurn(heading);
  let center = vec3f(yaw * p.xz, p.y).xzy;
  let surface = vec3f(yaw * n.xz, n.y).xzy;
  let world = warp(origin + center * scale);
  let corner = array<vec3f, 3>(vec3f(1., 0., 0.), vec3f(0., 1., 0.), vec3f(0., 0., 1.))[id % 3u];
  return ArchiveVertex(clip(world), world, surface, vec3f(fields.x, tag, group), corner, point);
}

// A cylindrical bond follows the local masonry. Wrapping the angular
// coordinate an integer number of times keeps both sides of the seam
// aligned. Fade mortar below one pixel without smoothing the silhouette.
fn towerFinish(base: vec3f, p: vec3f, px: f32) -> vec3f {
  let angle = atan2(p.z, p.x);
  let courses = vec2f(23. * angle / (2. * PI), p.y * 11.);
  let row = floor(courses.y);
  let bond = vec2f(courses.x + .5 * row, courses.y);
  let cell = fract(bond);
  let sep = abs(cell - .5);
  let footprint = clamp(4.9 * px, .015, .5);
  let mortar = smoothstep(.441 - footprint, .485 + footprint, max(sep.x, sep.y));
  let joint = smoothstep(.32, .49, sep.y) * (.5 - cell.y);
  let variation = hash(floor(bond.x) + row * 113.);
  let distress = noise(vec2f(p.x - p.z, p.y * .76) * 6.1);
  let clay = mix(vec3f(.144, .033, .012), vec3f(.392, .112, .052), variation);
  let brick = mix(clay, vec3f(.44, .30, .23), .68 * mortar);
  let finish = mix(brick * (1. + joint * .4), vec3f(.258, .085, .041), smoothstep(.24, .52, footprint));
  let loss = g.mill.x * (.39 + .64 * distress + .54 * (1. - smoothstep(.52, 2.4, p.y)));
  let paint = smoothstep(.07, .78, loss);
  let wash = base * mix(vec3f(.86, .94, .99), vec3f(.56, .52, .53), distress * g.mill.y);
  return mix(wash, finish, paint);
}

fn millSurface(ink: f32, group: f32, p: vec3f, original: vec3f, px: f32) -> vec3f {
  let t = g.mill.y;
  var color = original;
  if (ink == 10. && length(p.xz) < 1.01 && p.y < 3.12) {
    color = towerFinish(color, p, px);
  } else if (group == 13. && ink == 11.) {
    let copper = vec3f(.029, .1, .106);
    let streak = noise(11. * vec2f(p.x - .58 * p.z, p.y * .33));
    let seams = abs(fract(p.y * 19.) - .5);
    let seam = (1. - smoothstep(.019, .098, px)) * smoothstep(.33, .5, seams);
    color = mix(vec3f(.21, .052, .021), copper, sat(g.mill.z + .4 * streak - .2)) * (1. - .41 * seam);
  } else if (ink == 12. || ink == 13.) {
    let blade = sailFrame(p.xy);
    let pitch = blade.y / .22;
    let x = blade.x / (.5 + .057 * (blade.y - .72) / 2.2);
    let hems = max(abs(fract(pitch - .72 / .22) - .5), abs(fract((x - .04) * 3. / .94) - .5));
    let fade = 1. - smoothstep(.026, .13, px);
    let light = .88 + .12 * cos(6.283 * pitch - 1.66);
    let stamped = checkerTint(g.sail.w);
    color = select(vec3f(.78, .663, .495), stamped * .48, ink == 13.);
    color *= light * (1. - .33 * smoothstep(.376, .5, hems) * fade);
    color *= 1. - .34 * t * noise(blade * 13.);
  } else if (group == 11. && ink == 11.) {
    color = checkerTint(g.sail.w) * .41;
  } else if (ink == 9. || ink == 16. || ink == 18.) {
    let grain = noise(vec2f((p.x + p.z) * 41., p.y * 4.) + 4. * noise(p.xy * 3.1));
    color *= .92 + t * (grain - .5) * .76 * (1. - smoothstep(.027, .08, px));
  } else if (group == 14. || ink == 1. || ink == 15. || ink == 2.) {
    let grain = fbm(vec2f(p.x + p.z, p.y) * 20.);
    let damp = 1. - smoothstep(.01, .26, p.y + .082 * grain);
    color = mix(color, vec3f(.105, .14, .064), .47 * damp * t);
    color *= .63 + .54 * grain;
  }
  return color;
}

// Finishes follow the local mesh on both sides of the waterline. Keep
// lamps, cloth and the animated orb independent of the chosen stone.
fn archiveCoat(f: f32, ink: f32, p: vec3f, px: f32, base: vec3f) -> vec3f {
  let q = vec2f(p.x + .73 * p.z, p.y - .27 * p.z) / g.webSurface.z;
  let grain = fbm(q * vec2f(9., 5.));
  let bend = q.y + .65 * q.x + .46 * grain;
  let vein = abs(sin(11. * bend + 1.2 * noise(q * 9.) + .57 * noise(q * 29.)));
  let detail = 1. - smoothstep(.016, .085, px / g.webSurface.z);
  let seam = detail * (1. - smoothstep(.04, .32, vein));
  let gold = vec3f(.98, .485, .091) * (.84 + .3 * noise(q * 85.));
  let dark = ink == 2. || ink == 14. || ink == 15. || ink == 18.;
  var coat = base;
  if (f == 1.) {
    let stone = mix(vec3f(.35, .54, .55), vec3f(.9, .86, .68), smoothstep(.24, .68, grain));
    coat = mix(stone, vec3f(.048, .086, .13), seam * .68);
    if (dark) {
      coat = mix(vec3f(.008, .035, .13) * (.52 + grain), vec3f(.052, .62, .54), .68 * seam);
    }
  } else if (f == 2.) {
    let band = sin(34. * grain + 7. * q.y + 2. * sin(8. * q.x));
    coat = mix(vec3f(.002, .046, .038), vec3f(.06, .57, .31), .41 + .34 * band * detail);
    coat = mix(coat, vec3f(.51, .89, .63), .72 * seam);
  } else if (f == 3.) {
    let grid = vec2f(q.x, 1.32 * q.y) * 6.;
    let corners = abs(fract(grid) - .5);
    let joint = smoothstep(.40, .5, max(corners.x, corners.y));
    let jewel = 1. - smoothstep(.12, .21, corners.x + corners.y);
    coat = mix(vec3f(.012, .02, .17), vec3f(.008, .32, .51), .18 + .72 * noise(floor(grid) * 4.));
    coat = mix(coat, gold, detail * max(.86 * joint, jewel));
  } else if (f == 4.) {
    coat = mix(vec3f(.012, .007, .023), vec3f(.27, .084, .36), seam);
  } else if (f == 5.) {
    let oxide = smoothstep(.52, .68, grain + .065 * noise(q * 25.));
    coat = mix(vec3f(.83, .27, .096) * (.54 + grain), vec3f(.044, .31, .24), oxide);
  } else if (f == 6.) {
    coat = vec3f(.21, .25, .29);
  }
  if (ink == 3.) {
    coat = mix(coat, gold, g.webSurface.w);
  }
  return mix(base, coat, g.webSurface.y);
}

@fragment
fn archiveFS(v: ArchiveVertex) -> ZonePixel {
  let view = normalize(scenePoint(g.eye.xyz) - v.p);
  let head = normalize(v.n);
  let plane = cross(dpdx(v.p), dpdy(v.p));
  let flat = plane * inverseSqrt(max(1e-14, dot(plane, plane)));
  var n =
    normalize(
      mix(head, select(-flat, flat, dot(head, flat) > 0.), select(.23, g.workstation.x, modelView())) + vec3f(
        0.,
        1e-7,
        0.,
      ),
    );
  let hue = checkerTint(g.webInk.x);
  let ink = v.kind.x;
  let canvas = ink == 12. || ink == 13.;
  if (canvas) {
    // Cloth has a moving camber. Use the deformed surface for both
    // directions of incident light, including the reflected pass.
    n = select(-flat, flat, dot(flat, view) > 0.);
  }
  let width = max(length(dpdx(v.local)), length(dpdy(v.local))) * g.sampling.x;
  var pigment =
    array<vec3f, 19>(
      vec3f(0.),
      vec3f(.38, .42, .56),
      vec3f(.036, .032, .059),
      vec3f(.78, .395, .078),
      vec3f(.016, .092, .75),
      hue * .09,
      hue * .045,
      vec3f(.91, .012, .021),
      vec3f(.34, .41, .51),
      vec3f(.087, .031, .014),
      vec3f(.84, .69, .50),
      vec3f(.56, .068, .028),
      vec3f(1., .90, .69),
      vec3f(.68, .093, .028),
      vec3f(.017, .036, .152),
      vec3f(.09, .11, .154),
      vec3f(.42, .276, .151),
      vec3f(.034, .21, .19),
      vec3f(.326, .159, .057),
    )[u32(ink)];
  if (v.kind.y == 97.) {
    pigment = millSurface(ink, v.kind.z, v.local, pigment, width);
  }
  let finish = select(g.webSurface.x, g.webFinish.x, v.kind.y == 96.);
  let coat =
    select(
      select(select(finish, g.webFinish.y, v.kind.y == 97.), g.webFinish.z, v.kind.y == 99.),
      g.webFinish.w,
      v.kind.y == 98.,
    );
  let applied = coat > 0. && ink != 5. && ink != 6. && !canvas && g.webSurface.y > 0.;
  if (applied) {
    pigment = archiveCoat(coat, ink, v.local, width, pigment);
  }
  let polished = ink == 3. || ink == 4. || ink == 7. || ink == 8. || ink == 14.;
  let shine =
    mix(
      select(.21, 1., polished),
      select(.66, 1., coat >= 4. || ink == 3.),
      select(0., g.webSurface.y, applied),
    );
  let gloss = g.webInk.z * shine;
  let rough = .53 - .41 * gloss;
  let light = shadow(v.p + n * .02) * lightColor();
  var lit = pigment * (skyTint() * .43 + light * sat(dot(n, g.sun.xyz)) * .51);
  lit +=
    gloss * (light * ggx(n, view, rough, .16) + environment(reflect(-view, n), rough) * schlick(
      .11,
      sat(dot(n, view)),
    ));
  lit += rig(v.p, n, view, pigment, rough) + fireLight(v.p, n, view, pigment, rough);
  let bary = v.tri / max(fwidth(v.tri) * g.sampling.x, vec3f(1e-5));
  let d = sat(dot(view, n));
  if (modelView()) {
    lit =
      mix(
        lit,
        pigment * (.13 + g.workstation.y * d * .81 + .72 * sat(dot(n, g.sun.xyz))) + shine
          * 1.8
          * g.webInk.z
          * g.workstation.z
          * pow(sat(2. * d * d - 1.), g.workstation.w),
        g.wire.w,
      );
    let line = min(bary.x, min(bary.y, bary.z));
    lit =
      mix(
        lit,
        .72 + .71 * cos(g.wire.z + vec3f(0., -2.0944, 2.0944)),
        g.wire.x * (1. - smoothstep(0., g.wire.y, line)),
      );
  }
  if (applied && coat >= 4.) {
    let sky = environment(reflect(-view, n), rough);
    let weight = select(.24 + .55 * pow(1. - d, 3.), .86, coat == 6.);
    lit =
      mix(lit, sky * select(pigment * 1.7, vec3f(.92, .98, 1.), coat != 5.), weight * gloss * g.webSurface.y);
  }
  if (v.kind.z == 0.) {
    let y = v.local.y;
    let edge = length(v.local.xz);
    // Recess the gallery under the roof, then let the orb fill it.
    let eave = .71 + .29 * smoothstep(3.47, 3.72, y);
    let pier = 1. - .35 * exp(-8. * abs(y - .49)) - .22 * exp(-9. * abs(y - 2.44));
    lit *= eave * pier;
    if (ink == 3.) {
      lit += vec3f(.17, .078, .009) * smoothstep(1.41, 1.84, edge);
    }
  }
  if (v.kind.y == 97. && v.kind.z != 11.) {
    let y = v.local.y;
    lit *= .59 + .41 * smoothstep(-.06, .33, y);
    lit *= 1. - .43 * exp(-8. * abs(y - 1.03)) - .37 * exp(-7. * abs(y - 3.07));
    if (g.detail.w > 0.) {
      let q = (v.p - vec3f(g.webMill.x, 0., g.webMill.y)) / max(.001, g.webMill.z);
      lit *= 1. - .41 * webSailShadow(q) * sat(g.sun.y * 2.);
    }
    let wet = g.mill.y * (1. - smoothstep(-.02, .18, y));
    lit += wet * environment(reflect(-view, n), .33) * schlick(.057, d) * .58;
    if (ink == 6.) {
      lit *= .08;
    }
  }
  if (canvas) {
    let back = sat(dot(-n, g.sun.xyz)) * .38;
    lit = lit * .79 + pigment * (.08 + back);
  }
  if (g.webShrine.z > 0. && g.webShrine.w > 0.) {
    let delta = (webOrb() - v.p) / g.webShrine.z;
    let lamp = g.webMotion.x * g.webShrine.w;
    let facing = dot(n, normalize(delta + vec3f(.0001)));
    let inside = v.kind.z == 0. && v.local.y < 3.57;
    let incidence = select(sat(facing), sat(.24 + facing), inside);
    let reflectance = select(.42, 1.27, ink == 1. || ink == 17.);
    lit += hue * lamp * incidence * reflectance / (.52 + dot(delta, delta));
  }
  if (ink == 5.) {
    let lens = pow(sat(dot(head, view)), 8.);
    let fire = pow(sat(dot(head, view)), 26.);
    let stripe = .5 + .5 * cos(13. * v.local.y + 3. * v.local.x - 4. * v.local.z);
    let corona = .14 + .24 * d * d + .39 * lens + .071 * stripe;
    lit += g.webMotion.x * (hue * corona + vec3f(.25 * fire + .07 * stripe * lens));
  }
  if (ink == 6.) {
    let height = v.kind.z - 31.;
    let bank = .45 + .29 * smoothstep(-1., 1., sin(3.4 * height + 1.1));
    lit += hue * g.webInk.y * select(1., bank, v.kind.y == 99.);
  }
  // A receding grid and a striped sun inside the luminous door.
  if (ink == 6. && v.kind.y == 100.) {
    let uv = v.local.xy / vec2f(.3225, .645) + vec2f(0., .55 / .645);
    let y = uv.y - .83;
    let grid = vec2f(uv.x * 1.5, 2.) / max(.025, abs(y));
    let lines = abs(fract(grid + vec2f(0., .23 * g.eye.w)) - .5);
    let floorLine = (1. - smoothstep(.0, .063, min(lines.x, lines.y))) * smoothstep(.08, .28, -y);
    let disc = length(vec2f(uv.x, 2. * y - .42));
    let stripe = smoothstep(-.47, -.25, sin(91. * y));
    let sun = (1. - smoothstep(.51, .55, disc)) * max(stripe, smoothstep(.19, .32, y));
    let rim = max(abs(uv.x), length(vec2f(uv.x, max(0., 2. * uv.y - 3.))));
    let rays = .14 + .86 * exp(-6. * abs(y));
    let band = vec3f(.48, .043, .32) * rays + vec3f(.05, .025, .18);
    lit =
      band + g.webInk.y * (hue * (.22 * rays
        + .69 * floorLine
        + .66 * smoothstep(.89, .98, rim)) + sun * vec3f(1.4, .61 + .65 * y, .24));
  }
  if (v.kind.y == 98.) {
    let distance = length(g.eye.xyz - v.p);
    let spill = .43 * sat(-n.y) * exp(-2.1 * length(v.local.xz));
    lit = (lit + hue * spill * g.webInk.y) * (1. - .46 * smoothstep(14., 23., distance));
  }
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  return
    gradeSample(
      vec4f(atmospheric(v.p, lit), v.kind.y),
      select(Z_STONE, Z_PROPS, v.kind.y == 98. || v.kind.y == 100.),
      v.p.y,
      gradeRain(v.p.y),
      0.,
      v.pos.xy,
    );
}
