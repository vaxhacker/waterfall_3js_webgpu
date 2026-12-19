// Arc paths are continuous piecewise-linear displacements. Forks use the
// same centerline at their origin, including horizontal cloud crawlers.
fn trunk(t:f32,k:f32)->vec3f{
 let x=g.arcs.x;
 var point=vec3f(x+sin(6.*t+k)*.59,t*13.,1.3-t*7.);
 if(g.bolt.x==1.){
   let u=t*g.arcs.y;
   let arc=1.-abs(fract(u)*2.-1.);
   point=vec3f((t-.5)*10.+x,1.8+1.26*arc+.93*sin(u*2.3),2.32+sin(t*6.));
 }else if(g.bolt.x==4.){point=vec3f(22.*t-11.+x,7.2+sin(5.*t+k),-5.);}
 let a=vec2f(t*14.,k);
 let rough=vec2f(fbm(a),fbm(a+11.))-.5;
 return point+vec3f(rough.x,rough.y*.51,0.)*1.46;
}
fn channel(t:f32,j:f32)->vec3f{
 let k=17.*g.arcs.w;
 if(j==0.){return trunk(t,k);}
 let start=.17+.74*hash(k+7.7*j);
 let p=trunk(start,k);
 let side=select(-1.,1.,hash(j*4.2)>.5);
 let spread=vec3f(side*(.9+hash(j+k)*2.7),-1.7+hash(k+j*2.)*2.2,hash(j)-.5);
 let targetPoint=p+spread*g.bolt.w;
 let foot=vec3f(p.x+spread.x*g.bolt.w,.03,1.2+hash(k+j)*1.6);
 let dest=select(targetPoint,foot,g.bolt.x==3.&&j<=3.);
 let off=vec3f(fbm(vec2f(15.*t,k+j))-.5,noise(vec2f(29.*t,k+j))-.5,0.);
 return mix(p,dest,t)+off*sin(t*PI)*.94;
}
@vertex fn boltVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->Particle{
 let u=corner(id);
 let f=(f32(id/6u)+u.y)/96.;
 let branch=f32(instance);
 let p=warp(channel(f,branch));
 let a=warp(channel(f-.006,branch));
 let b=warp(channel(f+.006,branch));
 let side=normalize(cross(normalize(b-a),g.eye.xyz-p));
 let width=select(1.,.47*(1.-.82*f),instance>0u);
 let w=.27*width*g.bolt.z;
 let v=p+side*(u.x*2.-1.)*w;
 return Particle(clip(v),v,u*2.-1.,vec3f(branch,width,f));
}
@fragment fn boltFS(p:Particle)->@location(0) vec4f{
 let d=abs(p.uv.x);
 let corona=exp(-d*4.);
 let core=exp(-d*32.);
 return vec4f((vec3f(62.)*core+boltTint()*5.6*corona)*g.flash.x,sat(2.4*corona));
}
@vertex fn bubbleVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->Particle{
 let data=g.vents[instance];
 let uv=(vec2f(f32(id/6u%24u),f32(id/144u))+corner(id))/vec2f(24.,10.);
 let u=uv.x*PI*2.;
 let v=uv.y*PI*.56;
 let n=vec3f(sin(u)*cos(v),sin(v),cos(u)*cos(v));
 let r=data.z*sqrt(data.w)*(.92+.084*sin(4.*u+data.w*8.));
 let p=warp(vec3f(data.x,-.021,data.y)+n*r);
 return Particle(clip(p),p,uv,n);
}
@fragment fn bubbleFS(v:Particle)->@location(0)vec4f{
 let n=normalize(v.attrs);
 let view=normalize(g.eye.xyz-v.world);
 let glossy=schlick(.038,sat(dot(n,view)));
 let bg=sky(reflect(-view,n));
 let tint=g.tint.rgb*(.44+.35*sat(dot(g.sun.xyz,n)));
 var c=mix(tint,bg,glossy+.13)+lightColor()*ggx(n,view,.14,.04);
 if(g.scene.w==8.){c=mix(tint*(.56+g.air.x),c,.36);}
 return vec4f(c,select(.61,.98,g.scene.w==8.));
}
@vertex fn vaporVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
 let d=g.vents[i/10u];
 let seed=f32(i)*5.3;
 let t=fract(g.eye.w*(.14+.13*g.thermal.y)+hash(seed));
 let p=vec3f(d.x+t*g.physics.y+sin(t*4.+seed)*.25,.07+t*(1.3+hash(seed+1.)*1.6),d.y+cos(5.*t+seed)*.3);
 return billboard(id,warp(p),vec2f(.16+t*.62),1.,g.air.y*g.thermal.x*.18*sat(d.z*11.)*sin(t*PI),seed);
}
