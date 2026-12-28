// The falling sheet where it boils in mid-air. It turns white and swells, then
// tears into threads that go out one by one, each at a height of its own.
//
// Only falls that boil compile this file. Replace the two entry functions
// for the sheet, then build on the same mesh and color as ordinary water.

// The sheet keeps the width of the whole river until it tears. What is left of
// the water, which arrivalFlow has elsewhere, would draw it in to a cord.
fn arrivalFlow(travel: f32) -> f32 {
  // The 16 samples span 15 intervals including both ends. Quotient and remainder
  // by 4 pick a vec4 and its channel. At full travel both reads land on sample 15.
  let u = sat(travel) * 15.;
  let i = u32(u);
  let j = min(15u, i + 1u);
  return mix(g.boilRiver[i / 4u][i % 4u], g.boilRiver[j / 4u][j % 4u], fract(u));
}

// How far the water has boiled at this part of its flight, 0 where it starts and 1
// where the last of it goes on average.
fn boilProgress(t: f32) -> f32 {
  return (t - g.boil.y) / max(.02, g.boil.z - g.boil.y);
}

fn sheetPoint(instance: u32, x: f32, t: f32, history: f32, lag: f32) -> SheetPoint {
  var sheet = sheetWhole(instance, x, t, history, lag);
  let u = boilProgress(t);
  if (u <= 0. || t > 1.) {
    return sheet;
  }
  // Vapor takes far more room than water. It drives the threads apart and
  // out from the rock, in lumps that fall with them.
  let released = fallFlight(t + history);
  let across = sheet.source.y;
  let lump = noise(vec2f(2.3 * across + 7. * sheet.source.x, clockCells(released, 5., 3.1))) - .5;
  let fine = noise(vec2f(7.1 * across, clockCells(released, 11., 9.7))) - .5;
  let open = g.boil.x * min(1.6, u) * min(1.6, u);
  sheet.p += open * vec3f(.34 * x + .62 * lump + .3 * fine, .12 * fine, .2 + .55 * lump + .3 * fine);
  return sheet;
}

struct BoilThread {
  left: f32, // share of the pixel that is still water
  froth: f32, // how white it has turned
  cells: f32, // bubbles and folds in the froth, about .5
}

fn boilThread(r: Ribbon, uv: vec2f, footprint: f32) -> BoilThread {
  let u = boilProgress(r.coords.z);
  if (u < -.5) {
    return BoilThread(1., 0., .5);
  }
  // All of these fall with the water. Broad lanes last longest where the sheet
  // is thick, and each holds a bundle of threads.
  let skin = vec2f(3.7 * r.layer, 0.);
  let lane = flowNoise(carried(uv * vec2f(.62, 1.04) + skin, LUMPS));
  let bundle = flowNoise(carried((uv + vec2f(.5 * (lane - .5), 0.)) * vec2f(2.6, 1.94) + skin, SWIRL));
  let strand =
    thread(
      carried((uv + vec2f(.7 * (bundle - .5), 0.)) * vec2f(7.4, 2.54) + skin, STRANDS),
      footprint * 7.4 / 4.86,
    );
  let bubble =
    thread(
      carried((uv + vec2f(.4 * (strand - .5), .2 * (bundle - .5))) * vec2f(17., 7.75), FINE),
      footprint * 17. / 13.,
    );
  let own = 1.5 * (lane - .5) + .55 * (bundle - .5);
  // Not all of it boils with a low amount, and then whole lanes stay as they are.
  // The lane threshold runs from 0 to 1. Moving the centre from −0.12 to 1.12
  // covers the whole range plus both soft edges, hence the factor 1.24. At half
  // boil an average lane and bundle give exactly half strength.
  let goes = smoothstep(-.12, .12, 1.24 * g.boil.x - .12 - sat(.5 + 1.3 * (lane - .5) + .5 * (bundle - .5)));
  let gone = goes * (u + .62 * own);
  let body = .5 + .75 * (strand - .5) + .42 * (bubble - .5) + .5 * (bundle - .5);
  let tear = mix(-.35, 1.32, smoothstep(.1, 1.12, gone));
  let edge = mix(.09, .3, sat(footprint));
  var thread: BoilThread;
  thread.left = smoothstep(-edge, edge, body - tear);
  thread.froth = goes * smoothstep(-.42, .42, u + .5 * own + .5 * (strand - .5));
  thread.cells = .6 * bubble + .4 * strand;
  return thread;
}

// Froth in the light of this place. Bubbles send all colors back, so it is pale
// in every liquid and keeps only a hint of its own.
fn boilFroth(r: Ribbon, face: vec3f, visible: f32, cells: f32) -> vec3f {
  let geom = face * inverseSqrt(max(1e-16, dot(face, face)));
  let view = normalize(scenePoint(g.eye.xyz) - r.world);
  let n = normalize(select(-geom, geom, dot(geom, view) > 0.) + vec3f(1.6 * (cells - .5), .45, .5));
  let sun = g.sun.xyz;
  let glare = mix(paleLight(lightColor()), lightColor(), .5);
  let direct = .2 * glare * visible * sat((dot(n, sun) + .45) / 1.45);
  // Froth is thin enough here that the sun also shines through from behind.
  let through = .08 * glare * visible * pow(sat(dot(-view, sun)), 3.);
  let fill = mix(paleLight(skyTint()), skyTint(), .45) * (.36 + .25 * n.y);
  let pigment = pouredTint();
  let hint = mix(vec3f(1.), pigment / max(.05, max(pigment.r, max(pigment.g, pigment.b))), .22);
  return hint * (direct + through + fill) * (.62 + .76 * cells);
}

fn fallingSheet(
  r: Ribbon,
  track: f32,
  lane: f32,
  faceNormal: vec3f,
  uv: vec2f,
  syrupLane: f32,
  threads: bool,
  waterPixel: f32,
  footprint: f32,
  cordPixel: f32,
  silverPixel: f32,
  airPixel: f32,
  neonPixel: vec2f,
) -> FallsBody {
  let boiled = boilThread(r, uv, footprint);
  if (boiled.left < .02) {
    discard;
  }
  var body =
    sheetUnbroken(
      r,
      track,
      lane,
      faceNormal,
      uv,
      syrupLane,
      threads,
      waterPixel,
      footprint,
      cordPixel,
      silverPixel,
      airPixel,
      neonPixel,
    );
  if (boiled.froth > 0.) {
    body.color = mix(body.color, boilFroth(r, faceNormal, body.visibility, boiled.cells), .94 * boiled.froth);
    // Clear water shows what is behind it, and froth hides it.
    body.alpha = mix(body.alpha, max(body.alpha, smoothstep(.05, .5, body.alpha)), boiled.froth);
    body.unpainted = max(body.unpainted, .8 * boiled.froth);
  }
  body.alpha *= boiled.left;
  // This sheet writes depth, and a faint thread would cut a hole in the fog behind it.
  if (body.alpha < select(.02, .3, r.layer < .5 && boiled.left < .95)) {
    discard;
  }
  return body;
}
