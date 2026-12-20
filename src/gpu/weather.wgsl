// Piecewise-linear midpoint detail keeps both forks attached, even on
// the same frame as a return stroke. No frame-dependent path jitter.
fn arcNoise(t:f32,id:f32)->f32{
  var x=t*5.;
  var energy=.93;
  var result=0.;
  for(var i=0;i<6;i++){
    let k=id+floor(x)+f32(i)*95.13;
    result+=energy*(mix(hash(k),hash(k+1.),fract(x))-.5);
    x*=2.;energy*=.66;
  }
  return result;
}
fn trunk(t:f32,k:f32)->vec3f{
 var point=vec3f(g.arcs.x+t*(hash(k+11.)-.5)*3.8,t*15.,1.3-t*7.);
 if(g.bolt.x==1.){
   let u=t*g.arcs.y;
   let arc=1.-abs(fract(u)*2.-1.);
   point=vec3f((t-.5)*10.+g.arcs.x,1.2+2.16*arc+.58*sin(u*2.3),2.32+sin(t*6.));
 }else if(g.bolt.x==4.){point=vec3f(22.*t-11.+g.arcs.x,7.2+sin(5.*t+k),-5.);}
 let rough=vec2f(arcNoise(t,k),arcNoise(t,k+28.));
 return point+vec3f(rough.x,rough.y*select(1.4,.44,g.bolt.x==0.),0.)*1.82;
}
fn fork(t:f32,j:f32,k:f32)->vec3f{
 let start=round((.17+.74*hash(k+7.7*j))*192.)/192.;
 let p=trunk(start,k);
 let side=select(-1.,1.,hash(j*4.2)>.5);
 let spread=vec3f(side*(.85+hash(j+k)*2.7),-2.6+hash(k+j*2.)*2.9,hash(j)-.5);
 let foot=vec3f(p.x+spread.x*g.bolt.w,.03,1.2+hash(k+j)*1.6);
 let dest=select(p+spread*g.bolt.w,foot,g.bolt.x==3.&&j<=3.);
 let off=vec3f(arcNoise(t,k+j),arcNoise(t,k+j+11.),0.);
 return mix(p,dest,t)+off*sin(t*PI)*.78;
}
fn arcPosition(t:f32,j:f32)->vec3f{
 let k=17.*g.arcs.w+1.3;
 if(j==0.){return trunk(t,k);}
 if(j<=g.bolt.y){return fork(t,j,k);}
 let parent=1.+floor((j-g.bolt.y-1.)*.5);
 let start=round(192.*(.18+.57*hash(k+j)))/192.;
 let p=fork(start,parent,k);
 return p+vec3f((hash(j*43.)-.5)*2.4*t+.31*arcNoise(t,k+j*16.)*t,-t*.96+.32*arcNoise(t,k+15.*j)*t,0.)*g.bolt.w;
}
@vertex fn boltVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->Particle{
 let u=corner(id);
 let f=(f32(id/6u)+u.y)/192.;
 let j=f32(instance);
 let p=warp(arcPosition(f,j));
 let side=normalize(cross(arcPosition(f+.004,j)-arcPosition(f-.004,j),g.eye.xyz-p));
 let width=select(1.,select(.62,.29,j>g.bolt.y)*(1.-.92*f),instance>0u);
 let minimum=length(g.eye.xyz-p)/g.screen.y;
 let w=max(minimum, .133*width*g.bolt.z);
 let v=p+side*(u.x*2.-1.)*w;
 return Particle(clip(v),v,u*2.-1.,vec3f(j,width,f),0.);
}
@fragment fn boltFS(p:Particle)->ZonePixel{
 let d=abs(p.uv.x);
 let aa=clamp(fwidth(p.uv.x)*g.sampling.x,.012,1.);
 let core=1.-smoothstep(.042,.063+aa*.55,d);
 let corona=exp(-d*4.8);
 let energy=g.flash.x*sqrt(p.attrs.y);
 return gradeSample(vec4f((vec3f(.88,.94,1.)*13.*core+boltTint()*2.04*corona)*energy,1.),
   Z_SKY,p.world.y,0.,0.,p.pos.xy);
}
@vertex fn bubbleVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->Particle{
 let data=g.vents[instance];
 let uv=(vec2f(f32(id/6u%24u),f32(id/144u))+corner(id))/vec2f(24.,10.);
 let u=uv.x*PI*2.;
 let v=uv.y*PI*.56;
 let n=vec3f(sin(u)*cos(v),sin(v),cos(u)*cos(v));
 let r=data.z*sqrt(data.w)*(.92+.084*sin(4.*u+data.w*8.));
 let p=warp(vec3f(data.x,-.021,data.y)+n*r);
 return Particle(clip(p),p,uv,n,0.);
}
@fragment fn bubbleFS(v:Particle)->ZonePixel{
 let n=normalize(v.attrs);
 let view=normalize(g.eye.xyz-v.world);
 let glossy=schlick(.038,sat(dot(n,view)));
 let bg=sky(reflect(-view,n));
 let tint=g.tint.rgb*(.44+.35*sat(dot(g.sun.xyz,n)));
 var c=mix(tint,bg,glossy+.13)+lightColor()*ggx(n,view,.14,.04);
 if(g.scene.w==8.){c=mix(tint*(.56+g.air.x),c,.36);}
 return gradeSample(vec4f(c,select(.61,.98,g.scene.w==8.)),
   Z_SPRAY,v.world.y,1.,0.,v.pos.xy);
}
@vertex fn vaporVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
 let d=g.vents[i/10u];
 let seed=f32(i)*5.3;
 let t=fract(g.eye.w*(.14+.13*g.thermal.y)+hash(seed));
 let p=vec3f(d.x+t*g.physics.y+sin(t*4.+seed)*.25,.07+t*(1.3+hash(seed+1.)*1.6),d.y+cos(5.*t+seed)*.3);
 var steam=billboard(id,warp(p),vec2f(.16+t*.62),1.,g.air.y*g.thermal.x*.18*sat(d.z*11.)*sin(t*PI),seed);
 let tangent=vec3f(g.physics.y+cos(t*4.+seed),1.3+hash(seed+1.)*1.6,-1.5*sin(t*5.+seed));
 steam.speed=length(tangent)*(.14+.13*g.thermal.y);
 return steam;
}
