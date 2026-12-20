struct Step {
  mesh:vec4f,   // grid side, dt, Courant number squared, damping
  forcing:vec4f,// time, discharge, capillarity, topology
  input:vec4f,  // impulses, wind, square root of normalized arrival flow, ice
  extent:vec4f, // basin side, origin, current, impact strength
  hydraulics:vec4f,
  span:vec4f,axis:vec4f,
  jets:vec4f, // independent side jets, shape mix, flare, gather
  ribbons:vec4f, // same ribbon count, gap, twist and pleat as the sheet
}
@group(0) @binding(0) var<uniform> u:Step;
@group(0) @binding(1) var<storage,read> src:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> dst:array<vec4f>;
@group(0) @binding(3) var<storage,read> hits:array<vec4f>;
@group(0) @binding(4) var<storage,read> bed:array<f32>;
fn ground(p:vec2i)->f32 {
  let q=clamp((p*256+vec2i(i32(u.mesh.x)/2))/i32(u.mesh.x),vec2i(0),vec2i(255));
  return bed[q.y*256+q.x];
}
fn address(p:vec2i)->vec2i {
  let n=i32(u.mesh.x);
  var q=p;
  if(u.forcing.w==2. || u.forcing.w==4.){
    if(q.y<0 || q.y>=n){q.x=n-1-q.x;}
    if(u.forcing.w==4.){q.x=clamp(q.x,0,n-1);}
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
  if(hasBed && ground(a)>0.){return vec2f(center);}
  let b=address(p+2*d);
  let n=i32(u.mesh.x);
  let near=src[a.y*n+a.x].x;
  if(hasBed && ground(b)>0.){return vec2f(near,center);}
  return vec2f(near,src[b.y*n+b.x].x);
}
// First-order upwind transport. The source stencil shares the boundary
// transform with the wave solver. A blocked port returns the center value.
fn upstream(p:vec2i,center:f32)->f32{
  let a=address(p);
  let value=src[a.y*i32(u.mesh.x)+a.x].z;
  return select(value,center,value<0.);
}
fn drift(p:vec2i,center:f32,q:vec2f,t:f32,flow:f32)->f32 {
  if(u.hydraulics.y<=0.){return center;}
  let tangent=u.axis.xy;
  let downstream=vec2f(-tangent.y,tangent.x);
  let spread=clamp(q.x,-1.,1.);
  let outward=clamp(q.y*4.+.54,-.48,1.);
  let reach=1./(1.+.43*dot(q,q));
  let eddy=u.hydraulics.z*vec2f(
    sin(6.3*q.x+1.15*t+q.y)*cos(3.24*q.y-1.1*t),
    -cos(6.3*q.x+1.15*t+q.y)*sin(3.24*q.y-1.1*t));
  let slip=sqrt(flow)*reach*(vec2f(.87*spread,outward*1.51)+.84*eddy);
  let travel=tangent*slip.x+downstream*(slip.y+u.extent.z);
  let cells=travel*(u.hydraulics.y*u.mesh.y*u.mesh.x/u.extent.x);
  // Give the center at least 5% of the weight even on the finest grid.
  let w=abs(cells)/max(1.,dot(abs(cells),vec2f(1./.95)));
  let dir=vec2i(sign(cells));
  let ports=vec2f(upstream(p-vec2i(dir.x,0),center),upstream(p-vec2i(0,dir.y),center));
  return center+dot(w,ports-center);
}
@compute @workgroup_size(8,8)
fn integrate(@builtin(global_invocation_id) gid:vec3u){
  let p=vec2i(gid.xy);
  let idx=gid.y*u32(u.mesh.x)+gid.x;
  let prev=src[idx];
  let d=vec2i(1,0);
  let hasBed=u.forcing.w!=2. && u.forcing.w!=4.;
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
  let lane=impactLane(q,radius,u.axis,u.ribbons,u.jets.y);
  let pulse=landingPulse(coord.x,lane.x,t);
  let across=lane.x-.17*u.hydraulics.w*pulse.x;
  let main=lane.y*exp(-across*across*3.8-pow(abs(q.x),6.))*max(.19,1.+.52*u.hydraulics.w*pulse.x);
  var impact=main;
  if(flow>0.&&u.jets.x>0.){
    impact=max(main,sidePressure(q,radius,u.axis,u.jets,t).x);
  }
  var v=prev.y+(lap+u.forcing.z*(4.*lap-far))*u.mesh.z/dt;
  v+=flow*u.extent.w*impact*pulse.y*dt*18.;
  var carried=max(0.,prev.z);
  if(flow>0.||carried>0.){carried=drift(p,carried,q,t,flow);}
  var foam=max(carried*exp(-dt/u.hydraulics.x),impact*min(1.,flow));
  for(var i=0u;i<u32(u.input.x);i++){
    let hit=hits[i];
    let delta=coord-hit.xy;
    let pulse=exp(-dot(delta,delta)/(hit.w*hit.w));
    v-=pulse*hit.z;
    foam+=pulse*abs(hit.z)*0.53;
  }
  let wet=max(prev.w*exp(-dt*0.24),min(1.,foam*2.));
  if(hasBed && ground(p)>0.){
    // Foam is nonnegative on water. A negative sentinel exports the same
    // shoreline to the surface shader without an additional GPU buffer.
    dst[idx]=vec4f(0.,0.,-1.,wet);
    return;
  }
  let edge=select(smoothstep(.39,.5,max(abs(coord.x),abs(coord.y-u.extent.y))/u.extent.x),0.,u.forcing.w==2. || u.forcing.w==4.);
  v*=exp(-dt*(u.mesh.w+edge*7.));
  dst[idx]=vec4f(clamp(prev.x+dt*v,-0.65,0.65),v,min(1.,foam),wet);
}
