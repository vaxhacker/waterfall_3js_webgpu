struct Breakfast {
  @builtin(position) pos: vec4f,
  @location(0) p: vec3f,
  @location(1) n: vec3f,
  @location(2) @interpolate(flat) kind: vec3f,
  @location(3) local: vec3f,
}

fn turnDish(angle: f32) -> mat2x2f {
  let v = vec2f(cos(angle), sin(angle));
  return mat2x2f(v, vec2f(-v.y, v.x));
}

@vertex
fn breakfastVS(
  @location(0) point: vec3f,
  @location(1) norm: vec3f,
  @location(2) part: vec2f,
  @builtin(instance_index) i: u32,
) -> Breakfast {
  let loose = part.y == 3.;
  let k = (f32(i) + g.enamel.z) * 1.761 + select(.12, 123., loose);
  let speed = g.eye.w * g.flight.y;
  let z = 4.28 + (hash(k + 6.) - .5) * 5. * g.bread.y;
  let start =
    mix(hash(k + 9.), fract(.381966 * f32(i) + .021 * g.enamel.z + select(0., .26, loose)), g.saver.w);
  let u = fract(start + speed * mix(.063 + .057 * hash(k), .093 + .016 * hash(k), g.saver.w));
  let x = 17. * (.5 - u);
  let a = g.eye.w * 2. * PI * g.flight.z + 6.28 * hash(k + 1.);
  let y = 3.2 + 5.2 * (hash(k + 11.) - .5) + (.5 - u) * 4.9 * g.bread.x + .105 * sin(a);
  // Stagger left/right pairs on four arcs. With full tunnel flight the
  // first and last frames of a lap shrink inside their own lane.
  let lane = select(-1., 1., i % 2u == 1u);
  let tier = f32(i / 2u % 4u);
  let angle = -.51 + tier * .506 + .12 * sin(u * PI * 2. + k) + select(0., .18, loose);
  let radius = 3.42 + .94 * u + .28 * hash(k + 8.);
  let arc =
    vec3f(
      -.72 + lane * (.84 + radius * cos(angle) * .93),
      3.5 + radius * sin(angle) + .41 * u * g.bread.x + .136 * sin(a),
      -.26 + u * (5.24 + 4.68 * g.bread.y),
    );
  let center = mix(vec3f(x, max(.65, y), z), arc, g.saver.w);
  var p = point;
  var n = norm;
  if (abs(part.y) == 1.) {
    let flap = turnDish(part.y * (.096 + .48 * sin(a - .6 * abs(point.x))));
    let hinge = vec2f(.397 * part.y, .1);
    let b = hinge + flap * ((p.xy - hinge) * vec2f(g.flight.w, 1.));
    p = vec3f(b, p.z);
    n = vec3f(flap * n.xy, n.z);
  }
  if (part.y == 2.) {
    let t = fract(speed * .46 + hash(k + 23.));
    p.y += g.bread.z * .565 * max(0., 1. - pow(abs(t - .34) / .34, 2.));
  }
  let roll =
    turnDish(select(.113 * sin(a) + .19 * g.bread.x + g.saver.w * lane * .18, k + speed * .81, loose));
  let heading = mix(-.47 + .27 * sin(k + speed), -.41 * lane + .17 * cos(k + u * 6.28), g.saver.w);
  let yaw = turnDish(select(heading, k + .59 * speed, loose));
  let pitch = turnDish(.27 + .09 * sin(a));
  p = vec3f(roll * p.xy, p.z);
  n = vec3f(roll * n.xy, n.z);
  p = vec3f(p.x, pitch * p.yz);
  n = vec3f(n.x, pitch * n.yz);
  p = vec3f(yaw * p.xz, p.y).xzy;
  n = vec3f(yaw * n.xz, n.y).xzy;
  let edge = min(u, 1. - u);
  let scale = g.flight.x * (.78 + .34 * hash(k + 3.)) * smoothstep(0., .113, edge);
  let world = warp(center + scale * p);
  return Breakfast(clip(world), world, n, vec3f(part.x, hash(k + 5.), select(61., 62., loose)), point);
}

@fragment
fn breakfastFS(v: Breakfast) -> ZonePixel {
  if (g.detail.z > 0. && v.p.y < poolStage()) {
    discard;
  }
  let n = normalize(v.n);
  let eye = normalize(scenePoint(g.eye.xyz) - v.p);
  let h = g.enamel.x + (v.kind.y - .5) * 1.2;
  let coat = .027 + .74 * terminalInk(h);
  var c = coat;
  let kind = v.kind.x;
  if (kind == 1.) {
    c = vec3f(.96, .48, .108);
  }
  if (kind == 2.) {
    c = vec3f(.015, .009, .028);
  }
  if (kind == 3.) {
    c = vec3f(3.47, .43, .034);
  }
  if (kind == 4. || kind == 5.) {
    c = mix(vec3f(1., .94, .75), coat, select(.03, .27, kind == 4.) + .34 * max(0., abs(v.local.x) - .8));
  }
  if (kind >= 6.) {
    let crust = vec3f(.35, .083, .012);
    let pore = noise(v.local.xy * 91. + v.kind.y);
    c = mix(vec3f(1., .79, .37), crust, g.bread.w * (.55 + .41 * pore)) * (.72 + .48 * pore);
    if (kind == 6.) {
      c = crust * (1.34 - g.bread.w);
    }
    if (kind == 8.) {
      c = vec3f(1.9, 1.36, .18);
    }
  }
  let gloss = select(select(.087, g.enamel.y, kind < 2.), .02, kind >= 6.);
  let edge = pow(1. - sat(dot(n, eye)), 3.);
  let shine = pow(sat(dot(n, normalize(eye + vec3f(.45, .81, .32)))), 66.);
  let r = reflect(-eye, n);
  let env = environment(r, .37 - .29 * gloss);
  let studio = .33 + .71 * sat(dot(n, normalize(vec3f(-.36, .84, .56))));
  let bar = .9 * exp(-21. * abs(r.y - .13 * r.x - .53)) + .46 * exp(-18. * abs(r.y - .19 * r.x + .49));
  let light =
    c * studio + (.094 + env + bar) * gloss * (.31 + .61 * edge) + shine * (gloss * 6. + .07) + .16 * edge;
  return
    gradeSample(vec4f(light + fireLight(v.p, n, eye, c, .28), v.kind.z), Z_PROPS, v.p.y, 0., 0., v.pos.xy);
}
