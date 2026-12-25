// A grid cell stays four words. Height, velocity and air coverage keep
// full precision, including the negative shoreline marker. Word four
// holds two normalized channels. Offset the upper word so that every
// stored pattern is a normal float (or the all-zero clear value).
fn foamState(wet:f32,liquid:f32)->f32 {
 let film=u32(round(65535.*clamp(wet,0.,1.)));
 let fraction=u32(round(16383.*clamp(liquid,0.,1.)));
 return bitcast<f32>(film|((8192u+fraction)<<16u));
}
fn rockWetness(state:f32)->f32 {
 return f32(bitcast<u32>(state)&65535u)*(1./65535.);
}
fn foamLiquid(state:f32)->f32{
 let code=bitcast<u32>(state)>>16u;
 return max(0.,f32(code)-8192.)*(1./16383.);
}

// One velocity field for transport and the sub-grid detail on the rafts.
// Work in the jet basis, then add the local pool vortex in world units.
fn foamCurrent(coord:vec2f,q:vec2f,t:f32,flow:f32,axis:vec2f,curl:f32,current:f32,
               whirl:vec4f,draw:f32,film:f32)->vec2f{
  let tangent=axis;
  let downstream=vec2f(-tangent.y,tangent.x);
  let spread=clamp(q.x,-1.,1.);
  let outward=clamp(q.y*4.+.54,-.48,1.);
  let reach=1./(1.+.43*dot(q,q));
  let eddy=curl*vec2f(
    sin(6.3*q.x+1.15*t+q.y)*cos(3.24*q.y-1.1*t),
    -cos(6.3*q.x+1.15*t+q.y)*sin(3.24*q.y-1.1*t));
  let slip=sqrt(flow)*reach*(vec2f(.87*spread,outward*1.51)+.84*eddy);
  var travel=tangent*slip.x+downstream*(slip.y+current);
  if(whirl.w!=0.){
    let r=(coord-whirl.xy)/whirl.z;
    let swirl=whirl.w*vec2f(-r.y,r.x)-draw*r;
    travel+=swirl*exp(.5*(1.-dot(r,r)))*film;
  }
  return travel;
}
