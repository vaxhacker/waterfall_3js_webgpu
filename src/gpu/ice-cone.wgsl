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
  @location(6) more:vec4f, // growth, small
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
  let foot=1.+.7*exp(-y*7.);
  // Water that ran down it froze in knots and shoulders.
  let knots=.62*(noise(vec2f(seed*7.3,y*3.1))-.5)+.42*(noise(vec2f(seed*3.1+40.,y*9.7))-.5);
  // Several strands grown together, never a turned rod.
  let ribs=.15*sin(3.*a+seed+1.3*sin(y*1.9+seed))+.1*sin(5.*a-seed*2.+.8*y)+.07*sin(8.*a+seed*5.-1.7*y);
  return s.hang.w*max(.12,taper)*foot*(1.+knots)*(1.+ribs*smoothstep(0.,.1,u));
}
fn icicleAxis(s:IcicleShape,u:f32)->vec3f{
  let curve=pow(max(u,.0001),s.hang.z);
  let y=u*s.root.w;
  let sway=.5*s.hang.w*vec2f(sin(y*4.1+s.form.z),cos(y*3.3+s.form.z*1.7))*u;
  return s.root.xyz+vec3f(s.hang.x*curve+sway.x,-y,s.hang.y*curve+sway.y);
}
fn iciclePoint(s:IcicleShape,u:f32,a:f32)->vec3f{
  let along=vec2f(cos(s.form.y),sin(s.form.y));
  let out=vec2f(along.y,-along.x);
  let r=icicleRadius(s,u,a);
  let q=along*cos(a)*r*s.form.x+out*sin(a)*r;
  return icicleAxis(s,u)+vec3f(q.x,.35*r*sin(9.*u*s.root.w+3.*a+s.form.z)*u*(1.-u),q.y);
}
struct IciclePlace {p:vec3f,n:vec3f,u:f32,a:f32,r:f32}
fn iciclePlace(id:u32,s:IcicleShape)->IciclePlace{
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
  return g.light*vec4f(warp(iciclePlace(id,s).p),1.);
}

// What a metre of ice takes out of the light: clear ice turns blue, and what
// the stream carries turns it to straw and tea.
fn iceTint(path:f32)->vec3f{
  let clear=vec3f(1.15,.34,.12)*g.crystal.z;
  let brown=vec3f(.35,1.25,3.9)*ice.skin.y;
  return exp(-(clear+brown)*path);
}
// The water that still falls inside. It speeds up as it goes down, and it is
// darker than the ice around it.
fn innerWater(x:f32,y:f32)->f32{
  let t=sqrt(sat((BRINK_Y-y)/BRINK_Y));
  let run=t*5.2-g.eye.w*5.2/max(.2,ice.skin.z);
  return .62*noise(vec2f(x*9.,run*1.4))+.38*noise(vec2f(x*23.+3.,run*3.7));
}
const BRINK_Y=6.48;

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
  // Strands run down the ice, bubbles hang in rows between them.
  let streak=noise(vec2f(s.x*46.,s.y*2.1))*.6+noise(vec2f(s.x*113.,s.y*5.3))*.4;
  let cloud=fbm(vec2f(s.x*13.,s.y*4.7)/max(.25,g.crystal.x));
  let bead=noise(vec2f(s.x*71.,s.y*64.));
  let side=normalize(vec3f(-v.n.z,0.,v.n.x)+vec3f(1e-6));
  var n=normalize(v.n);
  if(dot(n,view)<0.&&dot(n,view)<-.3){n=-n;}
  let rough1=(noise(vec2f(s.x*46.+.8,s.y*2.1))-noise(vec2f(s.x*46.-.8,s.y*2.1)));
  let ring=noise(vec2f(s.x*9.,s.y*72.+.6))-noise(vec2f(s.x*9.,s.y*72.-.6));
  n=normalize(n+fine*(side*rough1*.75-vec3f(0.,ring*.55,0.)));
  let mu=sat(dot(n,view));
  let facing=dot(n.xz,v.out);

  // Clear at the core and at the thin places, white where air was caught.
  let depth=2.*max(.012,v.uv.z)*mix(.35,1.,mu);
  let air=sat((.34+.75*(cloud-.42)*2.+.5*(streak-.5))*mix(1.25,.35,thin)*mix(.6,1.25,g.frost.y)+.25*(1.-thin));
  let l=shadow(v.p+n*.03);
  let sun=lightColor()*l;
  let ndl=dot(n,g.sun.xyz);
  let tint=iceTint(.06+depth*mix(3.2,1.8,air)+.35*cloud*(1.-thin));
  let through=pow(sat(dot(-view,g.sun.xyz)*.5+.5),4.);
  // Between two icicles, and behind them, less of the sky gets in.
  let shade=mix(.34,1.,smoothstep(-.75,.75,facing));
  let sky=g.ambient.x*skyTint()*(.27+.15*n.y)*shade+vec3f(.014,.03,.034)*shade;
  let white=vec3f(.86,.9,.92);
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
  let snow=vec3f(.79,.86,.93)*(g.ambient.x*skyTint()*(.24+.17*n.y)+sun*.34*sat(.2+.8*ndl));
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
  cone:f32,  // height of the cone here
  pit:f32,   // inside the hole
}
// The way the stream takes from the hole towards the viewer.
fn leadAt(z:f32)->f32{
  let d=max(0.,z-ice.hole.y);
  return ice.hole.x+.62*sin(.62*d)*smoothstep(0.,2.5,d)+.17*sin(2.1*d+1.);
}
fn frozenGround(p:vec2f)->Frozen{
  let level=ice.pool.z;
  let q=p-ice.cone.xy;
  let a=dot(q,ice.crest.xy);
  let b=dot(q,vec2f(-ice.crest.y,ice.crest.x));
  let far=vec2f(max(0.,abs(a)-ice.crest.z)*sign(a),b);
  let r=length(far);
  let dir=far/max(.001,r);
  let height=ice.cone.z;
  let s=r/max(.2,ice.cone.w)/(.76+.5*noise(dir*2.1+7.3));
  let body=exp(-1.25*s-.8*s*s);
  let flutes=(noise(dir*5.7+vec2f(.6*s,11.))-.5)*.62*s*exp(-1.3*s);
  let bend=vec2f(noise(p*2.3+5.),noise(p*2.3+31.))-.5;
  let bare=smoothstep(.2,.62,body);
  let big=iceKnobs(p*1.55+bend*.7);
  let small=iceKnobs(p*4.1+bend*1.7+9.);
  let lumps=(.36*(big-.45)+.13*(small-.45))*mix(.28,1.,bare)*smoothstep(.03,.2,body);
  // The falls keep a hollow open where they land.
  let bowl=ice.crest.w*.3*min(1.2,height)*(1.-smoothstep(.05,.34+.12*noise(dir*3.),r));
  var cone=max(0.,height*(body+flutes)+min(1.,height)*(lumps-bowl));

  // Snow on the frozen pool, thick and soft, cut by the stream.
  let snow=ice.hole.w;
  let pillow=.68*noise(p*.47+3.)+.32*noise(p*1.27);
  let sheet=.035+snow*(.07+.42*smoothstep(.2,.85,pillow));
  let shut=ice.pool.x;
  let wander=.55+.9*noise(p*.8+17.);
  let wide=mix(9.,ice.pool.y,smoothstep(0.,.8,shut))*wander;
  let below=p.y-ice.hole.y;
  let stream=length(vec2f(abs(p.x-leadAt(p.y)),min(0.,below)*1.4))-wide;
  // Without a cone the falls keep their own landing clear.
  let landing=r-mix(1.1,-.5,smoothstep(.2,.9,height))*(1.+.4*(wander-1.));
  let toHole=length((p-ice.hole.xy)*vec2f(1.,.85))/max(.01,ice.hole.z)/(.72+.55*noise((p-ice.hole.xy)*2.7+1.));
  let pit=select(0.,1.-smoothstep(.62,1.02,toHole),ice.hole.z>0.);
  var edge=min(landing,stream);
  // Uphill of the hole the stream runs under the cone.
  if(height>.3){edge=max(edge,-below*2.-.2);edge=min(edge,landing);}
  let total=.3+sheet+cone;
  let soft=.16+.42*total*.6;
  let x=1.-sat(edge/soft);
  let rise=sqrt(max(0.,1.-x*x));
  var y=level-.3+total*rise;
  y=mix(y,level-.34,pit);
  if(edge<=0.){y=level-.34;}
  let steep=smoothstep(.3,.9,bare)*mix(1.,.45,snow);
  let rim=(1.-smoothstep(0.,.22,edge))*.8;
  // Above the hole, where water runs close below the skin.
  let gully=exp(-pow((p.x-ice.hole.x+.25*(noise(p*1.9)-.5))/(.22+.25*ice.hole.z),2.))*
    smoothstep(1.4*ice.cone.w,0.,ice.hole.y-p.y)*smoothstep(.12,-.05,below);
  return Frozen(y,sat(steep+rim+.8*gully*step(.3,height)),edge,cone,pit);
}
struct IceGround {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) look:vec4f, // bare ice, metres to open water, cone, pit
}
fn groundAt(id:u32)->vec2f{
  let n=u32(ice.mesh.z);
  let q=2.*vec2f(f32(id%(n+1u)),f32(id/(n+1u)))/f32(n)-1.;
  // Most of the rows lie on the cone and the stream.
  let spread=q*(.27+.73*q*q);
  let half=.5*g.pool.x;
  let center=vec2f(ice.cone.x,ice.cone.y+1.);
  let reach=select(center-vec2f(-half,g.pool.y-half),vec2f(half,g.pool.y+half)-center,spread>vec2f(0.));
  return center+spread*reach;
}
@vertex fn iceGroundVS(@builtin(vertex_index) id:u32)->IceGround{
  let at=groundAt(id);
  let e=.028;
  let f=frozenGround(at);
  let x=frozenGround(at+vec2f(e,0.)).y;
  let z=frozenGround(at+vec2f(0.,e)).y;
  let n=normalize(vec3f(f.y-x,e,f.y-z));
  let p=warp(vec3f(at.x,f.y,at.y));
  return IceGround(clip(p),p,n,vec4f(f.icy,f.edge,f.cone,f.pit));
}
@vertex fn iceGroundSun(@builtin(vertex_index) id:u32)->@builtin(position) vec4f{
  let at=groundAt(id);
  return g.light*vec4f(warp(vec3f(at.x,frozenGround(at).y,at.y)),1.);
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
  let q=vec2f(p.x+.6*p.y,p.z-.7*p.y);
  let g1=vec2f(noise(q*31.)-noise(q*31.+vec2f(1.1,0.)),noise(q*31.)-noise(q*31.+vec2f(0.,1.1)));
  let g2=vec2f(noise(q*7.3)-noise(q*7.3+vec2f(.7,0.)),noise(q*7.3)-noise(q*7.3+vec2f(0.,.7)));
  let cloud=fbm(q*2.6);
  let icy=sat(v.look.x*1.25+.5*(cloud-.5)-smoothstep(.55,.95,face.y)*ice.hole.w*.75);
  let bump=(g1*.42*fine+g2*.3)*mix(.55,1.,icy);
  let n=normalize(face+vec3f(bump.x,0.,bump.y));
  let l=shadow(p+face*.03);
  let sun=lightColor()*l;
  let ndl=dot(n,g.sun.xyz);
  let mu=sat(dot(n,view));
  // Hollows between the knobs see less sky.
  let hollow=mix(1.,.55,sat(1.-face.y)*.8)*mix(1.,.12,v.look.w);
  let sky=(g.ambient.x*skyTint()*(.23+.16*n.y)+vec3f(.012,.026,.03))*hollow;
  // Snow glows from inside, so its shaded side keeps some of the sun.
  let snow=vec3f(.84,.89,.94)*(sky+sun*(.33*sat(.12+.88*ndl))+lightColor()*.012);
  let tint=iceTint(.12+.75*cloud+.25*v.look.x);
  let bare=vec3f(.83,.87,.88)*tint*(sky+sun*(.28*sat(.3+.7*ndl)));
  let dark=vec3f(.02,.028,.03)*tint;
  var color=mix(snow,mix(bare,dark,.55*smoothstep(.42,.7,cloud)*icy*g.ice.w),icy);
  let wet=icy*mix(.4,1.,ice.skin.x);
  let rough=mix(.75,.24,wet);
  color+=environment(reflect(-view,n),rough)*schlick(.018,mu)*wet*hollow;
  color+=sun*ggx(n,view,rough,.018)*mix(.1,.7,wet);
  // Down in the hole there is only wet rock and running water.
  color*=mix(1.,.16,v.look.w);
  let base=mix(vec3f(.84,.89,.94),vec3f(.8,.85,.88)*tint,icy);
  color+=rig(p,n,view,base,rough)+strike(p,n,view,base)+fireLight(p,n,view,base,rough);
  return gradeSample(vec4f(atmospheric(p,gradeTarget(color,g.stoneGrade)),1.),Z_STONE,p.y,0.,0.,v.pos.xy);
}
