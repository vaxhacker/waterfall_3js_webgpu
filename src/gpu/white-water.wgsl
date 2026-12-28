// Falling water full of air is a white solid, not a tinted film. Bubbles
// and drops only turn light aside, so what goes in comes back out. The
// share that returns to the front grows with the thickness of trapped air.
struct WhiteBody {
  color: vec3f,
  cover: f32, // opacity of this skin
}

// Light coming back from thick foam at this point, how far the skin below
// may close, and how much of the scene's water colour the trapped air
// sheds. All three stay zero for every other liquid.
var<private> whiteFoam: vec3f;
var<private> whiteSolid: f32;
var<private> whiteAir: f32;

// The lip casts long shadows if the same dense column survives the whole
// flight. Let air drift with the falling water as the column disperses.
// All three lighting taps sample the same field, including the shaded side.
fn foamColumn(column: f32, eddy: f32, run: f32, spread: f32) -> f32 {
  let release = smoothstep(.12, .82, run) * spread;
  return mix(7. * column, 2.1 * column + 2.2 * eddy, release);
}

// Thickness in doublings about the mean. Keep deliberate gaps and the
// clear lanes in stained water, whose color depends on their depth.
fn whiteMass(x: f32, run: f32, bulge: f32, roll: f32) -> f32 {
  let drift = realDrift(x, run);
  let column = realColumn(x, run, drift).x;
  let spread = select(1. - g.realClump.x, 0., stained());
  let wall = foamColumn(column, drift.w, run, spread);
  // A long shadow across the roll reads as a hanging fold. Use the
  // same drifting air for the surface, its lit flank and the far tap.
  let mass = mix(wall, .6 * column + 2.6 * drift.w, roll);
  return mass + 4. * bulge;
}

// Light bounced between white walls refills a crease. Fit to path tracing
// for an albedo of 0.9 (Jimenez et al. 2016, equation 33).
fn whiteCrease(open: f32) -> f32 {
  return open * (3.17 - open * (3.674 - 1.504 * open));
}

// behind: the scene seen through clear water. gloss: light off its surface.
// strands: strands and air cells, centred on zero. tall: thickness from the
// pattern of a tall fall, in doublings. light: share of the sun that arrives.
// bulge: the roll of the mesh here, from waterRidge. water: metres of it here.
fn whiteWater(
  v: Ribbon,
  behind: vec3f,
  gloss: vec3f,
  phase: f32,
  bulge: f32,
  strands: f32,
  tall: f32,
  gas: f32,
  light: f32,
  water: f32,
  rolling: f32,
) -> WhiteBody {
  let t = v.coords.z;
  let run = t + v.ledge.x;
  let velocity = vec2f(1.9 * g.cascade.z, 2. * g.jetSection.y * t); // metres per flight, out and down
  let sun = g.sun.xyz;
  // The sheet faces out from its arc, and the falls as a whole bow outwards.
  let span = clamp((v.source.y - BRINK.x) / (3.9 * g.cascade.y), -.6, .6);
  let n = normalize(vec3f(1.1 * span, velocity / length(velocity)));

  // The sheet gathers into heavier columns as it falls. One look towards
  // the light, .17 m on, finds the lit flank of a column and the shaded one.
  let fold = g.realBody.z * mix(.6, 1., t) * mix(.4, 1., realRoom());
  let mass = whiteMass(v.source.y, run, bulge, rolling);
  let key = normalize(vec3f(clamp(1.7 * sun.x, -1., 1.), .62, .55));
  // The tangent in (y,z) is (−velocity.y, velocity.x). Project the 17 cm light
  // offset onto it, then divide by speed to convert metres along the sheet to a
  // fraction of a flight.
  let along = .17 * (key.z * velocity.x - key.y * velocity.y) / dot(velocity, velocity);
  let ahead = v.source.y + .17 * key.x;
  let tilt = .6 * fold * (whiteMass(ahead, run + along, waterRidge(ahead, phase + along).x, rolling) - mass);
  // Thin and thick water both level off, so tones do not pile up at the ends.
  let broad = fold * mass + 1.6 * tall;
  // The magnitude approaches √10 doublings. Since level becomes an exponent, the
  // multiplier stays below 2^√10 ≈ 8.95 even where columns overlap.
  let level = broad / sqrt(1. + .1 * broad * broad);

  // Air crossed by a ray, in metres, grows as the square of flight time.
  let raw =
    46.5
      * 2.
      * g.jetSection.z
      * g.jetSection.y
      * (t * t + .04)
      * mix(.3, 1., sectionChord(v.coords.x))
      * gas
      * g.realBody.y;
  // For positive thickness, 1/mean = 1/raw + 1/limit. When raw reaches the limit
  // of 1.7 × the Trapped air setting the returned thickness is half of it.
  let mean = raw / (1. + raw / (1.7 * g.realBody.y));
  let veil = v.layer > .5;
  // A ray through thick water crosses many strands and sees their average, so
  // a heavy column is smooth and white and only thin water shows each strand.
  // Strands are finer against the depth of a tall fall, so more of them blend.
  let cliff = realTallness(g.realLand.y);
  let even = mean * exp2(level);
  // Blend thicknesses before taking the log. Two doublings give 4 times the mean,
  // and halfway back to the mean gives (4+1)/2 = 2.5.
  var fine = log2(mix(exp2(strands), 1., mix(.02, .12, cliff) + mix(.15, .48, cliff) * even / (1. + even)));
  let roll = 1. - smoothstep(.02, .3, t);
  var body = even; // the broad thickness that a stain takes its color from
  var tongue = 0.;
  var side = vec2f(1.);
  if (stained()) {
    // Stained water is one clear body with threads on it, smooth at the lip.
    side = stainSide(v.coords.x, t, fine);
    let folds = fine;
    fine *= mix(1., mix(.55, .12, roll), g.stainForm.z);
    tongue = g.stainForm.z * stainTongue(v.source.y, fallFlight(run), t, fine);
    // A clear lane has only its folds to show how thick it is and how it moves.
    fine = mix(fine, folds * mix(.95, .2, roll), tongue);
    body *= (1. - mix(.45, .9, roll) * tongue) * side.x;
  }
  let depth = body * exp2(.6 * fine) * select(1., .5, veil);
  let share = depth / (2. + depth); // comes back out of the front
  let straight = exp(-3. * depth); // passes without being turned aside
  let through = 1. - share - straight; // leaks out of the far side
  whiteAir = .5 * (1. - straight);

  // Creases between strands see less light than their crests.
  let open = whiteCrease(1.25 / ((1. + exp(-.9 - .6 * level)) * (1. + exp(-.9 - 1.3 * fine))));
  // The gorge hides more of the sky further down, but not from a tall cliff.
  let sky = 1. - mix(.58, .2, cliff) * t;
  let nl = dot(n, sun) - tilt;
  // A camera set for daylight takes most of the yellow out of the sun.
  let glare = paleLight(lightColor());
  let direct = .318 * light * mix(glare, lightColor(), .4);
  // The side of the sky near the sun is the brightest part of the shade.
  let glow = .3 * glare * (1. - .6 * light) * sat(.1 + .75 * dot(n, key) - tilt);
  let fill = paleLight(skyTint()) * (.46 + .36 * n.y);
  var front = 1.1 * open * (direct * sat((nl + .3) / 1.3) + sky * (glow + fill));
  var rear = open * (direct * sat(-nl) + .1 * sky * fill);
  // Look beyond the local slope for a thicker column between us and the
  // light. Project the sun onto the same ballistic arc as the close tap.
  // Diffuse light wraps the fold even when it hides the sun.
  let relief = cascadeDetail() * sat(fold) * smoothstep(.03, .28, t);
  if (relief > 0.) {
    let step = .43;
    let shift = step * (sun.z * velocity.x - sun.y * velocity.y) / max(.001, dot(velocity, velocity));
    let x = v.source.y + step * sun.x;
    let high = whiteMass(x, run + shift, waterRidge(x, phase + shift).x, rolling);
    let over = smoothstep(.1, 2.8, high - mass - 1.4 * abs(dot(n, sun)));
    let shade = relief * over * (1. - straight) * light * smoothstep(0., .12, t + shift);
    let bounce = paleLight(skyTint()) * open * .09;
    front = mix(front, .38 * front + bounce, shade);
    rear = mix(rear, .33 * rear + bounce, shade);
  }
  const FOAM = vec3f(.9, .92, .93);
  whiteFoam = FOAM * front;
  if (stained()) {
    whiteFoam *= stainFoam(.8);
    // Thin outer skins are full of air and hold too little water to show color.
    // They tear off below the lip, and not where the water still runs clear.
    if (veil) {
      return WhiteBody(whiteFoam, share * side.y * (1. - .9 * max(roll * g.stainForm.z, tongue)));
    }
    let column = realColumn(v.source.y, run, realDrift(v.source.y, run)).x;
    let sheet =
      stainSheet(
        body,
        depth,
        column,
        water * side.x * exp2(.5 * level),
        tongue,
        roll,
        t,
        FOAM * front,
        FOAM * rear,
        stainGlow(light),
      );
    // The small streams beside the main one lie on it, and lines would show where
    // they cut through it. Only their torn skins stay.
    if (v.source.x > .5) {
      side.y *= 1. - g.stainForm.z;
    }
    let lit = sheet.body + mix(straight, 1., .8 * g.stainForm.z * max(roll, .7 * tongue)) * side.x * gloss;
    if (g.brinkLight.z <= 0. || g.detail.z > 0.) {
      let cover = 1. - dot(sheet.clear, vec3f(.3, .6, .1)) * smoothstep(.05, .3, t);
      return
        WhiteBody(
          (lit + behind * max(vec3f(0.), sheet.clear - 1. + cover)) / max(.05, cover),
          cover * side.y,
        );
    }
    return WhiteBody(lit + sheet.clear * behind * (1. - .5 * smoothstep(.08, .5, t)), side.y);
  }
  // A veil lets the water behind it glow through. The main sheet carries
  // its own picture of the rock behind, or fades on screens without one.
  if (veil) {
    return WhiteBody(whiteFoam, share);
  }
  let color = FOAM * (share * front + through * rear);
  if (g.brinkLight.z <= 0. || g.detail.z > 0.) {
    let cover = 1. - straight * smoothstep(.05, .3, t);
    return WhiteBody((color + gloss * straight + behind * (cover - 1. + straight)) / max(.05, cover), cover);
  }
  return WhiteBody(color + straight * (gloss + behind * (1. - .5 * smoothstep(.08, .5, t))), 1.);
}
