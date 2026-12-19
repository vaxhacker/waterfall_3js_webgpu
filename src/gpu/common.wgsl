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
  flags:vec4f,      // floating, roll
}
@group(0) @binding(0) var<uniform> g: Globals;
@group(0) @binding(1) var grain: texture_2d<f32>;
@group(0) @binding(2) var linear: sampler;
@group(0) @binding(3) var shadowDepth: texture_depth_2d;
@group(0) @binding(4) var shadowFilter: sampler_comparison;
const PI = 3.14159265;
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
fn lightColor()->vec3f {
  let t=g.eye.w;
  let bolt=pow(max(0.,sin(t*1.45+cos(t*2.3))),72.)*g.weather.z;
  return solarColor()*g.droplet.w+vec3f(1.6,2.6,4.2)*bolt;
}
fn flowPulse(t:f32)->f32{
  let length=g.timing.x+g.timing.y+g.timing.z;
  let u=fract(t/length)*length;
  let k=min(u/g.timing.x,(length-u)/g.timing.z);
  return mix(1.,smoothstep(0.,1.,k),g.timing.w);
}
fn glowColor()->vec3f{
  let k=sat((g.fire.z-1100.)/2100.);
  return mix(vec3f(1.,0.115,0.008),vec3f(1.,0.56,0.25),k*k);
}
fn flicker()->f32{
  let t=g.eye.w;
  return 1.+g.fire.w*(0.18*sin(t*9.)+0.11*sin(t*16.7)+0.44*(noise(vec2f(t*12.,3.))-0.5));
}
fn fireLight(p:vec3f,n:vec3f,view:vec3f,albedo:vec3f,rough:f32)->vec3f{
  if(g.fire.x==0. && g.stick.w<0.01){return vec3f(0.);}
  var result=vec3f(0.);
  for(var i=0;i<2;i++){
    let lamp=select(g.pit.xyz+vec3f(0.12*sin(g.eye.w*5.),g.fire.y*0.42,0.),g.stick.xyz,i==1);
    let d=warp(lamp)-p;
    let l=normalize(d);
    let falloff=select(g.fire.x*6.5,g.stick.w*g.stick.w*0.68,i==1)/(0.36+dot(d,d));
    let spec=pow(sat(dot(normalize(view+l),n)),mix(128.,5.,rough));
    result+=glowColor()*falloff*flicker()*(albedo*(0.09+sat(dot(n,l)))+spec*(1.-rough)*0.64);
  }
  return result;
}
fn atmospheric(p:vec3f,c:vec3f)->vec3f {
  let v=p-g.eye.xyz;
  let d=length(v);
  let forward=pow(sat(dot(normalize(v),g.sun.xyz)),5.);
  let haze=skyTint()*0.46+lightColor()*(forward*0.092+0.004);
  let density=(0.002+0.010*g.optics.w+select(0.,g.storm.y*0.021,g.storm.x==6.))*(1.+0.95*forward);
  let fog=1.-exp(-max(0.,d-7.)*density);
  return mix(c,haze,fog);
}
fn sky(dir:vec3f)->vec3f {
  let day=g.scene.y<2.;
  let sun=sat(dot(dir,g.sun.xyz));
  let uv=dir.xz/(abs(dir.y)+0.17);
  let cloud=smoothstep(0.39,0.81,fbm(uv*2.3+g.eye.w*0.016));
  var color=mix(skyTint()*0.98,skyTint()*vec3f(0.20,0.42,0.63),sat(dir.y*1.7));
  color+=cloud*skyTint()*0.74;
  if (!day){
    let stars=pow(noise(uv*420.),16.)*1.7;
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
  return color+lightColor()*(pow(sun,8.)*0.21+pow(sun,170.)*1.7+smoothstep(0.9996,0.99995,sun)*15.);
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
  return amount*0.25;
}
fn warp(pos:vec3f)->vec3f {
  if(g.scene.z<2.){return pos;}
  let twist=g.scene.z==3.;
  let k=g.physics.w*(1.-smoothstep(4.,11.,length(pos.xz)));
  if(g.scene.z==5.){return pos+vec3f(0.,(pos.x*pos.x-pos.z*pos.z)*0.045*k,0.);}
  if(g.scene.z==4.){
    let b=sin(pos.z*0.54+g.eye.w*0.4)*0.52*k;
    return vec3f(pos.x*cos(b)-pos.y*sin(b),pos.y*cos(b)+pos.x*sin(b),pos.z+sin(pos.x*0.8)*k);
  }
  let a=select(sin(pos.z*0.47+g.eye.w*0.26)*0.42*k,k*pos.y*0.12,twist);
  let sc=vec2f(sin(a),cos(a));
  if(twist){return vec3f(pos.x*sc.y-pos.z*sc.x,pos.y,pos.z*sc.y+pos.x*sc.x);}
  return vec3f(pos.x*sc.y-pos.y*sc.x,pos.y*sc.y+pos.x*sc.x,pos.z);
}
fn clip(p:vec3f)->vec4f {
  return g.vp*vec4f(p.x,p.y*(1.-2.*g.detail.z),p.z,1.);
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
