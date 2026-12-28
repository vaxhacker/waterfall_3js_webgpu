// Shared by the landscape, its shadow and the falling sheet. Distance d is
// measured upstream in metres, starting at the row that rolls over the sill.
const BRINK = vec3f(-.72, 6.48, -3.26);

// Relief and its derivative along the rock. Evaluate in metres, independent
// of mesh resolution or animated lip width. The slope divides the current.
fn sillProfile(x: f32) -> vec2f {
  let k = vec3f(2.32, 5.71, 10.37);
  let a = vec3f(.61, .26, .13);
  let phase = k * x + vec3f(-1.04, .67, .5 * PI);
  return vec2f(dot(a, sin(phase)), dot(k * a, cos(phase)));
}

fn sillGroove(x: f32) -> f32 {
  return sillProfile(x).x;
}

// Offset neighbouring shoals across the bed. The same relief controls the
// gravel, the standing waves and the white water just downstream of them.
fn riffle(d: f32, u: f32) -> f32 {
  let ledge = sin(4.6 * u + d * .67);
  let bar = cos(5.1 * u - d * 1.32);
  let across = d + .48 * ledge + u * .65 + .24 * bar;
  let peak = max(0., cos(across * 2.23 + .73 * sin(d * .89 - 2.7 * u)));
  let shoal = smoothstep(-.69, .58, bar * .67 + sin(8.7 * u + d * .96) * .51);
  return g.streamBed.y * peak * peak * mix(.08, 1., shoal) * smoothstep(.66, 2.24, d);
}

fn channelSection(d: f32) -> vec3f {
  let span = g.channel.x;
  let u = min(1., d / span);
  let head = smoothstep(.71, 1., u);
  let bend = g.inlet.w * min(1., span / 12.) * (sin(5. * u) * smoothstep(.0, .3, u) - .41 * head);
  let widen = smoothstep(0., min(4.5, span * .51), d);
  let width = mix(3.9 * g.cascade.y, g.inlet.x * (1. + .052 * sin(d * 1.45) + .033 * sin(d * 2.7)), widen);
  let rise = (g.streamBed.x * d + .11) * smoothstep(0., 1.35, d);
  return vec3f(BRINK.x + bend, width * (.5 - .21 * head), BRINK.y + rise);
}

fn sillZ(x: f32, d: f32) -> f32 {
  return BRINK.z - d + (.115 * sin(x * 2.11) + .053 * sin(x * 5.18)) * (1. - smoothstep(0., 1.45, d));
}

// Shared with the falling sheet. Keep the derivative positive throughout
// the approach, including the narrowest and most strongly meandering bed.
fn siteCrest(u: f32, d: f32) -> vec3f {
  if (g.fallSite.x == 0. && g.fallSite.y == 0.) {
    return vec3f(0.);
  }
  let theta = 2.73 * u;
  let bank = 4. * u * u;
  let shoulder = 1.1 * u * bank * bank * (1. - .7 * smoothstep(0., 3., d));
  let rim = g.fallSite.x * vec3f(sin(theta) - 1.75 * u + shoulder, 0., 1. - cos(theta));
  let wide = g.fallSite.y * vec3f(3.1 * u, 0., .23 * sin(u * 12.) + .17 * sin(u * 27.));
  let span = select(5., min(5., g.channel.x), g.channel.x > 0.);
  return (rim + wide) * g.fallShape.x * (1. - smoothstep(0., span, d));
}

// Invert only the transverse map at d = 0. Sample the longitudinal reach
// in world space so a bend or width change cannot fold a station backward.
// See brink() and upstreamDistance() in sim/channel.ts.
fn crestAt(x: f32) -> vec3f {
  let offset = x - BRINK.x;
  let amount = g.fallSite.x * g.fallShape.x;
  let width = 3.9 * g.cascade.y + 3.1 * g.fallSite.y * g.fallShape.x;
  var u = clamp(offset / (width + .98 * amount), -.5, .5);
  if (amount > 0.) {
    for (var i = 0; i < 4; i++) {
      let side = 17.6 * u * u * u * u;
      let delta = width * u + amount * (sin(2.73 * u) + u * (side - 1.75)) - offset;
      let slope = width + amount * (2.73 * cos(2.73 * u) - 1.75 + 5. * side);
      u = clamp(u - delta / slope, -.5, .5);
    }
  }
  return siteCrest(u, 0.);
}

// Horizontal distance to the nearest edge of the main sheet.
// Follow its changing width, forward throw and lateral drift so
// spray on a surface and beads leaving it agree as the feed changes.
fn sprayDistance(p: vec3f, fall: f32, feed: f32) -> f32 {
  let speed = sqrt(feed / 10.5);
  let reach = g.cascade.z * (1.48 + .75 * speed) * mix(1., .52, sqrt(g.ice.x));
  let width =
    .5 * g.jetSection.x * mix(.13 + .87 * speed, 1., g.ice.x) * (.94 + fall * fall * g.cascadePhase.w);
  let crosswind = (.19 + .38 * g.jetFlight.x) * fall * fall;
  let across = max(0., abs(p.x - BRINK.x - crosswind) - width);
  let z = BRINK.z + crestAt(p.x).z + fall * reach;
  return length(vec2f(across, p.z - z));
}

fn channelZ(x: f32, d: f32) -> f32 {
  let span = min(5., g.channel.x);
  if (d >= span || g.fallShape.x == 0. || (g.fallSite.x == 0. && g.fallSite.y == 0.)) {
    return sillZ(x, d);
  }
  let rim = crestAt(x);
  return sillZ(x - rim.x, d) + rim.z * (1. - smoothstep(0., span, d));
}

// At d=0 the transverse coordinate is already known. Form the crest
// directly instead of inverting it again at every free-flight vertex.
fn channelHead(u: f32) -> vec3f {
  let x = BRINK.x + 3.9 * u * g.cascade.y;
  let dry = 1. - smoothstep(0., .35, g.fluid.x);
  return vec3f(x, BRINK.y - .22 * dry, sillZ(x, 0.)) + siteCrest(u, 0.);
}

// Falls without a river have a short run of their own. It comes over a low
// hump between the stones of the rim. channel.x holds its length in metres,
// below zero. Where a dam, a lake cliff or a rock slide has an edge of its
// own it is zero. Here d is measured upstream too.
fn runRise(d: f32) -> f32 {
  let back = max(0., d - 2.3);
  return select(0., .1 * d + .095 * d * d - .9 * back * back, g.channel.x < 0.);
}

// The middle of the run, half its width and the height of the water.
fn runSection(d: f32) -> vec3f {
  let u = select(0., min(1., -d / min(-.1, g.channel.x)), g.channel.x < 0.);
  let half = 1.95 * g.cascade.y;
  return
    vec3f(BRINK.x - 1.2 * u * u, half - min(.7 * half, 1.7) * smoothstep(0., 1., u), BRINK.y + runRise(d));
}

// The side streams are arms of the run that part from it behind a stone.
// The middle of such an arm and its share of the width at the lip.
fn runArm(x: f32, d: f32) -> vec2f {
  if (g.channel.x >= 0.) {
    return vec2f(x, 1.);
  }
  return vec2f(mix(x, runSection(d).x, .94 * smoothstep(.15, 2.4, d)), 1. - .6 * smoothstep(.2, 2.2, d));
}

// Where a row of the sheet lies on it. Rows stand closer towards the bend.
fn runBack(t: f32) -> f32 {
  let u = sat(-t / .34);
  return -g.channel.x * u * mix(.3, 1., u);
}

// Lay the bed of the run into the stones of the rim and stand their crowns
// beside the water.
fn rimStone(p: vec3f) -> vec3f {
  // Without water there is no notch.
  let cap = smoothstep(5.72, 6.3, p.y) * smoothstep(0., .1, g.fluid.x);
  if (cap <= 0. || g.channel.x >= 0.) {
    return p;
  }
  let d = max(0., BRINK.z - p.z);
  let out = max(0., p.z - BRINK.z);
  let water = runSection(d);
  // Metres from the water. The stone reaches into it, so no gap can show.
  var way = p.x - water.x;
  var wide = water.y + siteCrest(.5, d).x - .26;
  let main = abs(way) - wide;
  var off = main;
  if (g.plunging.z == 0. && g.entrain.w > 0.) {
    // A crack closes as its stream fades.
    let gather = g.fallShape.x * g.fallPath.w;
    // The last of a side stream closes its crack for good, or the crowns would hop as it goes.
    let closed =
      .6 * (1. - smoothstep(0., .25, g.entrain.w) * (1. - smoothstep(
        .32,
        .87,
        gather,
      ))) + .8 * (1. - smoothstep(0., .07, g.entrain.w));
    for (var i = 1u; i < 4u; i++) {
      let jet = freeOutlet(i);
      let arm = runArm(mix(jet.x, BRINK.x, gather), d);
      let half = .5 * jet.y * g.cascade.y * arm.y - .02 - closed;
      let side = abs(p.x - arm.x) - half;
      if (side < off) {
        way = p.x - arm.x;
        wide = half;
      }
      // No splinter of stone stays where two of them nearly touch.
      let near = max(0., 1. - abs(off - side) / .45);
      off = min(off, side) - .11 * near * near;
    }
  }
  let hump = BRINK.y + runRise(min(d, 2.5));
  let lump = .5 + .5 * sin(2.37 * p.x + .9 * p.z) * cos(1.71 * p.z - 1.13 * p.x);
  let crown = hump + (.2 + .42 * lump) * smoothstep(0., .85, off) * (1. - .45 * smoothstep(.8, 2.4, off));
  // None of them may stand up through a frozen fall.
  let bank = mix(p.y, max(p.y, crown), (1. - smoothstep(1.3, 3.1, off)) * (1. - g.ice.x));
  // Behind the hump the bed closes over the end of the water.
  let bed = min(p.y, mix(water.z - .24 - .07 * lump - 1.5 * out * out, hump - .1, smoothstep(2.6, 3.1, d)));
  let beside = smoothstep(-.12, .22, off);
  let y = mix(mix(bed, bank, beside), p.y, smoothstep(3.1, 3.7, d));
  // Stones at the edge lean out, and the water comes from between them.
  // The rock below it draws back, so no shelf shows through a thin stream.
  // Where it hangs frozen they stay behind the ice.
  let lean =
    .34
      * smoothstep(.2, .55, off)
      * (1. - smoothstep(.3, 1., main))
      * (1. - smoothstep(0., .8, d))
      * (1. - g.ice.x);
  // Corners just below the water move up to its edge. Otherwise each stone
  // would meet the water at another place, in a row of sharp teeth.
  let under = max(0., -off);
  wide = min(1.2, wide);
  var slip = 0.;
  if (under < wide) {
    slip = sign(way) * (under - under * under * under / (wide * wide)) * (1. - smoothstep(3.1, 3.7, d));
  }
  return vec3f(p.x + cap * slip, mix(p.y, y, cap), p.z + cap * (lean - (1. - beside) * out));
}

// Plants on the rim stand on its stones. Those in the way of the water sink.
fn rimRoot(root: vec3f) -> vec3f {
  let moved = rimStone(root) - root;
  return moved + vec3f(0., 6. * min(0., moved.y), 0.);
}

fn bankRift(x: f32, z: f32) -> f32 {
  return sin(z * 2.13 + x) * .06 + .065 * sin(x * 1.74 - z * .7);
}

// Metres of clear liquid under the surface. The CPU sets the same
// projected core for contact, dye and the bed in both camera passes.
fn channelDraft(d: f32) -> f32 {
  return mix(g.channel.z, g.inlet.y, smoothstep(0., 2.9, d));
}

// The reference channel has a 3 m half-width. Move both banks, their
// boulders and vegetation with the same deformed water coordinates.
fn riverBank(p: vec3f) -> vec3f {
  // Without an upstream reach, bend the existing cap and abutment
  // together. Pin the foundations at the pool and the outside banks.
  if (g.channel.x <= 0.) {
    // Water that runs down rock has a bed of its own, see rock-slide.ts. The
    // stones of the free lip stay below it. A reach of 0 marks such a slide.
    let own =
      select(0., 1. - smoothstep(.9, 1.7, abs(p.x - BRINK.x) - 1.95 * g.cascade.y), g.impactAxis.w == 0.);
    if (own > 0.) {
      return p - vec3f(0., own * max(0., p.y - 6.1), 0.);
    }
    let edge = smoothstep(5.53, 6.35, p.y) * smoothstep(-4.67, -3.49, p.z);
    let rock = rimStone(p + edge * vec3f(0., .041, .115) * sillGroove(p.x));
    if (g.fallShape.x == 0. || (g.fallSite.x == 0. && g.fallSite.y == 0.)) {
      return rock;
    }
    let halfWidth = 1.95 * g.cascade.y + siteCrest(.5, 0.).x;
    let shoulder = 1. - smoothstep(.0, 1.38, abs(p.x - BRINK.x) - halfWidth);
    let bend = smoothstep(.7, 5.2, p.y) * smoothstep(-6.9, -3.54, p.z);
    return rock + vec3f(0., 0., crestAt(p.x).z * shoulder * bend);
  }
  let d = max(0., BRINK.z - p.z);
  let section = channelSection(d);
  let r = abs(p.x - BRINK.x);
  let edge = r - 3.;
  let margin = smoothstep(5., 15., edge);
  let u = clamp((p.x - BRINK.x) / 6., -.5, .5);
  let x =
    mix(
      section.x + 2. * u * section.y + sign(p.x - BRINK.x) * max(edge, 0.) + siteCrest(u, d).x,
      p.x,
      margin,
    );
  let bed = channelDraft(d);
  let rift = bankRift(x, p.z);
  let toe = smoothstep(-.82, -.055, edge + rift);
  let rim = 1. - smoothstep(.0, 1.35, d);
  let bottom = mix(-bed * (1. - .68 * riffle(d, (p.x - BRINK.x) / 3.)), .22 + rift, toe);
  let shelf = mix(bottom, .8 + rift, smoothstep(-.08, 1.6, edge));
  let spring = d + min(1., g.channel.x * .07) * (.55 + .33 * sin(2.2 * x) + .19 * sin(4.1 * x));
  let source = smoothstep(g.channel.x - 1.19, g.channel.x - .16, spring);
  let hill = 1.06 + .29 * sin(x * 1.74) + .44 * cos(p.z + x * .91);
  let height = mix(shelf, max(shelf, hill), source);
  let y = section.z + height + p.y - BRINK.y + .047 * rim * sillGroove(x);
  let z = mix(channelZ(x, d), sillZ(x, d), smoothstep(1.2, 5., edge));
  // Bring the top course forward over the sloping face. Otherwise the
  // hidden channel row can peek through under the two rising banks, or
  // through the centre of the sill when a shut feed drops below the bed.
  let coping = rim * (.048 + .113 * toe);
  return vec3f(x, y, z + coping + max(0., p.z - BRINK.z));
}
