// Water with a color of its own. Tannin takes out blue, then green and hardly
// any red, so the color deepens with the metres of clear water that light
// crosses, and bubbles cut that path short. Clay also turns light back, so it
// hides what lies behind it and lightens deep water. The settings are in
// sim/water-stain.ts. Every use asks stained() first: without it nothing changes.

// The falls and the pool of clean water are compiled with this off, so that they
// do not pay for a stain.
override stainedWater: bool = true;

fn stained() -> bool {
  return stainedWater && g.stainForm.x > 0.;
}

// An open lake is far too big for the stream that falls into it to stain. It
// keeps its own color, seen from above and from below. The more its cliff closes
// into a cove, the more of the color stays there: g.stainForm.w, 1 for any pool.
fn stainedPool() -> bool {
  return stained() && g.stainForm.w > 0.;
}

// How far the stain has replaced the look of a clean pool.
fn stainPool() -> f32 {
  return g.stainForm.z * g.stainForm.w;
}

// The share of that color at a place in the cove. Out past its mouth the lake
// thins it until nothing is left.
fn stainCove(at: vec2f) -> f32 {
  return g.stainForm.w * (1. - smoothstep(10., 34., length(at - vec2f(-.72, -3.26))));
}

// The pigment of clean water (liquids.ts) for what keeps the color of a lake.
fn poolPigment(poured: vec3f) -> vec3f {
  if (!stained() || g.stainForm.w >= 1.) {
    return poured;
  }
  return mix(poured, vec3f(.025, .34, .31), g.stainForm.z * (1. - g.stainForm.w));
}

// What a river mirrors. A lake cliff has a sky without trees, because the lake
// has none. The river behind it runs through woods like any other.
fn stainMirror(ray: vec3f, rough: f32) -> vec3f {
  let sky = environment(ray, rough);
  if (g.style.w != 14. || g.grove.w <= 0. || g.scene.y >= 2. || g.scene.z != 0. || g.horizon.x != 0.) {
    return sky;
  }
  // The picture of the woods has two halves. This soft, they need a blend where
  // they meet.
  let around = 2. * fract(.53 + (atan2(ray.x, -ray.z) + g.horizon.y) / (2. * PI));
  let high = clamp(.5 - asin(clamp(ray.y, -1., 1.)) / PI + g.horizon.z, .001, .999);
  let half = min(i32(around), 1);
  let at = around - f32(half);
  let lod = 3.5 + rough * 7. + g.skyGrade.z;
  let over = .5 * smoothstep(.36, .5, abs(at - .5));
  let seen =
    mix(
      material(vec2f(clamp(at, .001, .999), high), 10 + half, lod).rgb,
      material(vec2f(select(.999, .001, at > .5), high), 11 - half, lod).rgb,
      over,
    );
  let leaves =
    pow(seen, vec3f(2.2))
      * (.95 + 1.55 * smoothstep(.7, 1., seen.g))
      * mix(vec3f(.98, 1., 1.06), vec3f(1., .65, .44), g.scene.y);
  return mix(gradeTarget(leaves, g.skyTintGrade), sky, smoothstep(.33, .86, ray.y) * .54);
}

// What replaces a color of clean water comes in with the first tenth of a
// slider, g.stainForm.z, so that a scene can fade from one to the other.
// Light left of a view straight through this many metres of it. Clay blurs the
// view long before it stops the light.
fn stainClear(path: f32) -> vec3f {
  return exp(-path * (g.stain.rgb + 3. * g.stain.w));
}

// Light that a layer turns back and lets through, by the two streams of Kubelka
// and Munk. turned: how often bubbles and clay turn it. taken: what water takes.
struct StainLayer {
  back: vec3f,
  through: vec3f,
}

fn stainLayer(turned: f32, taken: vec3f) -> StainLayer {
  let total = turned + taken;
  let rate = min(sqrt(taken * (taken + 2. * turned)) + .0001, vec3f(20.));
  let slope = tanh(rate) / rate;
  let down = 1. / (1. + total * slope);
  return StainLayer(turned * slope * down, down / cosh(rate));
}

// White light that returns from water too deep to see the bottom. Even clear
// tea holds a few specks, and even clean water takes out some red.
fn stainDeep() -> vec3f {
  let turned = g.stain.w + .05;
  let k = g.stain.rgb + vec3f(.2, .05, .03);
  return turned / (turned + k + sqrt(k * (k + 2. * turned)));
}

// Color of deep foam whose bubbles turn light back this often per metre of the
// water between them. Fresh foam has hundreds.
fn stainFroth(bubbles: f32) -> vec3f {
  let k = g.stain.rgb / bubbles;
  return 1. + k - sqrt(k * (k + 2.));
}

// Foam by how closely its bubbles stand, 0 to 1: churned water with a few
// large ones shows the stain, fresh foam hardly does.
fn stainFoam(close: f32) -> vec3f {
  return stainFroth(18. * exp2(4. * sat(close)));
}

// The pigment that a drop shows. It is millimetres thick, far too thin to stain.
fn beadTint(clean: vec3f) -> vec3f {
  if (!stained()) {
    return clean;
  }
  return mix(clean, vec3f(.62, .64, .63), g.stainForm.z);
}

// The shade of a hollow in white water, as bright as the blue-green one of
// clean water but in the color that a few bubbles leave.
fn hollowTint(clean: vec3f) -> vec3f {
  if (!stained()) {
    return clean;
  }
  let hue = stainFroth(14.);
  const LUMA = vec3f(.21, .72, .07);
  return mix(clean, min(vec3f(1.), hue * dot(clean, LUMA) / dot(hue, LUMA)), g.stainForm.z);
}

// Light that comes up from the pool to what hangs over it.
fn poolTint(clean: vec3f) -> vec3f {
  if (!stainedPool()) {
    return clean;
  }
  return mix(clean, stainDeep(), stainPool());
}

// Foam takes the pale light of the falls once the water is stained. The blue
// of the sky would hide its cream.
fn stainPale(c: vec3f) -> vec3f {
  return mix(c, paleLight(c), .9 * g.stainForm.z);
}

// Spray torn from the foot is foam and coarse drops, so it is as cream as what
// it comes from. Only the fine mist that rises from it is white.
fn stainSpray(c: vec3f, height: f32) -> vec3f {
  return stainPale(c) * mix(vec3f(1.), stainFoam(1.), exp(-.7 * max(0., height)));
}

// The color of white water this many metres deep, whose bubbles turn light back
// this often on the way through. Light leaves a thin film before the stain takes
// much of it, so a thread is white and only a heavy stream turns to cream.
fn stainThin(turned: f32, water: f32) -> vec3f {
  return stainLayer(turned, water * g.stain.rgb).back * (1. + turned) / max(.0001, turned);
}

fn stainMilk(milk: vec3f, close: f32) -> vec3f {
  return stainPale(milk) * stainFoam(close);
}

// Light on a level surface that scatters all of it, as white water sees it.
fn stainLight(sun: f32) -> vec3f {
  return .8 * paleLight(skyTint()) + .09 * sun * paleLight(lightColor());
}

// The same inside a falling sheet. Light wanders in the water, so the edge of a
// shadow that is sharp on foam is wide in here.
fn stainGlow(sun: f32) -> vec3f {
  return stainLight(mix(sun, .5, .9 * g.stainForm.z));
}

// The river and the pool. bed: share of the light from the bottom that clean
// water lets through. body: what clean water adds. Return both for this water.
struct StainWater {
  bed: vec3f,
  body: vec3f,
}

fn stainWater(bed: vec3f, body: vec3f, path: f32, sun: f32) -> StainWater {
  let keep = mix(1., .3, g.stainForm.z) / (1. + max(g.stain.r, g.stain.b));
  return StainWater(bed * stainClear(path), body * keep + g.stainForm.z * stainDeep() * stainLight(sun));
}

// A stained river that is shallow enough to show its bed runs like brown glass
// over flat stone. How far this holds, from the depth of the river: where the
// bed is out of sight, the river keeps its other look.
fn stainShoal() -> f32 {
  return g.stainForm.z * smoothstep(.3, .65, exp(-2.2 * g.inlet.y * (g.stain.r + 3. * g.stain.w)));
}

// Flat stone in thin beds that step down with the river. x: metres across. d:
// metres upstream. Return the metres to the lip downstream and to the foot of the
// next ledge upstream, the tone of the slab, and how open the joints are here.
fn stainSlab(x: f32, d: f32, pixel: f32) -> vec4f {
  let broad = realGrain(vec2f(.29 * x + 5., .21 * d + 21.));
  // Stone breaks off in blocks, so the edge runs straight and then jumps.
  let along = 1.3 * x + 2. * broad.z;
  let cell = floor(along);
  let blocks = textureSampleLevel(grain, linear, (vec2f(cell, 71.) + .5) / 512., 0.);
  let next = textureSampleLevel(grain, linear, (vec2f(cell + 1., 71.) + .5) / 512., 0.);
  let jump = mix(blocks.x, next.x, smoothstep(.86, .95, along - cell));
  let way = d + 1.7 * broad.x + .5 * jump + .06 * realGrain(vec2f(7. * x, 3.)).y;
  // Ledges stand one to three metres apart.
  let turn = (way + .62 * sin(1.13 * way + .8)) / 1.9;
  let row = floor(turn);
  let stride = 1.9 / (1. + .7 * cos(1.13 * way + .8));
  let across = .43 * x + 7. * fract(.618 * row) + .3 * broad.y + .17 * broad.z;
  let own = textureSampleLevel(grain, linear, (vec2f(3. * floor(across), 9. * row) + .5) / 512., 0.);
  let side = min(fract(across), 1. - fract(across)) / .43;
  // Some joints are open and some hardly show.
  let joint = mix(1., smoothstep(.003, .016 + pixel, side), .8 * own.z * own.z);
  return vec4f((turn - row) * stride, (1. - turn + row) * stride, own.y, joint);
}

// Small waves that run with the river and cross each other. at: metres that move
// with them. Return their slope, and from -1 to 1 how much they gather
// light on the bed.
fn stainRipples(at: vec2f, pixel: f32) -> vec3f {
  let warp = realGrain(at * vec2f(.83, .61) + 13.) - .5;
  let bend = realGrain(vec2f(1.9 * at.x + at.y, 1.3 * at.y - .7 * at.x) + 57.) - .5;
  // Each comes and goes in patches of its own, or they would weave a cloth.
  let here = smoothstep(vec4f(-.16), vec4f(.2), .6 * warp.wzyx + .6 * bend.yxwz);
  var sum = vec3f(0.);
  let ways =
    array<vec3f, 4>(
      vec3f(.22, .975, .47),
      vec3f(-.33, .944, .31),
      vec3f(.5, .866, .19),
      vec3f(-.12, .993, .115),
    );
  for (var i = 0; i < 4; i++) {
    let way = ways[i];
    let phase = 2. * PI / way.z * dot(way.xy, at) + 7. * warp[i] + 4.5 * bend[3 - i] + 1.7 * f32(i);
    let seen = (.15 + here[i]) * (1. - smoothstep(.18, .45, pixel / way.z));
    sum += seen * vec3f(way.xy * cos(phase), .3 * sin(phase));
  }
  return sum;
}

// p: the surface. d: metres upstream of the lip. x: metres across. track:
// metres that move with the water. wave: slope of its broad waves. depth: metres
// of water. Return its color and in alpha its foam.
fn stainShallows(
  p: vec3f,
  d: f32,
  x: f32,
  track: vec2f,
  wave: vec2f,
  v: vec3f,
  depth: f32,
  sun: f32,
) -> vec4f {
  let pixel = length(g.eye.xyz - p) * g.sampling.x / max(1., g.screen.y);
  let near = 1. - smoothstep(.012, .07, pixel);
  let ledges = smoothstep(.5, 1.4, d);
  // The stones hold the small waves in place. If they ran as fast as the water,
  // the glitter would flicker.
  let held = vec2f(x, d + .17 * (track.y - d));
  let ripples = stainRipples(held, pixel);
  // The river is calm between the ledges and wrinkled below them.
  let wrinkled = .2 + .8 * smoothstep(.2, .85, realGrain(vec2f(.8 * x + 2., .45 * d + 9.)).x);
  let tilt = .2 * wave + .085 * wrinkled * ripples.xy;
  let n = normalize(vec3f(tilt.x, 1., tilt.y));
  // Look through the bent surface at the stone.
  let into = refract(-v, n, .75);
  let run = depth / max(.4, -into.y);
  let at = p.xz + into.xz * run;
  let slab = stainSlab(x + into.x * run, max(0., d - into.z * run), pixel);
  let lip = slab.x;
  let foot = slab.y;
  let coarse = dot(material(at * .19, 0, 1.).rgb, vec3f(.3, .5, .2));
  let rough = dot(material(at.yx * .73, 0, 1.).rgb, vec3f(.3, .5, .2));
  // Wet sandstone, darker than dry stone, with the beds showing as thin lines
  // that follow the lip.
  let bed = abs(fract(7. * lip + 3. * coarse) - .5);
  var stone = vec3f(.118, .112, .07) * mix(.3, 1.6, coarse) * mix(.55, 1.35, rough) * mix(.5, 1.4, slab.z);
  stone *= mix(1., .72 + .5 * smoothstep(.02, .2, bed), near * exp(-1.6 * lip));
  stone *= mix(1., mix(.35, 1., slab.w), near);
  // Trees shade the stream in patches, and dark algae cover the stone there.
  stone *= mix(.22, 1.3, smoothstep(.32, .7, realGrain(vec2f(.46 * x + 31., .24 * d + 3.)).w));
  // The ledge above keeps light from its foot. Its own lip is worn pale.
  stone *= 1. - ledges * (.8 * exp(-foot / .14) - .3 * exp(-lip / .07));
  // The surface gathers sunlight into a loose net on the stone.
  let gather = exp(1.5 * ripples.z);
  stone *= mix(1., .8 * gather, .75 * sun * near);
  // Thin where it goes over a lip, and deeper at the foot of the next ledge.
  let deep = depth * mix(1., mix(.35, 2.1, smoothstep(0., 1., lip / max(.01, lip + foot))), ledges);
  let water = stainWater(stone, vec3f(0.), deep * (1. + 1. / max(.4, -into.y)), sun);
  // Trees and banks stand in the way of the low sky.
  let ray = reflect(-v, n);
  let mirror =
    min(vec3f(2.), stainMirror(vec3f(ray.x, abs(ray.y), ray.z), .24)) * mix(
      .18,
      1.35,
      smoothstep(.06, .6, abs(ray.y)),
    );
  // The steep sides of the smallest waves catch the bright sky above the trees.
  let facet = realGrain(vec2f(17. * x + 4. * ripples.x, 9. * held.y + 3. * ripples.y));
  let glint = near * smoothstep(.62, .95, facet.x * .75 + .35 * wrinkled + .16 * ripples.y);
  let color =
    mix(
      water.bed * (.55 + .45 * sun) * (.1 + .9 * stainLight(sun)) + water.body,
      mirror,
      min(.6, schlick(.02, sat(dot(v, n)))),
    )
      + .3 * glint * skyTint()
      + min(vec3f(1.2), ggx(n, v, .11, .02) * sun * lightColor());
  // Only where water goes over an edge does it catch air: a thin line, and a few
  // threads that trail from it.
  let past = stainSlab(x, d, pixel).y;
  let clumps = realGrain(vec2f(2.3 * x, .5 * track.y)).x;
  let sway = .018 * sin(5. * past + 4. * clumps + 3. * x);
  let fine = realGrain(vec2f(41. * (x + sway), 1.3 * track.y + 7.)).x;
  let coarser = realGrain(vec2f(13. * (x + sway), 2.1 * track.y + 31.)).x;
  let threads = mix(coarser, fine, .45 * near);
  let some = smoothstep(.34, .72, clumps);
  let line =
    exp(-pow(past / max(.014 + .03 * some * coarser, 1.1 * pixel), 2.))
      * (.4 + .6 * some)
      * (.45 + .55 * threads);
  let tail = exp(-past / (.04 + .22 * some * coarser)) * smoothstep(.4, .95, threads) * some;
  // Bubbles ride down from the ledges, a few in each patch.
  let speck = realGrain(vec2f(23. * x + 2. * ripples.x, 23. * track.y));
  let specks =
    near
      * smoothstep(.93, .985, speck.x)
      * smoothstep(.45, .75, realGrain(vec2f(1.7 * x + 8., .9 * track.y)).z);
  return
    vec4f(
      color,
      ledges
        * sat(line + .55 * tail + .8 * specks)
        * sat(1.8 * g.streamBed.y)
        * sat(abs(g.inlet.z))
        * (.6 + .4 * sat(g.upstream.z)),
    );
}

// Tongues of water that keep clear of air from the lip on. Each has its place
// on the lip, where the bed is smooth. They are broad, and air eats into them
// from the sides until all but the heaviest have turned to cream.
// release: when this water left the lip, from fallFlight.
fn stainTongue(x: f32, release: Fallen, t: f32, fine: f32) -> f32 {
  let a = realGrain(vec2f(1.5 * x + 37., clockCells(release, .23, 11.))) - .5;
  let b = realGrain(vec2f(3.9 * x + .5 * a.y + .3 * a.z * t + 83., clockCells(release, .55, 47.))) - .5;
  let c = realGrain(vec2f(9.1 * x + .7 * b.y + .5 * b.z * t + 9., clockCells(release, 2.7, 71.))).x - .5;
  // Smooth at the lip, and torn into threads where the air gets in.
  let torn = smoothstep(.06, .45, t);
  let lane = .5 * a.x + .5 * b.x + (.15 + .5 * torn) * c - .16 * clamp(fine, -1.5, 1.5) * torn;
  let worn = mix(-.55, .62 - .45 * g.stainForm.y, smoothstep(0., .7, pow(t, .65)));
  // At the foot all of it breaks up.
  return smoothstep(-.16, .24, lane - worn - 1.2 * smoothstep(.7, .95, t));
}

// Color shows where a sheet stops, so let it thin to nothing at its sides and
// end in threads. Return the share of its water that is left, and its cover.
// The water goes first, so that no edge is left to see.
fn stainSide(x: f32, t: f32, fine: f32) -> vec2f {
  let at = abs(x) + .022 * clamp(fine, -2., 2.);
  let free = g.stainForm.z * smoothstep(0., .06, t);
  return 1. - free * smoothstep(vec2f(.31, .40), vec2f(.445, .485), vec2f(at));
}

// The falls as a white solid with a stain, in place of the last step of
// whiteWater. gas: its broad thickness of trapped air. strands: the same with
// the threads. column: the broad columns alone, around 0. thick: metres of water
// here. clear: from stainTongue. roll: 1 at the lip, where the water still lies
// on the rock and holds few bubbles. t: flight. front, rear: light on its faces.
// open: light from stainLight. Return the light it sends out and the share of
// the view behind that comes through.
struct StainSheet {
  body: vec3f,
  clear: vec3f,
}

fn stainSheet(
  gas: f32,
  strands: f32,
  column: f32,
  thick: f32,
  clear: f32,
  roll: f32,
  t: f32,
  front: vec3f,
  rear: vec3f,
  open: vec3f,
) -> StainSheet {
  let turn = roll * g.stainForm.z;
  // It turns the corner at the speed of the river, so it is thickest there, and
  // the streams that stay clear are the heavy ones.
  let water = thick * (1. + 1.2 * turn + .4 * clear * (1. - roll));
  // Bubbles return light over a far shorter way than the softened thickness of
  // the white light says, so its color comes from more of them. They get finer
  // and closer on the way down.
  let loose = (mix(.8, .3, roll) * g.stainForm.z + g.stain.w) * water;
  let body = .5 * gas + loose;
  let fine = .5 * gas * mix(mix(7., 20., t), .8, clear) + loose;
  let layer = stainLayer(fine, 2. * water * g.stain.rgb);
  let airy = .5 * strands + loose;
  let fold = clamp(strands / max(.001, gas), .4, 2.5); // a thick fold is darker, a thin one lighter
  let share = airy / (1. + airy);
  let straight = exp(-3. * mix(gas, strands, mix(1., .4, g.stainForm.z)) - loose);
  // The air tears threads off the front of the sheet. Each is a thin film with
  // little water in it, so white lies over the color, more of it further down.
  // They join to white columns that keep their place, and only fray them: bright
  // threads that shoot past on their own would flicker. Clay stays in them, so
  // muddy water has fewer that are white.
  let airs =
    5. * column
      + .32 * log2(fold)
      + .6 * log2(clamp(g.realBody.y / .42, .2, 4.))
      + 1.6 * smoothstep(.05, .8, t)
      - 1.1
      - .7 * clear;
  let torn =
    g.stainForm.z * smoothstep(.05, .3, t) * .88 * smoothstep(-.7, 1.3, airs) / (1. + .15 * g.stain.w);
  let back =
    mix(
      share * layer.back * (1. + fine) / max(.0001, fine),
      .74 * mix(.9, 1.05, smoothstep(.65, 1.5, fold)) * stainThin(3., .03),
      torn,
    );
  // What leaks through from behind slips between the threads on a short way. In
  // an even mix it would be red wherever a little air meets much water. With
  // little air it goes the length of the folds, which then show.
  let lone = (1. - share) * (1. - share);
  let deep = mix(1., fold, lone);
  let slip = .6 / deep * exp(-(.5 + .8 * airy + 2.5 * lone) * water * deep * g.stain.rgb);
  let leak = max(0., 1. / (1. + airy) - straight) * mix(layer.through * (1. + fine), slip, g.stainForm.z);
  // Below the lip the surface is too rough to look through. It scrambles what
  // lies behind and shines with the light that went into the water, as the
  // bend does with the light that enters it from above. Under the lip light
  // reaches the rock through the same water.
  let rough = .93 * smoothstep(.02, .2, t) * g.stainForm.z * (1. - exp(-12. * water));
  let glow =
    max(.36 * turn, .4 * rough * lone / fold)
      * exp(-(1.5 + 3. * rough) * water * mix(1., fold, .8 * rough) * g.stain.rgb)
      * open;
  return
    StainSheet(
      back * front + (1. - torn) * (leak * rear + glow),
      (1. - rough) * straight * exp(-water * (1. + roll) * g.stain.rgb),
    );
}

// The curtain with White water off. Its light is worked out without the depth of
// the water, so the stain goes over it: cream foam with streaks of clear water.
fn stainPlain(color: vec3f, x: f32, release: Fallen, t: f32, thick: f32) -> vec3f {
  let clear = mix(1. - smoothstep(.02, .3, t), 1., stainTongue(x, release, t, 0.));
  // Clay turns light back like bubbles do, so muddy water is never dark.
  let film = exp(-(.35 + .6 * min(.6, thick)) * g.stain.rgb / (1. + g.stain.w));
  let hue = mix(stainFroth(22. + g.stain.w), film, clear);
  return mix(color, paleLight(color) * hue, g.stainForm.z);
}

// The front of a surge over a stained sheet. It is the same water with more air,
// so it is thick where white strands of the sheet run into it, and lets clear
// water through between them. solid: how much of the sheet is there. light: how
// bright the front is here, about 1 on average. The caller lights the front by
// its power of 1.5 and has the sheet behind it in this shade.
fn stainFront(pale: vec3f, sheet: vec3f, solid: f32, cover: f32, light: f32, shade: f32) -> vec3f {
  const LUMA = vec3f(.21, .72, .07);
  let strands = dot(sheet, LUMA) / max(.001, dot(pale * stainFoam(.3), LUMA));
  let thick =
    smoothstep(.2, 1., cover)
      * smoothstep(.35, 1.3, light)
      * mix(.4, 1., max(smoothstep(.45, 1., strands), 1. - solid));
  let foam = pale * mix(stainFoam(0.), stainFoam(.5), thick) * mix(1., clamp(strands, .5, 1.25), .6 * solid);
  let behind = mix(foam, sheet * shade / pow(max(.2, light), 1.5), solid);
  return mix(pale, mix(behind, foam, .85 * thick), g.stainForm.z);
}

// What stains such a river also makes its foam last. It leaves the foot of the
// falls in rafts that drift off over the dark water, wear away and part.
// at: metres in the plane of the pool. off: metres past the landing. foam: what
// the pool has there. Return its cover with the rafts.
fn stainRafts(at: vec2f, off: f32, foam: f32, pixel: f32) -> f32 {
  let amount = stainPool() * sat(4. * g.raft.z) * sat(2. * g.fx.y);
  if (amount <= 0. || off <= 0.) {
    return foam;
  }
  // Slow eddies hold their place in the pool and bend the rafts that pass.
  let eddy = vec2f(noise(at * .45 + 7.), noise(at.yx * .45 + 31.)) - .5;
  // Across the way off and along it. Turning the falls then turns the rafts too,
  // and does not send days of drift another way.
  let here = at + 1.7 * eddy;
  let way = vec2f(-g.impactAxis.y, g.impactAxis.x);
  let q =
    FallCells(dot(here, g.impactAxis.xy), clockLater(clockPaced(fallSeconds(0.), -.28), dot(here, way)));
  let form =
    .53 * fallNoise(fallScaled(q, vec2f(.42)))
      + .29 * fallNoise(fallMoved(fallScaled(q, vec2f(1.25)), vec2f(17.)))
      + .18 * fallNoise(fallMoved(fallScaled(q, vec2f(3.9)), vec2f(5.)));
  let away = smoothstep(.3, 2.8, off);
  // More rafts lie closer, until they touch.
  let bar = mix(.32, .53, away) + .12 * smoothstep(4., 13., off) - .07 * log2(clamp(g.raft.z, .25, 4.));
  let raft = smoothstep(bar - .015, bar + .025 + pixel, form);
  let crumbs = .5 * smoothstep(bar - .1, bar, form) * smoothstep(.5, .7, fallNoise(fallScaled(q, vec2f(9.))));
  return mix(foam, max(foam * mix(1., raft, away), max(raft, crumbs) * away), amount);
}
