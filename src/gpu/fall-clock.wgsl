// The clocks of the falls. A scene may stay open for days, and a 32-bit number
// counts a week of falling water in steps longer than a picture. So each clock
// comes in two parts, whole blocks of 512 and what is over them. A Fallen is a
// number with such a clock in it: `over`, and `marks` times 512 for each block. The
// second pair of marks and blocks is for a sum of two clocks.
//
// Only `clockWithin` turns one into a plain number. A pattern that works with
// `over` on its own jumps every few minutes. tests/long-clock.test.mjs looks for
// that, and for shaders that read the clocks of the falls past fallFlight and
// the functions beside it in common.wgsl.
struct Fallen{over:f32,marks:vec2f,blocks:vec2f}
// Where a clock stands in a pattern that comes round after a period. Whole
// rounds in the blocks drop out, so that fine marks are still exact in a week.
fn clockWithin(f:Fallen,period:f32)->f32{
  return f.over+period*fract(dot(f.blocks,fract(f.marks*(512./period))));
}
fn clockPaced(f:Fallen,rate:f32)->Fallen{return Fallen(f.over*rate,f.marks*rate,f.blocks);}
fn clockLater(f:Fallen,by:f32)->Fallen{return Fallen(f.over+by,f.marks,f.blocks);}
// In cells of the noise, with this many to a unit of the clock.
fn clockCells(f:Fallen,rate:f32,by:f32)->f32{return clockWithin(Fallen(f.over*rate+by,f.marks*rate,f.blocks),512.);}
// The same as an angle.
fn clockAngle(f:Fallen,rate:f32,by:f32)->f32{return clockWithin(Fallen(f.over*rate+by,f.marks*rate,f.blocks),6.2831853);}
// In rounds of this length. Only the fraction counts.
fn clockRounds(f:Fallen,length:f32)->f32{return clockWithin(Fallen(f.over/length,f.marks/length,f.blocks),1.);}
// Two numbers with the same clock.
fn clockSum(a:Fallen,b:Fallen)->Fallen{return Fallen(a.over+b.over,a.marks+b.marks,a.blocks);}
// Between two stands of the same clock.
fn clockBetween(a:Fallen,b:Fallen,share:f32)->Fallen{return Fallen(mix(a.over,b.over,share),a.marks,a.blocks);}
// Two clocks side by side, so that a sum can hold some of both.
fn clockBeside(a:Fallen,b:Fallen)->array<Fallen,2>{
  let blocks=vec2f(a.blocks.x,b.blocks.x);
  return array<Fallen,2>(Fallen(a.over,vec2f(a.marks.x,0.),blocks),Fallen(b.over,vec2f(0.,b.marks.x),blocks));
}

// A place in a picture that lies along the falling water, across and down.
struct FallCells{x:f32,y:Fallen}
fn fallScaled(p:FallCells,by:vec2f)->FallCells{return FallCells(p.x*by.x,clockPaced(p.y,by.y));}
fn fallMoved(p:FallCells,by:vec2f)->FallCells{return FallCells(p.x+by.x,clockLater(p.y,by.y));}
fn fallAt(p:FallCells)->vec2f{return vec2f(p.x,clockWithin(p.y,512.));}
// The same where the clock moves the picture both ways.
struct DriftCells{x:Fallen,y:Fallen}
fn resting(at:f32)->Fallen{return Fallen(at,vec2f(0.),vec2f(0.));}
fn driftResting(p:vec2f)->DriftCells{return DriftCells(resting(p.x),resting(p.y));}
// This many cells along x and y for each unit of the clock, from a place at rest.
fn drifting(start:vec2f,clock:Fallen,by:vec2f)->DriftCells{
  return DriftCells(clockLater(clockPaced(clock,by.x),start.x),clockLater(clockPaced(clock,by.y),start.y));
}
fn driftScaled(p:DriftCells,by:vec2f)->DriftCells{return DriftCells(clockPaced(p.x,by.x),clockPaced(p.y,by.y));}
fn driftMoved(p:DriftCells,by:vec2f)->DriftCells{return DriftCells(clockLater(p.x,by.x),clockLater(p.y,by.y));}
fn driftAt(p:DriftCells)->vec2f{return vec2f(clockWithin(p.x,512.),clockWithin(p.y,512.));}
