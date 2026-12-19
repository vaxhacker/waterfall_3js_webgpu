// Solid branches are tapered cylinders with glowing char at the hot end.
struct LogVertex {
  @builtin(position) position:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) uv:vec2f,
  @location(3) heat:f32,
}
@vertex fn logVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->LogVertex{
  let uv=corner(id);
  let a=2.*PI*(f32(id/6u)+uv.x)/16.;
  let rotation=f32(i)*2.4;
  let side=vec3f(cos(rotation),0.,sin(rotation));
  let held=i==0u;
  let dir=select(-side+vec3f(0.,0.27,0.),vec3f(1.1,select(0.51,0.06,g.flags.x>0.),0.55),held);
  let start=select(g.pit.xyz+side*0.53-vec3f(0.,0.14,0.),g.stick.xyz,held);
  let right=normalize(cross(dir,vec3f(0.,1.,0.)));
  let up=normalize(cross(right,dir));
  let norm=cos(a)*right+sin(a)*up;
  let r=select(0.098,0.06,held)*(0.87+0.24*uv.y)*(0.9+0.14*cos(a*5.));
  let p=warp(start+dir*uv.y+norm*r);
  let heat=select(g.smoke.w*(1.-abs(uv.y-0.5)*1.36),g.stick.w*(1.-uv.y),held);
  return LogVertex(clip(p),p,norm,vec2f(a,uv.y),heat);
}
@fragment fn logFS(v:LogVertex)->@location(0) vec4f{
  let grain=fbm(v.uv*vec2f(12.,4.));
  let charred=vec3f(0.22,0.085,0.029)*grain;
  let glow=glowColor()*pow(sat(v.heat*1.33),4.)*(0.54+smoothstep(0.55,0.7,grain)*5.);
  let view=normalize(g.eye.xyz-v.p);
  return vec4f(charred*(0.37+sat(v.normal.y))+fireLight(v.p,v.normal,view,charred,0.65)+glow,1.);
}

// A local volume is evaluated in front-to-back slices through the flame.
// The same volume is sampled by the reflected camera.
@vertex fn flameVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
  let main=i==0u;
  let h=select(g.stick.w*0.48,g.fire.y,main);
  let base=select(g.stick.xyz,g.pit.xyz,main);
  return billboard(id,warp(base+vec3f(0.,h*0.44,0.)),vec2f(0.63,0.67)*h,10.,h,f32(i));
}
@fragment fn flameFS(v:Particle)->@location(0) vec4f{
  let uv=vec2f(v.uv.x,v.uv.y*(1.-2.*g.detail.z));
  let y=0.44+uv.y*0.67;
  if(y < -0.1 || y>1.1){discard;}
  let clock=g.eye.w*(1.35+g.fire.w);
  let drift=sin(clock*2.34+y*6.)*0.044+sin(clock*4.21-y*4.)*0.048;
  let x=uv.x*0.63-(drift+g.physics.y*0.048)*y;
  let width=select(0.48/g.fire.y,0.19,v.attrs.z>0.5);
  let inv=1./max(width,0.02);
  var scatter=vec3f(0.);
  var trans=1.;
  for(var j=0;j<12;j++){
    let z=(f32(j)-5.5)*0.155;
    let coord=vec2f(x*inv*2.+z*0.77,y*5.-clock*1.5);
    let turbulence=fbm(coord+vec2f(fbm(coord*1.63+z),z*3.2));
    let curl=sin(5.*z+clock+y*8.)*0.14;
    let radius=length(vec2f(x*inv+curl,z));
    let shape=1.-y-radius*0.88+(turbulence-0.53)*1.54;
    let opacity=smoothstep(0.02,0.37,shape)*smoothstep(-0.10,0.06,y)*0.49;
    let emission=mix(glowColor()*vec3f(1.,0.4,0.07),vec3f(1.,0.89,0.52),smoothstep(0.2,0.9,shape));
    scatter+=trans*opacity*emission*(1.36+shape*7.)*flicker();
    trans*=1.-opacity;
  }
  if(trans>0.992){discard;}
  return vec4f(scatter/max(0.01,1.-trans),1.-trans);
}
@vertex fn plumeVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
  let k=f32(i)*3.76;
  let sparks=i<200u;
  let steam=i>=264u;
  let r=vec3f(hash(k),hash(k+7.),hash(k+12.));
  let t=fract(hash(k+4.)+g.eye.w*(0.41+r.x*0.34)*select(1.,1.7,sparks));
  let h=t*select(2.45,3.5,sparks)*r.z+0.06;
  var p=select(g.pit.xyz,g.steam.xyz,steam);
  p+=vec3f((r.x-0.5)*(0.53+t)+h*g.physics.y*0.21+sin(5.*t+r.x*8.)*t*0.25,h,(r.y-0.5)*0.64);
  let size=select(vec2f(0.14+t*0.48),vec2f(0.006,0.022)*(0.54+r.y),sparks);
  var alpha=select(g.smoke.y*0.14,g.smoke.x*1.45,sparks)*g.smoke.w;
  if(steam){alpha=g.smoke.z*g.steam.w*0.62;}
  return billboard(id,warp(p),size,select(select(0.,1.,steam),2.,sparks),alpha*sin(PI*t),r.x);
}
@fragment fn plumeFS(v:Particle)->@location(0) vec4f{
  let r=dot(v.uv,v.uv);
  if(r>=1.){discard;}
  let swirl=fbm(v.uv*4.+v.world.xy*2.);
  let c=select(vec3f(0.37,0.29,0.24),vec3f(0.84,0.93,1.05),v.attrs.x>0.5);
  return vec4f(select(c,glowColor()*6.,v.attrs.x>1.5),sat(v.attrs.y*(1.-r)*swirl));
}

@vertex fn weatherVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
  let k=f32(i)*2.93;
  let leaf=i<860u;
  let mode=g.storm.x;
  let hail=mode==4.;
  let snow=mode>=5.;
  let r=vec3f(hash(k+2.),hash(k+9.),hash(k+3.));
  let speed=select(select(8.7,1.28,snow),0.87*g.leaves.y,leaf)*(0.74+r.z*0.59)*g.storm.w*sqrt(g.physics.x/9.81);
  let t=fract(hash(k+7.)+g.eye.w*speed/13.);
  var y=13.*(1.-t);
  if(hail && t>0.83){y=sin((t-0.83)*18.48)*0.51;}
  let breeze=select(g.storm.z+select(0.,6.,mode==3.||mode==6.),g.physics.y+0.65,leaf);
  let swirl=sin(g.eye.w*1.2+6.*t+r.z*10.)*select(0.,select(.68,.68*g.leaves.w,leaf),leaf||snow);
  let x=fract(r.x+(breeze*g.eye.w+swirl)/23.)*23.-11.5;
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
  a*=smoothstep(0.56,1.55,distance(warp(p),g.eye.xyz));
  return billboard(id,warp(p),size,select(mode,7.,leaf),a,spin);
}
@fragment fn weatherFS(v:Particle)->@location(0) vec4f{
  let r=dot(v.uv,v.uv);
  if(r>=1.||v.attrs.y<0.001){discard;}
  let mode=v.attrs.x;
  var alpha=1.-smoothstep(0.48,1.,r);
  var c=skyTint()*1.23;
  if(mode>=4.5){
    alpha=pow(1.-r,0.29+g.weather.y*2.);
    c=vec3f(0.86,0.92,1.)*1.62;
  }
  if(mode>6.5){
    c=mix(vec3f(0.28,0.52,0.048),vec3f(0.94,0.18,0.016),g.grove.z);
    c=mix(c,vec3f(.91,.52,.04),smoothstep(.94-g.canopy.w,1.,hash(floor(v.attrs.z*3.))));
    let d=v.uv.x+g.canopy.y*.19*v.uv.y*v.uv.y;
    let serration=.043*sin(v.uv.y*37.);
    alpha=1.-smoothstep(.0,.07,abs(d)+v.uv.y*v.uv.y*.66-.65-serration);
    c*=.78+.21*abs(d)+.29*exp(-abs(d)*30.)+.14*cos(v.uv.y*25.-abs(d)*14.);
  }
  if(abs(mode-4.)<0.5){c*=0.55+pow(sat(1.-r),5.);}
  return vec4f(c,alpha*v.attrs.y);
}
