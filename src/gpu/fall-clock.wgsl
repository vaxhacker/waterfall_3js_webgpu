// The clocks of the falls. A scene may stay open for days, and a 32-bit number
// counts a week of falling water in steps longer than a picture. So each clock
// comes in two parts, whole blocks of 512 and what is over them. A Fallen is a
// number with such a clock in it: `over`, and `marks` times 512 for each block.
//
// Only `clockWithin` turns one into a plain number. A pattern that works with
// `over` on its own jumps every few minutes. tests/long-clock.test.mjs looks for
// that, and for shaders that read the clocks of the falls past fallFlight and
// the functions beside it in common.wgsl.
struct Fallen {
  over: f32,
  marks: f32,
  blocks: f32,
}

// Where a clock stands in a pattern that comes round after a period. Whole
// rounds in the blocks drop out, so that fine marks are still exact in a week.
fn clockWithin(f: Fallen, period: f32) -> f32 {
  // At 604800 seconds f32 spacing is 2^(19−23) s = 62.5 ms. Of the next 60 steps
  // at 60 Hz, clockWhole repeats 44 times. With period 1 all 60 advance here.
  // Each whole cycle per block contributes an integer number of cycles in total.
  // Removing it before multiplying by blocks keeps the small remainder. Adding
  // over last preserves the phase but can leave the result outside [0, period).
  return f.over + period * fract(f.blocks * fract(f.marks * (512. / period)));
}

// All of it, for a pattern that never comes round. After a week that is coarse.
fn clockWhole(f: Fallen) -> f32 {
  return f.over + 512. * f.blocks * f.marks;
}

fn clockPaced(f: Fallen, rate: f32) -> Fallen {
  return Fallen(f.over * rate, f.marks * rate, f.blocks);
}

fn clockLater(f: Fallen, by: f32) -> Fallen {
  return Fallen(f.over + by, f.marks, f.blocks);
}

// In cells of the noise, with this many to a unit of the clock.
fn clockCells(f: Fallen, rate: f32, by: f32) -> f32 {
  return clockWithin(Fallen(f.over * rate + by, f.marks * rate, f.blocks), 512.);
}

// The same as an angle.
fn clockAngle(f: Fallen, rate: f32, by: f32) -> f32 {
  return clockWithin(Fallen(f.over * rate + by, f.marks * rate, f.blocks), 6.2831853);
}

// In rounds of this length. Only the fraction counts.
fn clockRounds(f: Fallen, length: f32) -> f32 {
  return clockWithin(Fallen(f.over / length, f.marks / length, f.blocks), 1.);
}

// Two numbers with the same clock.
fn clockSum(a: Fallen, b: Fallen) -> Fallen {
  return Fallen(a.over + b.over, a.marks + b.marks, a.blocks);
}

// Between two stands of the same clock.
fn clockBetween(a: Fallen, b: Fallen, share: f32) -> Fallen {
  return Fallen(mix(a.over, b.over, share), a.marks, a.blocks);
}

// A place in a picture that lies along the falling water, across and down.
struct FallCells {
  x: f32,
  y: Fallen,
}

fn fallScaled(p: FallCells, by: vec2f) -> FallCells {
  return FallCells(p.x * by.x, clockPaced(p.y, by.y));
}

fn fallMoved(p: FallCells, by: vec2f) -> FallCells {
  return FallCells(p.x + by.x, clockLater(p.y, by.y));
}

fn fallAt(p: FallCells) -> vec2f {
  return vec2f(p.x, clockWithin(p.y, 512.));
}

// For a noise that adds finer copies of itself. With two decimals in their scale
// all of them come round again after this many cells.
fn fallAtOctaves(p: FallCells) -> vec2f {
  return vec2f(p.x, clockWithin(p.y, 51200.));
}

// The same where the clock moves the picture both ways.
struct DriftCells {
  x: Fallen,
  y: Fallen,
}

// This many cells along x and y for each unit of the clock, from a place at rest.
fn drifting(start: vec2f, clock: Fallen, by: vec2f) -> DriftCells {
  return
    DriftCells(clockLater(clockPaced(clock, by.x), start.x), clockLater(clockPaced(clock, by.y), start.y));
}

fn driftScaled(p: DriftCells, by: vec2f) -> DriftCells {
  return DriftCells(clockPaced(p.x, by.x), clockPaced(p.y, by.y));
}

fn driftMoved(p: DriftCells, by: vec2f) -> DriftCells {
  return DriftCells(clockLater(p.x, by.x), clockLater(p.y, by.y));
}

fn driftAt(p: DriftCells) -> vec2f {
  return vec2f(clockWithin(p.x, 512.), clockWithin(p.y, 512.));
}
