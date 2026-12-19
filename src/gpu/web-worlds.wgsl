// Transforms are evaluated once per vertex in both the primary and mirror views.
struct ArchiveVertex{
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,@location(1) n:vec3f,
 @location(2) @interpolate(flat) kind:vec2f,
 @location(3) tri:vec3f,
}
@vertex fn archiveVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) fields:vec2f,
 @builtin(vertex_index) id:u32,@builtin(instance_index) index:u32)->ArchiveVertex{
 let group=fields.y;
 let channel=floor(group/10.);
 var p=point;
 var n=normal;
 let seconds=g.eye.w;
 let cycle=seconds*2.*PI;
 var heading=g.webMotion.w;
 var origin=vec3f(g.webShrine.x,0.,g.webShrine.y);
 var scale=g.webShrine.z;
 var tag=96.;
 if(channel==0.){
   if(group==1.){
     p=p*g.webShrine.w+vec3f(0.,1.89+.091*sin(cycle*.31),0.);
     heading+=cycle*g.webMotion.y;
   }
 }else if(channel==1.){
   tag=97.;
   origin=vec3f(g.webMill.x,0.,g.webMill.y);
   scale=g.webMill.z;
   if(group==11.){
     let rotation=turnDish(cycle*g.webMotion.z+.28);
     p=vec3f(rotation*p.xy,p.z)+vec3f(0.,2.76,1.066);
     n=vec3f(rotation*n.xy,n.z);
   }
 }else if(channel==2.){
   tag=98.;
   let phi=2.*PI*(f32(index)+.09)/max(1.,g.webOrbit.x);
   let flight=cycle*g.webOrbit.z+phi;
   origin=vec3f(g.webOrbit.y*cos(flight)-.72,g.webOrbit.w+.73*sin(phi*2.+flight),-1.+.74*g.webOrbit.y*sin(flight));
   heading=flight;
   let bank=turnDish(.24*sin(3.*flight+.46)+.13);
   p=vec3f(bank*p.xy,p.z);
   n=vec3f(bank*n.xy,n.z);
   scale=g.webStudy.x*(.78+.22*cos(3.*phi));
 }else if(group<49.){
   tag=99.;
   let step=f32(index/2u);
   origin=vec3f(select(-1.,1.,index%2u>0u)*g.webCity.y-.52,0.,g.webCity.w+step*g.webInk.w);
   heading=.14*step+g.webMotion.w;
   scale=select(g.webCity.z,0.,group>g.webCity.x+30.);
 }else{
   tag=100.;
   heading+=g.webMotion.y*cycle;
   origin=vec3f(-.72,g.webStudy.z,g.webStudy.w);
   scale=g.webStudy.y;
 }
 let yaw=turnDish(heading);
 let center=vec3f(yaw*p.xz,p.y).xzy;
 let surface=vec3f(yaw*n.xz,n.y).xzy;
 let world=warp(origin+center*scale);
 let corner=array<vec3f,3>(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.))[id%3u];
 return ArchiveVertex(clip(world),world,surface,vec2f(fields.x,tag),corner);
}
@fragment fn archiveFS(v:ArchiveVertex)->@location(0)vec4f{
 let view=normalize(g.eye.xyz*vec3f(1.,1.-2.*g.detail.z,1.)-v.p);
 let head=normalize(v.n);
 let plane=cross(dpdx(v.p),dpdy(v.p));
 let flat=plane*inverseSqrt(max(1e-14,dot(plane,plane)));
 let n=normalize(mix(head,select(-flat,flat,dot(head,flat)>0.),select(.23,g.workstation.x,modelView()))+vec3f(0.,1e-7,0.));
 let hue=checkerTint(g.webInk.x);
 let pigment=array<vec3f,9>(vec3f(0.),vec3f(.78,.74,.62),vec3f(.092,.086,.107),vec3f(.54,.31,.076),
     vec3f(.014,.076,.63),hue,hue,vec3f(.78,.014,.026),vec3f(.43,.51,.61))[u32(v.kind.x)];
 let gloss=g.webInk.z;
 let rough=.53-.41*gloss;
 let light=shadow(v.p+n*.02)*lightColor();
 var lit=pigment*(skyTint()*.43+light*sat(dot(n,g.sun.xyz))*.51);
 lit+=gloss*(light*ggx(n,view,rough,.16)+environment(reflect(-view,n),rough)*schlick(.11,sat(dot(n,view))));
 lit+=rig(v.p,n,view,pigment,rough)+fireLight(v.p,n,view,pigment,rough);
 let bary=v.tri/max(fwidth(v.tri),vec3f(1e-5));
 if(modelView()){
   let d=sat(dot(view,n));
   lit=mix(lit,pigment*(.19+g.workstation.y*d*.8+.63*sat(dot(n,g.sun.xyz)))+
     g.workstation.z*pow(sat(2.*d*d-1.),g.workstation.w),g.wire.w);
   let line=min(bary.x,min(bary.y,bary.z));
   lit=mix(lit,.72+.71*cos(g.wire.z+vec3f(0.,-2.0944,2.0944)),g.wire.x*(1.-smoothstep(0.,g.wire.y,line)));
 }
 let source=vec3f(g.webShrine.x,g.webShrine.z*(1.89+.091*sin(2.*PI*g.eye.w*.31)),g.webShrine.y);
 let delta=source-v.p;
 let lamp=g.webMotion.x*g.webShrine.w*min(1.,g.webShrine.z);
 lit+=hue*lamp*sat(dot(n,normalize(delta+vec3f(.0001))))/(.23+dot(delta,delta));
 if(v.kind.x==5.){lit+=hue*g.webMotion.x*(.44+.64*sat(dot(n,view)));}
 if(v.kind.x==6.){lit+=hue*g.webInk.y;}
 if(g.detail.z>0.&&v.p.y<0.){discard;}
 return vec4f(atmospheric(v.p,lit),v.kind.y);
}
