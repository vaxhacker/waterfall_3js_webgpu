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
  let uv=(vec2f(f32((id/6u)%m),f32(id/(6u*m)))+corner(id))/f32(m);
  let layer=f32(instance/5u);
  let s=stream(instance%5u);
  let x=uv.x-0.5;
  let t=uv.y*1.5-0.43;
  let fall=max(0.,t);
  let flow=sqrt(g.fluid.x/10.5);
  let clock=t*g.physics.z-g.eye.w;
  let width=s.y*(0.16+0.84*flow)*(0.94+fall*fall*0.31);
  let visc=1./(1.+g.fluid.y*0.64);
  let u=vec2f(x*width*8.+instanceOffset(instance),clock*2.4);
  let turbulence=(fbm(u)-0.5)*visc;
  let jet=(noise(vec2f(u.x*0.36,13.8+layer*1.3))-0.5);
  var p=vec3f(s.x+width*x,s.z-fall*fall*s.z,s.w+t*(1.48+flow*0.75));
  p.x+=turbulence*(0.17+fall*0.99)+jet*0.21+fall*fall*0.19+g.physics.y*fall*fall*0.38;
  p.y+=turbulence*0.18+layer*0.045;
  p.z+=jet*(0.58+fall*0.86)+turbulence*(0.26+fall*0.48)+layer*0.17+min(0.,t)*7.;
  p=warp(p);
  return Ribbon(clip(p),p,vec3f(x,clock,fall),layer);
}
fn instanceOffset(i:u32)->f32 {return f32(i)*14.37;}
@fragment fn fallsFS(r:Ribbon)->@location(0) vec4f {
  if (g.fluid.x<=0.01 || r.world.y<0.) {discard;}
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
  let alpha=sat((clump*0.48+strands*0.52-0.29-r.layer*0.097)*4.9)*edge*(0.33+streak*0.67);
  if(alpha<0.09){discard;}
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
  if(g.scene.w>=4.){color+=g.tint.rgb*(1.+fine*2.);}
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
  let xy=pos.xy+uv*r*vec2f(length(vec3f(g.vp[0].x,g.vp[1].x,g.vp[2].x)),length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y)));
  return Particle(vec4f(xy,pos.zw),p,uv,vec3f(kind,alpha,rotation));
}
@vertex fn bodiesVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle {
  let b=bodies[i];
  let width=select(1.,1.18,b.info.x==1.);
  let height=select(1.+min(0.36,length(b.v.xyz)*0.025),0.48+abs(sin(b.info.y))*0.22,b.info.x==1.);
  return billboard(id,warp(b.p.xyz),b.p.w*vec2f(width,height),b.info.x,1.,b.info.y);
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
  let x=s.x+(r.x-0.5)*s.y*flow;
  let strength=visc*flow;
  let t=fract(hash(k+23.)+clock*(0.5+r.z)*select(1.32,0.66,mist)/g.physics.z);
  let velocity=vec2f((r.z-0.5)*3.,r.y*2.)*strength;
  var p=vec3f(x+velocity.x*t,4.*t*(1.-t)*r.w*r.w*strength*1.75,s.w+2.15+velocity.y*t);
  var size=vec2f(0.005+0.017*r.z*r.z)*(1.+g.fluid.z*0.001);
  var a=0.92*(1.-t*t)*g.fx.z;
  if(curtain){
    p=vec3f(x+(r.z-0.5)*0.74*t,s.z*(1.-t*t),s.w+t*(2.14+r.y*1.14));
    size.y*=1.+t*2.;
  }
  if(mist){
    size=vec2f(0.19+t*0.82);
    p.y=0.08+1.75*t*r.z;
    p.z+=r.y*0.94;
    a=0.075*sin(t*PI)*g.optics.w/(1.+0.97*g.post.w*g.post.w);
  }
  p.x+=t*t*g.physics.y*0.48;
  return billboard(id,warp(p),size,select(0.,3.,mist),a*min(1.,flow),0.);
}
@fragment fn objectsFS(v:Particle)->@location(0) vec4f {
  if(v.attrs.x<0.5 && g.detail.z==0.){discard;}
  return particleColor(v);
}
@fragment fn particleFS(v:Particle)->@location(0) vec4f {return particleColor(v);}
fn particleColor(v:Particle)->vec4f {
  let r2=dot(v.uv,v.uv);
  if(r2>1. || (g.detail.z>0. && v.world.y<0.)){discard;}
  let kind=v.attrs.x;
  if(kind>2.5){
    let d=fbm(v.uv*3.+v.world.xz);
    return vec4f(skyTint()*1.36,v.attrs.y*(1.-r2)*d);
  }
  let n=vec3f(v.uv.x,-v.uv.y,sqrt(1.-r2));
  let h=sat(dot(n,normalize(vec3f(-0.42,0.56,0.73))));
  let gloss=pow(h,46.);
  var c=g.tint.rgb*0.78+skyTint()*(0.19+0.76*r2+0.65*sat(n.y))+gloss*4.;
  if(abs(kind-1.)<0.5){c=vec3f(0.078,0.066,0.055)*(0.5+h)+gloss;}
  if(abs(kind-2.)<0.5){c=vec3f(0.94,0.35,0.06)*(0.5+h)+gloss*0.4;}
  if(kind>0.){c*=0.75+0.46*noise(v.uv*22.+v.attrs.z);}
  if(g.scene.w>=4. && kind==0.){c+=g.tint.rgb*1.9;}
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
  let r2=dot(v.uv,v.uv);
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
  if(g.scene.w>=4.){c+=g.tint.rgb*1.2;}
  return vec4f(c,1.);
}
