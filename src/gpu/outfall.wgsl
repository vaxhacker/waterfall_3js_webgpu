// The picture of TOXIC: two pipes in a concrete wall that pour into one basin.
// The wall is painted once for each size of the picture, and only the liquid
// moves. `contaminated` is the function of the scene itself, put in front of
// this file by outfall-monitor.ts, so both show the same scum and glow.

const S = 2.9;
/** Seconds in which the liquid falls the first meter. */
const meter = .451754;
const throwing = 1.25;
const mouth = 0.31;

fn noise(p: vec2f) -> f32 {
  return textureSampleLevel(grain, linear, p / 256., 0.).r;
}

fn fbm(p: vec2f) -> f32 {
  return
    .51 * noise(p)
      + .26 * noise(p * 2.07)
      + .14 * noise(p * 4.19)
      + .065 * noise(p * 8.32)
      + .025 * noise(p * 16.4);
}

fn square(x: f32) -> f32 {
  return x * x;
}

fn bell(x: f32, width: f32) -> f32 {
  return exp(-square(x / width));
}

fn rayAt(uv: vec2f) -> vec3f {
  let at = (uv * 2. - 1.) * vec2f(1., -1.);
  return normalize(g.ahead.xyz + g.right.xyz * at.x * g.right.w + g.up.xyz * at.y * g.up.w);
}

fn shown(p: vec3f) -> vec2f {
  let away = p - g.eyeAt.xyz;
  let deep = dot(away, g.ahead.xyz);
  return .5 + vec2f(.5, -.5) * vec2f(dot(away, g.right.xyz) / g.right.w, dot(away, g.up.xyz) / g.up.w) / deep;
}

fn printed(c: vec3f) -> vec3f {
  return
    pow(clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), vec3f(0.), vec3f(1.)), vec3f(1. / 2.2));
}

// ---- What stands still: albedo in rgb and the light of the two lamps in a.

fn lamps(p: vec3f, n: vec3f) -> f32 {
  var sum = 0.;
  for (var i = 0; i < 2; i++) {
    let to = vec3f(select(-1., 1., i == 1) * g.pipe.x, 3.55, 1.15) - p;
    let far = length(to);
    let l = to / far;
    let cone = smoothstep(.36, .93, l.y);
    sum += cone * sat(dot(n, l)) * 3.1 / (far * far);
  }
  return sum;
}

fn concrete(p: vec2f, seed: f32) -> vec3f {
  let q = p + seed;
  let cloud = fbm(q * 1.9);
  let fine = fbm(q * 14. + 31.);
  let pits = smoothstep(.71, .8, noise(q * 47.));
  var c = mix(vec3f(.27, .275, .26), vec3f(.44, .44, .41), cloud) * (.72 + .55 * fine) * (1. - .45 * pits);
  // The boards of the form, and the bolt holes between them.
  let board = vec2f(1.45, .74);
  let cell = fract(p / board + vec2f(.5, .12));
  let edge = min(min(cell.x, 1. - cell.x) * board.x, min(cell.y, 1. - cell.y) * board.y);
  c *= mix(.52, 1., smoothstep(.004, .014, edge + .006 * (fine - .5)));
  let hole = length((vec2f(abs(cell.x - .5), cell.y - .5) - vec2f(.29, 0.)) * board);
  c *= mix(.3, 1., smoothstep(.017, .024, hole));
  // Water runs down it in narrow dark tongues.
  let run = fbm(vec2f(q.x * 7.5, q.y * .42));
  return c * mix(1., .5, smoothstep(.52, .74, run));
}

fn runsUnder(p: vec2f, side: f32) -> f32 {
  let x = p.x - side * g.pipe.x;
  let width = .2 + .1 * noise(vec2f(p.y * 5., side * 9. + 20.));
  return
    smoothstep(1.7, 1.2, p.y)
      * bell(x + .05 * (noise(vec2f(p.y * 3., 7.)) - .5), width)
      * (.5 + .8 * fbm(vec2f(p.x * 21., p.y * 1.4)));
}

fn wallAt(q: vec3f) -> vec4f {
  var c = concrete(q.xy, 11.);
  let sewage = sat(runsUnder(q.xy, -1.));
  let toxic = sat(runsUnder(q.xy, 1.));
  c = mix(c, vec3f(.075, .05, .024), .85 * sewage);
  c = mix(c, vec3f(.17, .2, .03), .7 * toxic);
  // The basin has stood higher: a slimy band with a hard upper edge.
  let tide = .27 + .05 * (fbm(vec2f(q.x * 2.7, 3.)) - .5);
  c = mix(c, vec3f(.05, .055, .03) * (.6 + fbm(q.xy * 11.)), .86 * smoothstep(tide + .015, tide - .03, q.y));
  var light = lamps(q, vec3f(0., 0., 1.));
  // Each pipe shades the wall under it.
  for (var i = 0; i < 2; i++) {
    let x = abs(q.x - select(-1., 1., i == 1) * g.pipe.x);
    let below = g.pipe.y - q.y;
    light *=
      1. - .8 * smoothstep(.5, .3, x + .1 * below) * smoothstep(0., .3, below) * smoothstep(1.5, .2, below);
  }
  return vec4f(c, light);
}

/** The pipe on this side: how far along the ray, its color and its light. Nothing when the ray passes it. */
struct Hit {
  far: f32,
  paint: vec4f,
}

fn pipeAt(eye: vec3f, d: vec3f) -> Hit {
  var hit = Hit(1e5, vec4f(0.));
  for (var i = 0; i < 2; i++) {
    let c = vec2f(select(-1., 1., i == 1) * g.pipe.x, g.pipe.y);
    let front = (g.pipe.w - eye.z) / d.z;
    let q = eye + d * front;
    let r = length(q.xy - c) / g.pipe.z;
    if (r < 1.) {
      var paint = vec4f(.012, .013, .012, .25);
      if (r > .8) {
        let rust = fbm(q.xy * 9. + f32(i) * 40.);
        let n = normalize(vec3f((q.xy - c) * 1.4 * (r - .86), .6));
        paint =
          vec4f(
            mix(vec3f(.2, .205, .2), vec3f(.2, .09, .035), smoothstep(.44, .62, rust)) * (.7 + .6 * rust),
            .16 + 2.2 * lamps(q, normalize(n + vec3f(0., .5, 0.))),
          );
        paint = vec4f(paint.rgb * smoothstep(.8, .83, r), paint.a);
      }
      return Hit(front, paint);
    }
    let o = eye.xy - c;
    let a = dot(d.xy, d.xy);
    let b = dot(o, d.xy);
    let h = b * b - a * (dot(o, o) - g.pipe.z * g.pipe.z);
    if (h > 0.) {
      let t = (-b - sqrt(h)) / a;
      let p = eye + d * t;
      if (p.z > 0. && p.z < g.pipe.w && t < hit.far) {
        let n = vec3f((p.xy - c) / g.pipe.z, 0.);
        let rust = fbm(vec2f(atan2(n.x, n.y) * 4., p.z * 9.) + f32(i) * 40.);
        hit =
          Hit(
            t,
            vec4f(
              mix(vec3f(.2, .205, .2), vec3f(.2, .09, .035), smoothstep(.44, .62, rust)) * (.7 + .6 * rust),
              lamps(p, n),
            ),
          );
      }
    }
    // The ring that holds it to the wall, with its bolts.
    let at = eye + d * ((.045 - eye.z) / d.z);
    let ring = length(at.xy - c) / g.pipe.z;
    if (ring < 1.36 && hit.far > 1e4) {
      let turn = atan2(at.y - c.y, at.x - c.x);
      let place = (fract(turn * 5. / PI) - .5) * PI / 5. * 1.2 * g.pipe.z;
      let bolt = length(vec2f(place, (ring - 1.19) * g.pipe.z));
      let rust = fbm(at.xy * 8. + 17.);
      var c3 =
        mix(vec3f(.17, .175, .17), vec3f(.19, .085, .035), smoothstep(.44, .6, rust)) * (.65 + .6 * rust);
      c3 *= mix(.45, 1., smoothstep(.0, .012, abs(bolt - .034))) * select(1., 1.35, bolt < .03);
      c3 *= mix(.4, 1., smoothstep(1.36, 1.32, ring));
      hit = Hit((.045 - eye.z) / d.z, vec4f(c3, lamps(at, normalize(vec3f(0., .25, 1.)))));
    }
  }
  return hit;
}

@fragment
fn plate(v: Point) -> @location(0) vec4f {
  let eye = g.eyeAt.xyz;
  let d = rayAt(v.uv);
  let hit = pipeAt(eye, d);
  if (hit.far < 1e4) {
    return hit.paint;
  }
  let side = (select(-S, S, d.x > 0.) - eye.x) / d.x;
  let back = -eye.z / d.z;
  if (side > 0. && side < back) {
    let q = eye + d * side;
    let n = vec3f(-sign(d.x), 0., 0.);
    var c = concrete(q.zy, 47.);
    let tide = .27 + .05 * (fbm(vec2f(q.z * 2.7, 9.)) - .5);
    c =
      mix(c, vec3f(.05, .055, .03) * (.6 + fbm(q.zy * 11.)), .86 * smoothstep(tide + .015, tide - .03, q.y));
    return vec4f(c, .75 * lamps(q, n));
  }
  return wallAt(eye + d * back);
}

// ---- What moves.

fn amount(side: f32) -> f32 {
  return select(g.pour.x, g.pour.y, side > 0.);
}

fn tintOf(id: f32) -> vec3f {
  return select(vec3f(.137, .129, .052), vec3f(.158, .94, .025), id == 14.);
}

/** The toxic light, with its pulse, for everything it shines on. */
fn shine() -> f32 {
  let pulse = 1. - g.fluorescence.z * (.5 - .5 * cos(g.eye.w * 2. * PI * g.fluorescence.w));
  return pulse * g.fluorescence.x * (.3 + .14 * g.fluorescence.y);
}

const glowColor = vec3f(.2, .92, .05);

/** How far out the stream has flown at a height. */
fn flown(y: f32) -> f32 {
  return g.pipe.w - .04 + throwing * meter * sqrt(max(0., g.pipe.y - .2 - y));
}

/** What the glowing stream and the glowing part of the basin throw on a spot of the wall. */
fn glowOn(q: vec3f) -> f32 {
  let y = clamp(q.y, 0., g.pipe.y - .1);
  let beside = q - vec3f(g.pipe.x, y, flown(y));
  let stream = .13 * sqrt(g.pour.y) / (.1 + dot(beside, beside));
  let basin = .42 * exp(-1.55 * q.y) * partToxic(vec2f(q.x, max(.4, q.z)), 0.);
  return stream + basin;
}

/** Share of the toxic liquid at a spot of the basin, from 0 to 1. */
fn partToxic(p: vec2f, swirl: f32) -> f32 {
  if (g.pour.x <= 0.) {
    return 1.;
  }
  if (g.pour.y <= 0.) {
    return 0.;
  }
  let edge = (g.pour.x - g.pour.y) * S * (1. - .35 * exp(-p.y));
  let wide = .1 + .24 * p.y;
  return smoothstep(-wide, wide, p.x - edge + swirl * (.35 + .75 * p.y));
}

struct Stream {
  color: vec3f,
  cover: f32,
}

/** The liquid that falls from one pipe. */
fn streamAt(eye: vec3f, d: vec3f, side: f32) -> Stream {
  var none = Stream(vec3f(0.), 0.);
  let share = amount(side);
  if (share <= 0.) {
    return none;
  }
  let cx = side * g.pipe.x;
  let top = g.pipe.y - .2;
  let half = mouth * (.45 + .55 * sqrt(share));
  // The path of the stream is a curved sheet across x, so the ray meets it in closed form.
  let k = throwing * meter;
  let z0 = g.pipe.w - .04;
  var far = -1.;
  var y = 0.;
  // (z − z0)² = k² (top − y), with a swelling toward the eye in the middle.
  let oz = eye.z - z0 - .1;
  let a = d.z * d.z;
  let b = 2. * oz * d.z + k * k * d.y;
  let c = oz * oz + k * k * (eye.y - top);
  let h = b * b - 4. * a * c;
  if (h < 0.) {
    return none;
  }
  far = (-b - sqrt(h)) / (2. * a);
  var p = eye + d * far;
  if (p.y > top || p.z < z0 - .05) {
    // Over the lip it lies flat in the pipe.
    far = (top - eye.y) / d.y;
    p = eye + d * far;
    if (p.z > z0 + .12 || p.z < .02) {
      return none;
    }
  }
  if (p.y < -.03) {
    return none;
  }
  y = min(p.y, top);
  let fall = meter * sqrt(max(0., top - y));
  let clock = fall - g.eye.w;
  let wave = noise(vec2f(clock * 5.3 + 40. * side, side * 3.)) - .5;
  let u = (p.x - cx - .05 * wave * fall) / (half * (1. - .12 * fall + .22 * fall * fall));
  if (abs(u) > 1.35) {
    return none;
  }
  let id = select(13., 14., side > 0.);
  let lane = vec2f(u * 3.1 + 9. * side, clock * 2.9);
  let strands = fbm(lane * vec2f(2.1, 1.) + 5.);
  let fine = fbm(lane * vec2f(6.3, 2.6) + strands * 1.9);
  let ragged = abs(u) + (.16 + .5 * fall) * (strands - .5) + .22 * fall * (fine - .5);
  let cover = smoothstep(1.02, .86, ragged) * smoothstep(1.3, .9, abs(u));
  // Its foot breaks up in the froth.
  let foot = smoothstep(-.02, .1, p.y + .16 * (fine - .5) + .05 * noise(vec2f(p.x * 31., g.eye.w * 9.)));
  if (cover * foot <= 0.) {
    return none;
  }
  let bulge = sqrt(max(0., 1. - u * u * .92));
  let slope = fall * 2. / (meter * meter * throwing);
  let lean = normalize(vec3f(0., 1., slope));
  let rough = vec2f(noise(lane * vec2f(9., 3.) + 3.) - .5, noise(lane * vec2f(5., 4.) + 57.) - .5);
  let n = normalize(lean * bulge + vec3f(u * .95 + rough.x * .9, rough.y * .7, .12));
  let light = .16 + 1.25 * lamps(p, n);
  let r = reflect(d, n);
  let to = normalize(vec3f(cx, 3.55, 1.15) - p);
  let gloss = pow(sat(dot(r, to)), 34.) + .12 * pow(sat(dot(r, to)), 5.);
  let froth = smoothstep(.55, .8, fine + .35 * fall - .12) * (.35 + .65 * strands);
  let base = tintOf(id) * .3;
  var color = contaminated(id, tintOf(id), base, strands, fine, froth);
  if (id == 13.) {
    color *= (.45 + 2.2 * light) * (.55 + .45 * bulge);
    color += vec3f(1., .93, .78) * gloss * .5;
  } else {
    // The thick middle glows deeper than its thin edges.
    color = color * (.62 + .5 * bulge) + vec3f(.9, 1., .72) * gloss * .4 + .1 * light * color;
  }
  return Stream(color, cover * foot);
}

fn wallLit(q: vec3f, paint: vec4f) -> vec3f {
  let ambient = vec3f(.03, .036, .038);
  let lamp = vec3f(1., .9, .72) * paint.a * .62;
  return paint.rgb * (ambient + lamp + glowColor * shine() * glowOn(q));
}

fn basinAt(eye: vec3f, d: vec3f, p: vec3f) -> vec3f {
  let t = g.eye.w;
  let at = p.xz;
  // Rings run out from under each stream, and the froth stays close to it.
  var froth = 0.;
  var tilt = vec2f(0.);
  let foot = flown(0.);
  for (var i = 0; i < 2; i++) {
    let side = select(-1., 1., i == 1);
    let share = amount(side);
    if (share <= 0.) {
      continue;
    }
    let away = (at - vec2f(side * g.pipe.x, foot)) * vec2f(1., 1.25);
    let r = length(away);
    if (r > 2.4) {
      continue;
    }
    let churn = fbm(at * 5.2 + vec2f(0., -t * .5));
    froth += sqrt(share) * smoothstep(.66, .16, r + .85 * (churn - .5));
    let ring =
      sin(r * 21. - t * 7.5 + 4. * churn)
        * exp(-1.5 * r)
        * smoothstep(.1, .4, r)
        * smoothstep(2.4, 1.8, r)
        * sqrt(share);
    tilt += away / max(.05, r) * ring * .16;
  }
  froth = sat(froth);
  let micro =
    vec2f(noise(at * 7. + vec2f(t * .31, -t * .4)), noise(at * 7. + vec2f(41. - t * .27, t * .22))) - .5;
  let ripple =
    vec2f(noise(at * 23. + vec2f(t * .9, -t * 1.1)), noise(at * 23. + vec2f(17. - t * .8, t * .7))) - .5;
  let lane = (at - g.push.xy + vec2f(.061 * sin(t * .14), 0.)) / g.sludge.y;
  let raft = fbm(lane * 2.18 + micro * .15);
  let broken = noise(lane * 26.8 + raft * 3.88);
  let slick = smoothstep(.57, .73, raft + .16 * broken + .29 * froth);
  let cover = slick * (.32 + .68 * broken);
  let toxic = partToxic(at, fbm(at * vec2f(1.6, .8) + vec2f(3., -t * .05)) - .5 + .5 * (raft - .5));
  let calm = 1. - .8 * sat(slick * g.sludge.x);
  let n =
    normalize(
      vec3f(
        -(tilt.x + .12 * micro.x + .05 * ripple.x) * calm,
        1.,
        -(tilt.y + .16 * micro.y + .06 * ripple.y) * calm,
      ),
    );
  let light = .2 + 1.3 * lamps(vec3f(p.x, 0., p.z), n);
  let shade = smoothstep(-.05, .5, p.z) * smoothstep(0., .35, S - abs(p.x));
  let glow = glowOn(vec3f(p.x, .05, p.z));
  let water = vec3f(.016, .02, .018);
  let bubbles =
    smoothstep(
      .34,
      .74,
      .55 * noise(at * 41. + vec2f(t * 1.7, -t * 2.3)) + .45 * noise(at * 19. - vec2f(t * 1.1, t * .9)),
    );
  var murk = vec3f(0.);
  if (toxic < 1.) {
    let body =
      contaminated(13., tintOf(13.), water, raft, broken, cover) * (.55 + .75 * smoothstep(.3, .62, raft));
    let lit = light * (.4 + .6 * shade) * vec3f(1., .92, .78);
    // Scum stands a little above the water and catches the lamps.
    let crust = sat(cover * g.sludge.x) * (.6 + .8 * noise(lane * 61.));
    murk +=
      (1. - toxic) * (body * lit * (1.6 + .9 * crust)
        + body * glowColor * shine() * glow * .55
        + vec3f(.62, .52, .33) * froth * (.12 + .88 * bubbles) * light);
  }
  if (toxic > 0.) {
    let body = contaminated(14., tintOf(14.), water, raft, broken, max(cover, .55 * froth));
    murk +=
      toxic * (body * (.5 + .3 * shade) * (.62 + .76 * raft) + vec3f(.42, 1., .16)
        * froth
        * (.1 + .9 * bubbles)
        * (.35 * light + .9 * shine()));
  }
  // The wall, the pipes and the streams stand upside down in it.
  let r = reflect(d, n);
  let up = max(.02, r.y);
  var seen = vec3f(.02);
  let back = -p.z / min(-.02, r.z);
  let side = (select(-S, S, r.x > 0.) - p.x) / r.x;
  let hit = p + vec3f(r.x, up, r.z) * min(back, max(side, 0.));
  let wall = clamp(shown(hit), vec2f(.002), vec2f(.998));
  // The pipes are too sharp for moving water, so the wall fades out below them.
  seen = wallLit(hit, textureSampleLevel(still, linear, wall, 0.)) * smoothstep(1.3, .7, hit.y);
  let plane = (foot * .8 - p.z) / min(-.02, r.z);
  let q = p + vec3f(r.x, up, r.z) * plane;
  if (plane > 0. && q.y < g.pipe.y - .15) {
    for (var i = 0; i < 2; i++) {
      let which = select(-1., 1., i == 1);
      let share = amount(which);
      if (share <= 0.) {
        continue;
      }
      let mirrored = smoothstep(.34, .2, abs(q.x - which * g.pipe.x));
      let color =
        select(
          vec3f(.09, .07, .035) * (.4 + light),
          glowColor * shine() * .8 + vec3f(.01, .06, .005),
          i == 1,
        );
      seen = mix(seen, color, mirrored * .85);
    }
  }
  let facing = sat(-dot(d, n));
  let fresnel = .05 + .95 * pow(1. - facing, 4.);
  let to = normalize(vec3f(clamp(p.x, -g.pipe.x, g.pipe.x), 3.55, 1.15) - p);
  let gloss = pow(sat(dot(r, to)), 220.) * 2.4 + .05 * pow(sat(dot(r, to)), 18.);
  let clean = 1. - .75 * sat(cover * g.sludge.x + .8 * froth);
  return mix(murk, seen, sat(fresnel * 2.1) * clean) + vec3f(1., .93, .78) * gloss * clean * .8;
}

@fragment
fn liquid(v: Point) -> @location(0) vec4f {
  let eye = g.eyeAt.xyz;
  let d = rayAt(v.uv);
  let paint = textureSampleLevel(still, linear, v.uv, 0.);
  let back = -eye.z / d.z;
  let side = (select(-S, S, d.x > 0.) - eye.x) / d.x;
  let wall = eye + d * select(back, side, side > 0. && side < back);
  let far = -eye.y / d.y;
  let p = eye + d * far;
  var c: vec3f;
  if (d.y < 0. && p.z > 0. && abs(p.x) < S) {
    c = basinAt(eye, d, p);
  } else {
    c = wallLit(wall, paint);
  }
  for (var i = 0; i < 2; i++) {
    let which = select(-1., 1., i == 1);
    let stream = streamAt(eye, d, which);
    c = mix(c, stream.color, stream.cover);
    let share = amount(which);
    if (share <= 0.) {
      continue;
    }
    // Spray at the foot, and the light that hangs in the damp air around the glowing stream.
    let foot = eye + d * ((flown(0.) - eye.z) / d.z);
    let x = foot.x - which * g.pipe.x;
    let near = sqrt(share) * bell(x, .42) * bell(foot.y - .02, .17);
    if (near > .01) {
      let cloud = fbm(vec2f(x * 3.2, foot.y * 4. - g.eye.w * .55) + 23. * which);
      let lit =
        select(vec3f(.24, .2, .13), vec3f(.4, 1., .16) * shine() * .75 + vec3f(.03, .07, .02), i == 1);
      c = mix(c, lit, .7 * near * smoothstep(.22, .62, cloud));
    }
    if (i == 1) {
      let y = clamp(foot.y, 0., g.pipe.y - .15);
      let gap = vec2f(x, foot.y - y);
      c += glowColor * shine() * sqrt(share) * (.012 / (.06 + dot(gap, gap)));
    }
  }
  let low = bell(wall.y, .5);
  if (low > .01) {
    let mist =
      low * smoothstep(.42, .7, fbm(vec2f(v.uv.x * 4. + g.eye.w * .03, v.uv.y * 7. - g.eye.w * .02)));
    c += mist * (.006 + glowColor * shine() * .05 * partToxic(vec2f(wall.x, .5), 0.));
  }
  let corner = v.uv - .5;
  c *= 1. - .9 * square(dot(corner, corner) * 1.6);
  return vec4f(printed(c), 1.);
}
