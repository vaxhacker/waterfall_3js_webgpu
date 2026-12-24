// Moss with a body and lichen with an edge, laid over whatever stone, bark or
// masonry is drawn below. The stone is drawn once more, raised by the height
// of the moss, and each pixel follows its ray down into cushions and shoots.
struct MossLook {
  kind:vec4f,  // kind of moss, kind of lichen, spread, dryness
  form:vec4f,  // depth, shoot size, hanging length, how strictly it follows water and shade
  tone:vec4f,  // turn of the hue in radians, red tips, glow, drops
  grow:vec4f,  // cover, patch size, fuzz, stalks
  crust:vec4f, // cover of lichen, colony size, turn of its hue, relief
  detail:vec4f, // steps through the shoots, share of masonry that is covered
}
@group(1) @binding(0) var<uniform> moss:MossLook;
@group(1) @binding(1) var mossTiles:texture_2d_array<f32>;
const CUSHION=0u; const FEATHER=1u; const PEAT=2u; const CURTAIN=3u; const STAR=4u; const MIXED=5u;

// How each kind is built. Lengths in metres.
struct Moss {
  cell:f32,   // distance between the large cushions
  tall:f32,   // their height
  lump:f32,   // height of the small lumps on top of them
  sheet:f32,  // thickness of the mat that joins them
  shoot:f32,  // depth of the open layer of shoots
  tile:f32,   // width of one tile of shoots
  deep:vec3f, body:vec3f, tip:vec3f,
}
fn mossBuild(kind:u32)->Moss{
  switch kind {
    case CUSHION:{return Moss(.27,.042,.0075,.008,.006,.13,vec3f(.01,.016,.004),vec3f(.066,.118,.017),vec3f(.26,.36,.055));}
    case FEATHER:{return Moss(.26,.022,.012,.01,.012,.19,vec3f(.016,.017,.004),vec3f(.084,.118,.014),vec3f(.31,.36,.05));}
    case PEAT:{return Moss(.3,.034,.014,.014,.013,.19,vec3f(.024,.018,.006),vec3f(.125,.145,.03),vec3f(.4,.4,.11));}
    case CURTAIN:{return Moss(.19,.03,.018,.01,.014,.19,vec3f(.01,.014,.004),vec3f(.052,.082,.01),vec3f(.2,.26,.03));}
    default:{return Moss(.24,.02,.012,.014,.018,.17,vec3f(.007,.012,.004),vec3f(.026,.075,.018),vec3f(.12,.24,.04));}
  }
}

// Where it grows

// Two chances from 0 to 1: how well the spot suits moss, and lichen.
fn mossGround(p:vec3f,n:vec3f)->vec2f{
  let high=p.y-poolStage();
  let shore=exp(-1.15*max(0.,high))*smoothstep(10.,6.,length(p.xz-vec2f(0.,1.)));
  let spray=exp(-.42*length((p-vec3f(-.7,1.,-3.))*vec3f(1.,.55,1.)));
  let damp=sat(.8*shore+1.15*spray+.45*g.fx.x*g.weather.z);
  // A sun that circles would drag the growth around with it.
  let south=normalize(select(vec3f(g.sun.x,.35,g.sun.z),vec3f(.5,.35,.6),g.orrery.x>0.));
  let sunny=.5+.5*dot(n,south);
  let level=smoothstep(-.35,.75,n.y);
  let wet=sat(.08+.62*damp+.3*(1.-sunny)+.32*level);
  let dry=sat(.12+.55*(1.-damp)+.42*sunny+.22*smoothstep(.3,3.5,high)-.16*level);
  // The hills beyond the glen stay as the scene made them.
  let glen=smoothstep(24.,13.,length(p.xz));
  return mix(vec2f(.62),vec2f(wet,dry),moss.form.w)*glen;
}
// Water that runs over a spot scours it bare: the falls, the lip and the pool.
fn mossScour(p:vec3f)->f32{
  let running=max(1.-clearOfFalls(p),sillFilm(p,.5,.5,.03).x);
  return sat(1.-1.6*running)*smoothstep(.015,.09,p.y-poolStage());
}
// How firmly growth holds a spot, from 0 at its margin to 1 well inside.
fn mossHold(p:vec3f,n:vec3f,ground:f32,crack:f32,cover:f32,salt:f32)->f32{
  let scale=1./max(.05,moss.grow.y);
  let patchy=.46*faceNoise(p,n,1.9*scale,salt)+.27*faceNoise(p,n,5.3*scale,salt*1.7)
    +.17*faceNoise(p,n,17.*scale,salt*2.3)+.1*faceNoise(p,n,53.*scale,salt*3.1);
  let score=1.15*(patchy-.5)+.95*ground+.28*crack;
  let reach=cover*(1.-pow(1.-moss.kind.z,1.7));
  return smoothstep(0.,.34,score-mix(1.55,-.12,sqrt(sat(.5*reach))))*step(.001,reach);
}
// The wild mix: every kind on the ground it likes best.
fn mossKindAt(p:vec3f,n:vec3f,ground:f32,crack:f32)->u32{
  let kind=u32(moss.kind.x);
  if(kind!=MIXED){return kind;}
  let high=p.y-poolStage();
  let rag=.3*(faceNoise(p,n,9.,5.)-.5)+.16*(faceNoise(p,n,31.,7.)-.5);
  let drift=vec4f(faceNoise(p,n,1.3,11.),faceNoise(p,n,1.3,23.),faceNoise(p,n,1.7,37.),faceNoise(p,n,2.3,53.))-.5+rag*vec4f(1.,-1.,.7,-.7);
  let steep=1.-smoothstep(-.1,.5,n.y);
  let want=vec4f(1.9*drift.x+.1+.5*crack,1.9*drift.y+.2+.3*ground,1.9*drift.z+.5*smoothstep(.55,.95,n.y)*exp(-1.6*high)-.05,1.9*drift.w+.35*smoothstep(.4,.9,n.y)-.02);
  var best=CUSHION;var top=want.x;
  if(want.y>top){best=FEATHER;top=want.y;}
  if(want.z>top){best=PEAT;top=want.z;}
  if(want.w>top){best=STAR;top=want.w;}
  if(steep*(.75+drift.x)>max(.42,top)){best=CURTAIN;}
  return best;
}

// The pile: cushions that lean on each other, with lumps on them.

struct Dome { high:f32, seed:f32, home:vec3f }
fn mossUp(n:vec3f)->vec3f{
  let up=vec3f(.02,1.,.013);
  return normalize(up-n*dot(up,n)+n.zxy*.02);
}
// Domes seated on the stone, one for each cell of a turned lattice. Each
// comes up as a dot when its own chance arrives, and swells. No dome is cut
// off by the border of the region where moss holds.
fn mossDomes(at:vec3f,n:vec3f,cell:f32,hang:f32,hold:f32,salt:f32,bulge:f32)->Dome{
  let q=shellTurn*(at/vec3f(cell,cell*(1.+1.4*hang),cell));
  let corner=floor(q-.5);
  var top=Dome(0.,.4,.6*floor(at/.6+.5));
  for(var i=0u;i<8u;i++){
    let c=corner+vec3f(f32(i&1u),f32((i>>1u)&1u),f32(i>>2u));
    let seed=hash(dot(c,vec3f(17.31,59.73,31.17))+salt);
    let turn=hash(seed*71.3+4.7);
    let size=hash(seed*37.9+9.1);
    let d=(q-(c+.2+.6*vec3f(seed,turn,size)))*shellTurn;
    let out=dot(d,n);
    let grown=smoothstep(.66*turn,.66*turn+.34,hold)*sqrt(max(0.,1.-2.2*out*out));
    if(grown<.08){continue;}
    let wide=.7*(.5+.5*size)*(.4+.6*grown);
    let bow=1.-(dot(d,d)-out*out)/(wide*wide);
    if(bow<=0.){continue;}
    let h=grown*(.55+.45*turn)*pow(bow,bulge);
    // Neighbours press into each other, and only the crease stays between them.
    let k=.45*min(h,top.high)+1e-4;
    let w=sat(.5+.5*(h-top.high)/k);
    if(h>top.high){top.seed=seed;top.home=at-(d-n*out)*vec3f(cell,cell*(1.+1.4*hang),cell);}
    top.high=mix(top.high,h,w)+k*w*(1.-w)*.5;
  }
  return top;
}
struct Pile { high:f32, round:f32, seed:f32, own:f32, home:vec3f }
struct Lay { m:Moss, n:vec3f, hang:f32, hold:f32, coarse:f32, fine:f32 }
// Height of the tips above the stone. Below zero nothing stands there.
fn mossPile(at:vec3f,lay:Lay)->Pile{
  let m=lay.m;
  let big=mossDomes(at,lay.n,m.cell,lay.hang,lay.hold,3.,.75);
  var small=Dome(.4,.5,at);
  if(lay.fine>0.){small=mossDomes(at,lay.n,m.cell*.37,lay.hang,lay.hold,41.,1.05);}
  let bh=mix(.42*lay.hold,big.high,lay.coarse);
  let sh=mix(.4*lay.hold,small.high,lay.fine);
  let mat=mix(-m.shoot,m.sheet,smoothstep(.12,.7,lay.hold));
  return Pile((mat+m.tall*bh+m.lump*sh)*moss.form.x,sat(.6+1.1*(bh-.42*lay.hold)+.7*(sh-.4*lay.hold)),big.seed,small.seed,big.home);
}
struct Shoots {
  hit:bool,
  p:vec3f,      // where the ray meets a shoot
  normal:vec3f, // of the shoot
  pile:vec3f,   // of the cushion under it
  high:f32,     // height within the shoots
  young:f32,    // brightness of the spot, 0 deep and 1 tip
  round:f32,    // height on the cushion, 0 at its foot
  open:f32,     // light that reaches down between the shoots
  seed:f32, own:f32,
  foot:vec3f,   // on the stone below
  shade:f32,    // beside a cushion, how dark the bare stone is
}
// Follow the ray from the raised surface to the pile, then down between the
// shoots. `lift` is the height of the raised surface above the stone.
fn mossMeet(start:vec3f,ray:vec3f,lift:f32,lay:Lay,layer:u32,near:f32,lod:f32,pixel:f32)->Shoots{
  let n=lay.n;
  let m=lay.m;
  let facing=max(.05,-dot(ray,n));
  let up=mossUp(n);
  let side=cross(n,up);
  var out=Shoots(false,start,n,n,.5,.5,1.,1.,0.,0.,start,0.);
  let steps=max(1.,round(moss.detail.x*lay.coarse));
  let run=min(lift/facing,.42);
  var t=0.;
  var before=0.;
  var gap=lift;
  var pile=Pile(0.,0.,0.,0.,start);
  var found=false;
  for(var i=1.;i<=steps;i+=1.){
    // Steps shorten toward the stone, where the lower cushions stand.
    let next=run*select(i/steps,.62,steps==1.);
    let p=start+ray*next;
    let above=lift-facing*next;
    pile=mossPile(p-n*above,lay);
    let g1=above-pile.high;
    if(g1<=0.||steps==1.){
      found=pile.high>-m.shoot*.8*moss.form.x;
      t=select(mix(before,next,sat(gap/(gap-g1+1e-6))),(lift-pile.high)/facing,steps==1.);
      break;
    }
    before=next;
    gap=g1;
  }
  if(!found){
    out.shade=smoothstep(-m.shoot,0.,pile.high/max(.1,moss.form.x))*smoothstep(0.,.3,lay.hold);
    return out;
  }
  if(steps>1.){
    for(var i=0;i<2;i++){
      let p=start+ray*t;
      let above=lift-facing*t;
      pile=mossPile(p-n*above,lay);
      t+=clamp((above-pile.high)/facing,-run/steps*.5,run/steps*.5)*.7;
    }
  }
  let foot=start+ray*t-n*(lift-facing*t);
  let e=max(pixel*1.5,m.cell*.045);
  let a=mossPile(foot+up*e,lay).high-pile.high;
  let b=mossPile(foot+side*e,lay).high-pile.high;
  let dome=normalize(n-(up*a+side*b)/e*.9);
  out.pile=dome;
  out.foot=foot;
  out.round=pile.round;
  out.seed=pile.seed;
  out.own=pile.own;
  // The shoots of one cushion lie one way.
  let deep=max(1e-4,m.shoot*moss.form.x*mix(1.,.55,moss.kind.w));
  let angle=select(6.28*fract(pile.seed*7.31),0.,layer==CURTAIN);
  let spin=mat2x2f(cos(angle),sin(angle),-sin(angle),cos(angle));
  let scale=1./(m.tile*moss.form.y);
  let shift=vec2f(fract(pile.seed*3.17),fract(pile.seed*5.71));
  let o=foot-pile.home;
  let along=normalize(up-dome*dot(up,dome));
  let across=cross(dome,along);
  let place=vec2f(dot(o,side),-dot(o,up));
  let slide=vec2f(dot(ray,across),-dot(ray,along));
  let slant=max(.2,-dot(ray,dome));
  let hops=select(1.,moss.detail.x,near>.05);
  var s=0.;
  var over=0.;
  let floor0=(lift-facing*t)/deep;
  for(var i=0.;i<=hops;i+=1.){
    let at=spin*((place+slide*s)*scale)+shift;
    let tile=textureSampleLevel(mossTiles,linear,at,layer,lod);
    let left=(1.-tile.r)*near-s*slant/deep;
    if(left<=0.||i>=hops||near<=.05){
      if(left<0.&&i>0.){s-=deep/slant/hops*sat(left/min(-1e-4,left-over));}
      // Between the last shoots of the margin the stone shows.
      if((1.-tile.r)*near>floor0+.02){out.shade=.8;return out;}
      out.hit=true;
      out.high=tile.r;
      out.young=tile.g;
      let k=tile.ba*2.-1.;
      let bump=(k/max(.12,1.-length(k)))*spin;
      let tilt=vec2f(bump.x,-bump.y)*near*moss.grow.z;
      out.normal=normalize(dome-.55*(across*tilt.x+along*tilt.y));
      break;
    }
    over=left;
    s+=deep/slant/hops;
  }
  out.p=start+ray*(t+s);
  out.open=mix(.6,mix(.12,1.,smoothstep(.1,.85,out.high)),near);
  return out;
}

// Drawing

struct Mossy {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,      // on the raised surface
  @location(1) normal:vec3f,
  @location(2) ground:vec4f, // height raised, bare of water, crack, share
  @location(3) @interpolate(flat) hard:f32, // stone with sharp edges, whose raised faces part
}
fn mossLift()->f32{
  let kind=u32(moss.kind.x);
  var lift=0.;
  for(var k=0u;k<5u;k++){
    if(kind==MIXED||kind==k){let m=mossBuild(k);lift=max(lift,m.sheet+m.tall+m.lump);}
  }
  return lift*moss.form.x+.001;
}
fn mossRaise(p:vec3f,n:vec3f,crack:f32,share:f32,hard:f32)->Mossy{
  let lift=mossLift();
  let clear=mossScour(p);
  let raised=p+n*lift;
  return Mossy(clip(raised),raised,n,vec4f(lift,clear,crack,share),hard);
}
fn mossHide()->Mossy{return Mossy(vec4f(0.,0.,-2.,1.),vec3f(0.),vec3f(0.,1.,0.),vec4f(0.),0.);}
@vertex fn mossBankVS(v:Geometry)->Mossy{
  let kind=i32(v.kind.x+.5);
  if(kind!=0&&kind!=4&&kind!=6){return mossHide();}
  if(kind==6&&(g.style.w==12.||(v.kind.x>6.011&&v.kind.x<6.106))){return mossHide();}
  var speed=0.;
  let p=displace(v,&speed);
  var n=v.n;
  if(kind==0&&v.kind.y>2.){
    let code=u32(v.kind.y);
    n=shootNormal(vec2f(f32((code>>12u)&63u),f32(code>>18u))/63.);
  }
  return mossRaise(p,normalize(n),.5,select(1.,moss.detail.y,kind!=0),f32(kind!=0||abs(v.kind.y)<=2.));
}
@vertex fn mossScanVS(v:Geometry,i:Instance)->Mossy{
  if(i.data.x>=7.){return mossHide();}
  let s=scanVertex(v,i);
  return mossRaise(s.p,s.n,.5,1.,0.);
}
@vertex fn mossRootVS(v:Geometry)->Mossy{
  if((u32(v.kind.x)>>6u)==1u){return mossHide();}
  var speed=0.;
  let p=treePoint(v,&speed);
  let code=u32(v.kind.y);
  return mossRaise(p,shootNormal(vec2f(f32((code>>12u)&63u),f32(code>>18u))/63.),.5,1.,0.);
}
fn mossHue(c:vec3f,turn:f32)->vec3f{
  if(turn==0.){return c;}
  let axis=vec3f(.57735027);
  let along=axis*dot(axis,c);
  return max(vec3f(0.),along+(c-along)*cos(turn)+cross(axis,c)*sin(turn));
}
fn mossLight(p:vec3f,s:Shoots,n:vec3f,view:vec3f,color:vec3f,young:f32,rough:f32,wet:f32,shade:f32,pixel:f32)->vec3f{
  let sun=dot(s.normal,g.sun.xyz);
  let sky=g.ambient.x*skyTint()*(.2+.19*s.normal.y)+vec3f(.01,.024,.022);
  // Light goes round a soft surface and comes back pale at its rim.
  let wrapped=sat((sun+.28)/1.28);
  let grazing=pow(1.-sat(dot(s.normal,view)),2.5);
  var lit=color*s.open*(sky+lightColor()*shade*.4*wrapped);
  lit+=color*s.open*lightColor()*max(0.,dot(s.normal,normalize(vec3f(-.4,.9,.2))))*.07;
  lit+=(color+.02)*grazing*s.open*(.5*skyTint()*g.ambient.x+.32*lightColor()*shade*sat(sun+.5));
  // Against the light the tips light up from within.
  let through=pow(sat(dot(-view,g.sun.xyz)),4.)*.85+.22*sat(-sun);
  lit+=moss.tone.z*color*vec3f(1.5,1.35,.5)*lightColor()*shade*through*(.25+.75*young)*s.open*(.35+.65*grazing);
  lit+=lightColor()*shade*ggx(s.normal,view,rough,.04)*mix(.05,.5,wet)*s.open;
  if(wet>.02){
    let dir=reflect(-view,s.normal);
    lit+=environment(dir,rough)*schlick(.04,sat(dot(view,s.normal)))*sat(dir.y+.3)*.7*wet*s.open;
  }
  return lit;
}
struct Lit { lit:vec3f, color:vec3f, damp:f32 }
fn mossShade(hit:Shoots,kind:u32,lay:Lay,view:vec3f,near:f32,pixel:f32)->Lit{
  var s=hit;
  let n=lay.n;
  let m=lay.m;
  let own=hash(s.seed*91.7+.3);
  let other=hash(s.own*53.1+7.);
  let broad=faceNoise(s.p,n,2.3,71.);
  let damp=g.fx.x*max(g.weather.z*.83,1.-smoothstep(.0,.35+.3*broad,s.p.y-poolStage()));
  let dry=moss.kind.w*(1.-.6*damp);
  var tip=m.tip;
  var body=m.body;
  if(kind==PEAT){
    let red=smoothstep(1.02-moss.tone.y,1.3-moss.tone.y,.55*own+.75*broad+.12*s.young);
    tip=mix(tip,vec3f(.3,.022,.03),red);
    body=mix(body,vec3f(.16,.035,.022),red);
  }
  // Far shoots run together, but moss is uneven at every scale: keep the
  // marks that are a few pixels wide.
  let level=log2(max(pixel,.0004)*3./.004);
  let octave=floor(level);
  let grown=mix(faceNoise(s.p,n,250.*exp2(-octave),19.),faceNoise(s.p,n,125.*exp2(-octave),19.),level-octave)-.5;
  let far=smoothstep(.12,.5,pixel/(m.shoot*moss.form.y));
  let young=sat(mix(.42,s.young,near)+.8*far*grown);
  let high=sat(mix(.6,s.high,near)+.45*far*grown);
  var color=mix(m.deep,body,smoothstep(.0,.62,high));
  color=mix(color,tip,sat(young*1.1-.08)*mix(.55,1.,high)*(.5+.5*smoothstep(.1,.75,s.round)));
  // Patches differ in age: fresh yellow, deep green, and olive where it is old.
  color*=mix(vec3f(.76,.89,.86),vec3f(1.18,1.08,.8),smoothstep(.25,.75,.6*broad+.4*own));
  color*=.78+.44*other;
  color=mix(color*vec3f(.62,.5,.42),color,smoothstep(.02,.4,s.round));
  let straw=mix(vec3f(.16,.13,.065),vec3f(.43,.39,.23),young);
  color=mix(color,straw*(.7+.5*own),sat(1.25*dry-.35*own+.1*s.young));
  color=mossHue(color,moss.tone.x);
  color*=mix(1.,.66,damp);
  s.open*=mix(.4,1.,smoothstep(.0,.55,s.round))*(1.+.7*far*grown);
  let rough=mix(.92,.42,damp);
  var shade=shadow(s.p+n*.006);
  if(moss.detail.x>4.&&shade>0.){
    // The next cushion toward the sun stands in the light.
    let reach=lay.m.cell*.22;
    let toward=g.sun.xyz-n*dot(g.sun.xyz,n);
    let rise=max(.12,dot(g.sun.xyz,n));
    let foot=s.p-n*dot(s.p-s.foot,n);
    let ahead=mossPile(foot+toward*reach,lay).high-dot(s.p-s.foot,n)-rise*reach;
    shade*=1.-.8*lay.coarse*smoothstep(.0,.012,ahead);
  }
  let snow=unmelted(s.p)*g.ice.z*smoothstep(.31,.93,s.normal.y+.42*broad);
  color=mix(color,vec3f(.76,.85,.92),snow);
  var lit=mossLight(s.p,s,n,view,color,young*(1.-snow),rough,damp*(1.-snow),shade,pixel);
  if(g.style.w==2.){lit*=.34;}
  if(finishShare(5.)>0.){lit+=lavaBounce(s.p,s.normal,view,color,rough)*finishShare(5.);}
  if(g.style.w==12.){lit+=sluiceLight(s.p,s.normal,view,color,rough,false);}
  lit+=s.open*(rig(s.p,s.normal,view,color,.9)+strike(s.p,s.normal,view,color)+fireLight(s.p,s.normal,view,color,.9));
  return Lit(lit,color,damp);
}
@fragment fn mossFS(v:Mossy)->ZonePixel{
  let pixel=min(length(dpdx(v.p)),length(dpdy(v.p)))*g.sampling.x;
  if(g.detail.z>0.&&v.p.y<poolStage()){discard;}
  let n=normalize(v.normal);
  let view=normalize(scenePoint(g.eye.xyz)-v.p);
  let facing=dot(n,view);
  if(facing<.02){discard;}
  let lift=v.ground.x;
  // Where the ray would reach bare stone, and the stone below its middle.
  let run=min(lift/facing,.3);
  let foot=v.p-view*run-n*(lift-facing*run);
  let middle=mix(v.p-n*lift,foot,.6);
  let place=mossGround(middle,n);
  let kind=mossKindAt(middle,n,place.x,v.ground.z);
  let m=mossBuild(kind);
  var hold=mossHold(middle,n,place.x*(1.-.5*moss.kind.w),v.ground.z,moss.grow.x*v.ground.w*v.ground.y,3.)*v.ground.y;
  // Seen along a face with sharp edges, the moss lies down before its far edge shows.
  hold*=mix(1.,smoothstep(.03,.22,facing),v.hard);
  if(hold<=.0){discard;}
  let hang=select(0.,1.-smoothstep(.2,.7,abs(n.y)),kind==CURTAIN);
  let lay=Lay(m,n,hang,hold,1.-smoothstep(.12,.5,pixel/m.cell),1.-smoothstep(.12,.45,pixel/(.37*m.cell)));
  let near=1.-smoothstep(.3,.9,pixel/(m.shoot*moss.form.y));
  let texel=m.tile*moss.form.y/f32(textureDimensions(mossTiles).x);
  let lod=max(0.,log2(max(pixel*1.1,1e-6)/texel));
  let s=mossMeet(v.p,-view,lift,lay,kind,near,lod,pixel);
  // The stone right beside a cushion lies in its shade.
  var lit=vec3f(.004,.005,.003);
  var alpha=.6*s.shade;
  var color=lit;
  var damp=0.;
  if(s.hit){
    let made=mossShade(s,kind,lay,view,near,pixel);
    lit=made.lit;
    color=made.color;
    damp=made.damp;
    alpha=1.;
  }
  if(alpha<.02){discard;}
  if(modelView()){lit=modelSurface(s.p,s.normal,view,color,lit,vec3f(1.));}
  if(g.neon.y>0.){lit=neonBanks(lit,s.p,pixel);}
  if(s.hit){lit=atmospheric(s.p,gradeTarget(lit,g.plantGrade));}
  return gradeSample(vec4f(lit,alpha),select(Z_STONE,Z_PLANTS,s.hit),s.p.y,damp,0.,v.pos.xy);
}
