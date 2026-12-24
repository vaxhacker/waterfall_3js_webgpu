// Water over the placed rocks, drawn on each stone's own mesh a finger's breadth
// off its surface. Bare wet stone, foam where the falls land, then white sheets
// that part into threads on the way down. Then what each rock throws, and what
// falls off it onto the next. Scenes without a placed rock never compile this.

@vertex fn rockWaterVS(v:Geometry,i:Instance,@builtin(instance_index) id:u32)->Scan {
  var speed=0.;
  let n=normalize(vec3f(dot(cross(i.y.xyz,i.z.xyz),v.n),dot(cross(i.z.xyz,i.x.xyz),v.n),dot(cross(i.x.xyz,i.y.xyz),v.n)));
  // Outward from the middle, not along the normal: those split at a crack and
  // would open the film there.
  let q=scanPoint(v,i,&speed);
  let p=q+.014*normalize(q-vec3f(i.x.w,i.y.w,i.z.w));
  return Scan(clip(p),p,n,v.kind,i.data,f32(id));
}

// One of the sixteenths across a rock, from vector i on.
fn across16(rock:u32,i:u32,x:f32)->f32 {
  let side=placedRock(rock,2u);
  let q=clamp((x-side.x)/(side.y-side.x),0.,1.)*15.;
  let a=min(u32(q),14u);
  let b=a+1u;
  return mix(placedRock(rock,i+a/4u)[a%4u],placedRock(rock,i+b/4u)[b%4u],smoothstep(0.,1.,q-f32(a)));
}
// How much water lands on a rock at this x, 0 to 1, and how high it is there.
fn placedWater(rock:u32,x:f32)->f32 {return across16(rock,4u,x);}
fn placedCrown(rock:u32,x:f32)->f32 {return across16(rock,8u,x);}

// Wet, stone is darker and its own color deeper. In the order of the beds.
fn wetInk(bed:f32)->vec3f {
  switch i32(bed) {
    case 0:{return vec3f(.62,.92,.42);}    // mossy basalt
    case 1:{return vec3f(3.2,5.6,6.6);}    // glacial ice
    case 2:{return vec3f(3.5,1.95,.95);}   // sandstone
    case 3:{return vec3f(.36,.39,.46);}    // obsidian
    case 7:{return vec3f(3.7,1.25,.55);}   // copper
    case 8:{return vec3f(5.6,5.9,5.9);}    // marble
    case 9:{return vec3f(.42,2.5,1.35);}   // jade
    case 11:{return vec3f(.95,.52,.42);}   // lava rock
    case 12:{return vec3f(2.5,.95,.5);}    // clay
    case 14:{return vec3f(2.7,3.,3.2);}    // brushed steel
    case 99:{return vec3f(4.6,.34,.2);}    // rubber
    default:{return vec3f(.92,1.05,1.14);} // slate
  }
}

// White water in the light of the falls beside it, so the two meet unseen.
fn breaking(sun:f32)->vec3f {
  var white=skyTint()*vec3f(1.04,1.05,1.05)+lightColor()*sun*.12;
  if(stained()){white=stainMilk(white,.9);}
  return gradeTarget(white,g.waterGrade);
}

@fragment fn rockWaterFS(v:Scan)->ZonePixel {
  let p=v.p;
  let dx=dpdx(p);
  let dy=dpdy(p);
  let ds=dpdx(v.uv);
  let dt=dpdy(v.uv);
  let pixel=max(length(dx),length(dy))*g.sampling.x;
  if(g.detail.z>0.&&p.y<poolStage()){discard;}
  let face=normalize(v.n);
  let id_=u32(v.motion+.5);
  let rock=placedRock(id_,0u);
  let top=placedRock(id_,1u);
  let size=rock.w;
  let bed=floor(v.data.y+.5);
  let amount=min(1.,rockAmount());
  let discharge=arrivalFlow(.8)*flowPulse(-.8*g.fallPace.z);
  let power=sat(sqrt(discharge/10.5));
  let coarse=noise(p.xy*3.1+p.z*2.3)-.5;
  let grain=noise(p.xy*11.+p.z*9.)-.5;

  // Streams spread from a line behind the crown, then fall plumb. Follow one
  // back up to find how much water feeds it.
  let away=p-vec3f(top.x,top.y,top.z-.45*size);
  let across=atan2(away.x+.05*coarse,max(.05,away.z))*size;
  let fallen=max(0.,top.y-p.y);
  let run=.55*length(away.xz)+fallen;
  let far=sat(fallen/(1.45*size));
  let fed=placedWater(id_,top.x+.72*(p.x-top.x)+.06*coarse)*power;
  // Overhangs stay dry. Water leaves the stone where it turns under.
  let holds=smoothstep(-.42,-.08,face.y+.16*coarse)*smoothstep(-.75,-.1,face.z+.5*max(0.,face.y)+.3);
  let film=holds*smoothstep(.02,.3,fed);

  // The stone steers the film into channels that wander, meet and part. The
  // ridges of a smooth field do that by themselves.
  let bend=.17*(noise(vec2f(across*1.9+9.,run*1.5))-.5)+.035*(noise(vec2f(across*6.3,run*3.4))-.5)
    +.05*(noise(p.xy*5.7)-.5);
  let u=across+bend;
  // The time comes in blocks, see fall-clock.wgsl, or the water would stutter
  // after a few days.
  let seconds=sceneSeconds(0.);
  let slow=clockCells(seconds,.22,0.);
  let wide=1.-abs(2.*noise(vec2f(u*9.7,run*1.3-slow))-1.);
  let narrow=1.-abs(2.*noise(vec2f(u*27.+4.,run*2.3-slow))-1.);
  let channel=sat(.6*smoothstep(.72,1.,wide)*smoothstep(.3,.65,noise(vec2f(u*4.1+7.,run*3.1)))
    +.55*smoothstep(.7,1.,narrow)*smoothstep(.35,.7,noise(vec2f(u*7.+2.,run*4.3))));

  // What moves on it goes by too fast to see as anything but streaks.
  let down=clockLater(clockPaced(seconds,-5.2),3.1*sqrt(run+.05));
  let lump=noise(vec2f(u*8.3,clockCells(down,1.3,0.)));
  let strand=mix(noise(vec2f(u*47.+3.,clockCells(down,1.1,0.))),.5,smoothstep(.007,.021,pixel));
  let thread=mix(noise(vec2f(u*121.+7.,clockCells(down,1.7,0.))),.5,smoothstep(.0028,.0083,pixel));
  let streak=.36*lump+.36*strand+.28*thread;

  // Where the falls land the water boils white. It clears on the way down.
  let facing=smoothstep(.0,.6,dot(face,normalize(vec3f(0.,1.,-.28)))+.25*grain);
  let landed=placedWater(id_,p.x)*power;
  let struck=facing*landed*(1.-smoothstep(.02,.34,fallen/size+.2*coarse));
  let churn=noise(vec2f(p.x*9.+2.*coarse,clockCells(seconds,-6.6,p.z*9.-p.y*7.)));
  let bubble=noise(vec2f(p.x*31.,clockCells(seconds,-11.,p.z*29.-p.y*23.)));
  let boil=struck*smoothstep(.18,.66,.55*churn+.35*bubble+.4*struck);

  let id=i32(floor(v.data.x+.5));
  let lod=log2(max(.0001,2048.*g.sampling.x*max(length(ds),length(dt))));
  let tex=material(v.uv,id,lod);
  let tangent=material(v.uv,min(id+1,6),lod).rgb*2.-1.;
  let stone=surfaceNormal(dx,dy,ds,dt,face,tangent);
  // Lips and cracks of the stone itself break the film again.
  let lip=smoothstep(.05,.34,stone.y-face.y+.1*(lump-.5))*(1.-smoothstep(.25,.6,face.y));
  let patch_=noise(vec2f(u*5.3+3.,clockCells(seconds,-2.3,run*2.6)));
  // White where it has just landed, then only in torn scraps. The rest of
  // the film is clear and shows the stone.
  let air=exp(-6.5*far)*(.6+.4*fed);
  let torn=smoothstep(.42,.78,.62*streak+.52*patch_+.22*air-.06);
  let veil=air*smoothstep(.26,.74,streak+.22*air+.25*(patch_-.5));
  let white=film*sat(.86*veil+torn*(.12*air+.62*channel+.16*lip));

  // Froth climbs the foot of the rock as the pool slaps it.
  let lap=p.y-poolStage()-.02-.12*noise(vec2f(across*3.1,clockCells(seconds,1.9,0.)))-.05*churn;
  let froth=(1.-smoothstep(-.10,.13,lap+.16*(bubble-.5)))*smoothstep(.28,.72,.55*bubble+.45*churn+.12*fed)*power;
  let foam=sat(max(max(.84*white,boil),.8*froth))*amount;

  // Spray keeps all of the stone wet and bare except far to the sides.
  let splash=smoothstep(.0,.35,max(placedWater(id_,p.x),max(placedWater(id_,p.x-.3*size),placedWater(id_,p.x+.3*size)))+.25*coarse);
  let clear=film*(.45+.55*channel);
  let soaked=amount*sat(1.6*power*max(splash*smoothstep(-1.,-.45,face.y),film));
  if(max(soaked,foam)<.01){discard;}
  let view=normalize(g.eye.xyz-p);
  let value=dot(pow(tex.rgb,vec3f(2.2)),vec3f(.3,.55,.15));
  // Bright stone keeps an even tone. In dark stone the grain shows.
  let ink=wetInk(bed);
  let pale=sat((dot(ink,vec3f(.33))-1.)*.4);
  let base=min(vec3f(.62),ink*mix(.035+.95*value,.10+.35*value,pale)*(1.+.5*coarse));
  let metal=select(0.,.7,bed==7.||bed==14.);
  // The film rounds the grain below it and carries its own ripples.
  let ripple=vec3f(strand-.5,.5*(lump-.5),thread-.5);
  let n=normalize(mix(stone,face,.35*clear)+ripple*(.10+.42*clear));
  let light=shadow(p+face*.02);
  let nl=sat(dot(n,g.sun.xyz));
  let ambient=g.ambient.x*skyTint()*(.3+.2*n.y);
  let variance=(dot(dpdx(n),dpdx(n))+dot(dpdy(n),dpdy(n)))*g.sampling.x*g.sampling.x;
  let rough=sqrt(.034+min(.1,.14*variance));
  let ray=reflect(-view,n);
  // The falls stand between the stone and most of the sky. Without this a
  // level crack shines like a dash of paint.
  let ledge=smoothstep(.2,.6,max(face.y,n.y-.25))*smoothstep(.12,.3,fallen/size);
  let open=(1.-.86*sat(1.6*ray.y)*max(splash,.4)*(1.-.5*channel))*(1.-ledge);
  var color=base*(ambient+lightColor()*nl*light*.32);
  color+=environment(ray,rough)*mix(vec3f(schlick(.045,sat(dot(n,view)))),2.2*base+.06,metal)*(.7+.7*clear)*sat(ray.y+.45)*open;
  color+=lightColor()*ggx(n,view,rough,.045)*light*(.25+.5*clear)*(1.-ledge)*(1.-.7*splash);
  // Clear water over the stone, tinted like the falls beside it.
  color=mix(color,color*.7+g.tint.rgb*skyTint()*.06*(.4+.6*light),.6*clear);
  let relief=mix(.62+.42*streak+.16*churn,.80+.34*churn+.14*bubble,sat(boil));
  let milk=breaking(light)*relief*(1.02+.12*dot(n,g.sun.xyz));
  color=mix(gradeTarget(color,g.stoneGrade),milk,foam);
  // At the outline the water is frayed, so the stone has no drawn rim.
  let rim=smoothstep(.02,.34,abs(dot(face,view))+.3*(bubble-.5));
  // A foot under the pool is bare stone seen through water.
  let above=smoothstep(-.11,-.01,p.y-poolStage()+.05*(bubble-.5));
  let alpha=max(soaked,foam)*mix(1.,rim,smoothstep(.2,.6,foam))*above;
  return zonePixel(vec4f(atmospheric(p,color),alpha),Z_SHEET);
}

// What the rock throws: torn water, drops and mist off the crown and
// shoulders, and more where that lands in the pool. Every particle is a
// function of time, so a scene stays the same.
const MIST=0.;
const TORN=1.;
const BEAD=2.;
struct Splash {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) at:vec2f,
  @location(2) @interpolate(flat) kind:f32,
  @location(3) @interpolate(flat) alpha:f32,
  @location(4) @interpolate(flat) seed:f32,
  @location(5) @interpolate(flat) age:f32,
}
@vertex fn rockSplashVS(@builtin(vertex_index) corner:u32,@builtin(instance_index) id:u32)->Splash {
  let none=Splash(vec4f(0.,0.,-1.,1.),vec3f(0.),vec2f(0.),0.,0.,0.,0.);
  let k=f32(id)*1.37;
  let of_=id/max(1u,u32(floorField[0].y));
  let kind=select(select(TORN,MIST,of_%8u==0u),BEAD,of_%8u>4u);
  // Where it leaves from: the crown, a shoulder, or the pool at the foot.
  let place=(of_/8u)%5u;
  let foot=place>3u;
  let shoulder=place==1u||place==3u;
  let period=select(select(.62,.55,kind==BEAD),1.2,kind==MIST)*(.75+.6*hash(k+3.1));
  let start=hash(k+8.7);
  let t=fract(clockRounds(sceneSeconds(0.),period)+start);
  // Which of its flights this is. The hashes below only tell so many apart.
  let flown=floor(g.eye.w/period+start-t+.5);
  let round=flown-4096.*floor(flown/4096.);
  let r=vec4f(hash(k+round*.73),hash(k+round*1.19+4.),hash(k+round*.37+9.),hash(k+round*.91+17.));
  let at=id%max(1u,u32(floorField[0].y));
  let rock=placedRock(at,0u);
  let top=placedRock(at,1u);
  let side_=placedRock(at,2u);
  let size=rock.w;
  let age=t*period;
  // More water and a longer drop both hit harder.
  let flow=sqrt(arrivalFlow(.8)*flowPulse(-.8*g.fallPace.z-age)/10.5);
  let power=sat(flow);
  let force=min(1.6,sqrt(flow)*sqrt(max(.1,side_.w)/4.6))*(.8+.2*size);
  let side=select(-1.,1.,r.x>.5);
  let spread=2.*r.y-1.;
  var p=vec3f(0.);
  var velocity=vec3f(0.);
  var share=0.;
  if(foot){
    // Where the water that leaves this rock meets the pool.
    let c=min(15u,u32(16.*r.w));
    let ends=placedRock(at,28u+c);
    share=select(1.5*placedRock(at,12u+c).z,0.,ends.z>0.);
    let x=mix(side_.x-.16,side_.y+.16,(f32(c)+.6*(r.x-.5))/15.);
    p=vec3f(x,poolStage()+.02,ends.y+.2*(r.y-.5));
    velocity=vec3f(sign(x-rock.x)*(.1+.9*r.z)+.5*spread,1.1+2.3*r.z*r.w,.4+.6*r.y);
  }else{
    let x=rock.x+size*select(.62*spread,side*(.55+.42*r.w),shoulder);
    share=placedWater(at,x);
    if(shoulder){share=max(share,.8*placedWater(at,rock.x+side*size*.5));}
    p=vec3f(x,placedCrown(at,x),rock.z+side_.z*(.7*r.w-.2));
    let out=(x-top.x)/size;
    velocity=select(vec3f(1.9*out+1.3*spread,1.5+2.7*r.z*r.z,.35+.7*r.w),
      vec3f(side*(1.2+1.7*r.z),.35+1.8*r.z*r.w,.15+.5*r.y),shoulder);
  }
  if(hash(k+round*1.7+29.)>share||power<=0.){return none;}
  velocity*=force*mix(1.,sqrt(rockAmount()),step(1.,rockAmount()));
  let mist=kind==MIST;
  let drag=select(select(1.5,.9,kind==BEAD),2.6,mist);
  let gone=(1.-exp(-drag*age))/drag;
  let gravity=select(9.81,1.1,mist);
  velocity*=select(1.,.7,mist);
  p+=velocity*gone+vec3f(g.physics.y*.12*age,-.5*gravity*age*age,0.);
  let now=velocity*exp(-drag*age)-vec3f(0.,gravity*age,0.);
  if(!mist&&p.y<poolStage()-.05){return none;}
  let quad=vec2f(f32(corner==1u||corner==2u||corner==4u),f32(corner==2u||corner==4u||corner==5u))*2.-1.;
  let center=clip(warp(p));
  if(center.w<.05){return none;}
  let aspect=g.screen.x/g.screen.y;
  let scale=length((g.vp*vec4f(0.,1.,0.,0.)).xy*vec2f(aspect,1.))/center.w;
  // Drawn out along the flight by a sixtieth of a second and a little more.
  let ahead=clip(warp(p+now*.02));
  var along=(ahead.xy/ahead.w-center.xy/center.w)*vec2f(aspect,1.);
  let trail=length(along);
  along=select(vec2f(0.,1.),along/max(1e-6,trail),trail>1e-6&&!mist);
  var half_=vec2f(0.);
  var alpha=min(1.,rockAmount())*sqrt(power)*g.fx.z;
  if(mist){
    half_=vec2f((.16+.62*sqrt(t))*(.55+.6*r.w)*size);
    alpha*=.42*smoothstep(0.,.1,t)*(1.-t)*(1.-t);
  }else if(kind==TORN){
    let wide=(.05+.13*r.w)*(.6+.9*t)*size;
    half_=vec2f(wide,wide*(1.1+1.2*r.x));
    alpha*=.8*smoothstep(0.,.07,t)*(1.-smoothstep(.3,.95,t));
  }else{
    half_=vec2f(.003+.007*r.w*r.w*r.w);
    alpha*=.95*smoothstep(0.,.03,t)*(1.-smoothstep(.75,1.,t));
  }
  half_*=scale;
  // Never thinner than a pixel, only fainter.
  let thin=1.1/g.screen.y;
  alpha*=min(1.,half_.x/thin);
  half_=max(half_,vec2f(thin))+vec2f(0.,.5*trail);
  let offset=along*quad.y*half_.y+vec2f(-along.y,along.x)*quad.x*half_.x;
  // The falls beside the rock hide what lies just behind them. Drops thrown
  // through that sheet show in front of it instead of ending at its edge.
  let nearer=clip(warp(p+normalize(g.eye.xyz-p)*select(.2,.9,foot)));
  let pos=vec4f(center.xy+offset/vec2f(aspect,1.)*center.w,nearer.z/max(.05,nearer.w)*center.w,center.w);
  return Splash(pos,p,quad,kind,alpha,r.y*19.+k,t);
}
@fragment fn rockSplashFS(v:Splash)->ZonePixel {return splashPixel(v);}
// The same with the mist that hangs in front of it, from mist.wgsl.
@fragment fn mistRockSplashFS(v:Splash)->ZonePixel {return mistOver(splashPixel(v),v.pos,v.world.y);}
fn splashPixel(v:Splash)->ZonePixel {return zonePixel(splashLook(v),Z_SPRAY);}
fn splashLook(v:Splash)->vec4f {
  let d=dot(v.at,v.at);
  if(d>=1.){discard;}
  var alpha=v.alpha;
  var tone=1.02;
  if(v.kind==MIST){
    let cloud=.6*noise(v.at*2.3+v.seed)+.4*noise(v.at*5.1+v.seed*1.7);
    alpha*=(1.-d)*(1.-d)*smoothstep(.2,.75,cloud+.2*(1.-d))*1.5;
  }else if(v.kind==TORN){
    // A sheet that opens into strings, and the strings into drops.
    let sheet=noise(vec2f(v.at.x*2.6+v.seed,v.at.y*1.5+v.seed*.7));
    let string_=noise(vec2f(v.at.x*7.3+v.seed*1.3,v.at.y*2.1+3.));
    let drops=.6*noise(v.at*vec2f(37.,21.)+v.seed*2.1)+.4*noise(v.at*vec2f(71.,43.)+v.seed*3.3);
    let body=mix(.5*sheet+.5*string_,.25*sheet+.2*string_+.55*drops,smoothstep(.1,.7,v.age));
    let left=mix(.30,.60,v.age)+.30*d;
    alpha*=smoothstep(left,left+.3,body);
    tone=.84+.4*string_;
  }else{
    alpha*=1.-smoothstep(.35,1.,d);
    tone=1.12;
  }
  if(alpha<.004){discard;}
  return vec4f(atmospheric(v.world,breaking(shadow(v.world))*tone),alpha);
}

// What runs off a rock falls on as a loose sheet, to the next rock or the pool.
struct Sheet {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) at:vec2f,
  @location(2) amount:f32,
  @location(3) edge:vec2f,
}
@vertex fn rockSheetVS(@builtin(vertex_index) id:u32,@builtin(instance_index) rock:u32)->Sheet {
  let quad=id/6u;
  let k=id%6u;
  let corner=vec2f(f32(k==1u||k==2u||k==4u),f32(k==2u||k==4u||k==5u));
  let c=quad%15u;
  let down=(f32(quad/15u)+corner.y)/10.;
  let side=placedRock(rock,2u);
  let a=placedRock(rock,12u+c);
  let b=placedRock(rock,13u+c);
  let begin=mix(a,b,corner.x);
  // Beside the next rock the water goes on down past it.
  let ea=placedRock(rock,28u+c);
  let eb=placedRock(rock,29u+c);
  var to=mix(ea,eb,corner.x);
  if(ea.z!=eb.z){to=select(eb,ea,ea.x<eb.x);}
  let low=select(poolStage()-.05,to.x-.04,to.z>0.);
  let length_=max(0.,begin.x-low);
  let x=mix(side.x-.16,side.y+.16,(f32(c)+corner.x)/15.);
  let p=vec3f(x+.05*sign(x-placedRock(rock,0u).x)*sqrt(down*length_),begin.x-down*length_,mix(begin.y,to.y,sqrt(down)));
  return Sheet(clip(warp(p)),p,vec2f(x,down*length_),select(0.,begin.z,length_>.06),vec2f(down,min(x-side.x,side.y-x)+.16));
}
@fragment fn rockSheetFS(v:Sheet)->ZonePixel {
  let power=sat(sqrt(arrivalFlow(.8)*flowPulse(-.8*g.fallPace.z)/10.5));
  let much=v.amount*power*min(1.,rockAmount());
  if(much<.01){discard;}
  let pixel=length(vec2f(dpdx(v.at.x),dpdy(v.at.x)))*g.sampling.x;
  let fall=v.at.y;
  let down=clockLater(clockPaced(sceneSeconds(0.),-5.4),2.4*sqrt(fall+.12));
  let u=v.at.x+.035*(noise(vec2f(v.at.x*5.,clockCells(down,.7,0.)))-.5)*(1.+fall);
  let rope=noise(vec2f(u*11.,clockCells(down,.5,0.)));
  let strand=mix(noise(vec2f(u*37.+3.,clockCells(down,1.1,0.))),.5,smoothstep(.009,.027,pixel));
  let thread=mix(noise(vec2f(u*97.+7.,clockCells(down,1.9,0.))),.5,smoothstep(.0035,.010,pixel));
  let body=.42*rope+.34*strand+.24*thread;
  // Whole where it leaves the stone, then it tears.
  let gone=mix(.36,.50,sat(fall*.8))-.17*sat(much);
  var alpha=smoothstep(gone,gone+.20,body+.16*(noise(vec2f(u*4.3+9.,clockCells(down,.35,0.)))-.5))*sat(1.7*much);
  alpha*=smoothstep(0.,.10+.12*rope,fall)*(1.-smoothstep(.80,.99,v.edge.x+.16*(strand-.5)));
  alpha*=smoothstep(.01,.11,v.edge.y+.09*(strand-.5));
  if(alpha<.01){discard;}
  let tone=.62+.62*body;
  let clear=mix(.72,1.,smoothstep(.35,.65,strand));
  return zonePixel(vec4f(atmospheric(v.world,breaking(shadow(v.world))*tone*clear),.93*alpha),Z_SHEET);
}
