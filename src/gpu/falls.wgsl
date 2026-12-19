// Each ribbon is parameterized by flight time. Its leading edge is horizontal
// above the shelf and accelerates along the local gravity vector after release.
struct Ribbon {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) coords:vec3f,
  @location(2) layer:f32,
  @location(3) feed:f32,
  @location(4) source:vec2f, // original stream index and unbent texture coordinate
}
fn stream(i:u32)->vec4f {
  if(g.channel.x>0. || g.style.w==12.){
    // Keep all secondary jets inside the one outlet, even for a narrow lip.
    let lane=array<f32,5>(0.,-.405,.401,-.219,.178)[i];
    let width=array<f32,5>(1.,.17,.18,.2,.31)[i];
    let x=BRINK.x+lane*3.9*g.cascade.y;
    return vec4f(x,width*3.9,BRINK.y,sillZ(x,0.));
  }
  switch i {
    case 1u: {return vec4f(-3.86,0.78,6.39,-3.25);}
    case 2u: {return vec4f(1.63,0.69,6.32,-3.28);}
    case 3u: {return vec4f(-2.42,0.52,6.43,-3.17);}
    case 4u: {return vec4f(-3.86,1.05,2.64,-2.58);}
    default: {return vec4f(-0.72,3.63,6.48,-3.26);}
  }
}
fn corner(id:u32)->vec2f {
  return array<vec2f,6>(vec2f(0.,0.),vec2f(0.,1.),vec2f(1.,1.),vec2f(0.,0.),vec2f(1.,1.),vec2f(1.,0.))[id%6u];
}
// Apply the concave crest to both halves of the river. Its wings recede
// smoothly into the upstream channel instead of pulling the headwater along.
fn siteCrest(x:f32,d:f32)->vec3f{
  if(g.fallSite.x==0. && g.fallSite.y==0.){return vec3f(0.);}
  let theta=2.73*x;
  let reach=g.fallSite.x*(1.-cos(theta));
  // Extend the sides under the bank behind the outer tips of the arc.
  let bank=4.*x*x;
  let shoulder=1.1*x*bank*bank*(1.-smoothstep(.0,3.,d));
  let rim=vec3f((sin(theta)-1.75*x+shoulder)*g.fallSite.x,0.,reach);
  let wide=g.fallSite.y*vec3f(3.1*x,0.,.23*sin(x*12.)+.17*sin(x*27.));
  return (rim+wide)*g.fallShape.x*(1.-smoothstep(0.,5.,d));
}
fn channelSurface(x:f32,d:f32)->vec3f {
  let section=channelSection(d);
  let lateral=x*2.*section.y;
  let q=vec2f(lateral*1.78,(d+g.upstream.w)*.56);
  let wave=noise(q)*.76+.24*noise(q*2.1+1.27)-.5;
  let chop=.115*min(2.,g.upstream.y)*g.channel.y*sat(abs(g.inlet.z));
  let standing=riffle(d,x*2.)*min(.18,.22*g.inlet.y)*g.channel.y*sat(abs(g.inlet.z));
  let level=section.z+standing+chop*wave-.22*(1.-smoothstep(0.,.35,g.fluid.x))*(1.-smoothstep(0.,.96,d));
  return vec3f(section.x+lateral,level,sillZ(section.x+lateral,d))+siteCrest(x,d);
}

// The upper plunge accelerates to the sill, crosses the shelf, then starts
// a second ballistic arc from rest in the vertical direction.
fn siteFlight(p:vec3f,x:f32,t:f32,flow:f32)->vec3f{
  let amount=g.fallShape.x;
  let h=sat(t*t);
  var q=p;
  if(g.fallSite.x>0. || g.fallSite.y>0.){
    let rim=siteCrest(x,max(0.,-t)*7.);
    q+=rim*vec3f(1.-.62*h,1.,1.-.38*h);
    if(g.fallSite.x>0. && t>0.){
      // A fast sheet clears the projecting rock face before drag turns
      // the jet downward. Keep the crest and pool endpoints unchanged.
      let thrust=min(1.92,(1.48+.75*flow)*g.cascade.z);
      q.z+=amount*thrust*t*(1.-t)*(2.-t);
    }
  }
  if(g.fallSite.z>0. && t>0.){
    let a=sat(t/.6);
    let b=sat((t-.6)/.14);
    let c=max(0.,(t-.74)/.26);
    let y=BRINK.y-4.79*a*a-.05*b-1.64*c*c;
    let z=1.07*a+1.11*b+.84*c;
    let nominal=t*(1.48+.75*flow)*g.cascade.z*mix(1.,.52,sqrt(g.ice.x));
    q.y+=(y-BRINK.y*(1.-t*t))*amount;
    q.z+=(z-nominal)*amount;
    q.x+=amount*(.17*sin(PI*b)+x*.7*sin(PI*b));
  }
  if(g.fallSite.w>0. && t>0.){
    // Concentrate forward motion in the first part of the plunge.
    q.z+=amount*1.42*(1.-exp(-6.*t))*(1.-sat(t));
    q.x+=amount*(.14*sin(5.*t)*t+.09*t*t*sin(23.*x));
  }
  return q;
}

// Work in drop height, so the waist stays at the requested level regardless
// of gravity. At the brink every displacement and its first derivative vanish.
fn sculptFall(p:vec3f,s:vec4f,x:f32,flight:f32,span:f32)->vec3f{
  let h=sat(flight*flight);
  let focus=g.fallShape.w;
  let upper=smoothstep(0.,focus,h);
  let lower=smoothstep(focus,1.,h);
  let scale=1.+(g.fallShape.z-1.)*upper+(g.fallShape.y-g.fallShape.z)*lower;
  let envelope=4.*h*(1.-h);
  let spread=smoothstep(0.,.34,h);
  let gather=spread*g.fallPath.w;
  let angle=2.*PI*g.fallRibbons.z*h;
  let phase=2.*PI*(x+.5)*g.fallRibbons.x;
  // Compress each pitch around its centre. This continuous map avoids
  // stretching triangles across discontinuous steps between adjacent jets.
  let fold=sin(phase)*g.fallRibbons.y*spread/(2.*PI*g.fallRibbons.x);
  let center=BRINK.x+(.19+.38*g.physics.y)*h;
  let offset=(s.x-BRINK.x)*gather;
  let displacement=(p.x-center-offset+span*fold)*min(2.5,scale);
  let side=g.fallPath.x*envelope+g.fallPath.z*sin(2.*PI*h);
  let bow=g.fallPath.y*envelope+g.fallRibbons.w*spread*cos(phase);
  let q=vec3f(center+side+displacement*cos(angle),p.y,p.z+bow+1.36*tanh(.72*displacement*sin(angle)));
  return mix(p,q,g.fallShape.x);
}
fn ribbonCoverage(x:f32,flight:f32)->f32{
  let gap=g.fallRibbons.y*g.fallShape.x*smoothstep(.015,.31,flight*flight);
  let d=abs(fract((x+.5)*g.fallRibbons.x)-.5);
  var cover=1.-smoothstep(.5-.39*gap,.55-.39*gap,d);
  if(g.fallSite.y>0.){
    let slit=min(min(abs(x+.29)*27.,abs(x+.087)*66.),min(abs(x-.125)*33.,abs(x-.337)*49.));
    cover*=mix(1.,smoothstep(.34,1.,slit),g.fallShape.x*smoothstep(0.,.24,flight));
  }
  return cover;
}

// Normalized distance across a strand, round face and travelling neck.
// The same cross section controls silhouettes, depth and the optical path.
fn syrupCord(x:f32,t:f32)->vec3f{
  let travel=t-g.cascadePhase.y;
  let pitch=x*g.syrup.z;
  let lane=syrupLane(pitch,travel);
  let bead=g.coiling.z*(.215*sin(13.7*travel-2.4*pitch)+.118*sin(23.4*travel+1.67*pitch));
  let spread=1.+.41*smoothstep(.953,1.,t)*g.coiling.x;
  let radius=mix(.51,.293,smoothstep(.06,.75,t))*(1.+bead)*spread;
  let side=lane/radius;
  return vec3f(side,sqrt(max(0.,1.-side*side)),bead);
}
// Approximate the second refraction at the far side of a rounded bead.
// Keep the environment fallback for reflected views and off-screen rays.
fn syrupBackdrop(p:vec3f,v:vec3f,n:vec3f,width:f32,ambient:vec3f)->vec3f{
  if(g.brinkLight.z<=0.||g.detail.z>0.){return ambient;}
  let normal=select(n,-n,dot(n,v)<0.);
  let inside=refract(-v,normal,1./g.fluid.w);
  let exitNormal=normal-2.*dot(normal,inside)*inside;
  let outside=refract(inside,-exitNormal,g.fluid.w);
  let sample=project(p+g.brinkLight.z*(width*inside+.71*outside));
  let edge=min(sample,1.-sample);
  let visible=smoothstep(.01,.074,min(edge.x,edge.y));
  let scene=textureSampleLevel(backdrop,linear,clamp(sample,vec2f(.001),vec2f(.999)),0.).rgb;
  return mix(ambient,min(scene,vec3f(2.4)),visible);
}

@vertex fn fallsVS(@builtin(vertex_index) id:u32,@builtin(instance_index) sourceIndex:u32)->Ribbon{
  // Fully gathered falls have no surviving secondary fragments. Compact
  // the draw to the three primary sheets and preserve their layer seeds.
  let instance=select(sourceIndex,sourceIndex*5u,g.plunging.z>0.);
  let m=u32(g.detail.y);
  let uv=vec2f(f32(id%(m+1u)),f32(id/(m+1u)))/f32(m);
  let upstream=g.channel.x>0.;
  let main=upstream&&instance==0u;
  let layer=f32(instance/5u);
  // The scattering sheets are redundant behind a continuous viscous
  // surface. Keep one connected layer so the wet lip cannot draw twice.
  if(g.sugar.w>=1.&&layer>.5){
    return Ribbon(vec4f(0.,0.,-1.,1.),vec3f(0.),vec3f(0.),layer,0.,vec2f(0.));
  }
  let s=stream(instance%5u);
  let x=uv.x-0.5;
  // One row exactly on the crest, shared by both halves of the same mesh.
  // The original time parametrization need not land on zero at any quality.
  let row=id/(m+1u);
  let lipRow=select(0u,m/2u,main);
  if(main&&row<=lipRow){
    let d=g.channel.x*f32(lipRow-row)/f32(lipRow);
    let water=warp(channelSurface(x,d));
    return Ribbon(clip(water),water,vec3f(x,-g.cascadePhase.x,0.),0.,d,vec2f(0.,BRINK.x+3.9*x*g.cascade.y));
  }
  let uFree=select(uv.y*1.5-.43,1.07*f32(row-lipRow)/f32(m-lipRow),upstream);
  let t=mix(uFree,mix(uFree,sqrt(max(0.,uFree)),.52),ingredientShare(0.)*smoothstep(.002,.28,uFree));
  let fall=max(0.,t);
  let frozen=g.ice.x;
  let speedLane=fbm(vec2f(9.2*(s.x+x*s.y),layer*3.21+5.));
  let laneTime=t*(1.+.23*g.striae.y*(speedLane-.5));
  let clock=laneTime*g.physics.z-g.cascadePhase.x;
  // Keep the number of beads constant along the fall even when the
  // viscosity changes. Their phase is the integrated displacement.
  let advected=mix(clock,1.61*(laneTime-g.cascadePhase.y),g.sugar.w);
  let flow=sqrt(arrivalFlow(fall)*flowPulse(-clock)/10.5);
  let channel=noise(vec2f(x*11.+s.x*5.,13.));
  let overhang=(channel-0.5)*g.cascade.w;
  let resin=ingredientShare(6.)+ingredientShare(3.);
  let neck=mix(1.,1./sqrt(1.+fall*fall*g.resin.z),resin);
  // R² v stays constant along a round moving thread. Match syrupDraw at
  // the pool, using the local delayed discharge for a changing feed.
  let speedRatio=2.*s.z*fall/((1.48+.75*flow)*g.cascade.z*mix(1.,.52,sqrt(frozen)));
  let draw=mix(1.,inverseSqrt(sqrt(1.+speedRatio*speedRatio)),g.syrup.y*g.sugar.w);
  let width=draw*s.y*g.cascade.y*mix(0.13+0.87*flow,1.,frozen)*(0.94+fall*fall*g.cascadePhase.w)*neck;
  let visc=1./(1.+g.fluid.y*0.64);
  let u=vec2f(x*s.y*8.+instanceOffset(instance),advected*1.67);
  let turbulence=g.fallMotion.y*(fbm(u)-0.5)*visc*g.cascade.w*(1.-.88*sqrt(frozen))*g.hydraulic.x;
  let ledge=overhang*(0.32+0.36*t);
  let ribs=fbm(vec2f((s.x+s.y*x)*3.1,3.9));
  let pulses=fbm(u*vec2f(.54,1.76)+ribs*1.9)-.5;

  let jet=(noise(vec2f((x*s.y*8.+instanceOffset(instance))*.36,13.8+layer*1.3))-0.5);
  var p=vec3f(s.x+width*x,s.z-fall*fall*s.z,s.w+ledge+t*(1.48+flow*0.75)*g.cascade.z*mix(1.,.52,sqrt(frozen)));
  p.x+=turbulence*(0.17+fall*0.99)+jet*0.21+fall*fall*0.19+g.physics.y*fall*fall*0.38;
  p.y+=turbulence*0.18+layer*0.045;
  p.z+=jet*(0.58+fall*0.86)+turbulence*(0.26+fall*0.48)+layer*0.17+min(0.,t)*7.;
  let disintegrate=g.fallMotion.y*g.cascade.w*visc*(1.-frozen);
  p.x+=disintegrate*(t*t*pulses*.79+(ribs-.5)*.26);
  p.z+=disintegrate*(.54*fall*pulses+(ribs-.5)*.76);
  p.y+=ledge*(1.-fall)*0.39;
  if(g.sugar.w>0.){
    // Broad syrup strands keep their cross sections as they stretch.
    // Suppress independent displacement of the three spray sheets.
    let arc=vec3f(s.x+width*x+(.19+.38*g.physics.y)*fall*fall,s.z*(1.-fall*fall),
      s.w+t*(1.48+.75*flow)*g.impactAxis.w+min(0.,t)*7.);
    p=mix(p,arc+vec3f(0.,0.,.012*layer),g.sugar.w*.97);
  }
  if(ingredientShare(0.)>0.&&fall>0.){
    let tumble=ingredientShare(0.)*(speedLane-.5)*g.cascade.w*(1.-frozen);
    p.z+=tumble*fall*1.8;
    p.x+=fall*fall*(.74*tumble+.28*sin(x*35.+s.x)*tumble);
    p.y+=.065*tumble*(1.-fall);
  }
  if(fall>0.&&ingredientShare(0.)>0.){
    let moving=currentFold(x,fall,advected,layer,s.x);
    let gate=select(smoothstep(0.,.072,fall),smoothstep(0.,.22,fall),upstream);
    p+=moving*gate*ingredientShare(0.)*(1.-frozen)*g.fallMotion.y*g.cascade.w;
  }
  if(ingredientShare(0.)>0.&&fall>0.){
    // Displace the sheet with resolved bends. Keep the sub-mesh filaments
    // in shading so neighboring paths cannot cross dozens of times per row.
    let smoothTravel=vec2f((s.x+x*s.y)*.89+layer*5.7,advected*1.68/max(.49,g.breakupFlow.w));
    let longWave=noise(smoothTravel)-.5;
    let knots=noise(smoothTravel*vec2f(1.57,2.14)+longWave*.42)-.5;
    let choppy=visc*g.cascade.w*g.fallMotion.y*(1.-frozen);
    let splay=(.08+.26*fall)*longWave*g.breakup.y+(.038+.073*abs(x))*fall*knots*g.breakup.z;
    let ctr=s.x+width*x+.19*fall*fall+.38*g.physics.y*fall*fall;
    let vel=t*(1.48+.75*flow)*g.cascade.z*mix(1.,.52,sqrt(frozen));
    let rolling=vec3f(ctr+choppy*splay,s.z-fall*fall*s.z+.031*layer+choppy*longWave*.073,
       s.w+vel+layer*.19+choppy*((.24+.37*fall)*longWave*g.breakupFlow.x+knots*g.breakup.y*.146));
    let strength=ingredientShare(0.)*(1.-frozen)*smoothstep(.0,.23,fall);
    p=mix(p,rolling,strength*vec3f(.94,.88,.86));
  }
  if(upstream){
    let across=(s.x-BRINK.x+x*s.y*g.cascade.y)/(3.9*g.cascade.y);
    let start=channelSurface(across,0.)-siteCrest(across,0.);
    let advance=t*(1.48+flow*.75)*g.cascade.z*mix(1.,.52,sqrt(frozen));
    let arc=start+vec3f(0.,-start.y*t*t,advance);
    p=mix(arc,p,smoothstep(0.,.43,t));
  }
  let source=vec2f(f32(instance%5u),p.x);
  if(g.fallShape.x>0. && fall>0.){p=sculptFall(p,s,x,fall,width);}
  if(g.fallShape.x>0.){p=siteFlight(p,x,t,flow);}
  if(g.sugar.w>0.&&t>0.){
    let cord=syrupCord(x,fall);
    let bend=syrupBend(fall,s.x+.63*x*g.syrup.z);
    let radius=min(.38,.29*width/g.syrup.z)*(1.+cord.z);
    let relief=smoothstep(0.,.36,t)*g.syrup.y*radius*cord.y;
    let fold=g.sugar.w*smoothstep(.86,1.,t)*sat(g.coiling.x)*(1.-g.syrup.x);
    p.x+=bend.x;
    p.y*=1.-.45*fold;
    p.z+=bend.y+(g.sugar.w+.39*fold)*relief;
  }
  p=warp(p);
  return Ribbon(clip(p),p,vec3f(x,clock,fall),layer,select(-1.,-fall,main),source);
}
fn instanceOffset(i:u32)->f32 {return f32(i)*14.37;}
// Advect along the channel, so ripples turn with the banks. Use integrated
// travel rather than speed times age, which races as a speed LFO changes.
fn riverWake(p:vec2f,d:f32)->vec3f {
  var wave=vec3f(0.);
  for(var i=0;i<8;i++){
    let hit=g.riverWakes[i];
    let age=g.eye.w-hit.z;
    let lifetime=age/g.wakeSize.z;
    if(hit.w<=0.||age<0.||lifetime>2.1){continue;}
    let travel=age*g.inlet.z;
    let bend=channelSection(d).x-channelSection(min(g.channel.x,d+travel)).x;
    let q=p-hit.xy-vec2f(bend,travel);
    let r=max(.001,length(q));
    let phase=r-age*sqrt(g.physics.x*.64)*g.wakeSize.y;
    let k=18./g.wakeSize.w;
    let energy=exp(-6.*g.wakeWave.x*phase*phase-2.35*lifetime);
    wave+=vec3f(q/r*cos(k*phase),.5+.5*sin(k*phase))*energy*sqrt(hit.w);
  }
  return wave*g.wakeSize.x*(1.-g.ice.x);
}
fn riverColor(r:Ribbon)->vec3f {
  let d=max(0.,r.feed);
  let lateral=r.coords.x*2.*channelSection(d).y;
  let travel=d+min(0.,r.feed)*2.4+g.upstream.w;
  let bank=smoothstep(.13,.49,abs(r.coords.x));
  let drag=bank*g.streamBed.z;
  // A bounded side current keeps a long-running or modulated stream from
  // accumulating an arbitrarily stretched texture beside the bank.
  let track=vec2f(lateral,travel+drag*.63*sin(.94*lateral-.68*travel));
  let sill=riffle(d,r.coords.x*2.);
  let wake=riffle(d+.26,r.coords.x*2.);
  let turbulence=g.upstream.x*g.channel.y;
  let chop=g.upstream.y*g.channel.y;
  let current=sat(abs(g.inlet.z));
  let s=shadow(r.world);
  let broad=fbm(track*vec2f(1.36,.61))-.5;
  let q=track*vec2f(3.41,1.18)+broad*(1.48*turbulence);
  let detail=fbm(q)-.5;
  let froth=fbm(q*vec2f(2.3,1.76)+broad*1.3);
  let slope=vec2f(broad+.46*(froth-.5),detail)*(.11+chop*.49)*(.22+.78*current);
  let disturbance=riverWake(r.world.xz,d);
  let normalRise=g.streamBed.x+(wake-sill)*g.channel.y*.59*current;
  let n=normalize(vec3f(slope.x+.39*disturbance.x,1.,slope.y+normalRise+.39*disturbance.y));
  let v=normalize(g.eye.xyz-r.world);
  let fres=schlick(.025,sat(dot(v,n)));
  let gravel=material(r.world.xz*.21+slope*.065,0,2.).rgb;
  let depth=g.inlet.y*(1.-.68*sill)*(1.-.61*bank);
  let transmit=exp(-(g.tint.w*2.3+g.streamBed.w*1.82)*depth/max(.34,abs(dot(n,v))));
  let ratio=stirred(vec2f(lateral,-d));
  let tint=mix(g.tint.rgb,g.ingredient.rgb,ratio);
  let sediment=mix(tint*.47,vec3f(.228,.14,.065),g.streamBed.w*.87);
  let body=mix(sediment,gravel*gravel*.68,transmit)*(.68+.32*s);
  let reflection=min(vec3f(2.47),sky(reflect(-v,n)));
  let water=mix(body,reflection,min(.4,.062+fres*.64))+
    min(vec3f(.91),ggx(n,v,.27,.021)*s*lightColor());
  let shore=smoothstep(.22,.48,abs(r.coords.x));
  let boil=smoothstep(.49,.88,froth+detail*.52+broad*.34);
  let crest=1.-smoothstep(-.04,1.6,d+.47*detail+.37*broad);
  let rapid=g.channel.y*(wake*1.22+sill*.69)*(.14+1.72*boil);
  let foam=sat(g.upstream.z*current*(
    (shore*(.46+drag*.62)+turbulence*.41)*boil+rapid+crest*(.34+boil*.64+detail*.58)));
  let milk=skyTint()*(.62+.61*froth)+lightColor()*s*.071;
  var liquid=mix(water,milk,sat(foam+disturbance.z*(.31+g.wakeFx.y)));
  let sand=mix(select(0.,1.,g.scene.w==12.),select(0.,1.,g.ingredient.w==12.),ratio);
  if(sand>0.){
    let dune=noise(track*1.4);
    let quartz=noise(track*116./g.sand.x);
    let ripple=cos(track.y*8.6+1.4*dune);
    liquid=mix(liquid,tint*(1.-.48*g.sand.y)*(.49+.32*quartz+.37*dune+.12*g.sand.w*ripple)*(.42+.67*s),sand);
  }
  if(isEffluent(g.scene.w)||isEffluent(g.ingredient.w)){
    let a=select(liquid,contaminated(g.scene.w,g.tint.rgb,liquid,broad,detail,foam),isEffluent(g.scene.w));
    let b=select(liquid,contaminated(g.ingredient.w,g.ingredient.rgb,liquid,broad,detail,foam),isEffluent(g.ingredient.w));
    liquid=mix(a,b,ratio);
  }
  if(g.sugar.w>0.){
    let weight=mix(syrupPhase(g.scene.w),syrupPhase(g.ingredient.w),ratio);
    let hue=mix(syrupPigment(g.scene.w,g.tint.rgb),syrupPigment(g.ingredient.w,g.ingredient.rgb),ratio);
    let syrup=hue*(.12+.23*s+.14*broad)+reflection*(.074+.85*fres)*g.coiling.w;
    liquid=mix(liquid,syrup,weight);
  }
  if(ratio>0.){liquid+=mixtureFoam(ratio,noise(track*13.));}
  if(g.ice.x<=0.){return liquid;}
  // Frost stays anchored to the banks even while open water is moving.
  let sheet=vec2f(lateral,d);
  let grainIce=fbm(sheet*vec2f(2.24,1.57));
  let seam=abs(noise(sheet*1.83+grainIce*.84)-.5);
  let cracks=1.-smoothstep(.006,.034,seam);
  let air=sat(.06+g.frost.y*(cracks*.72+.45*grainIce)+g.ice.z*.44+.18*shore);
  let blue=mix(vec3f(.031,.146,.26),vec3f(.57,.84,.96),air);
  let ice=blue*(skyTint()*.45+s*lightColor()*.098)*(.69+.65*grainIce);
  let glaze=mix(ice,water,g.ice.w*(1.-air)*.56)+reflection*fres*.31;
  let cover=g.ice.x+g.ice.x*(1.-g.ice.x)*.88*(grainIce-.5);
  return mix(liquid,glaze,smoothstep(.0,1.,cover));
}

// The moving sheet needs fewer octaves than static terrain. Integrate
// fine filaments across a pixel to avoid bright point noise in the distance.
fn flowNoise(uv:vec2f)->f32{
  return .59*noise(uv)+.29*noise(uv*2.11)+.12*noise(uv*4.28);
}
fn thread(uv:vec2f,footprint:f32)->f32{
  let fade=1.-smoothstep(.31,1.7,footprint);
  let base=mix(.5,noise(uv),fade);
  return mix(base,noise(uv*2.1),.29*fade*fade);
}
@fragment fn fallsFS(r:Ribbon)->@location(0) vec4f {
  // Carry the streaks with the sheet so a twisted jet remains legible
  // through its crossing, even when seen nearly edge-on.
  let track=mix(r.world.x,r.source.y,g.fallShape.x);
  let phaseTime=mix(r.coords.y,1.61*(r.coords.z-g.cascadePhase.y),g.sugar.w);
  let uv=vec2f(track*5.+r.layer*36.,phaseTime*1.74);
  let footprint=g.striae.z*length(fwidth(uv*vec2f(g.striae.x,.58)));
  let cordPixel=min(.3,1.6*fwidth(r.coords.x)*g.syrup.z);
  let trapped=vec2f(r.coords.x*g.syrup.z*8.,phaseTime*28.);
  let airPixel=length(fwidth(trapped));
  if(r.feed>=0.){
    return vec4f(atmospheric(r.world,waterPaint(riverColor(r))),1.);
  }
  if(g.ice.x>.999){discard;}
  if ((arrivalFlow(r.coords.z)*flowPulse(-r.coords.y)<=0.01 && g.ice.x<0.01) || r.world.y< -.22*(ingredientShare(0.)+g.sugar.w)) {discard;}
  let t=r.coords.z;
  let p=r.world;
  let visc=1./(1.+g.fluid.y*0.64);
  let curl=g.striae.w*visc;
  let packet=vec2f(uv.x*.53,uv.y*4.62+3.*r.layer)/g.entrain.z;
  let front=flowNoise(packet+vec2f(.42*t,t));
  let swirl=flowNoise(uv*vec2f(.92,1.94)+vec2f(t,t*3.+.73*front));
  let bend=(swirl-.5)*(.84+.67*t)+curl*(front-.5)*(.36+1.38*t);
  let warpUV=uv+vec2f(bend*visc,curl*.13*(front-.5));
  let strands=thread(warpUV*vec2f(4.86*g.striae.x,2.54),footprint*4.86);
  let fine=thread(warpUV*vec2f(13.*g.striae.x,7.75),footprint*13.);
  let clump=flowNoise(warpUV*vec2f(1.07,1.04)+front*.73);
  let foam=sat((swirl*0.22+strands*0.52+fine*0.26-0.335)*2.8+t*0.22);
  let edge=(1.-smoothstep(0.39,0.5,abs(r.coords.x)));
  let streak=smoothstep(0.25,0.61,flowNoise(vec2f(track*3.1+t*0.23+.46*front,8.5)));
  let liquidAlpha=sat((clump*0.48+strands*0.52-0.29-r.layer*0.097)*4.9)*edge*(0.33+streak*0.67);
  let ice=g.ice.x;
  let open=1.-smoothstep(.01,.12,ice)+smoothstep(.01,.12,ice)*smoothstep(ice-.09,ice+.08,noise(vec2f(r.coords.x*47.,5.+r.layer)));
  var alpha=liquidAlpha*min(1.,flowPulse(-r.coords.y)*3.)*open;
  let ratio=stirred(vec2f(track,6.48-p.y));
  let resin=mix(select(0.,1.,g.scene.w==3.||g.scene.w==6.),select(0.,1.,g.ingredient.w==3.||g.ingredient.w==6.),ratio);
  let waterPart=mix(select(0.,1.,g.scene.w==0.),select(0.,1.,g.ingredient.w==0.),ratio);
  let gritWeight=mix(select(0.,1.,g.scene.w==12.),select(0.,1.,g.ingredient.w==12.),ratio);
  if(resin>0.){
    let w=r.coords.x*mix(18.,6.,sat(r.layer*.44))+r.layer*.23;
    let cord=sin(w*PI+1.42*swirl+g.resin.z*t*.67);
    let strand=smoothstep(.33,.51,abs(cord)+.31*(clump-.5));
    alpha=mix(alpha,edge*open*strand*flowPulse(-r.coords.y)*(.79+.21*strands),resin);
  }
  let treacle=mix(syrupPhase(g.scene.w),syrupPhase(g.ingredient.w),ratio);
  var cord=vec3f(0.);
  if(treacle>0.){
    cord=syrupCord(r.coords.x,t);
    let face=1.-smoothstep(.97-cordPixel,1.+cordPixel,abs(cord.x));
    let rope=mix(1.,face,smoothstep(.05,.54,t)*sat(1.19*g.syrup.y));
    let taper=1.-smoothstep(.463,.5,abs(r.coords.x));
    // A thin film at the lip draws out into separate cords.
    alpha=mix(alpha,taper*open*rope*flowPulse(-r.coords.y)*(.94+.06*cord.y),treacle);
  }
  let photoWater=waterPart>0.&&(g.style.x==3.||g.style.x==4.);
  // A sheet entrains air as it accelerates. Carry the broad, opaque
  // lobes with the streaks instead of stamping stationary stripes on top.
  let airField=g.entrain.y*((front-.5)*.88+.28*(swirl-.5)+.24*(clump-.5));
  let entrained=smoothstep(.035,.035+g.entrain.x,t+airField);
  let opticalDepth=g.whitewater.y*max(.05,clump*1.12+.76*strands+.29*swirl-.4)*(.86+entrained*1.64);
  let opacity=1.-exp(-opticalDepth);
  if(waterPart>0.){
    let prior=alpha;
    let striation=flowNoise(vec2f(r.coords.x*23.+.43*swirl+.32*front,r.layer+4.*t+.8*uv.y));
    let pores=smoothstep(.28,.52,striation+.21*(strands-.47)+.085*(1.-t));
    alpha*=.12+.88*pores;
    if(photoWater){
      let mass=smoothstep(.19,.62,clump*.58+strands*.25+.17*front-.05*r.layer);
      let sheet=edge*open*min(1.,flowPulse(-r.coords.y)*3.)*mass;
      alpha=mix(alpha,sheet,.27+.42*entrained)*(.51+.63*opacity);
    }
    alpha=mix(prior,alpha,waterPart);
  }
  if(gritWeight>0.){
    let streamers=fbm(vec2f(track*5.1+.18*swirl,r.layer+swirl*.33));
    let mass=mix(.55*strands+.45*clump,clump,g.sand.y)+.65*(streamers-.52);
    alpha=mix(alpha,open*edge*min(1.,flowPulse(-r.coords.y)*3.)*smoothstep(.29,.58,mass-.042*r.layer),gritWeight);
  }
  let neck=1.-smoothstep(.03,.33,-r.feed);
  if(g.channel.x>0.){
    let part=smoothstep(.05,.34,t+.08*(front-.5));
    alpha=mix(alpha*part,1.,neck);
  }
  if(g.fallShape.x>0.){
    let gather=g.fallShape.x*g.fallPath.w;
    if(r.source.x>.5){
      alpha*=1.-smoothstep(.32,.87,gather);
    }else if(g.scene.w==0.){
      alpha=max(alpha,gather*edge*open*flowPulse(-r.coords.y)*(.18+.51*strands));
      if(g.fallSite.x>0. || g.fallSite.y>0.){
        alpha=max(alpha,gather*open*flowPulse(-r.coords.y)*(.53+.43*strands)*(1.-smoothstep(.45,.5,abs(r.coords.x))));
        // Leave the shared river row visible while extra sheets separate
        // from the brink. Their denser opacity would otherwise hide it.
        if(g.channel.x>0. && r.layer>.5){
          alpha*=mix(1.,smoothstep(.03,.31,t),gather);
        }
      }
    }
    alpha*=ribbonCoverage(r.coords.x,t);
  }
  if(r.source.x>.5){alpha*=g.entrain.w;}
  if(r.layer>.5){alpha*=1.-smoothstep(.4,1.,g.sugar.w);}
  let separation=g.cascade.w*visc*(1.-ice)*smoothstep(.0,.61,t);
  let threshold=.065+separation*(.04+.18*(1.-streak)+.11*abs(r.coords.x));
  alpha*=smoothstep(.2*threshold,1.35*threshold,alpha);
  if(alpha<.024){discard;}
  let n=normalize(vec3f((fine-.5)*1.28+(strands-.5)*.74+.34*bend,1.-smoothstep(0.,.28,t)+.36*(front-.5),.25+smoothstep(0.,.2,t)));
  let eye=select(g.eye.xyz,g.eye.xyz*vec3f(1.,1.-2.*g.detail.z,1.),photoWater||treacle>0.);
  let v=normalize(eye-p);
  let visibility=shadow(p);
  var s=visibility;
  if(g.fallSite.x>0. && g.scene.w==0.){
    // Light scatters repeatedly through the aerated volume. A thick
    // cataract receives diffuse skylight even in the wall's hard shadow.
    // Keep the direct highlight tied to the actual shadow map.
    let depth=arrivalFlow(r.coords.z)*flowPulse(-r.coords.y)*smoothstep(.02,.44,t)*(.09+.1*foam);
    let scatter=g.fallShape.x*(1.-exp(-depth));
    s=mix(s,.55+.32*foam+.16*(swirl-.5),scatter);
  }
  let light=0.88+0.48*s+0.26*dot(n,g.sun.xyz);
  let milk=skyTint()*vec3f(0.92,1.,1.04)+lightColor()*s*0.09;
  // The sheet traps more air as it breaks up. Vary the transition with
  // the same moving clumps that shape its strands.
  let aeration=select(1.,mix(.33,1.,entrained),photoWater);
  let air=sat((.04+foam*visc*g.fx.y*1.63+.19*clump)*aeration*g.whitewater.z);
  var color=vec3f(0.);
  var combined=vec3f(0.);
  for(var phase=0;phase<select(1,2,ratio>0.);phase++){
    let materialID=select(g.scene.w,g.ingredient.w,phase>0);
    let pigment=select(g.tint.rgb,g.ingredient.rgb,phase>0);
    color=mix(pigment*0.42+vec3f(0.055),milk,air)*(0.21+strands*0.78+fine*0.48);
    color*=light;
    let f0=select(.035,pow((g.fluid.w-1.)/(g.fluid.w+1.),2.),photoWater);
    let rough=select(0.,.15+.12*air,photoWater);
    let mu=dot(n,v);
    color+=environment(reflect(-v,n),rough)*schlick(f0,select(mu,abs(mu),photoWater))*.44;
    if(photoWater){
      color+=min(vec3f(1.),ggx(n,v,rough,f0)*visibility*lightColor());
    }else{
      color+=pow(sat(fine*1.18),6.)*lightColor()*0.17;
    }
    if(materialID==4.||materialID==5.){color+=pigment*(1.+fine*2.);}
    if(materialID==6.){color=vec3f(0.96,0.95,0.85)*(0.48+0.64*strands+pow(fine,4.));}
    if(g.style.x>=2.){
      let wisps=flowNoise(uv*vec2f(2.14,3.2)+vec2f(t*t*3.5,swirl*4.));
      color*=0.67+0.66*wisps;
      color+=smoothstep(0.39,0.79,wisps)*t*t*skyTint()*0.4;
    }
    if(g.style.x>=3. && materialID==0.){
      let turbulence=flowNoise(packet*1.82+vec2f(swirl,clump)*1.67);
      let bubble=thread(packet*vec2f(5.42,3.11)+vec2f(turbulence,swirl)*3.48,footprint*3.61);
      let deep=smoothstep(.21,.6,.76*streak+.23*turbulence);
      color*=mix(vec3f(.34,.51,.58),vec3f(1.),deep)*(.53+.85*turbulence);
      let froth=skyTint()*vec3f(.94,1.,1.05)*(.28+.59*bubble+.54*turbulence+smoothstep(.61,1.,t)*.54);
      let frothWeight=sat((.05+.74*t*t+.23*bubble)*g.fx.y*g.whitewater.z)*aeration;
      color=mix(color,froth*select(1.,.54+.46*s,photoWater),frothWeight);
      if(photoWater){
        let bulk=mix(pigment*(.46+.36*s),milk,sat(.18*entrained*g.whitewater.z+air));
        let scatterCell=.63+.31*turbulence+.21*bubble+airField*.48;
        let density=sat(.26+opacity*.43+air*.32);
        let dark=mix(vec3f(.17,.37,.4),pigment,.53)*(.48+.28*s);
        let frothColor=mix(dark,bulk,density);
        color=mix(color,frothColor*scatterCell,.51*opacity);
        color*=clamp(.94+airField*(.48+.31*t)+.18*(clump-.5),.49,1.32);
        // Forward scatter is strongest along the sun ray. It peaks in
        // thin water, vanishing both in clear air and through dense sheets.
        let scatter=.024+.3*pow(sat(dot(-v,g.sun.xyz)),5.);
        let path=opticalDepth*(1.4-.64*abs(mu));
        color+=lightColor()*scatter*path*exp(-path)*g.whitewater.x*(.24+.76*visibility);
        let sheet=cataract(r,v,color,warpUV,footprint,visibility,clump,air,entrained);
        color=sheet.color;
        alpha*=mix(1.,sheet.coverage,waterPart);
        // A continuous glossy film rounds the top turn before breakup.
        let crestOpacity=g.brinkLight.y*edge*(1.-smoothstep(.0,.43,t));
        alpha=max(alpha,crestOpacity*waterPart*open*min(1.,flowPulse(-r.coords.y)*2.3));
      }
    }
    if(syrupPhase(materialID)>0.){
      let pigmentSyrup=syrupPigment(materialID,pigment);
      let face=clamp(cord.x,-1.,1.);
      let lip=1.-smoothstep(.0,.36,t);
      let arc=g.syrup.y*(1.-.72*lip);
      let ripple=.3*(clump-.5)+.17*(swirl-.5)+.32*cord.z;
      let turn=smoothstep(.91,1.,t)*sat(g.coiling.x)*(1.-g.syrup.x);
      let candy=normalize(vec3f(arc*face+ripple,1.21*lip+.39*cord.z+.28*(front-.5)+.67*turn,
                              .94-.76*lip+arc*(cord.y-.86)));
      let mu=sat(abs(dot(v,candy)));
      let optical=g.breakup.x*(.07+mix(.94,cord.y,arc))*(1.+cord.z)*(1.18-.39*t);
      let hue=syrupTransmission(materialID,optical*43.);
      let body=pigmentSyrup*(.038+.097*s+.053*front);
      let back=syrupBackdrop(p,v,candy,optical*2.4,body);
      let lit=.089+.15*s+.51*pow(sat(dot(-v,g.sun.xyz)),5.);
      let caustic=exp(-pow(abs((face+1.09*dot(v,candy)-.21*ripple)/.22),2.));
      let glow=lit*(.26+.55*abs(face)+1.46*caustic)*hue*vec3f(1.,1.21,.76)*g.sugar.x;
      let ray=reflect(-v,candy);
      let glass=environment(ray,.085+cordPixel*.22);
      let base=pow((g.fluid.w-1.)/(g.fluid.w+1.),2.);
      let spec=lightColor()*visibility*min(1.48,ggx(candy,v,.135+cordPixel*.22,base));
      let fres=schlick(base,mu);
      let shine=exp(-pow(abs((ray.x-.86)/(.021+cordPixel*.3)),2.))*smoothstep(-.31,.56,ray.z);
      color=body*(1.-hue)+glow+back*hue*g.brinkLight.y*1.23;
      color+=g.coiling.w*(glass*(.014+.98*fres)+spec+(.071+.92*swirl)*shine*skyTint());
      // Isolated bubbles travel with the bead. Fade subpixel rings before
      // they can turn to white noise in a distant view.
      if(g.sugar.y>0.&&airPixel<.37){
        let random=textureLoad(grain,vec2i(floor(trapped))&vec2i(511),0).rgb;
        let d=fract(trapped)-.5-.59*(random.xy-.5);
        let gap=length(d)-(.046+.14*random.z*random.z);
        let cut=1.-smoothstep(-airPixel,.04+airPixel,gap);
        let edge=1.-smoothstep(.0,.04+.51*airPixel,abs(gap));
        let weight=g.sugar.y*(1.-smoothstep(.09,.37,airPixel))*smoothstep(.68,.91,random.x);
        let fleck=edge*(.19+.41*sat(.51-3.6*d.y));
        color+=weight*(fleck*(.68*hue+.32*skyTint())-.53*cut*color);
      }
    }
    if(materialID==5.){color=magma(uv*vec2f(.71,2.4));}
    if(materialID==7.){color=mix(color,vec3f(.67,.005,.021)*(.64+.83*fine),.86);}
    if(materialID==12.){
      let grit=noise(warpUV*vec2f(37.,81.)/g.sand.x);
      let ochre=mix(pigment,vec3f(.38,.162,.039),g.sand.y);
      color=ochre*(.24+.62*clump+.33*strands+.37*grit)*(.42+.64*s);
      color+=lightColor()*g.sand.z*pow(sat(grit*1.08),15.)*.106*visibility;
    }
    if(materialID==13.||materialID==14.){
      color=contaminated(materialID,pigment,color,strands,fine,smoothstep(.52,.95,fine)*strands);
    }
    if(materialID==11.){color=pigment*(.23+fine*.59+.41*strands)+vec3f(.092,.037,.007)*smoothstep(.68,.86,fine);}
    if(materialID==8.){color=pigment*(.42+.36*fine+.24*strands);}
    if(materialID==10.){
      color=vec3f(.31,.001,.003)*(.28+.91*strands+.41*clump)+lightColor()*(.031*pow(fine,9.)+ggx(n,v,.17,.022)*.18);
    }
    if(materialID==9.){color=mix(color,pigment*(.38+.57*fine),.53);}
    if(materialID==3.||materialID==6.){
      let oilMode=materialID==3.;
      let gloss=select(.132,g.oilSkin.z,oilMode);
      let fold=sin(p.x*31.+clump*9.+swirl*2.);
      let resinNormal=normalize(vec3f((strands-.5)*1.19+.27*fold,(fine-.5)*.28,.88));
      let mu=abs(dot(v,resinNormal));
      let spec=ggx(resinNormal,v,gloss,.038)*lightColor()*s;
      let env=environment(reflect(-v,resinNormal),gloss);
      let lacquer=schlick(.048,mu);
      let skin=smoothstep(g.slick.w-.12,g.slick.w+.1,.65*clump+.35*swirl);
      let thickness=g.resin.x*max(.12,1.+g.oilSkin.y*(clump+.12*strands-.49));
      let oil=vec3f(.042,.018,.005)*(.18+.77*strands)+skin*g.resin.y*slickFilm(thickness,mu)*(.056+.19*lacquer);
      let paste=pigment*(.38+.32*strands+.21*swirl+.18*s+g.resin.w*.3*pow(fine,5.));
      color=mix(select(oil,paste,materialID==6.),env,select(.074+lacquer*.84,(.031+lacquer)*g.oilSkin.w,oilMode))+spec;
    }
    combined+=color*select(1.-ratio,ratio,phase>0);
  }
  color=combined+mixtureFoam(ratio,fine);
  color+=rig(p,n,v,color,.17)+strike(p,n,v,color);
  if(g.style.w==12.){
    color+=sluiceLight(p,n,v,color,.15,true);
    // Backlight from the active bays catches the aerated lip. The deck
    // cuts off the beam as the water turns down into the plunge.
    if(p.y>5.4&&p.z> -5.){
      let spill=stationSpill(stationBay(p),vec3f(n.x,n.y,-n.z),vec3f(.67));
      color+=spill*smoothstep(5.4,6.4,p.y)*(.41+air);
    }
  }
  color+=fireLight(p,n,v,color,0.15);
  if(neck>0.){color=mix(color,riverColor(r),neck);}
  let painted=mix(waterPaint(color),color,select(0.,.69*air*(1.-neck),photoWater));
  return vec4f(atmospheric(p,painted),sat(alpha)*mix(select(0.96,0.73,r.layer>0.),1.,neck));
}

struct Body { p:vec4f, v:vec4f, info:vec4f }
@group(0) @binding(5) var<storage,read> bodies:array<Body>;
struct Particle {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) uv:vec2f,
  @location(2) attrs:vec3f,
}
fn billboard(id:u32,p:vec3f,r:vec2f,kind:f32,alpha:f32,rotation:f32)->Particle {
  let uv=corner(id)*2.-1.;
  let pos=clip(p);
  let q=uv*r;
  let a=rotation-radians(g.flags.y)-g.lens.w*PI;
  let xy=pos.xy+vec2f(q.x*cos(a)-q.y*sin(a),q.y*cos(a)+q.x*sin(a))*vec2f(length(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x)),length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y)));
  return Particle(vec4f(xy,pos.zw),p,uv,vec3f(kind,alpha,rotation));
}
@vertex fn bodiesVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle {
  let b=bodies[i];
  let seed=hash(f32(i)+43.);
  let volume=select(1.,g.droplet.x,b.info.x==0.);
  let strain=select(0.,g.droplet.y*g.droplet.z*(0.27+seed)*length(b.v.xyz)/(9.+g.fluid.z*0.064),b.info.x==0.);
  let width=select(inverseSqrt(1.+strain),1.18,b.info.x==1.);
  let height=select(1.+strain,0.48+abs(sin(b.info.y))*0.22,b.info.x==1.);
  return billboard(id,warp(b.p.xyz),b.p.w*volume*vec2f(width,height),b.info.x,1.,select(b.info.y*0.06,-atan2(b.v.x,b.v.y+0.001),b.info.x==0.));
}
@vertex fn sprayVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle {
  let k=f32(i%32768u)*13.18;
  let r=vec4f(hash(k),hash(k+8.),hash(k+4.),hash(k+12.));
  let shift=select(0.,(g.trail.w-g.eye.w)*g.cascadePhase.z,i>=32768u);
  let clock=g.cascadePhase.x+shift;
  let visc=1./(1.+g.fluid.y*0.34);
  let mist=(i%32768u)%10u==0u;
  let curtain=(i%32768u)%3u==0u;
  let lane=select(0u,(i%32768u)%5u,r.w<.37*g.entrain.w && g.plunging.z==0.);
  let s=stream(lane);
  let cycles=g.cascadePhase.y+shift/g.physics.z;
  let scatter=hash(k+23.);
  let fraction=ingredientShare(0.);
  let returnJet=!mist&&!curtain && fraction>0.;
  let restitution=.08+.31*r.y*r.y;
  // Use the signed integral of the fall rate. Speed modulation must not
  // reset an entire plume by multiplying the current rate by elapsed time.
  var t=fract(scatter+cycles*(.5+r.z)*select(1.32,.66,mist));
  if(returnJet){t=fract(scatter+cycles/(2.*restitution));}
  let flow=sqrt(arrivalFlow(select(1.,t,curtain&&!mist))/10.5);
  let x=s.x+(r.x-0.5)*s.y*flow*g.cascade.y;
  let strength=visc*flow*g.cascade.w;
  let group=noise(vec2f(x*1.36,clock*1.84));
  let burst=.63+.83*group;
  let velocity=vec2f((r.z-0.5)*2.73,r.y*1.64)*strength*burst*g.plunging.y;
  var p=vec3f(x+velocity.x*t,4.*t*(1.-t)*r.w*r.w*strength*1.21*burst,s.w+(1.48+.75*flow)*g.cascade.z+velocity.y*t);
  var size=vec2f(mix(g.drops.x,g.drops.y,pow(r.z,g.drops.z)))*(1.+g.fluid.z*0.001);
  var a=0.92*(1.-t*t)*g.fx.z;
  if(curtain && !mist){
    p=vec3f(x+(r.z-0.5)*0.74*t,s.z*(1.-t*t),s.w+t*(2.14+r.y*1.14)*g.cascade.z);
    size.y*=1.+t*2.;
  }
  if(mist){
    size=vec2f(.24+t*.63)*(.83+.44*r.y)*vec2f(.81+.26*g.plunging.y,.9+.24*r.w);
    p.y=.043+(1.-(1.-t)*(1.-t))*r.z*burst*g.plunging.x;
    p.x+=sin(k+t*3.)*.87*t*g.pattern.z*g.plunging.y;
    p.z+=(r.y-.36)*1.31*g.plunging.y;
    a=.165*sin(t*PI)*g.optics.w*burst/(1.+1.23*g.post.w*g.post.w);
    // Viscous oil atomizes poorly. Keep a faint haze at the impact line.
    if(g.scene.w==3.||g.scene.w==5.){a*=.065/(1.+g.fluid.y);}
  }
  p.x+=t*t*g.physics.y*0.48;
  // Rebound from the local foot of each jet, then apply the same curved
  // lip, gather, spiral and landing shelf as the parent fall.
  var sideways=vec2f(0.);
  var exitSpeed=0.;
  if(returnJet){
    let incoming=2.*s.z/max(.16,g.physics.z);
    exitSpeed=min(sqrt(6.8*g.physics.x),incoming*restitution*g.rebound.x*sqrt(flow));
    let height=exitSpeed*exitSpeed/(2.*g.physics.x);
    let flightTime=2.*exitSpeed/g.physics.x;
    let bearing=hash(k+4.7)*2.*PI;
    sideways=vec2f(cos(bearing),sin(bearing)+.34)*g.rebound.y*(.39+.68*r.w)*exitSpeed;
    let horizontal=sideways*t*flightTime;
    let position=vec3f(x+horizontal.x+(.38*g.physics.y+.19)*(1.-g.fallShape.x),
                       .018+height*4.*t*(1.-t),
                       s.w+(1.48+.75*flow)*g.impactAxis.w+.15+horizontal.y);
    p=mix(p,position,fraction);
  }
  if(g.fallShape.x>0.){
    let flight=select(1.,t,curtain&&!mist);
    let span=s.y*flow*g.cascade.y*(.94+g.cascadePhase.w*flight*flight);
    let source=vec3f(x,0.,s.w);
    let jet=vec3f(s.x+(r.x-.5)*span+(.19+.38*g.physics.y)*flight*flight,0.,s.w);
    p+=sculptFall(jet,s,r.x-.5,flight,span)-mix(jet,source,g.fallShape.x);
    p=siteFlight(p,r.x-.5,flight,flow);
    if(g.fallSite.z>0. && !curtain && r.y<.22){
      let pool=vec3f(BRINK.x+r.x-.31,1.68+.3*t*(1.-t)*(1.+r.z*3.),-2.+r.z+t*.29);
      p=mix(p,pool,g.fallShape.x);
      if(mist){a*=1.-.86*g.fallShape.x;}
    }
    if(mist && (g.fallSite.x>0. || g.fallSite.y>0.)){
      p.y+=g.fallShape.x*t*t*(2.4+.94*sin(19.*r.x))*r.z;
      size*=1.+.68*t*g.fallShape.x;
    }
    a*=ribbonCoverage(r.x-.5,flight);
    if(lane>0u){a*=1.-smoothstep(.32,.87,g.fallShape.x*g.fallPath.w);}
  }
  if(!mist){
    size*=g.droplet.x*vec2f(1.,1.+g.droplet.y*g.droplet.z*(r.y*r.y*1.65-0.34));
  }
  var lean=(r.x-0.5)*g.droplet.z*1.35;
  var kind=select(0.,9.,mist);
  if(fraction>0.&&!mist){
    let fine=sat(g.rebound.z*fraction);
    if(returnJet){
      lean=mix(lean,-atan2(sideways.x,exitSpeed*(1.-2.*t)+.001),fraction*.79);
      size.y*=1.+.71*abs(1.-2.*t)*fine;
      a*=smoothstep(.0,.093,t)*smoothstep(.0,.09,g.rebound.x);
      if((i%32768u)%7u==1u){
        // Clusters of air and fine spray at the base of a breaking jet.
        // They grow while the rising water loses its vertical momentum.
        kind=10.;
        let radius=(.021+.064*r.w)*(.58+.96*t)*sqrt(flow);
        size=vec2f(radius*(1.08+.29*r.x),radius*(.51+.56*r.z));
        a*=.27*fraction*g.rebound.w*burst*(1.-smoothstep(.21,1.07,p.y));
        lean*=.31;
      }
    }
    if(kind<1.){
      size*=mix(1.,.43+.29*r.w,fine);
      a*=mix(1.,.24+.49*r.y,fine);
    }
  }
  if(g.timeLens.z>0.&&g.detail.z==0.){
    let center=clip(warp(p));
    let uv=center.xy/max(.0001,center.w)*vec2f(.5,-.5)+.5;
    let weight=lensMask(uv);
    a*=select(1.-weight,weight,i>=32768u);
  }
  a*=mix(1.,select(g.sugar.z,.03*g.sugar.z,mist),g.sugar.w);
  if(mist){a*=g.rebound.w;}
  p+=fanVelocity(p)*select(.038,.116,mist)*t*t;
  if(kind<1.&&fraction>.0){size*=mix(1.,.56+.28*hash(k+1.821),fraction);}
  let opacity=a*min(1.,flow)*(1.-g.ice.x)*flowPulse(clock-t*g.physics.z);
  return billboard(id,warp(p),size,kind,opacity,lean);
}
@fragment fn objectsFS(v:Particle)->@location(0) vec4f {
  if(v.attrs.x<0.5 && g.detail.z==0.){discard;}
  return particleColor(v);
}
@fragment fn particleFS(v:Particle)->@location(0) vec4f {return particleColor(v);}
fn particleColor(v:Particle)->vec4f {
  if(v.attrs.y<=.0001){discard;}
  let wobble=1.+g.droplet.z*(0.095*v.uv.y+0.078*sin(3.*atan2(v.uv.y,v.uv.x)+v.attrs.z+g.eye.w*6.));
  let r2=dot(v.uv,v.uv)*select(1.,max(1.,wobble),v.attrs.x<0.5);
  if(r2>1. || (g.detail.z>0. && v.world.y<0.)){discard;}
  let kind=v.attrs.x;
  if(kind>8.5){
    let d=flowNoise(v.uv*3.+v.world.xz);
    let sun=pow(sat(dot(normalize(v.world-g.eye.xyz),g.sun.xyz)),8.);
    let lit=skyTint()*(.87+.25*g.whitewater.y)+lightColor()*g.whitewater.x*(.019+.15*sun);
    if(kind>9.5){
      let froth=flowNoise(v.uv*5.+v.world.xz*3.1+.49*d);
      let ball=smoothstep(.02,.82,1.-r2+froth*.78-.33);
      let bubbles=lit*(.47+.29*froth+.32*d+.21*(1.-v.uv.y));
      return vec4f(bubbles,v.attrs.y*ball);
    }
    let dust=g.scene.w==12.;
    return vec4f(select(lit,mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*.91,dust),v.attrs.y*(1.-r2)*d*select(1.,1.-g.sand.y,dust));
  }
  let n=vec3f(v.uv.x,-v.uv.y,sqrt(1.-r2));
  let h=sat(dot(n,normalize(vec3f(-0.42,0.56,0.73))));
  let gloss=pow(h,46.);
  var c=mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*0.78+skyTint()*(0.19+0.76*r2+0.65*sat(n.y))+gloss*4.;
  if(isEffluent(g.scene.w)&&kind==0.){c=contaminated(g.scene.w,mix(g.tint.rgb,g.ingredient.rgb,g.blend.x),c,h,v.attrs.z,.18);}
  if(g.sugar.w>0.&&kind==0.){
    let syrup=mix(syrupPigment(g.scene.w,g.tint.rgb),syrupPigment(g.ingredient.w,g.ingredient.rgb),g.blend.x);
    c=mix(c,syrup*(.32+.67*h)+g.coiling.w*(2.76*gloss+.13*r2),g.sugar.w);
  }
  if(g.scene.w==12. && kind==0.){c=mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*(.37+.68*h+.19*noise(v.uv*6.+v.attrs.z))*(1.-.36*g.sand.y);}
  if(g.scene.w==3. && kind==0.){
    let film=slickFilm(g.resin.x*(1.+g.oilSkin.y*.11*sin(v.attrs.z*11.)),n.z);
    c=mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*(.09+.31*h)+g.resin.y*film*(.055+.18*r2)+skyTint()*(.06+.39*r2*r2)*g.oilSkin.w+gloss*1.8;
  }
  if(abs(kind-1.)<0.5){c=vec3f(0.078,0.066,0.055)*(0.5+h)+gloss;}
  if(kind>1.5){
    c=vec3f(0.79,0.39,0.12)*(0.27+h)+gloss*0.3;
    if(abs(kind-3.)<0.5){c=vec3f(0.86,0.062,0.024)*(0.28+h)+gloss*0.9;}
    if(abs(kind-4.)<0.5){c=sky(reflect(vec3f(0.,0.,-1.),n))*0.88+gloss;}
    if(abs(kind-5.)<0.5){c=select(vec3f(1.,0.87,0.64),vec3f(0.05,0.55,0.94),sin(atan2(n.y,n.x)*4.+v.attrs.z)>0.)*(0.43+h);}
    if(abs(kind-6.)<0.5){c=vec3f(0.37,0.16,0.045)*(0.61+0.21*sin(n.y*26.+sin(n.x*6.)))*(0.3+h);}
  }
  c+=fireLight(v.world,n,normalize(g.eye.xyz-v.world),c,0.38);
  if(kind>0.){c*=0.75+0.46*noise(v.uv*22.+v.attrs.z);}
  if((g.scene.w==4.||g.scene.w==5.) && kind==0.){c+=mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*1.9;}
  return vec4f(select(c,gradeTarget(c,g.waterGrade),kind==0.),v.attrs.y*select(1.,0.61+0.38*r2,kind==0.));
}

// Frozen close-ups use two analytic sphere intersections per user droplet.
// Rays leaving the camera frustum fall back to the procedural sky.
@group(1) @binding(0) var backdrop:texture_2d<f32>;
fn lensSample(p:vec3f,d:vec3f)->vec3f{
  let coord=project(p+d*min(2.1,distance(p,g.eye.xyz)*0.61));
  let edge=min(coord,1.-coord);
  let weight=smoothstep(0.,0.08,min(edge.x,edge.y));
  let background=textureSampleLevel(backdrop,linear,clamp(coord,vec2f(0.002),vec2f(0.998)),0.).rgb;
  return mix(sky(d),background,weight);
}
@fragment fn lensFS(v:Particle)->@location(0) vec4f {
  let wobble=1.+g.droplet.z*(0.095*v.uv.y+0.078*sin(3.*atan2(v.uv.y,v.uv.x)+v.attrs.z+g.eye.w*6.));
  let r2=dot(v.uv,v.uv)*select(1.,max(1.,wobble),v.attrs.x<0.5);
  if(v.attrs.x>0.5 || r2>1.){discard;}
  let p=v.world;
  let view=normalize(g.eye.xyz-p);
  let right=normalize(cross(vec3f(0.,1.,0.),view));
  let up=cross(view,right);
  let mu=sqrt(1.-r2);
  let n=normalize(mu*view+v.uv.x*right+v.uv.y*up);
  let inside=refract(-view,n,1./g.fluid.w);
  let exitN=normalize(n-2.*dot(n,inside)*inside);
  let outgoing=refract(inside,-exitN,g.fluid.w);
  let reflection=reflect(-view,n);
  let fresnel=schlick(pow((g.fluid.w-1.)/(g.fluid.w+1.),2.),mu);
  let transmitted=lensSample(p,outgoing);
  let reflected=lensSample(p,reflection);
  var c=mix(transmitted,mix(g.tint.rgb,g.ingredient.rgb,g.blend.x),clamp(g.tint.w*0.24,0.,0.89));
  c*=0.32+0.64*mu;
  c=mix(c,reflected,select(fresnel,0.96,g.scene.w==2.));
  if(g.scene.w==3.){
    let film=slickFilm(g.resin.x*(1.+g.oilSkin.y*.11*sin(v.attrs.z*11.)),mu);
    c=mix(mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*.22+.08*transmitted+film*g.resin.y*.14,reflected,sat((.1+fresnel)*g.oilSkin.w));
  }
  let rim=pow(sat(1.-mu),2.);
  let spec=pow(sat(dot(n,normalize(view+up*0.68-right*0.57))),116.);
  let caustic=pow(sat(dot(n,normalize(view-up*1.22+right*0.65))),15.);
  c+=skyTint()*(rim*0.75+spec*4.+caustic*0.67);
  if((g.scene.w==4.||g.scene.w==5.)){c+=mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*1.2;}
  if(g.scene.w==6.||g.scene.w==8.||g.scene.w==11.){c=mix(c,mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*.67,0.92)+spec;}
  if(isEffluent(g.scene.w)){c=contaminated(g.scene.w,mix(g.tint.rgb,g.ingredient.rgb,g.blend.x),c,mu,.43,.07)+spec;}
  if(g.scene.w==12.){c=mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*(.42+.48*mu+.23*noise(v.uv*12.+v.attrs.z))*(1.-.35*g.sand.y);}
  if(g.sugar.w>0.){
    let hue=mix(syrupPigment(g.scene.w,g.tint.rgb),syrupPigment(g.ingredient.w,g.ingredient.rgb),g.blend.x);
    let path=2.4*abs(dot(n,inside));
    let clear=mix(syrupTransmission(g.scene.w,path),syrupTransmission(g.ingredient.w,path),g.blend.x);
    let bead=mix(.21*hue,transmitted+g.sugar.x*.84*caustic,clear);
    let glaze=mix(bead,reflected,sat(fresnel*g.coiling.w))+g.coiling.w*skyTint()*(.16*rim+3.7*spec);
    c=mix(c,glaze,g.sugar.w);
  }
  return vec4f(gradeTarget(c,g.waterGrade),1.);
}

struct Solid {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) local:vec3f,
  @location(3) @interpolate(flat) kind:f32,
  @location(4) @interpolate(flat) stoneTint:vec3f,
}
@vertex fn solidVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Solid{
  let b=bodies[i];
  let cell=id/6u;
  let uv=(vec2f(f32(cell%32u),f32(cell/32u))+corner(id))/vec2f(32.,18.);
  let u=uv.x*2.*PI;
  let v=uv.y*PI;
  let n=vec3f(sin(v)*cos(u),cos(v),sin(v)*sin(u));
  let stone=b.info.x==1.;
  let a=b.info.y;
  let rot=mat3x3f(vec3f(cos(a),0.,sin(a)),vec3f(0.,1.,0.),vec3f(-sin(a),0.,cos(a)));
  if(b.info.x==12.){
    // A revolved open barrel. Independent normals at the mouth preserve
    // its rolled edge and recessed fuel surface in the mirror pass.
    let profile=array<vec2f,19>(
      vec2f(0.,.837),vec2f(.299,.837),vec2f(.299,.902),vec2f(.302,.92),
      vec2f(.324,.92),vec2f(.329,.896),vec2f(.31,.882),vec2f(.31,.643),
      vec2f(.324,.629),vec2f(.324,.606),vec2f(.31,.593),vec2f(.31,.327),
      vec2f(.324,.314),vec2f(.324,.291),vec2f(.31,.277),vec2f(.31,.035),
      vec2f(.324,.024),vec2f(.324,0.),vec2f(0.,0.));
    let row=cell/32u;
    let edge=profile[row+1u]-profile[row];
    let section=profile[row]+corner(id).y*edge;
    let radial=vec3f(cos(u),0.,sin(u));
    let materialPt=radial*section.x+vec3f(0.,section.y,0.);
    let normal=normalize(-radial*edge.y+vec3f(0.,edge.x,0.));
    let part=select(select(1.,0.,row==6u||row==10u||row==14u),select(2.,3.,row==0u),row<3u);
    let p=warp(b.p.xyz+rot*(materialPt-vec3f(0.,.46,0.))*(b.p.w/.32));
    return Solid(clip(p),p,rot*normal,materialPt,12.,vec3f(b.info.z,part,b.p.w));
  }
  if(b.info.x==7.||b.info.x==8.){
    let quad=id/6u;
    let face=quad/96u;
    let ij=vec2f(f32(quad%12u),f32(quad%96u/12u));
    let st=2.*(ij+corner(id))/vec2f(12.,8.)-1.;
    let side=select(-1.,1.,face%2u==1u);
    var axis=vec3f(side,0.,0.);
    var local=vec3f(side,st);
    if(face>=2u){axis=vec3f(0.,side,0.);local=vec3f(st.x,side,st.y);}
    if(face>=4u){axis=vec3f(0.,0.,side);local=vec3f(st,side);}
    let shape=select(vec3f(.8),vec3f(.8,.093,1.68),b.info.x==7.);
    let pos=warp(b.p.xyz+rot*(local*shape)*b.p.w);
    return Solid(clip(pos),pos,rot*axis,local,b.info.x,vec3f(0.));
  }
  var local=n;
  var normal=n;
  var stoneTint=vec3f(0.);
  if(stone){
    let mesh=b.info.z;
    stoneTint=pow(unpack4x8unorm(u32(b.info.w)).bgr,vec3f(2.2));
    var scale=vec3f(1.08,.37,.88)*(.92+.14*fbm(n.xy*3.+n.z));
    if(mesh==1.){scale=vec3f(1.05,.16,1.05);} // disc
    if(mesh==2.){scale=vec3f(1.28,.32,.59);} // oval
    if(mesh==3.){ // taper the wedge and transform its normal by the inverse transpose
      scale=vec3f(1.1,.41,1.02);
      let taper=.78-.58*n.x;
      local.z=n.z*taper;
      normal.z=n.z/taper;
      normal.x=n.x+.58*n.z*normal.z;
    }
    if(mesh==4.){ // rounded tile
      scale=vec3f(.89,.24,.89);
      let root=sqrt(abs(n));
      local=sign(n)*root;
      normal=n*root;
    }
    if(mesh==5.){scale=vec3f(.93,.78,.86)*(.89+.2*fbm(n.zy*2.+n.x));} // cobble
    local*=scale;
    normal/=scale;
  }
  let q=rot*local;
  let p=warp(b.p.xyz+q*b.p.w);
  return Solid(clip(p),p,normalize(rot*normal),n,b.info.x,stoneTint);
}
@fragment fn solidFS(v:Solid)->@location(0) vec4f {
  if(g.detail.z>0.&&v.p.y<0.){discard;}
  let view=normalize(g.eye.xyz-v.p);
  let q=v.local;
  let drumPixel=length(fwidth(q));
  if(v.kind==12.){
    let wet=1.-smoothstep(.04,.34,v.p.y);
    let steel=drumMetal(q,normalize(v.n),wet,drumPixel,v.stoneTint.x,i32(v.stoneTint.y));
    let l=shadow(v.p+v.n*.012);
    let c=steel.base;
    let n=steel.normal;
    let skyLight=skyTint()*(.24+.16*n.y);
    let spec=ggx(n,view,steel.rough,mix(.04,.54,steel.metalness));
    let factor=schlick(.04,dot(n,view))*(.39+steel.metalness);
    let lit=c*(skyLight+lightColor()*l*.32*sat(dot(n,g.sun.xyz)))+lightColor()*spec*l*.48;
    let metal=lit+factor*environment(reflect(-view,n),steel.rough)+steel.glow;
    return vec4f(atmospheric(v.p,metal+fireLight(v.p,n,view,c,steel.rough)),82.);
  }
  let uv=vec2f(atan2(q.z,q.x)/PI,asin(clamp(q.y,-1.,1.))/PI);
  let grainMask=fbm(q.xy*83.+q.z*13.);
  let n=normalize(v.n+select(.017,.129,v.kind<2.5)*(textureSampleLevel(grain,linear,uv*1.4,0.).rgb-.5));
  var base=vec3f(.43,.21,.072)*(.24+ grainMask*grainMask*2.61);
  var rough=.49;
  if(v.kind==1.){
    let rock=material(q.xz*.18+q.y*.12,0,1.).rgb;
    let band=1.-smoothstep(.012,.042,abs(q.z+q.y*.28+.064*grainMask+.14));
    base=pow(rock,vec3f(2.2))*.56;
    if(any(v.stoneTint>vec3f(0.))){
      let mineral=dot(rock,vec3f(.21,.72,.07));
      base=v.stoneTint*(.48+.72*mineral+.27*grainMask);
    }
    base+=vec3f(.15,.119,.086)*band;
    rough=.23;
  }
  if(v.kind==3.){base=vec3f(.56,.017,.008)*(.72+grainMask*.51);rough=.36;}
  if(v.kind==4.){base=vec3f(.04);rough=.125;}
  if(v.kind==5.){
    let panels=array<vec3f,6>(vec3f(.96,.02,.012),vec3f(1.),vec3f(.026,.36,.88),vec3f(.95),vec3f(1.,.71,.025),vec3f(.97));
    let seam=fract((uv.x+1.)*3.);
    base=panels[min(5u,u32((uv.x+1.)*3.))]*mix(.49,1.,smoothstep(.0,.019,min(seam,1.-seam)));
    if(abs(q.y)>.975){base=vec3f(.89);}
    rough=.22;
  }
  if(v.kind==6.){
    let ring=sin(133.*length(q.xy+vec2f(.4,.12))+.85*grainMask+2.*sin(7.*q.z));
    base=vec3f(.31,.121,.035)*(.75+.19*ring+.21*grainMask);
  }
  if(v.kind==7.||v.kind==8.){
    let door=v.kind==7.;
    let st=select(select(q.zy,q.xy,abs(q.z)>.999),q.xz,abs(q.y)>.999);
    let rings=sin(85.*st.x+sin(st.y*4.)+fbm(st*vec2f(19.,2.))*12.);
    let oak=vec3f(.32,.134,.041)*(.62+.38*grainMask+.16*rings);
    let frame=max(abs(st.x),abs(st.y));
    let raised=abs(fract(st*vec2f(1.,1.5)+vec2f(0.,.5))-.5);
    let panel=max(raised.x,raised.y);
    let joint=abs(panel-.36);
    let brass=door&&distance(st,vec2f(.84,-.02))<.091;
    let brace=frame>.85||abs(abs(st.x)-abs(st.y))<.1;
    base=select(select(oak,vec3f(.12,.065,.026),brace),oak*(.37+.65*smoothstep(.002,.048,joint)+.42*smoothstep(.37,.41,panel)),door);
    if(brass){base=vec3f(.96,.47,.074);rough=.14;}
    if(frame>.975){base*=.41;}
  }
  if(v.kind==9.){
    let seam=abs(q.z-.62*cos(2.*atan2(q.y,q.x)));
    base=mix(vec3f(.92),vec3f(.53,.78,.015),smoothstep(.027,.05,seam))*(.65+grainMask*.73);
    rough=.81;
  }
  if(v.kind==10.){
    let seam=min(min(abs(q.x),abs(q.y)),min(abs(q.z+.35*cos(2.*atan2(q.y,q.x))),abs(q.z-.63)));
    base=mix(vec3f(.016),vec3f(.73,.129,.019),smoothstep(.018,.035,seam))*(.64+.76*grainMask);
  }
  if(v.kind==11.){base=vec3f(.032,.18,.79);rough=.17;}
  let wet=1.-smoothstep(.03,.32,v.p.y);
  rough=mix(rough,.16,wet);
  let l=shadow(v.p+n*.01);
  let spec=ggx(n,view,rough,.042);
  let r=reflect(-view,n);
  let env=mix(sky(r),mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*.47,smoothstep(.02,.42,-r.y));
  var color=base*(skyTint()*(.26+.18*n.y)+lightColor()*sat(dot(n,g.sun.xyz))*l*.29);
  color+=lightColor()*l*spec*.53+env*select(schlick(.04,dot(n,view)),.88,v.kind==4.);
  color+=fireLight(v.p,n,view,base,rough);
  return vec4f(atmospheric(v.p,color),select(50.,70.,v.kind>=11.)+v.kind);
}
@vertex fn litDrumVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->DrumPatch{
  let b=bodies[i];
  let mouth=warp(b.p.xyz+vec3f(0.,b.p.w*1.4375,0.));
  let burn=select(0.,b.info.z,b.info.x==12.);
  return drumPatch(id,mouth,b.p.w/.32,burn,f32(i));
}
@vertex fn crownVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
  let ring=g.rings[i];
  let uv=corner(id);
  let a=2.*PI*(f32(id/6u)+uv.x)/96.;
  let size=ring.w*g.spray.z;
  let age=sat((g.eye.w-ring.z)*sqrt(g.physics.x/9.81)/max(.05,.46*sqrt(size)));
  let peak=(.46+.21*sin(a*13.)+.32*noise(vec2f(cos(a),sin(a))*13.))*sin(PI*age);
  let radius=(.18+age*.69+uv.y*.154+peak*.072)*sqrt(size);
  let p=vec3f(ring.x+cos(a)*radius,uv.y*peak*size-.024,ring.y+sin(a)*radius);
  return Particle(clip(warp(p)),p,vec2f(a,uv.y),vec3f(age,size,peak));
}
@fragment fn crownFS(v:Particle)->@location(0) vec4f{
  if(v.attrs.y<.001||v.attrs.x>=1.){discard;}
  let froth=fbm(v.uv*vec2f(12.,5.));
  let rim=smoothstep(.77,1.,v.uv.y);
  if(froth<.29 && rim<.35){discard;}
  let lit=mix(mix(g.tint.rgb,g.ingredient.rgb,g.blend.x)*.41,skyTint()*1.65,sat(froth*.77+rim*.89));
  if(g.sugar.w>0.){
    let syrup=mix(syrupPigment(g.scene.w,g.tint.rgb),syrupPigment(g.ingredient.w,g.ingredient.rgb),g.blend.x);
    let skin=syrup*(.21+.36*froth)+.21*g.coiling.w*rim*skyTint();
    let wet=mix(1.,g.sugar.z,g.sugar.w);
    return vec4f(mix(lit,skin,g.sugar.w),wet*(.38+.55*rim)*sin(PI*v.attrs.x));
  }
  return vec4f(lit,(.38+.55*rim)*sin(PI*v.attrs.x));
}

// Fixed seeds build a rigid ice fringe. Only the separated tip droplets
// move, with distance below the stalactite proportional to g t² / 2.
@vertex fn iceVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Flora{
 let ring=id/72u;
 let uv=(vec2f(f32((id/6u)%12u),f32(ring))+corner(id))/vec2f(12.,16.);
 let seed=f32(i)*4.863;
 let a=hash(seed+13.);
 let b=hash(seed+18.);
 let c=hash(seed+7.);
 let s=stream(select(0u,1u+i%4u,i>=108u));
 let across=select((f32(i)+a)/108.-.5,b-.5,i>=108u);
 let edge=smoothstep(.21,.49,abs(across));
 let cover=smoothstep(a*.89,a*.89+.1,g.ice.x*(.83+.17*edge));
 let cluster=noise(vec2f(13.*across+s.x*3.,17.));
 let lengthIce=min(s.z+.3,(.22+s.z*(.07+.7*c*c)*(.26+cluster))*g.ice.y*sqrt(g.ice.x)*cover);
 let angle=uv.x*2.*PI;
 let direction=vec3f(cos(angle),0.,sin(angle));
 let t=min(1.,uv.y);
 let width=(.045+.122*b)*g.frost.x*cover*sqrt(g.ice.x);
 let shelf=smoothstep(.49,.91,cluster);
 let ridges=1.+.051*sin(t*67.+seed)+.135*sin(angle*5.+t*2.+b)+.46*shelf*(1.-t);
 let rad=width*(.035+pow(1.-t,.59))*ridges;
 let root=vec3f(s.x+across*s.y*g.cascade.y,s.z-.24*(1.-cluster)+.08*b,s.w+.02+.32*b+.17*sin(11.*across));
 var p=root+vec3f(.12*t*(a-.5),-lengthIce*t,.09*t*t+.016*sin(6.*t+seed)*t)+direction*rad;
 if(ring>=16u){
   let age=fract(g.eye.w*(.31+.63*c)*g.frost.z+seed);
   let drip=select(.023*cover*(1.-g.ice.x),0.,g.frost.z==0.);
   let v=(uv.y-1.)*16.-1.;
   p+=drip*(direction*(1.-abs(v))+vec3f(0.,1.74*v,0.))-vec3f(0.,.5*g.physics.x*age*age,0.);
 }
 p=warp(p);
 return Flora(clip(p),p,uv,vec3f(a,width,lengthIce));
}
@fragment fn iceFS(v:Flora)->@location(0)vec4f{
 let geom=cross(dpdx(v.p),dpdy(v.p));
 if(v.info.y<.001||v.info.z<.001||v.p.y<0.){discard;}
 let view=normalize(g.eye.xyz-v.p);
 let axis=normalize(geom+1e-10);
 let spatial=v.p/g.crystal.x;
 let noiseField=fbm(vec2f((spatial.x+spatial.z*.65)*19.+v.info.x*3.,spatial.y*1.66));
 let cracks=g.crystal.y*exp(-87.*abs(fbm(spatial.xy*vec2f(4.,18.)+noiseField)-.5));
 let n=normalize(axis*select(-1.,1.,dot(view,axis)>0.)+vec3f((noiseField-.5)*.56,cracks*.29,0.));
 let mu=sat(dot(n,view));
 let sun=shadow(v.p);
 let fres=schlick(.018,mu);
 let thickness=2.*v.info.y*(1.-sat(v.uv.y))/max(.3,mu);
 let blue=exp(-vec3f(7.4,2.71,1.18)*thickness*g.crystal.z);
 let prismatic=environment(refract(-view,n,1./1.31),.16);
 let bands=.5+.5*sin(spatial.y*39.+7.*noiseField+v.info.x*24.);
 let air=sat(g.frost.y*(cracks*.56+noiseField*.47+bands*bands*.24)+g.ice.z*.26);
 let ice=mix(blue*vec3f(.19,.46,.61),vec3f(.76,.92,1.),air);
 let diffuse=ice*(skyTint()*.56+sun*lightColor()*(.052+.18*sat(dot(n,g.sun.xyz))));
 let glint=ggx(n,view,.085+air*.12,.024)*sun*lightColor();
 let scatter=blue*(prismatic*.39+vec3f(.071,.129,.17))*g.ice.w*(1.-air);
 let fractureLight=vec3f(.45,.72,.87)*cracks*(.14+.31*sun);
 let color=mix(diffuse+scatter+fractureLight,environment(reflect(-view,n),.032+air*.16),.06+fres*.82)+glint+rig(v.p,n,view,ice,.16)+fireLight(v.p,n,view,ice,.16);
 return vec4f(atmospheric(v.p,color),1.-.61*g.ice.w*(1.-fres)*(1.-air));
}
