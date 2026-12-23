// Water over the placed rock, drawn on the stone's own mesh a finger's breadth
// off its surface. Bare wet stone, foam where the falls land, then white sheets
// that part into threads on the way down. Scenes without a placed rock never
// compile this.

@vertex fn rockWaterVS(v:Geometry,i:Instance)->Scan {
  var speed=0.;
  let n=normalize(vec3f(dot(cross(i.y.xyz,i.z.xyz),v.n),dot(cross(i.z.xyz,i.x.xyz),v.n),dot(cross(i.x.xyz,i.y.xyz),v.n)));
  let p=scanPoint(v,i,&speed)+.012*n;
  return Scan(clip(p),p,n,v.kind,i.data,0.);
}

// How much of the falls lands on the rock at this x, 0 to 1.
fn placedWater(x:f32)->f32 {
  let rock=placedRock(0u);
  let q=clamp((x-rock.x)/(1.25*rock.w)*.5+.5,0.,1.)*15.;
  let i=min(u32(q),14u);
  let j=i+1u;
  let a=placedRock(2u+i/4u)[i%4u];
  let b=placedRock(2u+j/4u)[j%4u];
  return mix(a,b,smoothstep(0.,1.,q-f32(i)));
}

// Three widths of streak running down the stone, faded to their mean once
// they are finer than a pixel.
// The stone's own shape keeps some of them in place as steady rivulets.
struct Runs { strand:f32, thread:f32, tone:f32 }
fn runsAt(across:f32,down:f32,pixel:f32)->Runs {
  let bend=.05*(noise(vec2f(across*2.7,down*.7))-.5)+.012*(noise(vec2f(across*8.,down*1.9))-.5);
  let u=across+bend;
  let sheet=noise(vec2f(u*7.,down*.85));
  let strand=mix(noise(vec2f(u*25.+3.,down*1.7)),.5,smoothstep(.014,.041,pixel));
  let thread=mix(noise(vec2f(u*71.+7.,down*2.9)),.5,smoothstep(.005,.0145,pixel));
  let steady=noise(vec2f(across*12.+31.,1.4))*.6+noise(vec2f(across*33.+5.,3.7))*.4;
  return Runs(strand,thread,.30*steady+.20*sheet+.25*strand+.25*thread);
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
  let rock=placedRock(0u);
  let top=placedRock(1u);
  let size=rock.w;
  let amount=min(1.,rockAmount());
  let discharge=arrivalFlow(.8)*flowPulse(g.cascadePhase.x-.8*g.physics.z);
  let power=sat(sqrt(discharge/10.5));
  let coarse=noise(p.xy*3.1+p.z*2.3)-.5;
  let grain=noise(p.xy*11.+p.z*9.)-.5;

  // Streams spread from a line behind the crown, then fall plumb. Follow one
  // back up to find how much water feeds it.
  let away=p-vec3f(top.x,top.y,top.z-.45*size);
  let turn=atan2(away.x+.05*coarse,max(.05,away.z));
  let fallen=max(0.,top.y-p.y);
  let run=.55*length(away.xz)+fallen;
  let fed=placedWater(top.x+.72*(p.x-top.x)+.06*coarse)*power;
  let across=turn*size+.05*face.x+.012*grain;
  let down=3.1*sqrt(run+.05)-3.4*g.eye.w;
  let streak=runsAt(across,down,pixel);

  // Overhangs stay dry. Water leaves the stone where it turns under.
  let holds=smoothstep(-.42,-.08,face.y+.16*coarse)*smoothstep(-.75,-.1,face.z+.5*max(0.,face.y)+.3);
  let far=sat(fallen/(1.45*size));
  let open=mix(.33,.50,smoothstep(.0,.22,far+.2*coarse))+.07*far-.15*(fed-.6)+.17*coarse;
  let film=holds*smoothstep(.02,.3,fed);
  let white=film*smoothstep(open-.02,open+.15,streak.tone);
  let clear=film*smoothstep(open-.16,open+.02,streak.tone);

  // Where the falls land, the water boils white before it can run.
  let facing=smoothstep(.12,.72,dot(face,normalize(vec3f(0.,1.,-.28)))+.2*grain);
  let struck=facing*placedWater(p.x)*power*(1.-smoothstep(.12,.62,fallen/size+.22*coarse));
  let churn=noise(vec2f(p.x*9.+2.*coarse,p.z*9.-p.y*7.-4.6*g.eye.w));
  let bubble=noise(vec2f(p.x*31.,p.z*29.-p.y*23.-7.*g.eye.w));
  let boil=struck*smoothstep(.2,.62,.62*churn+.38*bubble+.35*struck);

  // Froth climbs the foot of the rock as the pool slaps it.
  let lap=p.y-poolStage()-.05-.09*noise(vec2f(across*4.,1.7*g.eye.w))-.05*streak.strand;
  let froth=(1.-smoothstep(0.,.07,lap))*smoothstep(.25,.6,.5*bubble+.5*churn+.25*fed)*power;
  let foam=sat(max(max(white*(.5+.5*streak.thread),boil),.85*froth))*amount;

  // Spray keeps all of the stone wet and bare except far to the sides.
  let splash=smoothstep(.0,.35,max(placedWater(p.x),max(placedWater(p.x-.3*size),placedWater(p.x+.3*size)))+.25*coarse);
  let soaked=amount*power*max(.86*splash*smoothstep(-1.,-.45,face.y),clear);
  if(max(soaked,foam)<.01){discard;}

  let id=i32(floor(v.data.x+.5));
  let lod=log2(max(.0001,2048.*g.sampling.x*max(length(ds),length(dt))));
  let tex=material(v.uv,id,lod);
  let tangent=material(v.uv,min(id+1,6),lod).rgb*2.-1.;
  let stone=surfaceNormal(dx,dy,ds,dt,face,tangent);
  let view=normalize(g.eye.xyz-p);
  let value=dot(pow(tex.rgb,vec3f(2.2)),vec3f(.3,.55,.15));
  let base=vec3f(.92,1.,1.03)*(.035+.95*value)*(1.+.5*coarse);
  // The film rounds the grain below it and carries its own ripples.
  let ripple=vec3f(streak.strand-.5,.35*(churn-.5),streak.thread-.5);
  let n=normalize(mix(stone,face,.45*clear)+ripple*(.22+.5*clear));
  let light=shadow(p+face*.02);
  let nl=sat(dot(n,g.sun.xyz));
  let ambient=g.ambient.x*skyTint()*(.3+.2*n.y);
  let variance=(dot(dpdx(n),dpdx(n))+dot(dpdy(n),dpdy(n)))*g.sampling.x*g.sampling.x;
  let rough=sqrt(.034+min(.1,.14*variance));
  let ray=reflect(-view,n);
  var color=base*(ambient+lightColor()*nl*light*.32);
  color+=environment(ray,rough)*schlick(.045,sat(dot(n,view)))*(.75+.5*clear)*sat(ray.y+.45);
  color+=lightColor()*ggx(n,view,rough,.045)*light*.55;
  // Clear water over the stone, tinted like the falls beside it.
  color=mix(color,color*.55+g.tint.rgb*skyTint()*.17*(.4+.6*light),.6*clear);
  let relief=.5+.36*streak.strand+.3*streak.thread+.12*churn+.12*dot(n,normalize(vec3f(-.3,.8,.5)));
  let milk=(skyTint()*vec3f(.92,1.,1.04)*(.78+.12*face.y)+lightColor()*light*(.09+.2*nl))*relief;
  color=mix(color,milk,foam);
  // At the outline the water is frayed, so the stone has no drawn rim.
  let rim=smoothstep(.02,.34,abs(dot(face,view))+.3*(bubble-.5));
  let alpha=max(soaked,foam)*mix(1.,rim,smoothstep(.2,.6,foam));
  return zonePixel(vec4f(atmospheric(p,gradeTarget(color,g.stoneGrade)),alpha),Z_SHEET);
}

// Drops and mist thrown off the crown, and off the pool where the water comes
// down again. Every particle is a function of time, so a scene stays the same.
struct Splash {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) at:vec2f,
  @location(2) @interpolate(flat) mist:f32,
  @location(3) @interpolate(flat) alpha:f32,
  @location(4) @interpolate(flat) seed:f32,
}
@vertex fn rockSplashVS(@builtin(vertex_index) corner:u32,@builtin(instance_index) id:u32)->Splash {
  let none=Splash(vec4f(0.,0.,-1.,1.),vec3f(0.),vec2f(0.),0.,0.,0.);
  let k=f32(id)*1.37;
  let mist=id%6u==0u;
  let period=select(.42+.5*hash(k+3.1),1.1+.7*hash(k+3.1),mist);
  let clock=g.eye.w/period+hash(k+8.7);
  let round=floor(clock);
  let t=clock-round;
  let r=vec4f(hash(k+round*.73),hash(k+round*1.19+4.),hash(k+round*.37+9.),hash(k+round*.91+17.));
  let rock=placedRock(0u);
  let top=placedRock(1u);
  let size=rock.w;
  let age=t*period;
  let power=sat(sqrt(arrivalFlow(.8)*flowPulse(g.cascadePhase.x-.8*g.physics.z-age)/10.5));
  let low=id%3u==1u;
  var p=vec3f(0.);
  var velocity=vec3f(0.);
  var share=0.;
  let angle=2.*PI*r.y;
  if(low){
    let land=g.strikes[u32(r.x*7.999)];
    share=min(1.,1.6*land.z);
    p=vec3f(land.x+.22*(r.y-.5),poolStage()+.02,land.y+.26*(r.w-.5));
    velocity=vec3f(.75*cos(angle),.7+2.1*r.z*r.z,.35+.6*sin(angle));
  }else{
    let x=rock.x+1.2*size*(2.*r.x-1.);
    share=placedWater(x);
    p=vec3f(x,top.y,top.z+size*(.42*r.w-.12));
    p+=vec3f(0.,1.,1.)*(rockTop(p.x,p.z-p.y)-p.y);
    let out=(x-top.x)/size;
    velocity=vec3f(2.1*out+.95*cos(angle),1.1+3.1*r.z*r.z,.85+.8*sin(angle));
  }
  if(hash(k+round*1.7+29.)>share||power<=0.){return none;}
  velocity*=sqrt(power)*(.75+.25*size)*mix(1.,sqrt(rockAmount()),step(1.,rockAmount()));
  let grow=select(1.,.45,mist);
  let drag=select(1.1,3.2,mist);
  let gone=(1.-exp(-drag*age))/drag;
  let gravity=select(9.81,.9,mist);
  p+=velocity*grow*gone+vec3f(g.physics.y*.12*age,-.5*gravity*age*age,0.);
  let now=velocity*grow*exp(-drag*age)-vec3f(0.,gravity*age,0.);
  if(!mist&&p.y<poolStage()){return none;}
  let quad=vec2f(f32(corner==1u||corner==2u||corner==4u),f32(corner==2u||corner==4u||corner==5u))*2.-1.;
  let center=clip(warp(p));
  if(center.w<.05){return none;}
  var alpha=min(1.,rockAmount())*sqrt(power)*g.fx.z;
  var pos=center;
  if(mist){
    let extent=(.13+.55*sqrt(t))*(.6+.6*r.w)*size;
    pos=center+g.vp*vec4f(0.,quad.y*extent,0.,0.);
    let wide=length((g.vp*vec4f(0.,extent,0.,0.)).xy*vec2f(g.screen.x/g.screen.y,1.));
    pos.x+=quad.x*wide*g.screen.y/g.screen.x;
    alpha*=.62*smoothstep(0.,.08,t)*(1.-t)*(1.-t);
  }else{
    // Drawn out along its flight, and never thinner than a pixel.
    let ahead=clip(warp(p+now*.011));
    let aspect=g.screen.x/g.screen.y;
    var along=(ahead.xy/ahead.w-center.xy/center.w)*vec2f(aspect,1.);
    let long=length(along);
    along=select(vec2f(0.,1.),along/max(1e-6,long),long>1e-6);
    let radius=.005+.013*r.w*r.w*r.w;
    let scale=length((g.vp*vec4f(0.,1.,0.,0.)).xy*vec2f(aspect,1.))/center.w;
    let thin=1.1/g.screen.y;
    let half_=max(radius*scale,thin);
    let offset=along*quad.y*(half_+.5*long)+vec2f(-along.y,along.x)*quad.x*half_;
    pos=vec4f(center.xy+offset/vec2f(aspect,1.)*center.w,center.zw);
    alpha*=min(1.,radius*scale/thin)*smoothstep(0.,.03,t)*(1.-smoothstep(.6,1.,t));
  }
  return Splash(pos,p,quad,select(0.,1.,mist),alpha,r.y*19.+k);
}
@fragment fn rockSplashFS(v:Splash)->ZonePixel {
  let d=dot(v.at,v.at);
  if(d>=1.){discard;}
  let light=shadow(v.world);
  let milk=skyTint()*vec3f(.92,1.,1.04)*.92+lightColor()*light*.16;
  var alpha=v.alpha;
  if(v.mist>.5){
    let cloud=.6*noise(v.at*2.3+v.seed)+.4*noise(v.at*5.1+v.seed*1.7);
    alpha*=(1.-d)*(1.-d)*smoothstep(.2,.75,cloud+.2*(1.-d))*1.5;
  }else{
    alpha*=1.-smoothstep(.35,1.,d);
  }
  if(alpha<.004){discard;}
  return zonePixel(vec4f(atmospheric(v.world,milk),alpha),Z_SPRAY);
}
