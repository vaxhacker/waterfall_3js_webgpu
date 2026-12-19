// Each ribbon is parameterized by flight time. Its leading edge is horizontal
// above the shelf and accelerates along the local gravity vector after release.
struct Ribbon {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) coords:vec3f,
  @location(2) layer:f32,
}
fn stream(i:u32)->vec4f {
  switch i {
    case 1u: {return vec4f(-3.86,0.78,6.39,-3.25);}
    case 2u: {return vec4f(1.63,0.69,6.32,-3.28);}
    case 3u: {return vec4f(-2.42,0.52,6.43,-3.17);}
    case 4u: {return vec4f(-3.92,1.12,2.88,-1.54);}
    default: {return vec4f(-0.72,3.63,6.48,-3.26);}
  }
}
fn corner(id:u32)->vec2f {
  return array<vec2f,6>(vec2f(0.,0.),vec2f(0.,1.),vec2f(1.,1.),vec2f(0.,0.),vec2f(1.,1.),vec2f(1.,0.))[id%6u];
}
@vertex fn fallsVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->Ribbon{
  let m=u32(g.detail.y);
  let uv=vec2f(f32(id%(m+1u)),f32(id/(m+1u)))/f32(m);
  if(instance>=15u){
    let sign=select(-1.,1.,instance==16u);
    let u=uv.y;
    let x=-.72+g.inlet.w*sin(5.*u)*smoothstep(.0,.27,u)+sign*(g.inlet.x*.5-.23+3.8*uv.x);
    let z=-3.26-u*g.channel.x;
    let stones=fbm(vec2f(x,z)*1.74);
    let ridge=smoothstep(.0,.48,uv.x);
    let y=6.48+u*.79-.27+ridge*(.33+1.34*stones)+.37*stones;
    let bank=warp(vec3f(x,y,z));
    return Ribbon(clip(bank),bank,vec3f(uv,0.),3.);
  }
  let layer=f32(instance/5u);
  let s=stream(instance%5u);
  let x=uv.x-0.5;
  let t=uv.y*1.5-0.43;
  let fall=max(0.,t);
  let frozen=g.ice.x;
  let speedLane=fbm(vec2f(9.2*(s.x+x*s.y),layer*3.21+5.));
  let clock=t*g.physics.z*(1.+.26*(speedLane-.5))-g.eye.w;
  let flow=sqrt(g.fluid.x*flowPulse(-clock)/10.5);
  let channel=noise(vec2f(x*11.+s.x*5.,13.));
  let overhang=(channel-0.5)*g.cascade.w;
  let resin=g.scene.w==6.||g.scene.w==3.;
  let neck=select(1.,1./sqrt(1.+fall*fall*g.resin.z),resin);
  let width=s.y*g.cascade.y*mix(0.13+0.87*flow,1.,frozen)*(0.94+fall*fall*0.31)*neck;
  let visc=1./(1.+g.fluid.y*0.64);
  let u=vec2f(x*width*8.+instanceOffset(instance),clock*2.4);
  let turbulence=(fbm(u)-0.5)*visc*g.cascade.w*(1.-.88*sqrt(frozen))*g.hydraulic.x;
  let ledge=overhang*(0.32+0.36*t);
  let ribs=fbm(vec2f((s.x+width*x)*3.1,3.9));
  let pulses=fbm(u*vec2f(.54,1.76)+ribs*1.9)-.5;

  let jet=(noise(vec2f(u.x*0.36,13.8+layer*1.3))-0.5);
  var p=vec3f(s.x+width*x,s.z-fall*fall*s.z,s.w+ledge+t*(1.48+flow*0.75)*g.cascade.z*mix(1.,.52,sqrt(frozen)));
  p.x+=turbulence*(0.17+fall*0.99)+jet*0.21+fall*fall*0.19+g.physics.y*fall*fall*0.38;
  p.y+=turbulence*0.18+layer*0.045;
  p.z+=jet*(0.58+fall*0.86)+turbulence*(0.26+fall*0.48)+layer*0.17+min(0.,t)*7.;
  let disintegrate=g.cascade.w*visc*(1.-frozen);
  p.x+=disintegrate*(t*t*pulses*.79+(ribs-.5)*.26);
  p.z+=disintegrate*(.54*fall*pulses+(ribs-.5)*.76);
  p.y+=ledge*(1.-fall)*0.39;
  if(t<0.&&instance%5u==0u&&g.channel.x>0.){
    let v=-t/.43;
    let join=smoothstep(0.,.24,v);
    let z=s.w-v*g.channel.x;
    let wave=fbm(vec2f(x*9.,(z-g.inlet.z*g.eye.w)*2.1));
    let bend=g.inlet.w*sin(v*5.)*smoothstep(.0,.27,v);
    p=mix(p,vec3f(s.x+x*g.inlet.x+bend,s.z+.12+v*.79+g.channel.y*(wave-.5)*.52,z),join);
  }
  if(g.scene.w==0.&&fall>0.){
    let tumble=(speedLane-.5)*g.cascade.w*(1.-frozen);
    p.z+=tumble*fall*1.8;
    p.x+=fall*fall*(.74*tumble+.28*sin(x*35.+s.x)*tumble);
    p.y+=.065*tumble*(1.-fall);
  }
  p=warp(p);
  return Ribbon(clip(p),p,vec3f(x,clock,fall),layer);
}
fn instanceOffset(i:u32)->f32 {return f32(i)*14.37;}
@fragment fn fallsFS(r:Ribbon)->@location(0) vec4f {
  if(r.layer>2.5){
    let uv=r.world.xz*.31+fbm(r.world.xz*1.16)*.21;
    let tex=textureSampleLevel(rockMaps,linear,uv,0,1.).rgb;
    let moss=fbm(r.world.xz*.83);
    let stone=mix(pow(tex,vec3f(2.1)),vec3f(.038,.07,.014),smoothstep(.35,.78,moss))*(.38+.17*lightColor()*shadow(r.world));
    return vec4f(atmospheric(r.world,stone),1.);
  }
  if(g.channel.x>0.&&r.world.z< -4.4&&r.world.y>6.){
    if(r.layer>.5){discard;}
    let q=vec2f(r.world.x,r.world.z-g.inlet.z*g.eye.w);
    let chop=fbm(q*vec2f(3.,5.));
    let steep=vec2f(chop,fbm(q*6.+chop))-.5;
    let n=normalize(vec3f(steep.x*(.21+g.channel.y),1.,steep.y*(.23+g.channel.y)));
    let v=normalize(g.eye.xyz-r.world);
    let fres=schlick(.03,sat(dot(v,n)));
    let sand=textureSampleLevel(rockMaps,linear,r.world.xz*.37+steep*.078,0,2.).rgb;
    let body=mix(g.tint.rgb*.45,sand*sand,exp(-g.tint.w*g.inlet.y*2.));
    let water=mix(body,sky(reflect(-v,n)),fres+.086)+ggx(n,v,.18,.024)*lightColor();
    let foam=smoothstep(.76,1.04,chop+abs(r.coords.x)*.37+g.channel.y*.12)*min(1.,g.inlet.z);
    return vec4f(atmospheric(r.world,mix(water,skyTint(),foam)),1.);
  }
  if(g.ice.x>.999){discard;}
  if ((g.fluid.x*flowPulse(-r.coords.y)<=0.01 && g.ice.x<0.01) || r.world.y<0.) {discard;}
  let t=r.coords.z;
  let p=r.world;
  let visc=1./(1.+g.fluid.y*0.64);
  let uv=vec2f(p.x*5.+r.layer*36.,r.coords.y*1.74);
  let swirl=fbm(uv+vec2f(t,t*4.));
  let warpUV=uv+vec2f((swirl-0.5)*(1.35+t)*visc,0.);
  let strands=fbm(warpUV*vec2f(6.2,1.63));
  let fine=fbm(warpUV*vec2f(19.,4.1));
  let clump=fbm(warpUV*vec2f(1.3,0.52));
  let foam=sat((swirl*0.22+strands*0.52+fine*0.26-0.335)*2.8+t*0.22);
  let edge=(1.-smoothstep(0.39,0.5,abs(r.coords.x)));
  let streak=smoothstep(0.25,0.61,fbm(vec2f(p.x*3.1+t*0.23,8.5)));
  let liquidAlpha=sat((clump*0.48+strands*0.52-0.29-r.layer*0.097)*4.9)*edge*(0.33+streak*0.67);
  let ice=g.ice.x;
  let open=1.-smoothstep(.01,.12,ice)+smoothstep(.01,.12,ice)*smoothstep(ice-.09,ice+.08,noise(vec2f(r.coords.x*47.,5.+r.layer)));
  var alpha=liquidAlpha*min(1.,flowPulse(-r.coords.y)*3.)*open;
  if(g.scene.w==3. || g.scene.w==6.){
    let w=r.coords.x*mix(18.,6.,sat(r.layer*.44))+r.layer*.23;
    let cord=sin(w*PI+1.42*swirl+g.resin.z*t*.67);
    let strand=smoothstep(.33,.51,abs(cord)+.31*(clump-.5));
    alpha=edge*open*strand*flowPulse(-r.coords.y)*(.79+.21*strands);
  }
  if(g.scene.w==0.){
    let striation=fbm(vec2f(r.coords.x*27.+.37*swirl,r.layer+4.*t));
    let pores=smoothstep(.28,.52,striation+.21*(strands-.47)+.085*(1.-t));
    alpha*=.12+.88*pores;
  }
  let separation=g.cascade.w*visc*(1.-ice)*smoothstep(.0,.61,t);
  if(alpha<.085+separation*(.04+.23*(1.-streak)+.13*abs(r.coords.x))){discard;}
  let n=normalize(vec3f((fine-0.5)*2.,1.-smoothstep(0.,0.24,t),0.18+smoothstep(0.,0.15,t)));
  let v=normalize(g.eye.xyz-p);
  let s=shadow(p);
  let light=0.88+0.48*s+0.26*dot(n,g.sun.xyz);
  let milk=skyTint()*vec3f(0.92,1.,1.04)+lightColor()*s*0.09;
  let air=sat(0.04+foam*visc*g.fx.y*1.73+0.19*clump);
  var color=mix(g.tint.rgb*0.42+vec3f(0.055),milk,air)*(0.21+strands*0.78+fine*0.48);
  color*=light;
  color+=sky(reflect(-v,n))*schlick(0.035,dot(n,v))*0.44;
  color+=pow(sat(fine*1.18),6.)*lightColor()*0.17;
  if(g.scene.w==4.||g.scene.w==5.){color+=g.tint.rgb*(1.+fine*2.);}
  if(g.scene.w==6.){color=vec3f(0.96,0.95,0.85)*(0.48+0.64*strands+pow(fine,4.));}
  if(g.style.x>=2.){
    let wisps=fbm(uv*vec2f(2.4,3.2)+vec2f(t*t*3.5,swirl*4.));
    color*=0.67+0.66*wisps;
    color+=smoothstep(0.39,0.79,wisps)*t*t*skyTint()*0.4;
  }
  if(g.style.x>=3. && g.scene.w==0.){
    let turbulence=fbm(uv*vec2f(1.12,4.)+vec2f(swirl,clump)*3.);
    let bubble=fbm(uv*vec2f(3.41,14.6)+vec2f(turbulence,swirl)*4.36);
    let deep=smoothstep(.21,.6,.76*streak+.23*turbulence);
    color*=mix(vec3f(.34,.51,.58),vec3f(1.),deep)*(.53+.85*turbulence);
    let froth=skyTint()*vec3f(.94,1.,1.05)*(.28+.59*bubble+.54*turbulence+smoothstep(.61,1.,t)*.54);
    color=mix(color,froth,sat((.05+.74*t*t+.23*bubble)*g.fx.y));
  }
  if(g.scene.w==5.){color=magma(uv*vec2f(.71,2.4));}
  if(g.scene.w==7.){color=mix(color,vec3f(.67,.005,.021)*(.64+.83*fine),.86);}
  if(g.scene.w==8.){color=g.tint.rgb*(.42+.36*fine+.24*strands);}
  if(g.scene.w==10.){
    color=vec3f(.31,.001,.003)*(.28+.91*strands+.41*clump)+lightColor()*(.031*pow(fine,9.)+ggx(n,v,.17,.022)*.18);
  }
  if(g.scene.w==9.){color=mix(color,g.tint.rgb*(.38+.57*fine),.53);}
  if(g.scene.w==3.||g.scene.w==6.){
    let resinNormal=normalize(vec3f((strands-.5)*1.4+.31*sin(p.x*35.),(fine-.5)*.28,.88));
    let mu=abs(dot(v,resinNormal));
    let spec=ggx(resinNormal,v,.132,.038)*lightColor()*s;
    let env=sky(reflect(-v,resinNormal));
    let lacquer=schlick(.048,mu);
    let oil=vec3f(.088,.039,.003)*(.18+.77*strands)+g.resin.y*slickFilm(g.resin.x*(.61+clump+.17*strands),mu)*(.054+.18*lacquer);
    let paste=g.tint.rgb*(.38+.32*strands+.21*swirl+.18*s+g.resin.w*.3*pow(fine,5.));
    color=mix(select(oil,paste,g.scene.w==6.),env,.074+lacquer*.84)+spec;
  }
  color+=rig(p,n,v,color,.17)+strike(p,n,v,color);
  color+=fireLight(p,n,v,color,0.15);
  return vec4f(atmospheric(p,color),alpha*select(0.96,0.73,r.layer>0.));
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
  let k=f32(i)*13.18;
  let r=vec4f(hash(k),hash(k+8.),hash(k+4.),hash(k+12.));
  let clock=g.eye.w;
  let flow=sqrt(g.fluid.x/10.5);
  let visc=1./(1.+g.fluid.y*0.34);
  let mist=i%10u==0u;
  let curtain=i%3u==0u;
  let s=stream(select(0u,i%5u,r.w<0.37));
  let x=s.x+(r.x-0.5)*s.y*flow*g.cascade.y;
  let strength=visc*flow*g.cascade.w;
  let t=fract(hash(k+23.)+clock*(0.5+r.z)*select(1.32,0.66,mist)/g.physics.z);
  let velocity=vec2f((r.z-0.5)*3.,r.y*2.)*strength;
  var p=vec3f(x+velocity.x*t,4.*t*(1.-t)*r.w*r.w*strength*1.75,s.w+2.15*g.cascade.z+velocity.y*t);
  var size=vec2f(mix(g.drops.x,g.drops.y,pow(r.z,g.drops.z)))*(1.+g.fluid.z*0.001);
  var a=0.92*(1.-t*t)*g.fx.z;
  if(curtain){
    p=vec3f(x+(r.z-0.5)*0.74*t,s.z*(1.-t*t),s.w+t*(2.14+r.y*1.14)*g.cascade.z);
    size.y*=1.+t*2.;
  }
  if(mist){
    size=vec2f(.22+t*.74);
    p.y=.045+1.46*t*r.z;
    p.x+=sin(k+t*3.)*.87*t*g.pattern.z;
    p.z+=r.y*0.94;
    a=.12*sin(t*PI)*g.optics.w/(1.+1.23*g.post.w*g.post.w);
  }
  p.x+=t*t*g.physics.y*0.48;
  if(!mist){
    size*=g.droplet.x*vec2f(1.,1.+g.droplet.y*g.droplet.z*(r.y*r.y*1.65-0.34));
  }
  let opacity=a*min(1.,flow)*(1.-g.ice.x)*flowPulse(clock-t*g.physics.z);
  return billboard(id,warp(p),size,select(0.,9.,mist),opacity,(r.x-0.5)*g.droplet.z*1.35);
}
@fragment fn objectsFS(v:Particle)->@location(0) vec4f {
  if(v.attrs.x<0.5 && g.detail.z==0.){discard;}
  return particleColor(v);
}
@fragment fn particleFS(v:Particle)->@location(0) vec4f {return particleColor(v);}
fn particleColor(v:Particle)->vec4f {
  let wobble=1.+g.droplet.z*(0.095*v.uv.y+0.078*sin(3.*atan2(v.uv.y,v.uv.x)+v.attrs.z+g.eye.w*6.));
  let r2=dot(v.uv,v.uv)*select(1.,max(1.,wobble),v.attrs.x<0.5);
  if(r2>1. || (g.detail.z>0. && v.world.y<0.)){discard;}
  let kind=v.attrs.x;
  if(kind>8.5){
    let d=fbm(v.uv*3.+v.world.xz);
    return vec4f(skyTint()*1.36,v.attrs.y*(1.-r2)*d);
  }
  let n=vec3f(v.uv.x,-v.uv.y,sqrt(1.-r2));
  let h=sat(dot(n,normalize(vec3f(-0.42,0.56,0.73))));
  let gloss=pow(h,46.);
  var c=g.tint.rgb*0.78+skyTint()*(0.19+0.76*r2+0.65*sat(n.y))+gloss*4.;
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
  if((g.scene.w==4.||g.scene.w==5.) && kind==0.){c+=g.tint.rgb*1.9;}
  return vec4f(c,v.attrs.y*select(1.,0.61+0.38*r2,kind==0.));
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
  var c=mix(transmitted,g.tint.rgb,clamp(g.tint.w*0.24,0.,0.89));
  c*=0.32+0.64*mu;
  c=mix(c,reflected,select(fresnel,0.96,g.scene.w==2.));
  let rim=pow(sat(1.-mu),2.);
  let spec=pow(sat(dot(n,normalize(view+up*0.68-right*0.57))),116.);
  let caustic=pow(sat(dot(n,normalize(view-up*1.22+right*0.65))),15.);
  c+=skyTint()*(rim*0.75+spec*4.+caustic*0.67);
  if((g.scene.w==4.||g.scene.w==5.)){c+=g.tint.rgb*1.2;}
  if(g.scene.w==6.||g.scene.w==8.){c=mix(c,g.tint.rgb*.67,0.92)+spec;}
  return vec4f(c,1.);
}

struct Solid {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) n:vec3f,
  @location(2) local:vec3f,
  @location(3) @interpolate(flat) kind:f32,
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
  let scale=select(vec3f(1.),vec3f(1.08,.37,.88)*(.92+.14*fbm(n.xy*3.+n.z)),stone);
  let q=rot*(n*scale);
  let p=warp(b.p.xyz+q*b.p.w);
  return Solid(clip(p),p,normalize(rot*(n/scale)),n,b.info.x);
}
@fragment fn solidFS(v:Solid)->@location(0) vec4f {
  if(g.detail.z>0.&&v.p.y<0.){discard;}
  let view=normalize(g.eye.xyz-v.p);
  let q=v.local;
  let uv=vec2f(atan2(q.z,q.x)/PI,asin(clamp(q.y,-1.,1.))/PI);
  let grainMask=fbm(q.xy*83.+q.z*13.);
  let n=normalize(v.n+select(.017,.129,v.kind<2.5)*(textureSampleLevel(grain,linear,uv*1.4,0.).rgb-.5));
  var base=vec3f(.43,.21,.072)*(.24+ grainMask*grainMask*2.61);
  var rough=.49;
  if(v.kind==1.){
    let rock=textureSampleLevel(rockMaps,linear,q.xz*.18+q.y*.12,0,1.).rgb;
    let band=1.-smoothstep(.012,.042,abs(q.z+q.y*.28+.064*grainMask+.14));
    base=pow(rock,vec3f(2.2))*.56+vec3f(.15,.119,.086)*band;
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
  let wet=1.-smoothstep(.03,.32,v.p.y);
  rough=mix(rough,.16,wet);
  let l=shadow(v.p+n*.01);
  let spec=ggx(n,view,rough,.042);
  let r=reflect(-view,n);
  let env=mix(sky(r),g.tint.rgb*.47,smoothstep(.02,.42,-r.y));
  var color=base*(skyTint()*(.26+.18*n.y)+lightColor()*sat(dot(n,g.sun.xyz))*l*.29);
  color+=lightColor()*l*spec*.53+env*select(schlick(.04,dot(n,view)),.88,v.kind==4.);
  color+=fireLight(v.p,n,view,base,rough);
  return vec4f(atmospheric(v.p,color),1.);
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
  let lit=mix(g.tint.rgb*.41,skyTint()*1.65,sat(froth*.77+rim*.89));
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
 let ridges=1.+.045*sin(t*56.+seed)+.11*sin(angle*5.+t*2.+b);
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
 let noiseField=fbm(vec2f(v.uv.x*18.+v.info.x*3.,v.p.y*1.66));
 let cracks=exp(-76.*abs(fbm(v.p.xy*vec2f(7.,26.)+noiseField)-.5));
 let n=normalize(axis*select(-1.,1.,dot(view,axis)>0.)+vec3f((noiseField-.5)*.56,cracks*.29,0.));
 let mu=sat(dot(n,view));
 let sun=shadow(v.p);
 let fres=schlick(.018,mu);
 let thickness=2.*v.info.y*(1.-sat(v.uv.y))/max(.3,mu);
 let blue=exp(-vec3f(7.4,2.71,1.18)*thickness);
 let air=sat(g.frost.y*(cracks*.49+noiseField*.57)+g.ice.z*.22);
 let ice=mix(blue*vec3f(.19,.46,.61),vec3f(.76,.92,1.),air);
 let diffuse=ice*(skyTint()*.56+sun*lightColor()*(.052+.18*sat(dot(n,g.sun.xyz))));
 let glint=ggx(n,view,.085+air*.12,.024)*sun*lightColor();
 let color=mix(diffuse,sky(reflect(-view,n)),.06+fres*.82)+glint+rig(v.p,n,view,ice,.16)+fireLight(v.p,n,view,ice,.16);
 return vec4f(atmospheric(v.p,color),1.-.61*g.ice.w*(1.-fres)*(1.-air));
}
