// Drops that leave the suspended forms: the bead that hangs, its neck and the
// small drops in it, and all of them in the air. One field gives the distance
// to each of these shapes, so they join the wet surface without a seam and
// bend light as one body. The shapes and their times come from sim/drips.ts.

struct Drip {
  center: vec3f,
  radius: f32,
  way: vec3f, // of its fall
  blur: f32,
  side: vec3f,
  beat: f32, // phase of its wobble
  swing: f32, // and how strong that is
  tail: f32,
  hung: bool,
  fillet: f32, // where it runs into the wet surface
  onRibbon: bool,
  neck: Neck,
  host: Globule,
}

fn dripAt(index: u32) -> Drip {
  let a = groupLens.drops[index];
  let first = u32(groupLens.glints.z);
  let hung = index < first + u32(groupLens.glints.y);
  let neck = groupLens.necks[select(0u, index - first, hung)];
  let host = u32(neck.line.w);
  let turn = 6.2831853 * hash(a.form.z * 1.37 + 3.1);
  return
    Drip(
      a.ball.xyz,
      a.form.w,
      select(a.strike.xyz, vec3f(0., -1., 0.), hung),
      a.strike.w,
      vec3f(cos(turn), 0., sin(turn)),
      a.link.y,
      a.link.z,
      a.link.w,
      hung,
      a.strike.x,
      f32(host) < groupLens.counts.z,
      neck,
      groupLens.drops[host],
    );
}

struct DripWindow {
  @builtin(position) clip: vec4f,
  @location(0) point: vec3f,
  @location(1) @interpolate(flat) index: u32,
}

// A quad across the drop, and across its neck up to the wet surface.
@vertex
fn dripVS(@builtin(vertex_index) id: u32, @builtin(instance_index) index: u32) -> DripWindow {
  let d = dripAt(index);
  let eye = scenePoint(g.eye.xyz);
  var high = d.center - d.way * (d.blur + d.radius * d.tail);
  var low = d.center + d.way * d.blur;
  var wide = d.radius * (1.05 + d.swing);
  if (d.hung) {
    high = d.neck.place.xyz;
    wide = max(wide, 2.6 * d.fillet);
  }
  let middle = .5 * (high + low);
  let away = distance(middle, eye);
  let view = (middle - eye) / max(1e-5, away);
  let span = .5 * (high - low);
  let across = span - view * dot(span, view);
  let long = length(across);
  let up = select(normalize(cross(view, vec3f(view.y, -view.x, .37))), across / max(1e-6, long), long > 1e-5);
  // Near the eye the outline of a round thing lies outside its middle.
  let near = wide / max(1e-4, away - length(span));
  wide = wide / sqrt(max(.08, 1. - near * near)) + .0016 * away;
  let corner_ =
    vec2f(
      select(-1., 1., id == 1u || id == 4u || id == 5u),
      select(-1., 1., id == 2u || id == 3u || id == 5u),
    );
  let p = middle + cross(view, up) * wide * corner_.x + up * (long + wide) * corner_.y;
  return DripWindow(g.vp * vec4f(scenePoint(p), 1.), p, index);
}

fn melt(a: f32, b: f32, k: f32) -> f32 {
  let h = max(0., k - abs(a - b)) / max(1e-6, k);
  return min(a, b) - .25 * k * h * h;
}

// Round only on average. It swings between long and flat, leans to one side
// while it does, and starts with the point where its neck was.
fn beadGap(p: vec3f, d: Drip, least: f32) -> f32 {
  let to = p - d.center;
  let q = to - d.way * dot(to, d.way) * d.blur / (d.radius + d.blur);
  let far = length(q);
  let n = q / max(1e-6, far);
  let u = -dot(n, d.way);
  let w = dot(n, d.side);
  let shape =
    1.
      + d.swing * (cos(d.beat) * (1.5 * u * u - .5)
        + .42 * cos(1.94 * d.beat) * u * (2.5 * u * u - 1.5)
        + .55 * sin(1.31 * d.beat) * (1.5 * w * w - .5))
      + d.tail * exp(7. * (u - 1.));
  return .82 * (far - max(least, d.radius) * shape);
}

fn ribbonGap(p: vec3f, a: Globule) -> f32 {
  let axes = orbScale(a);
  let q = ribbonLocal((p - a.ball.xyz) / axes);
  let widths = groupLens.profile.xy;
  let r = max(.00001, length(q.xz));
  let offset = vec2f(r - groupLens.profile.w, q.y);
  let angle = groupLens.profile.z + groupLens.counts.w * atan2(q.z, q.x);
  let c = cos(angle);
  let s = sin(angle);
  let uv = vec2f(dot(offset, vec2f(c, s)), dot(offset, vec2f(-s, c)));
  let slope = uv / (widths * widths);
  let size = sqrt(max(0., dot(uv, slope)));
  return
    max(length(offset) - widths.x, (size - 1.) * size / max(.00001, length(slope))) * min(axes.x, axes.y);
}

// Distance to the drop with all that hangs above it. The thinnest neck is as
// wide as a pixel, or it would break into dots.
fn dripBody(p: vec3f, d: Drip, least: f32) -> f32 {
  let gap = beadGap(p, d, least);
  if (!d.hung) {
    return gap;
  }
  let reach = max(1e-4, d.neck.place.y - d.center.y);
  let down = d.neck.place.y - p.y;
  let out = length(p.xz - d.neck.place.xz);
  let along = sat(down / reach);
  // It widens into the surface above, and its end is inside the drop.
  let widening = d.neck.place.w * exp(-max(0., down) / max(1e-4, d.neck.line.z)) * (1. - along * along);
  let steep = widening / max(1e-4, d.neck.line.z) + 2. * d.neck.place.w * along / max(reach, d.neck.place.w);
  var neck =
    (out - max(least, mix(d.neck.line.x, d.neck.line.y, along) + widening)) / sqrt(1. + steep * steep);
  if (down > reach) {
    neck = max(down - reach, length(vec2f(max(0., neck), down - reach)));
  }
  for (var i = 0u; i < 2u; i++) {
    let bead = select(d.neck.beads.xy, d.neck.beads.zw, i == 1u);
    if (bead.y > 0.) {
      let r = max(least, bead.y);
      neck = melt(neck, .62 * (length(vec2f(out, (down - bead.x * reach) * .62)) - r), .7 * r);
    }
  }
  return melt(gap, neck, min(.55 * d.radius, 1.6 * d.neck.line.y + .02 * d.radius));
}

fn hostGap(p: vec3f, d: Drip) -> f32 {
  if (d.onRibbon) {
    return ribbonGap(p, d.host);
  }
  return orbDistance(p, d.host);
}

fn dripGap(p: vec3f, d: Drip, least: f32) -> f32 {
  let gap = dripBody(p, d, least);
  if (!d.hung || d.neck.place.y - p.y > 3. * d.fillet) {
    return gap;
  }
  return melt(gap, hostGap(p, d), d.fillet);
}

fn dripSlope(p: vec3f, d: Drip, least: f32, by: f32) -> vec3f {
  let e = vec2f(1., -1.) * by;
  return
    normalize(
      e.xyy * dripGap(p + e.xyy, d, least)
        + e.yyx * dripGap(p + e.yyx, d, least)
        + e.yxy * dripGap(p + e.yxy, d, least)
        + e.xxx * dripGap(p + e.xxx, d, least)
        + vec3f(0., 1e-12, 0.),
    );
}

// Where a ray comes to the drop, and how near it passed in pixels if it missed.
fn dripFirst(eye: vec3f, dir: vec3f, d: Drip, pixel: f32) -> vec2f {
  let top = select(d.center - d.way * (d.blur + d.radius * d.tail), d.neck.place.xyz, d.hung);
  let middle = .5 * (top + d.center);
  let bound = distance(top, middle) + 1.4 * d.radius + d.blur + 2. * d.fillet * f32(d.hung);
  let along = dot(middle - eye, dir);
  var t = max(.02, along - bound);
  let stop = along + bound;
  // Half a pixel smaller, for a soft edge of one pixel round the outline.
  let edge = .45 * pixel;
  let least = 2. * edge * max(.02, along);
  var closest = vec2f(t, 1e3);
  let limit = select(24u, 48u, groupLens.film.w >= 2.);
  for (var i = 0u; i < limit; i++) {
    let gap = dripGap(eye + dir * t, d, least) + edge * t;
    let off = gap / (pixel * t);
    if (off < closest.y) {
      closest = vec2f(t, off);
    }
    if (off < .08 || t > stop) {
      break;
    }
    t += gap;
  }
  return closest;
}

// Through the drop and out again, off its far side where the light cannot leave.
fn dripRay(p: vec3f, dir: vec3f, n: vec3f, eta: f32, d: Drip) -> OrbExit {
  var way = refract(dir, n, 1. / eta);
  var from_ = p;
  var path = 0.;
  for (var hop = 0u; hop < 2u; hop++) {
    var t = .08 * d.radius;
    for (var i = 0u; i < 10u; i++) {
      let gap = dripGap(from_ + way * t, d, 0.);
      t -= gap;
      if (gap > -.01 * d.radius || t > 5. * d.radius) {
        break;
      }
    }
    from_ += way * t;
    path += t;
    let outward = dripSlope(from_, d, 0., .04 * d.radius);
    let leaving = refract(way, -outward, eta);
    if (dot(leaving, leaving) > .1) {
      return OrbExit(from_, leaving, path, 1.);
    }
    way = reflect(way, outward);
  }
  return OrbExit(from_, reflect(dir, n), path, .38);
}

fn dripThrough(p: vec3f, dir: vec3f, n: vec3f, eta: f32, d: Drip, coat: vec3f) -> vec3f {
  let hit = dripRay(p, dir, n, eta, d);
  let clarity = exp(-groupLens.liquid.z * hit.path * (1.04 - coat));
  return hit.gain * mix(.088 * coat, orbView(hit.origin, hit.direction, groupLens.finish.x), clarity);
}

@fragment
fn dripFS(v: DripWindow) -> OrbPixel {
  let d = dripAt(v.index);
  let a = groupLens.drops[v.index];
  let eye = scenePoint(g.eye.xyz);
  let dir = normalize(v.point - eye);
  let pixel = max(1e-5, .5 * (length(dpdx(dir)) + length(dpdy(dir))) * g.sampling.x);
  let found = dripFirst(eye, dir, d, pixel);
  // Soft by one pixel at the outline, where the finished picture behind is known.
  // The other forms are not in that picture.
  let blends =
    groupLens.film.w >= 2.
      && g.detail.z == 0.
      && found.y > .1
      && nearbyForms(eye, dir, v.index, false, 1e5, 0.).coverage == 0.;
  let cover = select(step(found.y, .5), 1. - smoothstep(.1, 1.1, found.y), blends);
  let p = eye + dir * found.x;
  let point = g.vp * vec4f(scenePoint(p), 1.);
  if (cover <= 0. || point.w <= .07 || point.z > point.w || point.z < 0. || p.y < poolStage() - .002) {
    discard;
  }
  let least = .9 * pixel * found.x;
  // The surface that it hangs from is drawn by itself.
  if (d.hung && d.neck.place.y - p.y < 3. * d.fillet && dripBody(p, d, least) - hostGap(p, d) > d.fillet) {
    discard;
  }
  var n = dripSlope(p, d, least, max(.6 * pixel * found.x, .012 * d.radius));
  if (dot(n, dir) > 0.) {
    n = normalize(n - 1.02 * dir * dot(n, dir));
  }
  var from_ = a;
  if (d.hung) {
    from_ = d.host;
  }
  let skin = orbSkin(p, -dir, n, from_.form.z, from_.ball.xyz);
  n = skin.n;
  let dye = orbDye(a.form.y);
  var through = vec3f(0.);
  if (groupLens.liquid.y < 1.) {
    let eta = groupLens.liquid.x;
    through = dripThrough(p, dir, n, eta, d, dye);
    if (groupLens.film.x > .00001 && g.detail.z == 0.) {
      let red = dripThrough(p, dir, n, max(1., eta - .39 * groupLens.film.x), d, dye);
      let blue = dripThrough(p, dir, n, eta + .61 * groupLens.film.x, d, dye);
      through = vec3f(red.r, through.g, blue.b);
    }
  }
  var light = orbLight(p, dir, n, skin.rough, skin.delta, a.form.y, dye, through, v.index);
  if (cover < 1.) {
    light = mix(textureLoad(imageBehind, vec2i(v.clip.xy), 0).rgb, light, cover);
  }
  return orbPixel(light, 103., p, found.x, point, v.clip.xy);
}

// The film on a form that drips. Water runs down it in threads of uneven
// width, with lumps in them, towards the places where the drops leave.
fn filmRun(turn: f32, down: f32, round: f32, lanes: f32, seed: f32, size: f32) -> f32 {
  let x = turn * lanes / 6.2831853;
  let lane = floor(x);
  // The last lane is the first one again, where the angle starts over.
  let name = lane - lanes * floor(lane / lanes);
  let own = hash(name * 7.31 + seed);
  let other = hash(name * 3.17 + seed * 2.3 + 5.);
  let t = clockRounds(sceneSeconds(0.), 2.3 + 2.9 * own) + other;
  let run = t - floor(t);
  // It hesitates, then runs, and dries up from behind.
  let head = -.8 + 2.1 * run * (.4 + .6 * run);
  let past = head - down;
  let bend =
    .14 * sin(4.3 * down + 6.28 * own)
      + .07 * sin(9.7 * down + 9. * other)
      + .03 * sin(21. * down + 4. * own);
  let across = (x - lane - .5 - .26 * (other - .5) - bend) * 6.2831853 / lanes * round * size;
  let lump = 1. + .3 * sin(34. * down - 19. * head + 6. * own) + .22 * sin(57. * down - 27. * head);
  let wide = size * (.02 + .03 * own * own) * lump * (1. + .4 * exp(-22. * max(0., past)));
  let long =
    smoothstep(-.03, .05, past)
      * exp(-max(0., past) * (2.2 + 4. * other))
      * smoothstep(0., .1, run)
      * (1. - smoothstep(.88, 1., run));
  let side = max(0., 1. - across * across / (wide * wide));
  return .2 * wide * long * side * side;
}

// Straight down the surface, and on a sphere on to the middle of its drops.
fn filmHeight(p: vec3f, a: Globule, sink: vec2f) -> f32 {
  let to = (p - a.ball.xyz) / a.form.w;
  let out = to.xz - sink * (.5 - .5 * to.y);
  let turn = atan2(out.y, out.x);
  let round = length(out);
  let swell = sin(clockAngle(sceneSeconds(0.), 5., -13. * to.y + 3. * sin(2. * turn + a.form.z)));
  return
    filmRun(turn, -to.y, round, 13., a.form.z, a.form.w)
      + filmRun(turn + 2., -to.y, round, 9., a.form.z + 17., a.form.w)
      + .0011 * a.form.w * swell * smoothstep(-.7, .6, -to.y);
}

fn filmed(p: vec3f, n: vec3f, index: u32, pixel: f32, strength: f32) -> vec3f {
  let a = groupLens.drops[index];
  var fade = strength * (1. - smoothstep(.012, .05, pixel / a.form.w));
  var sink = vec3f(0.);
  let first = u32(groupLens.glints.z);
  for (var i = 0u; i < u32(groupLens.glints.y); i++) {
    let neck = groupLens.necks[i];
    if (u32(neck.line.w) != index) {
      continue;
    }
    sink += vec3f(neck.place.xz, 1.);
    fade *=
      smoothstep(2.2, 4.4, distance(neck.place.xyz, p) / max(1e-4, groupLens.drops[first + i].strike.x));
  }
  if (fade <= 0.) {
    return n;
  }
  let middle =
    select(
      (sink.xy / max(1., sink.z) - a.ball.xz) / a.form.w,
      vec2f(0.),
      sink.z == 0. || index < u32(groupLens.counts.z),
    );
  let side = normalize(cross(n, select(vec3f(1., 0., 0.), vec3f(0., 1., 0.), abs(n.y) < .9)));
  let up = cross(n, side);
  let by = max(.004 * a.form.w, .7 * pixel);
  let here = filmHeight(p, a, middle);
  let slope =
    vec2f(filmHeight(p + side * by, a, middle) - here, filmHeight(p + up * by, a, middle) - here) / by;
  return normalize(n - (side * slope.x + up * slope.y) * fade);
}
