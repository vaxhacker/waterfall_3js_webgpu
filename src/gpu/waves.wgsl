struct Step {
  mesh:vec4f,   // grid side, dt, Courant number squared, damping
  forcing:vec4f,// time, discharge, capillarity, topology
  input:vec4f,
  extent:vec4f,  // impulses, wind, lip width, projection
  hydraulics:vec4f,
}
@group(0) @binding(0) var<uniform> u:Step;
@group(0) @binding(1) var<storage,read> src:array<vec4f>;
@group(0) @binding(2) var<storage,read_write> dst:array<vec4f>;
@group(0) @binding(3) var<storage,read> hits:array<vec4f>;
@group(0) @binding(4) var<storage,read> bed:array<f32>;
fn ground(p:vec2i)->f32 {
  let q=clamp(p*256/i32(u.mesh.x),vec2i(0),vec2i(255));
  return bed[q.y*256+q.x];
}
fn height(p:vec2i,center:f32)->f32 {
  let n=i32(u.mesh.x);
  var q=p;
  if(u.forcing.w==2. || u.forcing.w==4.){
    if(q.y<0 || q.y>=n){q.x=n-1-q.x;}
    if(u.forcing.w==4.){q.x=clamp(q.x,0,n-1);}
    q=(q+vec2i(n))%vec2i(n);
  } else {
    q=clamp(q,vec2i(0),vec2i(n-1));
  }
  // Solid neighbors mirror the center height (zero normal flux).
  if(u.forcing.w!=2. && u.forcing.w!=4. && ground(q)>0.){return center;}
  return src[q.y*n+q.x].x;
}
@compute @workgroup_size(8,8)
fn integrate(@builtin(global_invocation_id) gid:vec3u){
  let p=vec2i(gid.xy);
  let idx=gid.y*u32(u.mesh.x)+gid.x;
  let prev=src[idx];
  let d=vec2i(1,0);
  let lap=height(p-d,prev.x)+height(p+d,prev.x)+height(p-d.yx,prev.x)+height(p+d.yx,prev.x)-4.*prev.x;
  let far=height(p-2*d,prev.x)+height(p+2*d,prev.x)+height(p-2*d.yx,prev.x)+height(p+2*d.yx,prev.x)-4.*prev.x;
  let dt=u.mesh.y;
  let coord=(vec2f(p)/u.mesh.x-0.5)*u.extent.x+vec2f(0.,u.extent.y);
  let t=u.forcing.x;
  let flow=u.forcing.y;
  let q=coord-vec2f(-0.72+u.input.y*0.38,-3.26+u.input.w*(1.48+sqrt(flow)*0.75));
  let impact=exp(-q.y*q.y*4.-pow(abs(q.x)/(0.32+sqrt(flow)*2.1*u.input.z),6.));
  var v=prev.y+(lap+u.forcing.z*(4.*lap-far))*u.mesh.z/dt;
  v+=flow*u.extent.w*impact*(sin(q.x*8.+t*10.)*cos(q.y*8.-t*14.)+0.5*sin(q.x*21.+q.y*14.+t*22.))*dt*18.;
  var foam=max(prev.z*exp(-dt/u.hydraulics.x),impact*min(1.,flow));
  for(var i=0u;i<u32(u.input.x);i++){
    let hit=hits[i];
    let delta=coord-hit.xy;
    let pulse=exp(-dot(delta,delta)/(hit.w*hit.w));
    v-=pulse*hit.z;
    foam+=pulse*abs(hit.z)*0.53;
  }
  let wet=max(prev.w*exp(-dt*0.24),min(1.,foam*2.));
  if(u.forcing.w!=2. && u.forcing.w!=4. && ground(p)>0.){
    dst[idx]=vec4f(0.,0.,min(1.,foam),wet);
    return;
  }
  let edge=select(smoothstep(.39,.5,max(abs(coord.x),abs(coord.y-u.extent.y))/u.extent.x),0.,u.forcing.w==2. || u.forcing.w==4.);
  v*=exp(-dt*(u.mesh.w+edge*7.));
  dst[idx]=vec4f(clamp(prev.x+dt*v,-0.65,0.65),v,min(1.,foam),wet);
}
