// Each branch uses sixteen quads around its bark and a triangle fan
// at each end. Interpolate the local radial vector across the UV seam.
struct LogVertex {
  @builtin(position) position:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) wood:vec3f,
  @location(3) @interpolate(flat) part:vec2f,
}
@vertex fn logVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->LogVertex {
  let cap=id>=96u;
  let uv=corner(id);
  let sector=select(f32(id/6u)+uv.x,f32((id/3u)%16u+min(1u,id%3u)),cap);
  let center=cap&&id%3u==2u;
  let angle=2.*PI*sector/16.;
  let u=select(uv.y,select(0.,1.,id>=144u),cap);
  let radial=vec2f(cos(angle),sin(angle))*select(1.,0.,center);
  let held=i==0u;
  let seed=hash(f32(i)+31.);
  let rotation=f32(i)*2.4;
  let side=vec3f(cos(rotation),0.,sin(rotation));
  let tilt=.14+.28*seed;
  let branch=-side*(.8+.22*seed)+vec3f(.11*sin(rotation),tilt,-.11*cos(rotation));
  let dir=select(branch,vec3f(1.1,select(.51,.06,g.flags.x>0.),.55),held);
  let base=g.pit.xyz+side*(.54+.07*seed)-vec3f(0.,.14,0.);
  let start=select(base,g.stick.xyz,held);
  let right=normalize(cross(dir,vec3f(0.,1.,0.)));
  let up=normalize(cross(right,dir));
  let norm=radial.x*right+radial.y*up;
  let radius=select((.073+.034*seed)*g.fireBed.x,.058,held)*(.89+.19*u)*(.97+.08*cos(angle*5.+seed));
  let p=warp(start+dir*u+norm*radius);
  let n=select(norm,normalize(dir)*(2.*u-1.),cap);
  return LogVertex(clip(p),p,n,vec3f(radial,u),vec2f(f32(i),select(0.,1.,cap)));
}

@fragment fn logFS(v:LogVertex)->ZonePixel {
  let u=v.wood.z;
  let radial=v.wood.xy;
  let held=v.part.x==0.;
  let cap=v.part.y>.5;
  let seed=v.part.x*21.3;
  let uv=radial*vec2f(8.,12.)+u*vec2f(1.2,3.4)+seed;
  let ridges=fbm(uv);
  let grain=fbm(uv*2.83+ridges*1.5);
  let rings=.5+.5*cos(58.*length(radial)+ridges*4.);
  let detail=select(ridges*.56+grain*.44,.34*rings+.66*grain,cap);
  let heat=select(g.smoke.w*(1.-abs(u-.51)*1.59),g.stick.w*(1.-u),held);
  let cracked=abs(noise(uv*1.8+grain*1.4)-.51);
  let seam=1.-smoothstep(.012,.083,cracked);
  let ember=smoothstep(.4,1.,heat+detail*.24);
  let ash=smoothstep(.7,.87,grain)*ember;
  let bark=vec3f(.22,.083,.026)*(.28+detail)*select(1.,1.72,cap);
  let wet=select(g.quench.z,0.,held);
  let albedo=mix(bark,vec3f(.018,.013,.012)*(.41+detail)+ash*.12,max(ember,.86*wet));
  let n=normalize(v.normal+vec3f(grain-.5,detail-.5,ridges-.5)*.59);
  let view=normalize(g.eye.xyz-v.p);
  let coal=glowColor(g.fireLamp.w);
  let emission=coal*ember*ember*(.27+seam*4.7+grain*.45)*g.plume.w*flicker();
  let direct=lightColor()*shadow(v.p+n*.012)*sat(dot(n,g.sun.xyz))*.23;
  let sheen=wet*pow(sat(dot(reflect(-view,n),g.sun.xyz)),24.)*direct;
  let color=albedo*(skyTint()*.21+direct)+sheen+fireLight(v.p,n,view,albedo,.72)+gradeTarget(emission,g.fireGrade);
  return gradeSample(vec4f(atmospheric(v.p,color),43.),
    Z_PROPS,v.p.y,gradeRain(v.p.y),0.,v.position.xy);
}

// Project the eight corners of a wind-sheared volume. Both camera passes
// trace through this same field, including when looking down on the fire.
struct FlameBounds {
  @builtin(position) pos:vec4f,
  @location(0) ndc:vec2f,
  @location(1) @interpolate(flat) base:vec3f,
  @location(2) @interpolate(flat) shape:vec3f,
  @location(3) @interpolate(flat) time:f32,
}
const fireMin=vec3f(-1.6,-.13,-1.6);
const fireMax=vec3f(1.6,1.23,1.6);
@vertex fn flameVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->FlameBounds {
  let held=i==1u;
  let h=select(g.fire.y*max(.03,g.smoke.w),g.stick.w*.48,held);
  let r=select(g.combustion.x*sqrt(max(.03,g.smoke.w)),.13*g.stick.w,held);
  let base=warp(select(g.pit.xyz,g.stick.xyz,held));
  let lean=fireBend(h);
  var lo=vec2f(1.);
  var hi=vec2f(-1.);
  for(var k=0u;k<8u;k++){
    let q=mix(fireMin,fireMax,vec3f(f32(k&1u),f32((k>>1u)&1u),f32(k>>2u)));
    let p=clip(base+vec3f(q.x*r+q.y*lean,q.y*h,q.z*r));
    if(p.w<=.07){lo=vec2f(-1.);hi=vec2f(1.);break;}
    lo=min(lo,p.xy/p.w);
    hi=max(hi,p.xy/p.w);
  }
  let ndc=clamp(mix(lo,hi,corner(id)),vec2f(-1.),vec2f(1.));
  return FlameBounds(vec4f(ndc,.5,1.),ndc,base,vec3f(r,h,lean),select(g.gasPhase.x,g.gasPhase.w,held));
}

// Trilinear value noise using adjacent, offset slices of the grain texture.
fn combustionNoise(p:vec3f)->f32 {
  let i=floor(p);
  let f=fract(p);
  let w=f*f*(3.-2.*f);
  let stepZ=vec2f(37.,157.);
  let q=i.xy+w.xy+stepZ*i.z+.5;
  return mix(noise(q),noise(q+stepZ),w.z);
}
fn fireLocal(d:vec3f,shape:vec3f)->vec3f {
  let y=d.y/shape.y;
  return vec3f((d.x-y*shape.z)/shape.x,y,d.z/shape.x);
}
struct FlameSample {
  @location(0) light:vec4f,
  @builtin(frag_depth) depth:f32,
  @location(1) dry:vec4f,
  @location(2) wet:vec4f,
  @location(3) matte:vec4f,
}
@fragment fn flameFS(v:FlameBounds)->FlameSample {
  let reflectY=vec3f(1.,1.-2.*g.detail.z,1.);
  let camera=g.eye.xyz*reflectY;
  let wp=g.inv*vec4f(v.ndc,.98,1.);
  let rayDir=normalize(wp.xyz/wp.w-g.eye.xyz)*reflectY;
  let o=fireLocal(camera-v.base,v.shape);
  let d=fireLocal(rayDir,v.shape);
  let inv=1./select(d,vec3f(1e-7),abs(d)<vec3f(1e-7));
  let a=(fireMin-o)*inv;
  let b=(fireMax-o)*inv;
  let near=min(a,b);
  let far=max(a,b);
  let entry=max(.071,max(near.x,max(near.y,near.z)));
  let exit=min(far.x,min(far.y,far.z));
  if(exit<=entry){discard;}

  let burn=flicker();
  let clock=v.time;
  let curl=g.combustion.z;
  let blue=smoothstep(1.,6.,g.fireHeat.z);
  let steps=16+i32(g.post.w)*10;
  let stride=(exit-entry)/f32(steps);
  let opticalStep=g.combustion.w*stride/v.shape.x;
  let jitter=.31+.38*noise(v.pos.xy);
  var radiance=vec3f(0.);
  var trans=1.;
  var first=exit;
  for(var j=0;j<steps;j++){
    let distance=entry+stride*(f32(j)+jitter);
    let q=o+d*distance;
    let y=max(0.,q.y);
    let drift=vec2f(sin(7.5*y-3.31*clock),cos(8.3*y-2.6*clock));
    let offset=q.xz-drift*(.027+.134*y)*curl;
    if(dot(offset,offset)>2.45){continue;}
    // Trace back along a helix. Rotation preserves the cross-sectional
    // area and leaves the fuel pockets anchored to the logs.
    let twist=g.fireFlow.y*y;
    let sc=vec2f(sin(twist),cos(twist));
    let radial=vec2f(dot(offset,sc.yx),dot(offset,vec2f(-sc.x,sc.y)));
    // The base has four fuel pockets. As the gas rises the pockets
    // converge and entrain cooler air. All octaves advect upward.
    let lift=(3.7*y-clock*2.15)*g.fireFlow.z;
    let coarse=combustionNoise(vec3f(radial*2.45*g.fireFlow.z,lift));
    let delta=vec2f(coarse-.5,sin(lift+coarse*4.)*.32)*curl;
    let flow=vec3f(radial*5.4*g.fireFlow.z+delta,1.58*lift+coarse);
    let eddy=combustionNoise(flow);
    let fine=combustionNoise(2.17*flow.yzx+.67*eddy);
    let turbulence=(coarse-.5)*.62+g.fireFlow.w*((eddy-.5)*.35+(fine-.5)*.16);
    let center=radial+delta*.29;
    // An endpoint-preserving quadratic changes taper without moving
    // either the fuel bed or the reference height of the crown.
    let taper=y+(g.fireBed.z-1.)*y*max(0.,1.-y);
    let s=g.fireBed.y*(1.-.6*taper);
    let heart=.58*burn-.54*taper-length(center);
    let left=.43-.54*taper-length(center-vec2f(-.57,.14)*s);
    let right=.39-.48*taper-length(center-vec2f(.55,.22)*s);
    let back=.36-.54*taper-length(center-vec2f(.06,-.59)*s);
    let margin=max(max(left,right),max(heart,back));
    let front=margin+turbulence*(.22+.78*curl);
    let gate=smoothstep(-.13,.025,q.y)*(1.-smoothstep(1.,1.22,y))*(1.-smoothstep(1.26,1.58,length(q.xz)));
    let flame=smoothstep(-.08,.17,front/g.fireBed.w)*gate;
    if(flame<.001){continue;}
    if(first==exit){first=distance;}
    let core=smoothstep(.01,.46,front);
    // Relative fourth-power emission keeps the hot core bright while
    // entrainment cools the tips. Wien ratios set chromaticity separately.
    let relative=max(.25,.82+(.18+g.fireHeat.x)*core+.22*(eddy-.5)-g.fireHeat.y*y);
    let square=relative*relative;
    let source=glowColor(g.fire.z*relative)*(.45+1.95*square*square)*burn;
    // A cleaner burn extends the blue reaction zone up the front and
    // reduces the contribution of glowing soot inside the flame.
    let base=exp(-mix(15.,1.35,blue)*y)*smoothstep(-.04,.03,front)*(1.-smoothstep(.03,.19+.4*blue,front));
    let emission=g.fireHeat.w*(source*(1.-.91*blue)+vec3f(.04,.35,1.35)*base*g.fireHeat.z);
    let absorb=1.-exp(-opticalStep*flame*(1.3+1.58*core));
    radiance+=trans*absorb*emission;
    trans*=1.-absorb;
    if(trans<.012){break;}
  }
  if(trans>.995){discard;}
  let pos=clip(camera+first*rayDir);
  let light=vec4f(gradeTarget(radiance/(1.-trans),g.fireGrade),1.-trans);
  let sample=gradeSample(light,Z_PROPS,(camera+first*rayDir).y,0.,0.,v.pos.xy);
  return FlameSample(sample.color,sat(pos.z/max(.0001,pos.w)),sample.dry,sample.wet,sample.matte);
}

@vertex fn plumeVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle {
  let k=f32(i)*3.76;
  let sparks=i<200u;
  let steam=i>=264u;
  let r=vec3f(hash(k+.8),hash(k+7.),hash(k+12.));
  let angle=2.*PI*r.x;
  let radial=vec2f(cos(angle),sin(angle));
  let g0=g.physics.x;
  let h=g.fire.y;
  let wind=g.fireFlow.x;
  let seed=hash(k+4.);
  if(sparks){
    // Exact drag trajectory with a constant wind. Choose a lifetime
    // relative to apex time so changing gravity changes the whole arc.
    let drag=g.plume.y;
    let launch=g.plume.x*sqrt(2.*g0*h)*(.51+1.01*r.y);
    let apex=log(1.+drag*launch/g0)/drag;
    let duration=1.64*apex;
    let lane=r.y*7.;
    let i0=min(6u,u32(lane));
    let i1=i0+1u;
    let phase=mix(g.sparkPhase[i0/4u][i0%4u],g.sparkPhase[i1/4u][i1%4u],fract(lane));
    let u=fract(seed+phase);
    let age=u*duration;
    let damp=exp(-drag*age);
    let travel=(1.-damp)/drag;
    let rise=(launch+g0/drag)*travel-g0*age/drag;
    let horizontal=radial*(r.z*g.combustion.x*.94+(.28+1.1*r.z)*travel)+vec2f(wind*(age-travel),0.);
    let pos=g.pit.xyz+vec3f(horizontal.x,.05+rise,horizontal.y);
    // Use the projected travel during the exposure. This follows the
    // viewing direction even in the mirrored pass and with camera roll.
    let lateral=(.28+1.1*r.z)*damp;
    let velocity=vec3f(wind*(1.-damp)+radial.x*lateral,(launch+g0/drag)*damp-g0/drag,radial.y*lateral);
    let tail=velocity*min(age,g.fireTrail.y);
    let p=warp(pos-.5*tail);
    let a=clip(warp(pos));
    let b=clip(warp(pos-tail));
    let scale=vec2f(length(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x)),length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y)));
    let streak=(a.xy-b.xy*a.w/max(.07,b.w))/scale;
    let rotation=atan2(-streak.x,streak.y+1e-7)+radians(g.flags.y)+g.lens.w*PI;
    let width=g.fireTrail.x*(.55+.9*r.x);
    let size=vec2f(width,width+.5*min(.65,length(streak)));
    let alpha=g.smoke.w*g.smoke.x*smoothstep(0.,.07,u)*(1.-smoothstep(.44,1.,u))*smoothstep(0.,.04,rise);
    var spark=billboard(id,p,size,2.,alpha,rotation);
    spark.attrs.z=exp(-g.fireTrail.z*age);
    spark.speed=length(velocity);
    return spark;
  }
  if(!steam){
    let speed=.42*g.plume.z*sqrt(g0*h);
    let lifetime=min(4.5,4.8/max(.1,speed))*(.78+r.x*.44);
    let t=fract(seed+g.gasPhase.z/(.78+r.x*.44));
    let rise=speed*lifetime*t/(1.+.65*t);
    let spread=g.fireTrail.w*rise;
    let offset=radial*(.65*g.combustion.x*r.y+.42*spread);
    let swirl=sin(t*7.+k+g.eye.w*.59)*t*.32;
    let seconds=lifetime*t;
    let drift=wind*(seconds-.55*(1.-exp(-seconds/.55)));
    let p=g.pit.xyz+vec3f(offset.x+swirl+drift,.04+rise,offset.y+.26*t*sin(k+t*3.));
    let size=(.12+.88*spread)*(.75+r.z*.48);
    var smoke=billboard(id,warp(p),vec2f(size),0.,g.smoke.y*g.smoke.w*.091*sin(PI*t),angle+t*1.15);
    let rate=1.+.65*t;
    smoke.speed=length(vec2f(wind*(1.-exp(-seconds/.55)),speed/(rate*rate)));
    return smoke;
  }

  // The pit and tip have separate clocks. Stagger the first emissions so
  // the cloud forms at contact and rolls upward from the actual source.
  let pit=i<340u;
  var density=select(g.steam.w,g.quench.x,pit)*g.smoke.z;
  var elapsed=select(g.quench.w,g.quench.y,pit);
  var source=select(g.steam.xyz,g.pit.xyz,pit);
  if(i>=384u){
    let index=(i-384u)/32u*2u;
    source=g.steamJets[index].xyz;
    density=g.steamJets[index].w*g.smoke.z;
    elapsed=g.steamJets[index+1u].x;
  }
  let lifetime=g.vapor.y*(.72+.56*r.z);
  let age=elapsed-lifetime*.55*seed*seed;
  if(density<.0001||age<0.){
    return billboard(id,source,vec2f(0.),3.,0.,0.);
  }
  let t=fract(age/lifetime);
  let seconds=lifetime*t;
  // Integrate lift u/(1 + k t) and horizontal acceleration toward the wind.
  let travel=log(1.+1.14*seconds)/1.14;
  let rise=g.vapor.x*travel*(.61+.55*r.y);
  let drift=g.condensate.y*g.physics.y*(seconds-.55*(1.-exp(-seconds/.55)));
  let swirl=g.vapor.w*(sin(3.7*seconds+angle)-sin(angle))*.22;
  let radius=select(.08,.37,pit)*sqrt(r.z)+g.vapor.z*travel*(.5+r.x);
  let roll=angle+swirl+g.vapor.w*seconds*(r.y-.5);
  let offset=vec2f(cos(roll),sin(roll))*radius+vec2f(drift+swirl,.64*swirl);
  let p=source+vec3f(offset.x,.08+rise,offset.y);
  let size=g.condensate.x*select(.78,1.,pit)*(.14+.55*travel)*(.74+.52*r.y);
  let fade=smoothstep(0.,.038,t)*(1.-smoothstep(.39,1.,t));
  var puff=billboard(id,warp(p),size*vec2f(1.,1.24),3.,density*fade,roll+.66*seconds);
  let rate=1./(1.+1.14*seconds);
  let windSpeed=g.condensate.y*g.physics.y*(1.-exp(-seconds/.55));
  puff.speed=length(vec3f(windSpeed,g.vapor.x*rate*(.61+.55*r.y),g.vapor.z*rate*(.5+r.x)));
  return puff;
}
@fragment fn plumeFS(v:Particle)->ZonePixel {
  let r=dot(v.uv,v.uv);
  if(r>=1.||v.attrs.y<.0001){discard;}
  if(v.attrs.x>2.5){
    // Two scales of advected noise break the billows into condensing
    // filaments. Optical depth tapers with the length of the sphere chord.
    let uv=v.uv;
    let clock=g.eye.w;
    let q=uv*2.42+v.world.xz*1.4+v.attrs.z;
    let fold=vec2f(noise(q+clock*.27),noise(q.yx-clock*.31+14.2))-.5;
    let fine=fbm(2.1*q+g.vapor.w*fold+vec2f(.24,-.46)*clock);
    let chord=sqrt(1.-r);
    let margin=chord+fine*.82-.79;
    let fog=smoothstep(-.32*g.condensate.z,.32*g.condensate.z,margin);
    let tau=.16*v.attrs.y*chord*chord*fog*smoothstep(.32,.67,fine);
    let toEye=normalize(g.eye.xyz-v.world);
    let phase=.63*pow(1.36+.84*dot(toEye,g.sun.xyz),-1.5);
    let rim=glowColor(g.fire.z)*g.fire.x*flicker()*exp(-1.31*distance(v.world,g.pit.xyz));
    let white=vec3f(.46,.52,.58)+skyTint()*(.41+.32*chord);
    let lit=white+lightColor()*.074*phase+rim*.61;
    return gradeSample(vec4f(g.condensate.w*lit,1.-exp(-tau)),
      Z_SPRAY,v.world.y,1.,v.speed,v.pos.xy);
  }
  if(v.attrs.x>1.5){
    let heat=v.attrs.z;
    let spark=glowColor(mix(293.,1.3*g.fire.z,heat));
    let emission=spark*heat*heat*(3.+7.*exp(-6.*r));
    return gradeSample(vec4f(gradeTarget(emission,g.fireGrade),sat(1.62*v.attrs.y*heat*(1.-r))),
      Z_PROPS,v.world.y,0.,v.speed,v.pos.xy);
  }
  // Shared with geothermal vapor. Both clouds receive skylight, only
  // the wood smoke gets a strong warm rim directly above the source.
  let puff=fbm(v.uv*3.6+v.world.xz*1.45+vec2f(0.,-g.eye.w*.39));
  let fog=(1.-r)*(1.-r)*smoothstep(.13,.82,puff);
  let vapor=v.attrs.x>.5;
  let warm=gradeTarget(glowColor(g.fire.z),g.fireGrade)*flicker()*g.fire.x*exp(-1.43*distance(v.world,g.pit.xyz));
  let smoke=skyTint()*.24+vec3f(.067,.052,.044)+warm*.51;
  let white=vec3f(.62,.69,.76)+skyTint()*.53;
  return gradeSample(vec4f(select(smoke,white,vapor),sat(v.attrs.y*fog*1.48)),
    select(Z_PROPS,Z_SPRAY,vapor),v.world.y,select(0.,1.,vapor),v.speed,v.pos.xy);
}

@vertex fn weatherVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
  let k=f32(i)*2.93;
  let leaf=i<860u;
  let mode=g.storm.x;
  let hail=mode==4.;
  let snow=mode>=5.;
  let r=vec3f(hash(k+2.),hash(k+9.),hash(k+3.));
  let speed=select(select(8.7,1.28,snow),0.87*g.leaves.y,leaf)*(0.74+r.z*0.59)*g.storm.w*sqrt(g.physics.x/9.81);
  let travel=select(select(8.7,1.28,snow)*g.stormTravel.y,.87*g.stormTravel.w,leaf);
  let t=fract(hash(k+7.)+travel*(.74+r.z*.59)/13.);
  var y=13.*(1.-t);
  if(hail && t>0.83){y=sin((t-0.83)*18.48)*0.51;}
  let breeze=select(g.storm.z+select(0.,6.,mode==3.||mode==6.),g.physics.y+0.65,leaf);
  let swirl=sin(g.eye.w*1.2+6.*t+r.z*10.)*select(0.,select(.68,.68*g.leaves.w,leaf),leaf||snow);
  let x=fract(r.x+(select(g.stormTravel.x,g.stormTravel.z,leaf)+swirl)/23.)*23.-11.5;
  var p=vec3f(x,y,19.*r.y-6.8+swirl);
  if(leaf){
   p.x=x*g.canopy.z+sin(g.eye.w+floor(r.x*8.))*g.leaf.z*2.;
   p.y+=sin(t*17.+k)*.48*g.leaf.y;
   p.z=mix(r.y*10.-4.,p.z,g.leaf.x);
  }
  let radius=(0.55+r.z)*g.weather.x;
  var size=vec2f(0.003,0.06+speed*0.009)*radius;
  var a=select(0.29,0.115,mode==1.);
  if(snow||hail){size=vec2f(select(0.027,0.018,snow))*radius;a=0.94;}
  if(leaf){size=vec2f(.034*(1.+.32*g.canopy.y*sin(k+g.eye.w*2.)),.078)*(.72+r.z)*g.canopy.x;a=1.;}
  let spin=select(atan2(breeze,speed),g.eye.w*2.*g.leaves.z+k,leaf);
  if(leaf && r.z>g.weather.w){a=0.;}
  p+=fanVelocity(p)*select(.033,.153,leaf||snow);
  let world=warp(p);
  if(!leaf&&snow){
    // Keep a subpixel flake's energy continuous as it falls through a
    // pixel. The foggy near field softens rather than becoming white discs.
    let proj=length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
    let footprint=2.*max(.01,clip(world).w)/(g.screen.y*max(.01,proj));
    let sigma=sqrt(size.x*size.x+footprint*footprint*.73);
    a*=size.x*size.y/(sigma*sigma);
    size=vec2f(sigma);
    if(g.smoke.w>0.){
      // Snow entrained at the edge of a hot plume melts on the way in.
      let height=g.fire.y*g.smoke.w;
      let q=p-g.pit.xyz;
      let lane=clamp(q.y/max(.01,height),0.,1.);
      let radius=length(q.xz-vec2f(fireBend(height)*lane,0.));
      let zone=g.combustion.x+height*.18;
      let warm=1.-smoothstep(height*.65,height*1.6+.5,q.y);
      a*=1.-warm*g.smoke.w*(1.-smoothstep(zone*.36,zone*1.39,radius));
    }
  }
  if(leaf||hail){
    let proj=length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
    let px=2.*max(.001,clip(world).w)/(g.screen.y*max(.01,proj));
    let axes=sqrt(size*size+vec2f(1.08*px*px*select(g.stability.x,g.stability.y,leaf)));
    a*=size.x*size.y/max(1e-12,axes.x*axes.y);
    size=axes;
  }
  if(!leaf&&!snow&&!hail){
    // Thin oblique streaks straddle several sample centers. Cover the
    // pixel footprint and preserve the integrated opacity of the drop.
    let proj=length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
    let width=max(size.x,1.55*max(.001,clip(world).w)/(g.screen.y*max(.01,proj)));
    a*=size.x/width;
    size.x=width;
  }
  a*=smoothstep(0.56,1.55,distance(world,g.eye.xyz));
  var particle=billboard(id,world,size,select(mode,7.,leaf),a,spin);
  particle.speed=length(vec2f(breeze,speed));
  return particle;
}
@fragment fn weatherFS(v:Particle)->ZonePixel{
  let r=dot(v.uv,v.uv);
  let pixel=max(length(dpdx(v.uv)),length(dpdy(v.uv)))*g.sampling.x;
  if(r>=1.||v.attrs.y<0.001){discard;}
  let mode=v.attrs.x;
  var alpha=1.-smoothstep(0.48,1.,r);
  var c=skyTint()*1.23;
  if(mode>=4.5){
    alpha=pow(1.-r,0.29+g.weather.y*2.);
    c=vec3f(.8,.89,1.)*mix(.71,1.38,sat(.49*g.sun.y+.52));
    if(mode<6.5&&g.fire.x>0.){
      let gas=warp(g.pit.xyz+vec3f(0.,g.fire.y*.54,0.));
      let d=v.world-gas;
      let heat=1.-exp(-.61*g.fire.x/(.32+dot(d,d)));
      c=mix(c,glowColor(g.fire.z)*1.32,heat);
    }
  }
  if(mode>6.5){
    c=mix(vec3f(0.28,0.52,0.048),vec3f(0.94,0.18,0.016),g.grove.z);
    c=mix(c,vec3f(.91,.52,.04),smoothstep(.94-g.canopy.w,1.,hash(floor(v.attrs.z*3.))));
    let d=v.uv.x+g.canopy.y*.19*v.uv.y*v.uv.y;
    let keep=1.-g.stability.y*smoothstep(.04,.12,pixel);
    let serration=.043*sin(v.uv.y*37.)*keep;
    let aa=g.stability.y*min(.32,.57*pixel);
    alpha=1.-smoothstep(-aa,.07+aa,abs(d)+v.uv.y*v.uv.y*.66-.65-serration);
    c*=.78+.21*abs(d)+.29*exp(-abs(d)*30.)+.14*keep*cos(v.uv.y*25.-abs(d)*14.);
  }
  if(mode<3.5&&g.bowOne.w>0.){
    let view=normalize(g.eye.xyz*vec3f(1.,1.-2.*g.detail.z,1.)-v.world);
    c+=spraySpectrum(view,sprayLight(v.world));
  }
  if(abs(mode-4.)<0.5){c*=0.55+pow(sat(1.-r),5.);}
  return gradeSample(vec4f(c,alpha*v.attrs.y),
    select(Z_SPRAY,Z_PLANTS,mode>6.5),v.world.y,select(1.,0.,mode>6.5),v.speed,v.pos.xy);
}
