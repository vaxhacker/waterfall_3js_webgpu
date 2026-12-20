// Transforms are evaluated once per vertex in both the primary and mirror views.
struct ArchiveVertex{
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,@location(1) n:vec3f,
 @location(2) @interpolate(flat) kind:vec3f,
 @location(3) tri:vec3f,
 @location(4) local:vec3f,
}
@vertex fn archiveVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) fields:vec2f,
 @builtin(vertex_index) id:u32,@builtin(instance_index) index:u32)->ArchiveVertex{
 let group=fields.y;
 let channel=floor(group/10.);
 var p=point;
 var n=normal;
 var heading=g.webMotion.w;
 var origin=vec3f(g.webShrine.x,0.,g.webShrine.y);
 var scale=g.webShrine.z;
 var tag=96.;
 if(channel==0.){
   if(group>0.){
     origin=webOrb();
     scale*=g.webShrine.w;
     heading+=select(webSpin(),-.63*webSpin(),group==2.);
   }
 }else if(channel==1.){
   tag=97.;
   origin=vec3f(g.webMill.x,0.,g.webMill.y);
   scale=g.webMill.z;
   if(group==11.){
     let spin=webRotor();
     let tilt=webShaft();
     p=vec3f(spin*p.xy,p.z);
     n=vec3f(spin*n.xy,n.z);
     p=vec3f(p.x,tilt*p.yz)+MILL_HUB;
     n=vec3f(n.x,tilt*n.yz);
   }
 }else if(channel==2.){
   tag=98.;
   let craft=webShip(f32(index));
   origin=craft.origin;
   heading=craft.angle;
   let bank=webTurn(.24*sin(3.*heading+.46)+.13);
   p=vec3f(bank*p.xy,p.z);
   n=vec3f(bank*n.xy,n.z);
   scale=craft.size;
 }else if(group<49.){
   tag=99.;
   let step=f32(index/2u);
   origin=vec3f(select(-1.,1.,index%2u>0u)*g.webCity.y-.52,0.,g.webCity.w+step*g.webInk.w);
   heading=.14*step+g.webMotion.w;
   scale=g.webCity.z;
   let floors=round(g.webCity.x);
   if(group==41.){
     p.y+=.19+.683*floors;
   }else if(group>floors+30.){
     scale=0.;
   }
 }else{
   tag=100.;
   heading+=webSpin();
   origin=webStudy();
   scale=g.webStudy.y;
 }
 let yaw=webTurn(heading);
 let center=vec3f(yaw*p.xz,p.y).xzy;
 let surface=vec3f(yaw*n.xz,n.y).xzy;
 let world=warp(origin+center*scale);
 let corner=array<vec3f,3>(vec3f(1.,0.,0.),vec3f(0.,1.,0.),vec3f(0.,0.,1.))[id%3u];
 return ArchiveVertex(clip(world),world,surface,vec3f(fields.x,tag,group),corner,point);
}

@fragment fn archiveFS(v:ArchiveVertex)->@location(0)vec4f{
 let view=normalize(g.eye.xyz*vec3f(1.,1.-2.*g.detail.z,1.)-v.p);
 let head=normalize(v.n);
 let plane=cross(dpdx(v.p),dpdy(v.p));
 let flat=plane*inverseSqrt(max(1e-14,dot(plane,plane)));
 var n=normalize(mix(head,select(-flat,flat,dot(head,flat)>0.),select(.23,g.workstation.x,modelView()))+vec3f(0.,1e-7,0.));
 let hue=checkerTint(g.webInk.x);
 let ink=v.kind.x;
 let canvas=ink==12.||ink==13.;
 if(canvas&&dot(n,view)<0.){n=-n;}
 let pigment=array<vec3f,19>(
   vec3f(0.),vec3f(.38,.42,.56),vec3f(.036,.032,.059),vec3f(.78,.395,.078),
   vec3f(.016,.092,.75),hue*.09,hue*.045,vec3f(.91,.012,.021),vec3f(.34,.41,.51),
   vec3f(.087,.031,.014),vec3f(.84,.69,.50),vec3f(.56,.068,.028),vec3f(1.,.90,.69),
   vec3f(.68,.093,.028),vec3f(.017,.036,.152),vec3f(.09,.11,.154),vec3f(.42,.276,.151),vec3f(.034,.21,.19),vec3f(.326,.159,.057)
 )[u32(ink)];
 let polished=ink==3.||ink==4.||ink==7.||ink==8.||ink==14.;
 let shine=select(.21,1.,polished);
 let gloss=g.webInk.z*shine;
 let rough=.53-.41*gloss;
 let light=shadow(v.p+n*.02)*lightColor();
 var lit=pigment*(skyTint()*.43+light*sat(dot(n,g.sun.xyz))*.51);
 lit+=gloss*(light*ggx(n,view,rough,.16)+environment(reflect(-view,n),rough)*schlick(.11,sat(dot(n,view))));
 lit+=rig(v.p,n,view,pigment,rough)+fireLight(v.p,n,view,pigment,rough);
 let bary=v.tri/max(fwidth(v.tri)*g.sampling.x,vec3f(1e-5));
 let d=sat(dot(view,n));
 if(modelView()){
   lit=mix(lit,pigment*(.13+g.workstation.y*d*.81+.72*sat(dot(n,g.sun.xyz)))+
     shine*1.8*g.webInk.z*g.workstation.z*pow(sat(2.*d*d-1.),g.workstation.w),g.wire.w);
   let line=min(bary.x,min(bary.y,bary.z));
   lit=mix(lit,.72+.71*cos(g.wire.z+vec3f(0.,-2.0944,2.0944)),g.wire.x*(1.-smoothstep(0.,g.wire.y,line)));
 }
 if(v.kind.z==0.){
   let y=v.local.y;
   let edge=length(v.local.xz);
   // Recess the gallery under the roof, then let the orb fill it.
   let eave=.71+.29*smoothstep(3.47,3.72,y);
   let pier=1.-.35*exp(-8.*abs(y-.49))-.22*exp(-9.*abs(y-2.44));
   lit*=eave*pier;
   if(ink==3.){lit+=vec3f(.17,.078,.009)*smoothstep(1.41,1.84,edge);}
 }
 if(v.kind.z==10.||v.kind.z==12.){
   let y=v.local.y;
   lit*=.59+.41*smoothstep(-.06,.33,y);
   lit*=1.-.43*exp(-8.*abs(y-1.03))-.37*exp(-7.*abs(y-3.07));
 }
 if(canvas){lit+=pigment*.23*sat(dot(-n,g.sun.xyz));}
 if(g.webShrine.z>0.&&g.webShrine.w>0.){
   let delta=(webOrb()-v.p)/g.webShrine.z;
   let lamp=g.webMotion.x*g.webShrine.w;
   let facing=dot(n,normalize(delta+vec3f(.0001)));
   let inside=v.kind.z==0.&&v.local.y<3.57;
   let incidence=select(sat(facing),sat(.24+facing),inside);
   let reflectance=select(.42,1.27,ink==1.||ink==17.);
   lit+=hue*lamp*incidence*reflectance/(.52+dot(delta,delta));
 }
 if(ink==5.){
    let lens=pow(sat(dot(head,view)),8.);
    let fire=pow(sat(dot(head,view)),26.);
    let stripe=.5+.5*cos(13.*v.local.y+3.*v.local.x-4.*v.local.z);
    let corona=.14+.24*d*d+.39*lens+.071*stripe;
    lit+=g.webMotion.x*(hue*corona+vec3f(.25*fire+.07*stripe*lens));
 }
 if(ink==6.){
   let height=v.kind.z-31.;
   let bank=.45+.29*smoothstep(-1.,1.,sin(3.4*height+1.1));
   lit+=hue*g.webInk.y*select(1.,bank,v.kind.y==99.);
 }
 if(v.kind.y==98.){
   let distance=length(g.eye.xyz-v.p);
   let spill=.43*sat(-n.y)*exp(-2.1*length(v.local.xz));
   lit=(lit+hue*spill*g.webInk.y)*(1.-.46*smoothstep(14.,23.,distance));
 }
 if(g.detail.z>0.&&v.p.y<0.){discard;}
 return vec4f(atmospheric(v.p,lit),v.kind.y);
}
