// A fall in deep winter: icicles that join around the water, the cone of
// frozen spray under it and the snow over the pool. ice-shape.ts decides what
// hangs where and how far it has grown. Lengths are in metres.
struct IceFrame {
  cone:vec4f,  // center xz, height, radius
  crest:vec4f, // direction of the lip over the cone, half its length, open top
  pool:vec4f,  // share frozen over, half width of the open water, level, age
  hole:vec4f,  // center xz, radius, snow
  skin:vec4f,  // thaw, stain, falling time, drip rate
  mesh:vec4f,  // sides and rings of an icicle, cells across the ground
}
@group(1) @binding(0) var<uniform> ice:IceFrame;

struct IcicleShape {
  @location(3) root:vec4f, // xyz, length
  @location(4) hang:vec4f, // drift xz, bend, radius
  @location(5) form:vec4f, // width over depth, turn, seed, thinness
  @location(6) more:vec4f, // growth, 1 for a falling drop, start: 1 fades in, 2 hangs from the frozen ground
}
struct Icicle {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) uv:vec3f, // around and along in metres, radius
  @location(3) @interpolate(flat) look:vec4f, // seed, thinness, growth, length
  @location(4) @interpolate(flat) out:vec2f, // away from the water
}

fn icicleRadius(s:IcicleShape,u:f32,a:f32)->f32{
  let y=u*s.root.w;
  let seed=s.form.z;
  // Long parallel sides, then a tip. The root swells where it is frozen on.
  let taper=pow(max(0.,1.-pow(u,1.7)),.62);
  let foot=1.+.35*exp(-y*5.);
  // It is round where it begins, so no root looks sawn off.
  // One that starts halfway down swells out of the ice behind it.
  let cap=select(sqrt(sat(.02+y/(1.3*s.hang.w))),smoothstep(-.02,.42,u),s.more.z==1.);
  // Water that ran down it froze in knots and shoulders.
  let knots=.36*(noise(vec2f(seed*7.3,y*2.3))-.5)+.24*(noise(vec2f(seed*3.1+40.,y*5.1))-.5);
  // Several strands grown together, never a turned rod.
  let ribs=.17*sin(2.*a+seed*3.+.7*y)+.15*sin(3.*a+seed+1.3*sin(y*1.3+seed));
  return s.hang.w*max(.12,taper)*foot*cap*(1.+knots)*(1.+ribs);
}
fn icicleAxis(s:IcicleShape,u:f32)->vec3f{
  let curve=pow(max(u,.0001),s.hang.z);
  let y=u*s.root.w;
  let sway=.35*s.hang.w*vec2f(sin(y*2.1+s.form.z),cos(y*1.7+s.form.z*1.7))*u;
  return s.root.xyz+vec3f(s.hang.x*curve+sway.x,-y,s.hang.y*curve+sway.y);
}
fn iciclePoint(s:IcicleShape,u:f32,a:f32)->vec3f{
  let along=vec2f(cos(s.form.y),sin(s.form.y));
  let out=vec2f(along.y,-along.x);
  let r=icicleRadius(s,u,a);
  let q=along*cos(a)*r*s.form.x+out*sin(a)*r;
  return icicleAxis(s,u)+vec3f(q.x,0.,q.y);
}
struct IciclePlace {p:vec3f,n:vec3f,u:f32,a:f32,r:f32}
// A drop hangs on the tip until it is heavy enough, then it falls freely.
fn dropPlace(id:u32,s:IcicleShape)->IciclePlace{
  let sides=u32(ice.mesh.x);
  let u=select(f32((id-2u)/sides)+.5,select(0.,ice.mesh.y,id==1u),id<2u)/ice.mesh.y;
  let a=2.*PI*f32((id-2u)%sides)/ice.mesh.x;
  let rate=ice.skin.w*mix(.35,1.6,ice.skin.x);
  let hang=(1.+2.5*fract(s.form.z*7.31))/max(.05,rate);
  let fall=sqrt(2.*s.root.w/9.81);
  let t=fract((g.eye.w+s.form.z)/(hang+fall))*(hang+fall);
  let since=max(0.,t-hang);
  let r=s.hang.w*select(0.,smoothstep(0.,.8*hang,t),rate>0.);
  let n=vec3f(cos(a)*sin(PI*u),cos(PI*u),sin(a)*sin(PI*u));
  let long=1.+min(7.,since*1.6);
  let y=-4.905*since*since;
  return IciclePlace(s.root.xyz+vec3f(0.,y,0.)+r*n*vec3f(1.,long,1.),n,u,a,r);
}
fn iciclePlace(id:u32,at:IcicleShape)->IciclePlace{
  if(at.more.y>0.){return dropPlace(id,at);}
  var s=at;
  if(s.more.z==2.){s.root.y=frozenGround(s.root.xz).y-.02;}
  let sides=u32(ice.mesh.x);
  let rings=u32(ice.mesh.y);
  if(id<2u){
    let u=f32(id);
    let tip=icicleAxis(s,u)-vec3f(0.,select(-.3,1.,id==1u)*s.hang.w*.12,0.);
    return IciclePlace(tip,vec3f(0.,select(1.,-1.,id==1u),0.),u,0.,0.);
  }
  let ring=(id-2u)/sides;
  let u=(f32(ring)+.02)/(f32(rings)-.96);
  let a=2.*PI*f32((id-2u)%sides)/f32(sides);
  let p=iciclePoint(s,u,a);
  let e=.012/max(.05,s.root.w);
  let da=iciclePoint(s,u,a+.12)-p;
  let dy=iciclePoint(s,u+e,a)-p;
  let n=normalize(cross(da,dy)+vec3f(1e-9));
  return IciclePlace(p,n,u,a,icicleRadius(s,u,a));
}
@vertex fn icicleVS(@builtin(vertex_index) id:u32,s:IcicleShape)->Icicle{
  let v=iciclePlace(id,s);
  let along=vec2f(cos(s.form.y),sin(s.form.y));
  let p=warp(v.p);
  return Icicle(clip(p),p,v.n,vec3f(v.a*s.hang.w*s.form.x,v.u*s.root.w,v.r),
    vec4f(s.form.z,s.form.w,s.more.x,s.root.w),vec2f(along.y,-along.x));
}
@vertex fn icicleSun(@builtin(vertex_index) id:u32,s:IcicleShape)->@builtin(position) vec4f{
  if(s.more.y>0.){return vec4f(2.,2.,2.,1.);}
  return g.light*vec4f(warp(iciclePlace(id,s).p),1.);
}

// What a metre of ice takes out of the light: clear ice turns blue, and what
// the stream carries turns it to straw and tea.
fn iceTint(path:f32)->vec3f{
  let clear=vec3f(.12,.03,.01)*g.crystal.z;
  let brown=vec3f(.2,1.25,3.2)*ice.skin.y;
  return exp(-(clear+brown)*path);
}
// Light from the whole sky, brighter from above. On snow this is most of the
// light there is, and it alone has to show the shape.
fn skyOn(n:vec3f)->vec3f{
  let up=.5+.5*n.y;
  let fill=sat(dot(n,normalize(vec3f(-.45,.75,.5))));
  // Snow lights snow, which evens the color of the sky out.
  let sky=skyTint();
  let even=mix(sky,vec3f(1.02,1.,.98)*dot(sky,vec3f(.3,.6,.1)),.62);
  return g.ambient.x*even*(.1+.34*up*up)+lightColor()*.085*fill*fill+vec3f(.012,.024,.028);
}
// The water that still falls inside. It speeds up as it goes down, and it is
// darker than the ice around it.
fn innerWater(x:f32,y:f32)->f32{
  let t=sqrt(sat((BRINK_Y-y)/BRINK_Y));
  let run=t*5.2-g.eye.w*5.2/max(.2,ice.skin.z);
  return .62*noise(vec2f(x*9.,run*1.4))+.38*noise(vec2f(x*23.+3.,run*3.7));
}
const BRINK_Y=6.48;

// Height of the strands, 0 to 1. Each width fades out before it would shimmer.
fn iceStrands(s:vec2f,pixel:f32)->f32{
  let bend=.018*sin(s.y*2.7+s.x*5.);
  let x=s.x+bend;
  let fades=1.-smoothstep(vec3f(.02,.009,.0035),vec3f(.07,.03,.012),vec3f(pixel));
  return .5+.5*(noise(vec2f(x*17.,s.y*.9))-.5)*fades.x+.32*(noise(vec2f(x*43.,s.y*1.9))-.5)*fades.y+
    .18*(noise(vec2f(x*107.,s.y*4.3))-.5)*fades.z;
}
@fragment fn icicleFS(v:Icicle)->ZonePixel{
  let dx=dpdx(v.p);
  let dy=dpdy(v.p);
  let pixel=max(length(dx),length(dy))*g.sampling.x;
  if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
  let view=normalize(scenePoint(g.eye.xyz)-v.p);
  let seed=v.look.x;
  let thin=v.look.y;
  let s=vec2f(v.uv.x+seed*3.7,v.uv.y+seed*1.3);
  let fine=1.-smoothstep(.006,.05,pixel);
  // Strands of every width run down the ice, bubbles hang between them.
  let e=.009;
  let strand=iceStrands(s,pixel);
  let across=(iceStrands(s+vec2f(e,0.),pixel)-iceStrands(s-vec2f(e,0.),pixel))/(2.*e);
  let cloud=fbm(vec2f(s.x*9.,s.y*2.3)/max(.25,g.crystal.x));
  let bead=noise(vec2f(s.x*71.,s.y*64.));
  let side=normalize(vec3f(-v.n.z,0.,v.n.x)+vec3f(1e-6));
  var n=normalize(v.n);
  if(dot(n,view)<-.3){n=-n;}
  let ring=noise(vec2f(s.x*13.,s.y*41.+.6))-noise(vec2f(s.x*13.,s.y*41.-.6));
  n=normalize(n+side*clamp(across*.055,-1.1,1.1)-vec3f(0.,fine*ring*.13,0.));
  let mu=sat(dot(n,view));
  let facing=dot(n.xz,v.out);

  // Clear at the core and at the thin places, white where air was caught.
  let depth=2.*max(.012,v.uv.z)*mix(.35,1.,mu);
  let air=sat((.34+.75*(cloud-.42)*2.+.9*(strand-.5))*mix(1.35,.4,thin)*mix(.6,1.25,g.frost.y)+.25*(1.-thin));
  let l=shadow(v.p+n*.03);
  let sun=lightColor()*l;
  let ndl=dot(n,g.sun.xyz);
  // Old ice keeps bands of what the stream carried when it froze.
  let bands=smoothstep(.35,.75,noise(vec2f(v.p.x*3.1+v.p.z*2.3,v.p.y*.42+seed*.05)));
  let tint=iceTint(.1+depth*2.2+(.08+1.05*bands)*(1.-.5*thin)*(.4+.6*v.look.z));
  let through=pow(sat(dot(-view,g.sun.xyz)*.5+.5),4.);
  // Between two icicles, and behind them, less of the sky gets in.
  let shade=mix(.36,1.,smoothstep(-.8,.6,facing))*mix(.55,1.1,smoothstep(.3,.62,strand));
  let sky=skyOn(n)*shade;
  let white=vec3f(.9,.91,.9);
  let scattered=white*tint*(sky+sun*(.30*sat(.35+.65*ndl)*mix(.75,1.,shade)+.17*through*(1.-.6*air)));
  // Through clear ice stands the dark behind it, with water running down.
  let water=innerWater(v.p.x+.4*v.p.z,v.p.y);
  let behind=mix(vec3f(.016,.023,.026),vec3f(.27,.31,.32)*(sky*2.2+sun*.12),smoothstep(.45,.8,water))*tint;
  let open=(1.-air)*mix(.45,.95,thin)*g.ice.w;
  var color=mix(scattered,behind,sat(open));
  let wet=mix(.35,1.,ice.skin.x)*(.55+.45*thin);
  let rough=mix(.42,.16,wet)+.12*air;
  color+=environment(reflect(-view,n),rough)*schlick(.018,mu)*mix(.35,1.,shade)*.8;
  color+=sun*ggx(n,view,rough,.018)*(.35+.65*wet)*(.4+.6*bead);
  // Snow and rime lie on shoulders and on the upper side of every knot.
  let rime=ice.hole.w*smoothstep(.12,.62,n.y+.35*(cloud-.5)+.25*exp(-v.uv.y*3.))*(1.-.8*ice.skin.x);
  let snow=vec3f(.86,.9,.94)*(skyOn(n)+sun*.34*sat(.2+.8*ndl));
  color=mix(color,snow,rime);
  color+=rig(v.p,n,view,white*tint,rough)+strike(v.p,n,view,white*tint)+fireLight(v.p,n,view,white*tint,rough);
  return gradeSample(vec4f(atmospheric(v.p,color),1.),Z_SHEET,v.p.y,1.,0.,v.pos.xy);
}

// Domes packed side by side: spray that froze drop by drop.
fn iceKnobs(q:vec2f)->f32{
  let cell=floor(q);
  let at=q-cell;
  var top=0.;
  for(var j=-1;j<=1;j++){for(var i=-1;i<=1;i++){
    let o=vec2f(f32(i),f32(j));
    let id=dot(cell+o,vec2f(1.,57.));
    let d=o+vec2f(hash(id+3.1),hash(id+41.7))-at;
    let r=.62+.35*hash(id+19.);
    top=max(top,(1.-dot(d,d)/(r*r))*(.6+.4*r));
  }}
  return sqrt(top);
}
struct Frozen {
  y:f32,
  icy:f32,   // bare ice, 0 where snow lies
  edge:f32,  // metres to open water
  pit:f32,   // inside the hole
  swell:f32, // how far the knobs stand out along the slope
  lean:vec2f,// downhill, as steep as the cone is
  st:vec2f,  // metres along the surface, for its grain
}
// The way the stream takes from the hole towards the viewer.
fn leadAt(z:f32)->f32{
  let d=max(0.,z-ice.hole.y);
  return ice.hole.x+.62*sin(.62*d)*smoothstep(0.,2.5,d)+.17*sin(2.1*d+1.);
}
fn frozenGround(p:vec2f)->Frozen{
  let level=ice.pool.z;
  let snow=ice.hole.w;
  let q=p-ice.cone.xy;
  let a=dot(q,ice.crest.xy);
  let b=dot(q,vec2f(-ice.crest.y,ice.crest.x));
  let far=vec2f(max(0.,abs(a)-ice.crest.z)*sign(a),b);
  let r=length(far);
  let dir=far/max(.001,r);
  let height=ice.cone.z;
  let wide=max(.2,ice.cone.w)*(.74+.52*noise(dir*2.1+7.3));
  let s=r/wide;
  let body=exp(-1.25*s-.8*s*s);
  let slope=height*body*(1.25+1.6*s)/wide;
  let flutes=(noise(dir*5.7+vec2f(.6*s,11.))-.5)*.7*s*exp(-1.3*s);
  // The falls keep a hollow open where they land, with a ragged rim.
  let rim=noise(dir*4.3+2.)-.5;
  let offRim=(r-.34)/.17;
  let bowl=ice.crest.w*(.34*(1.-smoothstep(.05,.36+.2*rim,r))-.5*rim*exp(-offRim*offRim));
  let cone=max(0.,height*(body+flutes)-min(1.,height)*bowl);
  // Knobs are measured down the slope, or a steep side would stretch them.
  let down=dir*(r+.85*height*(1.-body))+ice.crest.xy*clamp(a,-ice.crest.z,ice.crest.z);
  let bend=vec2f(noise(down*2.3+5.),noise(down*2.3+31.))-.5;
  let bare=smoothstep(.17,.55,body+.35*(noise(down*1.1+3.)-.5));
  let on=smoothstep(.05,.3,body)*min(1.,height);
  let big=iceKnobs(down*1.7+bend*.8);
  let small=iceKnobs(down*3.6+bend*1.5+9.);
  let swell=on*mix(.3,1.,bare)*(.3*(big-.4)+.08*(small-.4));

  // Snow on the frozen pool, thick and soft, cut by the stream.
  let shut=ice.pool.x;
  let wander=.55+.9*noise(p*.8+17.);
  let open=mix(9.,ice.pool.y,smoothstep(0.,.8,shut))*wander;
  let below=p.y-ice.hole.y;
  let stream=length(vec2f(abs(p.x-leadAt(p.y)),min(0.,below)*1.4))-open;
  // Beside the stream it lies on stones, in cushions.
  let bank=1.-smoothstep(.3,2.6,stream);
  let cushions=iceKnobs(p*.82+bend*.25+3.);
  let drifts=smoothstep(.2,.85,.68*noise(p*.47+3.)+.32*noise(p*1.27));
  let sheet=.035+snow*(.08+.3*drifts+.36*cushions*cushions*bank);
  // Without a cone the falls keep their own landing clear.
  let landing=r-mix(1.1,-.5,smoothstep(.2,.9,height))*(1.+.4*(wander-1.));
  let toHole=length((p-ice.hole.xy)*vec2f(1.,.85))/max(.01,ice.hole.z)/(.72+.55*noise((p-ice.hole.xy)*2.7+1.));
  let pit=select(0.,1.-smoothstep(.86,1.,toHole),ice.hole.z>0.);
  var edge=stream;
  // Uphill of the hole the stream runs under the cone.
  if(height>.3){edge=max(edge,-below*2.-.2);}
  edge=min(edge,landing);
  // Its own border goes under water, so the sheet has no open end.
  let shore=.5*g.pool.x-abs(p-vec2f(0.,g.pool.y));
  edge=min(edge,min(shore.x,shore.y)-.05);
  let total=.3+sheet+cone;
  let away=1.-sat(edge/(.3+.3*total));
  let rise=1.-pow(away,2.3);
  var y=mix(level-.3+total*rise,level-.34,pit);
  if(edge<=0.){y=level-.34;}
  // The rim over the water is bare, and so is the skin above the hole.
  let lip=(1.-smoothstep(0.,.13,edge))*.8;
  let beside=(p.x-ice.hole.x+.3*(noise(p*1.9)-.5)+.16*(noise(vec2f(p.x*9.,p.y*2.))-.5))/(.2+.4*ice.hole.z);
  let gully=exp(-beside*beside)*(1.-smoothstep(.2*ice.cone.w,1.3*ice.cone.w,-below))*
    (1.-smoothstep(-.05,.12,below))*step(.3,height);
  let icy=max(max(bare*on*mix(1.,.7,snow),lip),.75*gully);
  return Frozen(y,icy,edge,pit,swell*rise*(1.-pit),dir*slope*rise,down);
}
// The knobs stand out from the slope, so they also bulge over it.
fn groundPoint(at:vec2f,f:Frozen)->vec3f{
  let n=normalize(vec3f(f.lean.x,1.,f.lean.y));
  return vec3f(at.x,f.y,at.y)+n*f.swell;
}
struct IceGround {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) look:vec4f, // bare ice, metres to open water, knobs, pit
  @location(3) st:vec2f,
}
fn groundAt(id:u32)->vec2f{
  let n=u32(ice.mesh.z);
  let q=2.*vec2f(f32(id%(n+1u)),f32(id/(n+1u)))/f32(n)-1.;
  // Most of the rows lie on the cone and the stream.
  let spread=q*(.27+.73*q*q);
  let half=.5*g.pool.x;
  let center=vec2f(ice.cone.x,ice.cone.y+1.);
  let reach=select(center-vec2f(-half,g.pool.y-half),vec2f(half,g.pool.y+half)-center,spread>vec2f(0.));
  var at=center+spread*reach;
  // Columns of the grid follow the stream, so its banks stay smooth.
  at.x+=(leadAt(at.y)-ice.hole.x)*(1.-smoothstep(.1,.6,abs(spread.x)));
  return at;
}
@vertex fn iceGroundVS(@builtin(vertex_index) id:u32)->IceGround{
  let at=groundAt(id);
  let e=.03;
  let f=frozenGround(at);
  let ax=at+vec2f(e,0.);
  let az=at+vec2f(0.,e);
  let here=groundPoint(at,f);
  let n=normalize(cross(groundPoint(az,frozenGround(az))-here,groundPoint(ax,frozenGround(ax))-here)+vec3f(0.,1e-9,0.));
  let p=warp(here);
  return IceGround(clip(p),p,n,vec4f(f.icy,f.edge,f.swell,f.pit),f.st);
}
@vertex fn iceGroundSun(@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  let at=groundAt(id);
  return g.light*vec4f(warp(groundPoint(at,frozenGround(at))),1.);
}
@fragment fn iceGroundFS(v:IceGround)->ZonePixel{
  let dx=dpdx(v.p);
  let dy=dpdy(v.p);
  let pixel=max(length(dx),length(dy))*g.sampling.x;
  if(v.p.y<ice.pool.z-.3||(g.detail.z>0.&&v.p.y<poolStage())){discard;}
  let view=normalize(scenePoint(g.eye.xyz)-v.p);
  let p=v.p;
  let face=normalize(v.n);
  let fine=1.-smoothstep(.008,.06,pixel);
  let q=v.st;
  let g1=vec2f(noise(q*31.)-noise(q*31.+vec2f(1.1,0.)),noise(q*31.)-noise(q*31.+vec2f(0.,1.1)));
  let g2=vec2f(noise(q*7.3)-noise(q*7.3+vec2f(.7,0.)),noise(q*7.3)-noise(q*7.3+vec2f(0.,.7)));
  let cloud=fbm(q*2.6);
  let icy=sat(v.look.x*1.3+.6*(cloud-.5)-smoothstep(.45,.95,face.y)*ice.hole.w*.9);
  // The finest knobs are too small for the mesh.
  let e=.012;
  let knob=iceKnobs(q*7.3);
  let g3=vec2f(knob-iceKnobs((q+vec2f(e,0.))*7.3),knob-iceKnobs((q+vec2f(0.,e))*7.3))/e*.045*
    smoothstep(.04,.5,v.look.x)*(1.-smoothstep(.02,.09,pixel));
  let bump=(g1*.42*fine+g2*.3)*mix(.55,1.,icy)+g3;
  let n=normalize(face+vec3f(bump.x,0.,bump.y));
  let l=shadow(p+face*.03);
  let sun=lightColor()*l;
  let ndl=dot(n,g.sun.xyz);
  let mu=sat(dot(n,view));
  // Hollows between the knobs see less sky.
  let hollow=mix(.5,1.,smoothstep(-.13,.09,v.look.z+.1*(1.-smoothstep(0.,.02,abs(v.look.z)))))*mix(1.,.12,v.look.w);
  let sky=skyOn(n)*hollow;
  // Snow glows from inside, so its shaded side keeps some of the sun.
  let snow=vec3f(.88,.91,.94)*(sky+sun*(.33*sat(.12+.88*ndl))+lightColor()*.012);
  // Spray that froze near the falls holds the most of what they carry.
  let bands=smoothstep(.38,.72,noise(q*.9+vec2f(3.,9.)));
  let tint=iceTint(.1+.5*cloud+1.1*bands*v.look.x);
  let bare=vec3f(.83,.87,.88)*tint*(sky+sun*(.28*sat(.3+.7*ndl)));
  let dark=vec3f(.02,.028,.03)*tint;
  // Clear places are gray, with the water close below.
  let clearIce=smoothstep(.5,.72,noise(vec2f(p.x*7.3,p.y*1.3))*.6+cloud*.4);
  var color=mix(snow,mix(bare,dark+bare*.35,.6*clearIce*icy*g.ice.w),icy);
  // Where the slope breaks off, ice hangs in strands with the dark behind it.
  let strand=iceStrands(vec2f(p.x+.5*p.z,p.y),pixel);
  let wall=(1.-smoothstep(.2,.5,face.y+.3*(cloud-.5)))*smoothstep(.25,.7,v.look.x+v.look.w)*
    (1.-smoothstep(1.2,3.4,length(p.xz-ice.hole.xy)/max(.01,ice.hole.z)));
  color=mix(color,mix(dark+bare*.12,bare,smoothstep(.36,.66,strand+.25*(cloud-.5))),wall);
  let wet=icy*mix(.4,1.,ice.skin.x);
  let rough=mix(.75,.24,wet);
  color+=environment(reflect(-view,n),rough)*schlick(.018,mu)*wet*hollow;
  color+=sun*ggx(n,view,rough,.018)*mix(.1,.7,wet);
  // Down in the hole there is only wet rock and running water.
  color*=mix(1.,.16,v.look.w);
  let base=mix(vec3f(.84,.89,.94),vec3f(.8,.85,.88)*tint,icy);
  color+=rig(p,n,view,base,rough)+strike(p,n,view,base)+fireLight(p,n,view,base,rough);
  return gradeSample(vec4f(atmospheric(p,color),1.),Z_STONE,p.y,0.,0.,v.pos.xy);
}
