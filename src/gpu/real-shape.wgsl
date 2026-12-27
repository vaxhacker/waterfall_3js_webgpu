// The changing form of a tall fall: strings at the lip, then columns with
// gaps, then clumps with a crisp lower front and a soft tail. Everything is
// a function of the place on the lip, the release phase and the age of the
// water, so each mark falls with the water that carries it.

// Large clumps per metre along the lip and per flight of release phase.
const CLUMP = vec2f(6.4, 28.);

struct RealWater {
  thick: f32, // 0 to 1, about .45 in an even sheet
  lane: f32, // strength of the broad column
  front: f32, // 1 on the crisp lower edge of a clump
  tear: f32, // how ready the water is to come apart
  density: f32, // thickness against an even sheet, with the sliders applied
  strand: f32, // strands as wide as the height calls for
  grit: f32,
  mass: f32,
}

// How far the breakup has come, 0 to 1. A real sheet starts to gather some
// 5 to 40 m down, later for taller falls. That is a smaller share of the
// drop, so height in metres moves the whole sequence up the sheet.
fn realStage(age: f32, height: f32) -> f32 {
  let onset = 1.976 * inverseSqrt(max(6.4, height));
  return smoothstep(.4 * onset, 2.2 * onset, age * age) * smoothstep(.1, .6, age);
}

// 0 for a fall of 6.4 m, 1 from about 60 m. Tall falls have wide strands and
// open columns from the lip on. A small one stays whole and fine.
fn realTallness(height: f32) -> f32 {
  return sat(.31 * log2(max(6.4, height) / 6.4));
}

// Clumps grow with the height of a real fall, but more slowly than the fall
// itself, so tall ones look finer. Sizes sit on fixed octaves, 2.1 apart, and
// a slider only fades one into the next. Scaling the noise instead would move
// the whole pattern along the fall. Return the coarser octave of the two, its
// marks per metre against the first, and the share of the finer one.
fn realOctave(form: vec2f) -> vec3f {
  let at = .5 + .9343 * log2(pow(clamp(form.x, 6.4, 500.) / 60., .3) / form.y);
  let k = g.patterns[7].z; // floor(at), as the processor counts the clumps that have passed
  return vec3f(k, exp2(1.0704 * k), at - k);
}

fn realGrain(p: vec2f) -> vec4f {
  let cell = floor(p);
  let f = p - cell;
  return textureSampleLevel(grain, linear, (cell + .5 + f * f * (3. - 2. * f)) / 512., 0.);
}

// Slow wander of the water and its patchiness, shared by everything below.
fn realDrift(track: f32, run: f32) -> vec4f {
  return realGrain(carried(vec2f(1.9 * track + 2., 6.5 * run + 9.), DRIFTS)) - .5;
}

// Columns and strands keep their place on the lip, where stones part the
// river. They waver on the way down and change over several flights. Return
// the broad columns and the finer strands inside them, centred on zero.
fn realColumn(x: f32, run: f32, drift: vec4f) -> vec3f {
  let a = realGrain(carried(vec2f(1.31 * x + .14 * drift.x + 61., .23 * run + 5.), COLUMN)) - .5;
  let b =
    realGrain(carried(vec2f(3.17 * x + .7 * a.y + .3 * drift.x + 9., .41 * run + 29.), COLUMN_EDGES)).g - .5;
  return vec3f(.62 * a.x + .38 * b, a.yz);
}

fn realLane(x: f32, run: f32, drift: vec4f) -> vec2f {
  let column = realColumn(x, run, drift);
  let c =
    realGrain(carried(vec2f(7.9 * x + .6 * column.z + .8 * drift.y + 23., 1.9 * run + 3.), LANES)).b - .5;
  let d =
    realGrain(
      carried(vec2f(18.7 * x + .9 * column.y + 1.7 * drift.y + 71., 4.3 * run + 41.), LANE_THREADS),
    ).a - .5;
  return vec2f(column.x, (.62 * c + .3 * d) * (1. + 1.6 * drift.z));
}

// One line of falling water. Its strength steps from node to node along the
// release phase. A drop in strength is a front and stays crisp. A gain is
// the tail of the clump below it and stays soft. Slope is per node.
fn realLine(column: f32, at: f32, crisp: f32) -> vec2f {
  let node = floor(at);
  let f = at - node;
  var v = textureGather(0, grain, linear, vec2f(column + 1., node + 1.) / 512.).wx;
  v *= v * v;
  let falling = v.y < v.x;
  let start = select(0., 1. - crisp, falling);
  let u = sat((f - start) / (1. - start));
  let e = select(u * u * (1.6 - .6 * u * u), u * u * (3. - 2. * u), falling);
  let de = select(u * (3.2 - 2.4 * u * u), 6. * u * (1. - u), falling);
  return vec2f(mix(v.x, v.y, e), (v.y - v.x) * de / (1. - start));
}

// Two neighbouring lines, each led by its rounded middle. Return the strength
// above its mean and the drop in strength toward the water below.
fn realRank(p: vec2f, seed: f32, lead: f32, crisp: f32) -> vec2f {
  let x = p.x - .5;
  let i = floor(x);
  let f = x - i;
  let a = realLine(i + seed, p.y + 7. * hash(i + seed) + 1.5 * lead * f * f, crisp);
  let b = realLine(i + 1. + seed, p.y + 7. * hash(i + 1. + seed) + 1.5 * lead * (1. - f) * (1. - f), crisp);
  let v = mix(a, b, f * f * (3. - 2. * f));
  return vec2f(v.x - .25, -v.y);
}

// How much of one size of mark survives a pixel this wide, in cells.
fn realKeep(cells: f32) -> f32 {
  return 1. - smoothstep(.3, 1.15, cells);
}

// Marks that pass in a third of a frame blur along the fall, as on film.
// Finer ones would flicker instead of falling. In flights.
fn realShutter() -> f32 {
  return 1. / (180. * g.physics.z);
}

// Metres along the lip, flights from it and age in flights. Pixel is the width
// of a pixel in metres and the shutter. Weights are strands, columns and
// clumps. Form is the height to suggest in metres and the clump size.
fn realWater(track: f32, run: f32, age: f32, pixel: vec2f, weights: vec3f, form: vec2f) -> RealWater {
  let stage = realStage(age, form.x);
  let tall = realTallness(form.x);
  let size = realOctave(form);
  // One flight of release phase spans 12.8 t metres here.
  let blur = max(pixel.x / (12.8 * max(.05, age)), pixel.y);
  let drift = realDrift(track, run);
  let still = realLane(track, run, drift);
  let patches = drift.wz + .5;
  let fray =
    (realGrain(carried(vec2f(23. * track + 4., 111. * run + 19.), FRAYS)) - .5) * realKeep(
      max(23. * pixel.x, 111. * blur),
    );
  // Bundles of strands run ahead and give each front round lobes. The folds
  // of the noise point up, into the notches between them. A lobe deeper than
  // its width turns into a fang, so the shifts stay small.
  let sway = .3 * drift.x * age * age;
  let strand = 2. * realGrain(carried(vec2f(17. * track + 31. + 2. * sway, 13. * run + 7.), BUNDLES)).r - 1.;
  let lobe = stage * (sqrt(strand * strand + .025) - .35);
  let at =
    vec2f(
      track + sway + .05 * stage * fray.x,
      run + .013 * stage * fray.y + .027 * drift.y - .015 * lobe / exp2(1.0704 * (size.x + size.z)),
    );
  let lead = stage * (.15 + .7 * patches.x);
  let crisp = mix(1., .1 + .5 * patches.y, stage);
  // Two octaves of clumps. Each leads in patches of its own, so sizes stay
  // mixed, and large ones form later. All of it has to agree where the small
  // octave of one size becomes the large octave of the next, or a slider pops.
  let large = CLUMP * size.y;
  let small = large * 2.1;
  let own = select(patches, patches.yx, size.x - 2. * floor(.5 * size.x) > .5);
  let share =
    vec2f(cos(1.5708 * size.z), sin(1.5708 * size.z))
      * smoothstep(vec2f(.075, 0.) + .075 * size.z, vec2f(.7, .6) + .1 * size.z, vec2f(stage))
      * mix(vec2f(1.), .2 + 1.6 * own, stage)
      * vec2f(
        realKeep(max(large.x * pixel.x, large.y * blur)),
        realKeep(max(small.x * pixel.x, small.y * blur)),
      );
  let heap =
    fray.z * (1. - .4 * stage)
      + share.x * realRank(carried(at * large, LARGE_CLUMPS), 83. + 64. * size.x, lead, crisp)
      + share.y * realRank(carried(at * small, SMALL_CLUMPS), 147. + 64. * size.x, lead, crisp);
  // A rare heavy clump turns opaque. It must not turn into a white blot.
  let mass = heap.x / (1. + .6 * max(0., heap.x));
  // The clumps push the sides of a column out and in.
  let core = .5 + still.x + .4 * still.y;
  let lane = smoothstep(.33, .65, core + stage * (.12 + .3 * weights.z) * mass * smoothstep(.22, .42, core));
  let parted = mix(smoothstep(.0, .8, stage), 1., .72 * tall * smoothstep(.02, .3, age));
  let steady = 4.5 * still.x * parted * weights.y + 4. * still.y * (1. - .3 * stage) * weights.x;
  let body = pow(.14 + .86 * lane, parted * weights.y);
  // The sheet leaves the lip as even as the river that feeds it.
  let density = body * exp2(smoothstep(.0, .14, age) * (steady + 1.6 * mass * weights.z));
  return
    RealWater(
      1. - exp(-.62 * density),
      lane,
      sat(.8 * heap.y),
      stage * (1. - .6 * lane),
      density,
      sat(.5 + 1.7 * still.y + .5 * still.x),
      sat(.5 + .6 * fray.y + .4 * fray.w),
      sat(.5 + mass),
    );
}

// The pattern for other layers: thickness, strength of the broad column,
// clump front and readiness to tear, all 0 to 1. Any shader stage may call
// it. It does not depend on the amounts of the sliders, only on the height
// and the clump size, so scale the result by your own setting.
fn realLump(track: f32, run: f32, age: f32) -> vec4f {
  let w = realWater(track, run, age, vec2f(0., realShutter()), vec3f(1.), vec2f(g.realLand.y, g.realClump.z));
  return vec4f(w.thick, w.lane, w.front, w.tear);
}

// What the strand noise of the older shading fades to, how far, and the
// thickness for the white water light. An even sheet keeps 0, 0 and 1.
var<private> realNow = vec3f(0., 0., 1.);

// The older shading trades its thin strands for wider ones and breaks them up
// along with the clumps. Return its strands, fine marks and clumps. The white
// water light takes the thickness instead, so there thin strands only fade.
fn realMarks(marks: vec3f, water: RealWater, form: vec3f, age: f32) -> vec3f {
  let older = 1. - whiteLight();
  let stage = realStage(age, g.realLand.y);
  let wide = min(1., form.x) * max(stage, .8 * realTallness(g.realLand.y) * smoothstep(.02, .25, age));
  let lumps = older * stage * form.z;
  // Without clumps the fibres follow the wider strands instead.
  let fibre = mix(water.strand, water.mass, stage * form.z * (2. - form.z));
  realNow = vec3f(mix(.5, fibre, older), .6 * max(wide, lumps), water.density);
  return mix(marks, vec3f(water.strand, water.grit, water.mass), vec3f(older * wide, older * wide, lumps));
}

// A jet narrower than a few columns has no room to part. It frays instead.
fn realRoom() -> f32 {
  return smoothstep(.8, 3.8, g.jetSection.x);
}

// Weights of strands, columns and clumps in the falling water of a scene.
// Real falls below some 8 m have no clumps. The older shading marks a clump
// twice, in its strands and in its opacity, so it takes fewer.
fn realForm() -> vec3f {
  if (!realFalls) {
    return vec3f(0.);
  }
  let clumps = realTallness(g.realLand.y) * mix(.4, .7, whiteLight());
  return
    vec3f(g.realBody.w, g.realClump.x * realRoom(), g.realClump.y * clumps) * openWater() * (1. - whiteIce());
}

// Loosen a straight cut between two streams. Lumps and strands push its
// sides about. Return the shift along the lip in metres.
fn realCut(water: RealWater, form: vec3f) -> f32 {
  return (.1 * (water.mass - .5) + .5 * (water.strand - .5)) * min(1., max(form.x, max(form.y, form.z)));
}

// Light returned by a thin white film against the light it blocks. Both
// come from the scattering depth, so a gap turns dark by showing the rock.
fn realFilm(depth: f32) -> f32 {
  return depth / ((depth + 2.) * (1. - exp(-depth)));
}
