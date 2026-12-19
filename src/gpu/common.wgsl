struct Globals {
  vp: mat4x4f,
  inv: mat4x4f,
  light: mat4x4f,
  eye: vec4f,       // xyz, seconds
  sun: vec4f,       // direction, exposure
  fluid: vec4f,     // flow, log viscosity, surface tension, IOR
  waves: vec4f,     // ripple, travel, normal strength, reflections
  tint: vec4f,      // scattering, absorption
  scene: vec4f,     // material, sky, topology, liquid
  optics: vec4f,    // vibrance, bloom, shafts, mist
  physics: vec4f,   // gravity, wind, flight time, warp
  detail: vec4f,    // tessellation, noise, reflected camera, shadows
  fx: vec4f,        // wetness, foam, spray, refraction trace
  post: vec4f,      // AA, AO, debug, quality
  screen: vec4f,    // width, height, sun uv
  style:vec4f,      // mode, grain, map scale, region
  cascade:vec4f,    // fluidity, lip width, reach, breakup
  timing:vec4f,     // attack, sustain, decay, depth
  droplet:vec4f,    // size, stretch, variation, daylight
  ice:vec4f,        // fraction, icicles, frost, transmission
  storm:vec4f,      // type, rate, slant, speed
  weather:vec4f,    // size, fluff, lightning, leaves
  forest:vec4f,     // shrubs, grass, hemp, sway
  grove:vec4f,      // height, spread, autumn, vegetation
  math:vec4f,       // k, phase, harmonics, modulation
  fire:vec4f,       // power, height, temperature, flicker
  smoke:vec4f,      // sparks, smoke, steam, enabled
  stick:vec4f,      // tip xyz, temperature
  steam:vec4f,      // origin xyz, density
  lens:vec4f,       // focus, iris, bars, inversion
  pit:vec4f,        // origin xyz, stick visible
  flags:vec4f, // floating, roll, extended display, headroom
  breeze:vec4f,
  flex:vec4f,
  leaves:vec4f,
  cycle:vec4f,
  pattern:vec4f,
  filterFx:vec4f,
  pool:vec4f,
  surface:vec4f,
  river:vec4f,
  aim:vec4f,
  flock:vec4f,
  birds:vec4f,
  spray:vec4f,
  fractal:vec4f,
  rings:array<vec4f,8>,
  planet:vec4f,moon:vec4f,orbit:vec4f,celestial:vec4f,air:vec4f,
  bolt:vec4f,arcs:vec4f,flash:vec4f,
  film:vec4f,emulsion:vec4f,damage:vec4f,signal:vec4f,
  game:vec4f, // raster lines, vertex snap, worn gold, low haze
  canopy:vec4f,leaf:vec4f,
  thermal:vec4f,vents:array<vec4f,48>,
  wild:vec4f, alien:vec4f, inlet:vec4f, channel:vec4f,
  demo:vec4f, globe:vec4f, lensKit:vec4f, iris:vec4f, frost:vec4f,
  combustion:vec4f, plume:vec4f, horizon:vec4f,
  hydraulic:vec4f, resin:vec4f,
  drops:vec4f,
  paint:vec4f,ambient:vec4f,bounce:vec4f,lamps:array<vec4f,9>,
  nocturne:vec4f,
  roots:array<vec4f,32>,
}
@group(0) @binding(0) var<uniform> g: Globals;
@group(0) @binding(1) var grain: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;
@group(0) @binding(3) var shadowDepth: texture_depth_2d;
@group(0) @binding(4) var shadowFilter: sampler_comparison;
const PI = 3.14159265;
const CONSOLE = 5.;
const FANTASY = 6.;
fn raster()->vec2f {
  let height=min(g.screen.y,g.game.x);
  return round(g.screen.xy*(height/g.screen.y));
}
fn sat(x:f32)->f32 { return clamp(x,0.,1.); }
fn hash(x:f32)->f32 {
  var p=fract(vec3f(x)*vec3f(0.1031,0.1030,0.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
fn noise(p:vec2f)->f32 {
  return textureSampleLevel(grain,linear,p/512.,0.).r;
}
fn fbm(p:vec2f)->f32 {
  return 0.51*noise(p)+0.26*noise(p*2.07)+0.14*noise(p*4.19)+0.065*noise(p*8.32)+0.025*noise(p*16.4);
}
fn skyTint()->vec3f {
  if (g.scene.y==1.) {return vec3f(0.92,0.73,0.66);}
  if (g.scene.y==2.) {return vec3f(0.21,0.4,0.75);}
  if (g.scene.y==3.) {return vec3f(0.66,0.24,0.99);}
  return vec3f(0.65,0.9,1.0);
}
fn solarColor()->vec3f {
  if (g.scene.y==1.) {return vec3f(6.,2.3,0.7);}
  if (g.scene.y==2.) {return vec3f(0.68,1.24,2.2);}
  if (g.scene.y==3.) {return vec3f(1.9,0.65,3.75);}
  return vec3f(6.4,5.43,3.67);
}
fn boltTint()->vec3f{return mix(vec3f(1.,.65,.41),vec3f(.39,.63,1.),g.arcs.z);}
fn lightColor()->vec3f {
  return solarColor()*g.droplet.w+boltTint()*g.flash.x*(.83+1.75*g.flash.w);
}
fn satelliteLight(body:vec4f,power:f32,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 if(power==0.){return vec3f(0.);}
 let d=vec3f(sin(body.y)*cos(body.z),sin(body.z),-cos(body.y)*cos(body.z));
 let warm=body.w==0.||body.w==2.||body.w>=6.;
 let tint=select(vec3f(.53,.74,1.),vec3f(1.,.65,.37),warm);
 return tint*power*(c*sat(dot(n,d))+pow(sat(dot(n,normalize(v+d))),mix(118.,6.,rough))*(1.-rough));
}
fn rig(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 var light=c*vec3f(.41,.57,1.)*g.ambient.w*(.6+.4*n.y);
 light+=satelliteLight(g.moon,g.bounce.x,n,v,c,rough)+satelliteLight(g.planet,g.bounce.y,n,v,c,rough);
 if(g.lamps[0].w+g.lamps[3].w+g.lamps[6].w<=0.){return light;}
 for(var j=0u;j<3u;j++){
   let src=g.lamps[j*3u];
   if(src.w<=0.){continue;}
   let aim=g.lamps[j*3u+1u];
   let style=g.lamps[j*3u+2u];
   let diff=src.xyz-p;
   let d2=max(.0001,dot(diff,diff));
   let l=diff*inverseSqrt(d2);
   let cone=select(smoothstep(aim.w,aim.w+(1.-aim.w)*style.w,dot(aim.xyz,-l)),1.,aim.w<-.99999);
   let tint=mix(vec3f(1.),.5+.5*cos(style.x+vec3f(0.,-2.0944,2.0944)),style.y);
   let spec=pow(sat(dot(n,normalize(l+v))),mix(172.,4.,sat(rough+style.z*.32*inverseSqrt(d2))));
   let fres=.045+.955*pow(1.-sat(dot(n,v)),5.);
   let diffuse=sat(dot(n,l));
   light+=tint*cone*src.w/(d2+style.z*style.z)*(c*(.045+diffuse)+(.15+fres)*spec*(1.-rough));
 }
 return light;
}
fn strike(p:vec3f,n:vec3f,v:vec3f,c:vec3f)->vec3f{
 if(g.flash.x<.001){return vec3f(0.);}
 let delta=vec3f(g.arcs.x,clamp(p.y+.8,.4,9.),.5-p.y*.44)-p;
 let h=normalize(delta);
 return g.flash.x*boltTint()*(c*(.17+sat(dot(n,h)))+.62*pow(sat(dot(n,normalize(h+v))),48.))*19./(1.46+dot(delta,delta));
}
fn slickFilm(thickness:f32,cosine:f32)->vec3f{
 let optical=2.*g.fluid.w*thickness*sqrt(1.-(1.-cosine*cosine)/(g.fluid.w*g.fluid.w));
 return .5+.5*cos(2.*PI*optical/vec3f(650.,540.,455.));
}
fn flowPulse(t:f32)->f32{
  let length=g.timing.x+g.timing.y+g.timing.z;
  let u=fract(t/length)*length;
  let k=min(u/g.timing.x,(length-u)/g.timing.z);
  return mix(1.,smoothstep(0.,1.,k),g.timing.w);
}
// Wien approximation at 650, 550 and 450 nm, normalized to red.
// Keeping radiance separate lets the camera meter the incandescent core.
fn glowColor(kelvin:f32)->vec3f {
  let inv=1./max(500.,kelvin);
  return vec3f(1.,2.30544*exp(-4024.55*inv),6.28788*exp(-9837.79*inv));
}
fn flicker()->f32 {
  let clock=g.eye.w*g.combustion.y*sqrt(g.physics.x/g.fire.y);
  let pulse=.114*sin(clock*4.21)+.066*sin(clock*8.73+1.2);
  let fuel=.29*(noise(vec2f(clock*4.7,17.))-.5);
  return 1.+g.fire.w*(pulse+fuel);
}
fn fireLight(p:vec3f,n:vec3f,view:vec3f,albedo:vec3f,rough:f32)->vec3f {
  if(g.fire.x==0. && g.stick.w<.01){return vec3f(0.);}
  let h=g.fire.y;
  let speed=g.combustion.y*sqrt(g.physics.x*h);
  let lean=.72*h*tanh(.85*g.physics.y/max(.45,speed));
  let radius=.25+.76*g.combustion.x;
  let clock=g.eye.w*speed/h;
  let pulse=flicker();
  let chroma=glowColor(g.fire.z);
  // Two finite-radius emitters sample the hot bed and the rising gases.
  // The hand-held stick is an independent emitter even away from the pit.
  var result=vec3f(0.);
  for(var i=0;i<3;i++){
    let stick=i==2;
    if((stick&&g.stick.w<.01)||(!stick&&g.fire.x==0.)){continue;}
    let top=i==1;
    let lift=select(.16,.56,top);
    let wander=g.combustion.x*g.combustion.z*lift;
    let shift=vec3f(lean*lift+.29*wander*sin(clock*3.1),h*lift*pulse,.31*wander*cos(clock*4.45));
    let lamp=select(g.pit.xyz+shift,g.stick.xyz+vec3f(0.,.09*g.stick.w,0.),stick);
    let d=warp(lamp)-p;
    let distance2=max(1e-6,dot(d,d));
    let dir=d*inverseSqrt(distance2);
    let area=select(radius,.16,stick);
    let weight=select(.54,.46,top);
    let flux=select(g.fire.x*weight*6.5,g.stick.w*g.stick.w*.31,stick);
    let falloff=flux*pulse/(distance2+area*area);
    let halfDir=normalize(dir+view+vec3f(0.,.00001,0.));
    let nl=sat(dot(n,dir));
    let spread=sat(rough+area*.28*inverseSqrt(distance2));
    let spec=pow(sat(dot(n,halfDir)),mix(147.,4.,spread));
    let fresnel=.045+.955*pow(1.-sat(dot(view,halfDir)),5.);
    let reflection=(1.-rough)*spec*(.28+2.1*fresnel)*(.32+.68*nl);
    let light=select(chroma*vec3f(1.,.67,.45),chroma,top);
    result+=light*falloff*(albedo*(.072+nl)+reflection);
  }
  return result;
}
fn atmospheric(p:vec3f,c:vec3f)->vec3f {
  let v=p-g.eye.xyz;
  let d=length(v);
  let forward=pow(sat(dot(normalize(v),g.sun.xyz)),5.);
  let haze=skyTint()*0.46+lightColor()*(forward*0.092+0.004);
  let density=(0.002+0.010*g.optics.w+select(0.,g.storm.y*0.021,g.storm.x==6.))*(1.+0.95*forward);
  let fog=1.-exp(-max(0.,d-7.)*density*g.air.w);
  if(g.style.x==FANTASY){
    let bank=exp(-max(0.,p.y-.25)*.46);
    let mist=1.-exp(-g.game.w*(bank*.024+.009)*max(0.,d-3.));
    let scatter=mix(vec3f(.105,.149,.158),vec3f(.82,.48,.12),forward*.9);
    return mix(mix(c,haze,fog*.53),scatter,mist);
  }
  return mix(c,haze,fog);
}
@group(0) @binding(7) var rockMaps:texture_2d_array<f32>;
fn woodland(dir:vec3f,lod:f32)->vec3f{
  let uv=vec2f(fract(0.53+atan2(dir.x,-dir.z)/(2.*PI)),0.5-asin(clamp(dir.y,-1.,1.))/PI);
  let coord=vec2f(clamp(fract(2.*uv.x),.001,.999),clamp(uv.y,.001,.999));
  let tex=textureSampleLevel(rockMaps,linear,coord,10+i32(uv.x*2.),lod).rgb;
  return pow(tex,vec3f(2.2))*(0.95+1.55*smoothstep(.7,1.,tex.g));
}
fn ridges(pos:vec2f)->f32{
  if(g.fractal.x<.001){return .5;}
  var p=pos*g.fractal.y+g.eye.w*g.fractal.z;
  var amp=.54;
  var sum=0.;
  for(var i=0;i<i32(g.fractal.w);i++){
    let r=1.-abs(2.*noise(p)-1.);
    sum+=amp*r*r;
    p=mat2x2f(1.65,1.25,-1.25,1.65)*p+vec2f(r*1.1,8.1);
    amp*=.49;
  }
  return sum;
}
fn magma(p:vec2f)->vec3f{
  let drift=p+1.35*vec2f(fbm(p*2.41),fbm(p*1.61+5.7));
  let coarse=fbm(drift*1.54);
  let seams=abs(coarse-.48)*4.8;
  let hot=1.-smoothstep(.02,.2+.69*(1.-g.river.w),seams);
  let fine=fbm(drift*23.);
  let cracks=1.-smoothstep(.002,.028,abs(fbm(drift*6.)-.52));
  let heat=sat(hot*.94+cracks*.37+fine*.19+(1.-g.river.w)*.37);
  let crust=vec3f(.028,.019,.017)*(.26+fine*1.27);
  return crust+g.river.z*vec3f(6.2*pow(heat,2.7),1.48*pow(heat,5.6),.096*pow(heat,12.));
}
// Angular sphere intersections in a view-independent sky. The local disc
// normal drives day/night terminators and the ring plane occlusion.
fn planetLight(dir:vec3f,body:vec4f,phase:f32,rings:f32,bg:vec3f)->vec3f{
 if(body.x<=0.){return bg;}
 let ca=cos(body.y);
 let sa=sin(body.y);
 let axis=vec3f(sa*cos(body.z),sin(body.z),-ca*cos(body.z));
 let right=vec3f(ca,0.,sa);
 let up=cross(right,axis);
 let z=dot(axis,dir);
 if(z<=0.){return bg;}
 let projected=vec2f(dot(dir,right),dot(dir,up))/sin(body.x);
 let co=cos(g.orbit.z);
 let si=sin(g.orbit.z);
 let q=vec2f(co*projected.x+si*projected.y,co*projected.y-si*projected.x);
 let r=length(q);
 let band=length(q*vec2f(1.,3.7));
 var color=bg;
 if(r<1.){
   let n=vec3f(q,sqrt(1.-r*r));
   let solar=vec3f(sin(phase),.27,cos(phase));
   let day=sat(dot(n,normalize(solar)));
   let map=vec2f(atan2(n.x,n.z)+g.orbit.x,asin(n.y));
   let cloud=fbm(map*vec2f(8.,13.)+fbm(map*5.)*2.8);
   let eddy=fbm(map*vec2f(3.,34.)+cloud*3.);
   let ice=smoothstep(.52,.85,eddy);
   var c=mix(vec3f(.24,.058,.023),vec3f(1.24,.88,.48),smoothstep(.21,.76,eddy));
   var rim=vec3f(.46,.72,1.);
   if(body.w>=6.){
     let tilt=g.globe.w;
     let yz=vec2f(n.y*cos(tilt)+n.z*sin(tilt),n.z*cos(tilt)-n.y*sin(tilt));
     let u=fract(.5+(atan2(n.x,yz.y)+g.orbit.x+g.globe.z)/(2.*PI));
     let lat=.5-asin(clamp(yz.x,-1.,1.))/PI;
     let coord=vec2f(clamp(fract(2.*u),.00025,.99975),clamp(lat,select(.001,.062,body.w==6.),select(.999,.94,body.w==6.)));
     let layer=select(21,19,body.w==6.)+i32(u*2.);
     let lod=clamp(log2(850./max(1.,g.screen.y*body.x)),0.,5.);
     c=pow(textureSampleLevel(rockMaps,linear,coord,layer,lod).rgb,vec3f(2.2));
     rim=select(vec3f(.5,.19,.11),vec3f(.34,.19,.09),body.w==6.);
   }else if(body.w==5.){
     let tilt=g.globe.w;
     let geo=vec3f(n.x,n.y*cos(tilt)+n.z*sin(tilt),n.z*cos(tilt)-n.y*sin(tilt));
     let ll=vec2f(atan2(geo.x,geo.z)+g.orbit.x+g.globe.z,asin(clamp(geo.y,-1.,1.)));
     let coord=vec2f(fract(.5+ll.x/(2.*PI)),clamp(.5-ll.y/PI,.001,.999));
     let ground=textureSampleLevel(rockMaps,linear,coord,12,clamp(log2(950./max(1.,g.screen.y*body.x)),0.,4.)).rgb;
     let sea=smoothstep(.022,.115,ground.b-ground.r);
     let albedo=mix(pow(ground,vec3f(1.88))*.97,vec3f(.004,.041,.153)+ground.b*vec3f(.012,.079,.32),sea);
     let d=ll+vec2f(.0056*g.eye.w+.23*sin(5.*ll.y),0.);
     let storm=fbm(d*vec2f(6.1,11.5)+3.1*fbm(d*5.2));
     let wisps=fbm(d*vec2f(26.,53.)+storm*12.);
     let cover=smoothstep(.58,.86,storm*.76+wisps*.41+(g.globe.y-.5)*.68+abs(geo.y)*.095)*min(1.,4.*g.globe.y);
     let glint=pow(sat(dot(n,normalize(solar+vec3f(0.,0.,1.)))),142.)*sea;
     c=mix(albedo*(1.-cover*.52)+vec3f(.56,.68,.76)*glint,vec3f(.8,.88,.95)*(.64+.61*wisps),cover);
     c+=vec3f(.018,.1,.3)*pow(1.-n.z,1.6);
     rim=vec3f(.19,.57,1.42);
   }else if(body.w==1.){
     c=mix(vec3f(.009,.077,.22),vec3f(.13,.22,.088),smoothstep(.44,.47,fbm(map*4.+eddy)));
     c=mix(c,vec3f(.88),smoothstep(.5,.76,cloud+abs(n.y)*.095));
   }else if(body.w==2.){
     c=vec3f(.072,.027,.014)+magma(map*2.)*.41;
     rim=vec3f(1.,.14,.036);
   }else if(body.w==3.){c=mix(vec3f(.096,.32,.46),vec3f(.71,.96,1.),cloud*.95+ice*.49);}
   else if(body.w==4.){c=vec3f(.8,.76,.67)*(.27+cloud*.88+g.celestial.z*(fbm(map*33.)-.46));rim=vec3f(.08);}
   color=c*(.024+1.3*day)+rim*pow(1.-n.z,2.8)*(.14+.67*day);
 }else{color+=vec3f(.09,.21,.4)*exp((1.-r)*23.);}
 if(rings>0.&&band>1.16&&band<2.14&&(r>1.||q.y<0.)){
   let lines=noise(vec2f(band*125.,17.));
   let detail=(.37+lines*.61)*smoothstep(.003,.035,abs(band-1.76));
   color=mix(color,vec3f(.98,.84,.63)*detail,rings*smoothstep(1.16,1.24,band)*(1.-smoothstep(1.84,2.14,band)));
 }
 return color;
}
fn sky(dir:vec3f)->vec3f {
  let day=g.scene.y<2.;
  let sun=sat(dot(dir,g.sun.xyz));
  let uv=dir.xz/(abs(dir.y)+0.17);
  let cloud=smoothstep(0.39,0.81,fbm(uv*2.3+g.eye.w*0.016));
  var color=mix(skyTint()*0.98,skyTint()*vec3f(0.20,0.42,0.63),sat(dir.y*1.7));
  color+=cloud*skyTint()*0.74;
  if(day&&g.style.x>=2. && g.scene.z==0. && g.grove.w>0.){
    let leaves=woodland(dir,0.48)*mix(vec3f(.98,1.,1.06),vec3f(1.,.65,.44),g.scene.y);
    color=mix(leaves,color,smoothstep(.33,.86,dir.y)*.54);
  }
  if (!day){
    let stars=pow(noise(uv*420.),16.)*1.7*g.celestial.y;
    color=color*(0.05+0.65*pow(cloud,3.))+stars;
  }
  if(g.scene.z>0.){
    let center=normalize(vec3f(-0.28,0.42,-1.));
    let dist=length(dir-center);
    let ring=vec3f(0.6,0.86,1.0)*exp(-abs(dist-0.19)*78.);
    color+=ring*4.;
    if(dist<0.183){
      color=skyTint()*(0.02+pow(dist/0.183,8.)) * select(1.,0.07,g.scene.z==3.);
    }
  }
  if(g.style.w>=7.&&g.style.w<=9.){
    let coord=vec2f(atan2(dir.x,-dir.z),asin(clamp(dir.y,-1.,1.)));
    let stars=pow(noise(coord*312.),22.)*g.celestial.y*3.;
    let nebula=fbm(coord*4.+fbm(coord*8.));
    color=vec3f(.002,.004,.012)+stars+skyTint()*pow(nebula,5.)*g.air.w;
  }
  if(g.horizon.x>0.){
    let coord=vec2f(fract(.5+(atan2(dir.x,-dir.z)+g.horizon.y)/(2.*PI)),clamp(.5-asin(clamp(dir.y,-1.,1.))/PI+g.horizon.z,.002,.998));
    if(g.horizon.x<=6.){
      let tex=textureSampleLevel(rockMaps,linear,coord,12+i32(g.horizon.x),.4).rgb;
      color=pow(tex,vec3f(2.2))*(.94+smoothstep(.72,1.,tex.r)*.93);
    }else{
      let night=fbm(coord*vec2f(11.,32.)+fbm(coord*16.)*3.4);
      color=vec3f(.001,.005,.017)+pow(noise(coord*1321.),24.)*2.6*g.celestial.y;
      if(g.horizon.x==7.){
        let a=coord.x*PI*2.;
        let curtain=coord.y-.32+.081*sin(5.*a+g.eye.w*.13)+.038*sin(11.*a-.24*g.eye.w);
        let fibers=.44+.74*noise(vec2f(coord.x*680.,g.eye.w*.41));
        color+=mix(vec3f(.26,.063,.67),vec3f(.024,.94,.52),sat(1.+curtain*8.))*exp(-abs(curtain)*12.)*fibers*night;
      }else{color+=mix(vec3f(.09,.19,.52),vec3f(.64,.045,.19),noise(coord*6.))*pow(night,5.)*3.;}
    }
  }
  color*=g.horizon.w;
  if(g.flash.x>.0001){
    let cone=pow(sat(dot(dir,normalize(vec3f(g.arcs.x,9.,-5.)-g.eye.xyz))),8.);
    color+=boltTint()*g.flash.x*g.flash.w*(.09+cloud*.37+cone*(.51+cloud*3.6));
  }
  color=planetLight(dir,g.planet,g.orbit.w,g.orbit.y,color);
  color=planetLight(dir,g.moon,g.celestial.x,0.,color);
  return color+lightColor()*(pow(sun,8.)*0.21+pow(sun,170.)*1.7+smoothstep(1.-.0004*g.ambient.z*g.ambient.z,1.-.00005*g.ambient.z*g.ambient.z,sun)*15.);
}
fn shadow(p:vec3f) -> f32 {
  if (g.detail.w==0.) {return 1.;}
  let q=g.light*vec4f(p,1.);
  let uv=q.xy*vec2f(0.5,-0.5)+0.5;
  if(any(uv<vec2f(0.))||any(uv>vec2f(1.))){return 1.;}
  let px=1./f32(textureDimensions(shadowDepth).x);
  var amount=0.;
  for(var i=0;i<4;i++){
    let o=vec2f(f32(i%2)-0.5,f32(i/2)-0.5)*px*1.7;
    amount+=textureSampleCompareLevel(shadowDepth,shadowFilter,uv+o,q.z-0.00065);
  }
  return mix(amount*.25,1.,g.ambient.y);
}
fn warp(source:vec3f)->vec3f {
  var pos=source;
  let mode=g.pattern.x;
  let t=g.eye.w*g.cycle.z*2.*PI*g.cycle.x;
  let radius=length(source.xz);
  let strength=g.cycle.w*(1.-smoothstep(5.,12.,radius));
  if(mode>0.&&strength>0.){
    let f=g.pattern.y*g.cycle.x;
    if(mode==1.){
      let a=(pos.y*.22*f+sin(t+pos.y)*.51)*strength*(1.-smoothstep(2.5,5.3,radius));
      pos=vec3f(pos.x*cos(a)-pos.z*sin(a),pos.y,pos.x*sin(a)+pos.z*cos(a));
    }else if(mode==2.){
      pos*=1.+strength*.21*sin(t+pos.y*f*.61);
    }else if(mode==3.){
      pos+=vec3f(sin(t*2.+pos.y*f),.21*sin(pos.x*f+t),cos(t*g.cycle.y+pos.y*f))*strength;
    }else if(mode==4.){
      let a=atan2(source.z,source.x);
      pos.y+=strength*sin(a*g.cycle.y+t)*sin(radius*f);
      pos*=1.+.12*strength*cos(a*g.cycle.y+t);
    }else if(mode==5.){
      pos.y+=sin(radius*2.7*f+t)*strength*.54;
    }else{
      pos.y+=strength*(abs(fract((pos.x+pos.z)*f*.53+t*.06)-.5)-.25)*1.92;
    }
  }
  if(g.scene.z<2.){return pos;}
  let twist=g.scene.z==3.;
  let k=g.physics.w*(1.-smoothstep(4.,11.,length(pos.xz)));
  if(g.scene.z==5.){return pos+vec3f(0.,(pos.x*pos.x-pos.z*pos.z)*0.045*k,0.);}
  if(g.scene.z==4.){
    let b=sin(pos.z*0.54+g.eye.w*0.4)*0.52*k;
    return vec3f(pos.x*cos(b)-pos.y*sin(b),pos.y*cos(b)+pos.x*sin(b),pos.z+sin(pos.x*0.8)*k);
  }
  let a=select(sin(pos.z*0.47+g.eye.w*0.26)*0.42*k,k*pos.y*0.12*(1.-smoothstep(3.,6.,radius)),twist);
  let sc=vec2f(sin(a),cos(a));
  if(twist){return vec3f(pos.x*sc.y-pos.z*sc.x,pos.y,pos.z*sc.y+pos.x*sc.x);}
  return vec3f(pos.x*sc.y-pos.y*sc.x,pos.y*sc.y+pos.x*sc.x,pos.z);
}
// Move the near clipping surface behind obstructing banks as the camera pulls back.
fn cutaway(p:vec3f)->bool{
  let forward=g.aim.xyz-g.eye.xyz;
  let travel=length(forward);
  let along=dot(p-g.eye.xyz,normalize(forward));
  let slope=smoothstep(14.45,24.,travel);
  let close=length(p-g.eye.xyz)<.43;
  let obstruction=along<max(0.,travel-10.4)*slope && p.y>.4 && p.z>g.aim.z+1.;
  return close||obstruction;
}
fn clip(p:vec3f)->vec4f {
  let q=g.vp*vec4f(p.x,p.y*(1.-2.*g.detail.z),p.z,1.);
  if(g.style.x==CONSOLE && q.w>.001){
    let grid=raster()*.5;
    let ndc=q.xy/q.w;
    return vec4f(mix(ndc,round(ndc*grid)/grid,g.game.y)*q.w,q.zw);
  }
  return q;
}
fn ray(uv:vec2f)->vec3f {
  let t=g.inv*vec4f(uv*vec2f(2.,-2.)+vec2f(-1.,1.),0.98,1.);
  return normalize(t.xyz/t.w-g.eye.xyz);
}
fn project(pos:vec3f)->vec2f {
  let t=g.vp*vec4f(pos,1.);
  return t.xy/t.w*vec2f(0.5,-0.5)+0.5;
}
fn schlick(f0:f32,c:f32)->f32 {return f0+(1.-f0)*pow(1.-sat(c),5.);}
fn ggx(n:vec3f,v:vec3f,rough:f32,f0:f32)->f32 {
  let h=normalize(v+g.sun.xyz);
  let nl=sat(dot(n,g.sun.xyz));
  let nv=sat(dot(n,v));
  let nh=sat(dot(n,h));
  let a2=pow(rough,4.);
  let d=nh*nh*(a2-1.)+1.;
  let k=pow(rough+1.,2.)/8.;
  let vis=0.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
  return min(20.,schlick(f0,dot(v,h))*vis*a2*nl/(PI*d*d));
}
struct Quad {
  @builtin(position) pos:vec4f,
  @location(0) uv:vec2f,
}
@vertex fn quad(@builtin(vertex_index) id:u32)->Quad {
  let p=vec2f(f32((id<<1u)&2u),f32(id&2u));
  return Quad(vec4f(p*2.-1.,0.999999,1.),vec2f(p.x,1.-p.y));
}
