struct Step {
  mesh:vec4f,   // grid side, dt, Courant number squared, damping
  forcing:vec4f,// time, discharge, capillarity, mean waterline
  input:vec4f,  // impulses, wind, projected speed before evaporation, ice
  extent:vec4f, // basin side, origin, current, impact strength
  hydraulics:vec4f,
  span:vec4f,axis:vec4f,
  jets:vec4f, // independent side jets, shape mix, flare, gather
  ribbons:vec4f, // same ribbon count, gap, twist and pleat as the sheet
  bubble:vec4f, // gas feed, liquid retained per step, breaking, renewal
  surface:vec4f, // splash feed, wave speed, vortex draw, wet foam mix
  vortex:vec4f, // position, radius and tangential speed
  fallNotches:vec4f,
  rockLand:array<vec4f,3>,
}
@group(0) @binding(0) var<uniform> u:Step;
@group(0) @binding(1) var<storage,read> src:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> dst:array<vec4f>;
@group(0) @binding(3) var<storage,read> hits:array<vec4f>;
@group(0) @binding(4) var<storage,read> bed:array<u32>;
struct FrameForcing {
  section:vec4f, // number of cords, roll, neck, footprint
  transfer:vec4f, // liquid share, pressure gain, flights of the beads after the last step and their rate
  beads:vec4f, // whole blocks of those flights, the time after the last step
  world:vec4f, // topology, struck rock, evaporation and rainfall rates
  strikes:array<vec4f,8>,
}
@group(0) @binding(5) var<uniform> frame:FrameForcing;
// waterBuffer in water-boundary.ts. Standalone grids may supply just
// the first plane. Structures below or above the water leave it open.
fn column(q:vec2i)->f32 {
  let i=u32(q.y*256+q.x);
  let base=bitcast<f32>(bed[i]);
  if(arrayLength(&bed)<212992u){return base;}
  let mask=bed[196608u+i/4u];
  if(((mask>>((i%4u)*8u))&255u)!=0u){return u.forcing.w+1.;}
  let low=bitcast<f32>(bed[65536u+i]);
  let high=bitcast<f32>(bed[131072u+i]);
  return select(base,max(base,high),low<=u.forcing.w);
}
fn terrainCell(p:vec2i)->vec2i {
  return clamp((p*256+vec2i(i32(u.mesh.x)/2))/i32(u.mesh.x),vec2i(0),vec2i(255));
}
fn ground(p:vec2i)->f32 {return column(terrainCell(p));}
fn wall(q:vec2i)->f32 {
  if(any(q<vec2i(0))||any(q>vec2i(255))){return 0.;}
  return select(0.,1.,column(q)>u.forcing.w);
}
// Evaluate on the terrain lattice, irrespective of wave quality.
fn steer(p:vec2i,v:vec2f)->vec2f {
  if(frame.world.x==2.||frame.world.x==4.){return v;}
  let q=terrainCell(p);
  let e=vec2i(1,0);
  let s=vec2i(0,1);
  let plus=vec2f(wall(q+e),wall(q+s));
  let minus=vec2f(wall(q-e),wall(q-s));
  let a=wall(q+e+s)-wall(q-e-s);
  let b=wall(q-e+s)-wall(q+e-s);
  let n=plus-minus+.5*vec2f(a-b,a+b);
  let along=v-n*max(0.,dot(v,n))/max(1.,dot(n,n));
  return along*(vec2f(1.)-select(minus,plus,along>vec2f(0.)));
}
fn address(p:vec2i)->vec2i {
  let n=i32(u.mesh.x);
  var q=p;
  if(frame.world.x==2. || frame.world.x==4.){
    if(q.y<0 || q.y>=n){q.x=n-1-q.x;}
    if(frame.world.x==4.){q.x=clamp(q.x,0,n-1);}
    q=(q+vec2i(n))%vec2i(n);
  } else {
    q=clamp(q,vec2i(0),vec2i(n-1));
  }
  return q;
}
// The capillary stencil reaches two cells. Mirror both samples at a solid
// first neighbour so the wide stencil cannot jump through a thin obstacle.
fn neighbors(p:vec2i,d:vec2i,center:f32,hasBed:bool)->vec2f {
  let a=address(p+d);
  if(hasBed && ground(a)>u.forcing.w){return vec2f(center);}
  let b=address(p+2*d);
  let n=i32(u.mesh.x);
  let near=src[a.y*n+a.x].x;
  if(hasBed && ground(b)>u.forcing.w){return vec2f(near,center);}
  return vec2f(near,src[b.y*n+b.x].x);
}
// First-order upwind transport. The source stencil shares the boundary
// transform with the wave solver. A blocked port returns the center value.
// Advect total foam and the liquid carried by that foam as two
// extensive quantities. Averaging age directly would make a newly
// occupied cell inherit the zero history of the surrounding clear water.
fn foamMass(value:vec4f)->vec2f{
  return max(0.,value.z)*vec2f(1.,foamLiquid(value.w));
}
fn upstream(p:vec2i,center:vec2f)->vec2f{
  let a=address(p);
  let value=src[a.y*i32(u.mesh.x)+a.x];
  let closed=frame.world.x!=2.&&frame.world.x!=4.&&ground(a)>u.forcing.w;
  return select(foamMass(value),center,value.z<0.||closed);
}
fn drift(p:vec2i,center:vec2f,coord:vec2f,q:vec2f,radius:f32,t:f32,flow:f32)->vec2f {
  if(u.hydraulics.y<=0.){return center;}
  let travel=foamCurrent(coord,q,t,flow,u.axis.xy,vec2f(radius,u.axis.z),
                         u.hydraulics.z,u.extent.z,u.vortex,u.surface.z,u.surface.w);
  let branch=runoffCurrent(coord,sqrt(flow),u.jets.x,frame.strikes,u.rockLand);
  let cells=steer(p,travel+branch)*(u.hydraulics.y*u.mesh.y*u.mesh.x/u.extent.x);
  // Give the center at least 5% of the weight even on the finest grid.
  let w=abs(cells)/max(1.,dot(abs(cells),vec2f(1./.95)));
  let dir=vec2i(sign(cells));
  let west=upstream(p-vec2i(dir.x,0),center);
  let south=upstream(p-vec2i(0,dir.y),center);
  return center+w.x*(west-center)+w.y*(south-center);
}
// A strike pushes water sideways. A purely downward velocity impulse
// drains a closed pool with every skip. Use the discrete Laplacian of
// the pressure footprint. Each shared face transfers equal and opposite
// momentum, even at a sub-cell center or next to an irregular shoreline.
fn pressureAt(p:vec2i,hit:vec4f,ds:f32,width2:f32)->f32 {
  let offset=(vec2f(p)-.5*u.mesh.x)*ds+vec2f(0.,u.extent.y)-hit.xy;
  return exp(-dot(offset,offset)/width2);
}
fn transfer(p:vec2i,hit:vec4f,ds:f32,width2:f32,center:f32,hasBed:bool)->f32 {
  if(any(p<vec2i(0))||any(p>=vec2i(i32(u.mesh.x)))){return 0.;}
  if(hasBed && ground(p)>u.forcing.w){return 0.;}
  return pressureAt(p,hit,ds,width2)-center;
}
@compute @workgroup_size(8,8)
fn integrate(@builtin(global_invocation_id) gid:vec3u){
  let p=vec2i(gid.xy);
  let idx=gid.y*u32(u.mesh.x)+gid.x;
  let prev=src[idx];
  let d=vec2i(1,0);
  let hasBed=frame.world.x!=2. && frame.world.x!=4.;
  let stencil=neighbors(p,-d,prev.x,hasBed)+neighbors(p,d,prev.x,hasBed)
             +neighbors(p,-d.yx,prev.x,hasBed)+neighbors(p,d.yx,prev.x,hasBed)-4.*prev.x;
  let lap=stencil.x;
  let far=stencil.y;
  let dt=u.mesh.y;
  let coord=(vec2f(p)/u.mesh.x-0.5)*u.extent.x+vec2f(0.,u.extent.y);
  let t=u.forcing.x;
  let flow=u.forcing.y;
  let q=landing(coord,u.input.y,u.input.z,u.input.w,u.span,u.axis);
  let radius=landingRadius(u.input.z,u.input.w,u.span);
  let lane=impactLane(q,radius,u.axis,u.ribbons,u.jets.y,u.fallNotches);
  let pulse=landingPulse(coord.x,lane.x,t);
  let across=lane.x-.17*u.hydraulics.w*pulse.x;
  let main=lane.y*exp(-across*across*3.8-pow(abs(q.x),6.))*max(.19,1.+.52*u.hydraulics.w*pulse.x);
  var impact=main;
  if(frame.transfer.x>0. && flow>0.){
    // Replace a broad forcing band with separated circular disturbances.
    // Merge neighbouring footprints when the grid cannot resolve the gap.
    var contact=0.;
    if(abs(q.x)<1.14 && abs(q.y)*u.axis.z<2.6){
      let flights=frame.transfer.z+(t-frame.beads.y)*frame.transfer.w;
      let phase=clockPaced(Fallen(1.-flights,1.,-frame.beads.x),1.18);
      let tension=sqrt(clamp(u.forcing.z*(12500./485.),0.,1.));
      let pack=vec4f(frame.section.xy,frame.section.z*tension,frame.section.w);
      let offset=landing(coord+vec2f(0.,.12),u.input.y,u.input.z,u.input.w,u.span,u.axis);
      let foot=silverFoot(offset,radius,u.axis.z,u.extent.x/u.mesh.x,phase,pack);
      let r2=dot(foot.xy,foot.xy)/(foot.z*foot.z);
      contact=foot.w*exp(-.89*r2);
    }
    impact=mix(main,frame.transfer.y*(.22*main+1.9*contact),frame.transfer.x);
  }
  // Water that strikes the author's rock no longer lands straight below the
  // lip. It reaches the pool where it runs off.
  if(frame.world.y>0.&&flow>0.){
    impact=impact*(1.-divertedShare(q.x,frame.strikes))+strikePressure(coord,u.axis,t,frame.strikes).x;
  }
  var runoff=0.;
  if(u.jets.x>0.){
    if(flow>0.){impact=max(impact,sidePressure(q,radius,u.axis,u.jets,t,u.rockLand).x);}
    runoff=rockPressure(coord,u.axis,u.jets,t,u.rockLand).x;
  }
  var v=prev.y+(lap+u.forcing.z*(4.*lap-far))*u.mesh.z/dt;
  v+=flow*u.extent.w*impact*pulse.y*dt*18.;
  v+=runoff*u.extent.w*pulse.y*dt*18.;
  var carried=foamMass(prev);
  // Even empty cells must read their upstream neighbours after cutoff.
  // Otherwise the front of a detached raft freezes at the old boundary.
  if(flow>0.||carried.x>0.||u.extent.z!=0.||u.vortex.w!=0.){
    carried=drift(p,carried,coord,q,radius,t,flow);
  }
  let ds=u.extent.x/u.mesh.x;
  let rising=smoothstep(.064,.42,max(0.,v)/max(.001,u.surface.y));
  let curvature=smoothstep(.031,.46,-lap/ds);
  let breaker=u.bubble.z*rising*curvature;
  let source=clamp(u.bubble.x*(impact*min(1.,flow)+runoff+breaker),0.,1.);
  // The capillary coefficient is σ / 12500 in this stencil. Exposed
  // films rupture at a crest. Below the breaking threshold a transported
  // raft retains the authored exponential lifetime exactly.
  let exposed=1.-clamp(carried.y/max(1.e-6,carried.x),0.,1.);
  let fragile=.00576/(.00576+u.forcing.z);
  let rupture=1.78*fragile*exposed*rising*curvature*u.surface.w;
  let remainder=carried.x*exp(-dt*(1./u.hydraulics.x+rupture));
  var foam=max(remainder,source);
  let saturation=clamp(carried.y/max(.000001,carried.x),0.,1.)*u.bubble.y;
  let dry=remainder*(1.-saturation)*exp(-dt*source*u.bubble.w);
  // Integer spans stay exact in f32. The low six bits hold this tick's
  // length. Other ticks share the upload, never the pressure impulse.
  let span=u32(u.input.x);
  let first=span>>6u;
  for(var i=0u;i<(span&63u);i++){
    let hit=hits[first+i];
    let delta=coord-hit.xy;
    let r2=max(1.e-8,hit.w*hit.w);
    let width2=max(ds*ds,1.8*r2);
    let distance2=dot(delta,delta);
    if(distance2>25.*width2){continue;}
    let center=pressureAt(p,hit,ds,width2);
    let lift=transfer(p-d,hit,ds,width2,center,hasBed)+transfer(p+d,hit,ds,width2,center,hasBed)
            +transfer(p-d.yx,hit,ds,width2,center,hasBed)+transfer(p+d.yx,hit,ds,width2,center,hasBed);
    // Match the center speed of a resolved strike. Spread sub-cell
    // impulses across a cell without magnifying tiny rain impacts.
    let response=min(1.,1.8*r2/width2)/max(1.e-6,4.*(1.-exp(-ds*ds/width2)));
    v+=hit.z*lift*response;
    foam+=exp(-distance2/r2)*abs(hit.z)*.53*u.bubble.x*u.surface.x;
  }
  // Exact solution of a wetting/drying film over this substep.
  let rate=frame.world.z+frame.world.w;
  let saturationFilm=frame.world.w/max(.000001,rate);
  let remaining=mix(saturationFilm,rockWetness(prev.w),exp(-dt*rate));
  let wet=max(remaining,min(1.,foam*2.));
  let liquid=select(0.,1.-dry/max(.000001,foam),foam>.000001);
  if(hasBed && ground(p)>u.forcing.w){
    // Foam is nonnegative on water. A negative sentinel exports the same
    // shoreline to the surface shader without an additional GPU buffer.
    dst[idx]=vec4f(0.,0.,-1.,foamState(wet,0.));
    return;
  }
  let edge=select(smoothstep(.39,.5,max(abs(coord.x),abs(coord.y-u.extent.y))/u.extent.x),0.,frame.world.x==2. || frame.world.x==4.);
  v*=exp(-dt*(u.mesh.w+edge*7.));
  dst[idx]=vec4f(clamp(prev.x+dt*v,-0.65,0.65),v,min(1.,foam),foamState(wet,liquid));
}
