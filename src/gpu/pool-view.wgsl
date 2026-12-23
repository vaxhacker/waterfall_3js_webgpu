// The pool from straight above, for RiPPLEZ. It adds up the same three
// layers as waveVertex in pool.wgsl, from the same functions, uniforms and
// solver buffer. It leaves out the churn directly under the falls, the
// whirlpool funnel and the props that press on the water.
struct PoolView {
  area:vec4f,  // left, top, width and height in metres
  layers:vec4f, // swell, rings and solver weights, metres at full color
}
@group(0) @binding(1) var<uniform> view:PoolView;
@group(0) @binding(2) var<storage,read> water:array<vec4f>;
struct ViewPoint {
  @builtin(position) position:vec4f,
  @location(0) uv:vec2f,
}
@vertex fn poolViewVertex(@builtin(vertex_index) i:u32)->ViewPoint {
  let uv=vec2f(f32((i<<1u)&2u),f32(i&2u));
  return ViewPoint(vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),uv);
}
fn waterCell(p:vec2i)->vec4f {
  let n=i32(g.detail.x);
  let q=clamp(p,vec2i(0),vec2i(n-1));
  return water[q.y*n+q.x];
}
// Height and how much of the sample is water rather than bank.
fn solverAt(coord:vec2f)->vec2f {
  let at=((coord-vec2f(0.,g.pool.y))/g.pool.x+.5)*g.detail.x;
  let base=vec2i(floor(at));
  let f=fract(at);
  var sum=vec2f(0.);
  for(var i=0;i<4;i++){
    let o=vec2i(i&1,i>>1u);
    let c=waterCell(base+o);
    let w=mix(1.-f.x,f.x,f32(o.x))*mix(1.-f.y,f.y,f32(o.y));
    if(c.z>=0.){sum+=w*vec2f(c.x,1.);}
  }
  return vec2f(sum.x/max(.001,sum.y),sum.y);
}
fn poolHeight(coord:vec2f)->f32 {
  let scale=g.waves.x*(1.-g.crystal.w*smoothstep(.35,.96,g.ice.x));
  return scale*(view.layers.x*poolSwell(coord).x+view.layers.y*impactWakes(coord,g.eye.w).x+view.layers.z*solverAt(coord).x);
}
@fragment fn poolViewFragment(v:ViewPoint)->@location(0) vec4f {
  let coord=view.area.xy+v.uv*view.area.zw;
  let wet=smoothstep(.35,.65,solverAt(coord).y);
  // No finer than the solver, or its cells show as facets.
  let e=max(.035,.8*g.pool.x/g.detail.x);
  let h=poolHeight(coord);
  let slope=vec2f(poolHeight(coord+vec2f(e,0.))-h,poolHeight(coord+vec2f(0.,e))-h)/e;
  // Crests are cyan and troughs magenta, so two rings that meet show where
  // they add and where they cancel back to the dark level.
  let level=tanh(h/view.layers.w);
  let up=max(0.,level);
  let down=max(0.,-level);
  var c=vec3f(.012,.022,.034);
  c+=vec3f(.04,.86,.80)*up*up+vec3f(.02,.16,.22)*up;
  c+=vec3f(.92,.06,.46)*down*down+vec3f(.15,.02,.16)*down;
  let n=normalize(vec3f(-slope*2.2,1.));
  let light=normalize(vec3f(-.45,-.62,.8));
  c*=.55+.62*max(0.,dot(n,light));
  c+=vec3f(1.,.95,.8)*pow(max(0.,dot(n,normalize(light+vec3f(0.,0.,1.)))),70.)*.34*smoothstep(.02,.16,length(slope));
  let speck=hash(dot(floor(coord*46.),vec2f(1.,157.)));
  let bank=vec3f(.052,.053,.056)*(.72+.5*speck);
  return vec4f(pow(mix(bank,c,wet),vec3f(1./2.2)),1.);
}
