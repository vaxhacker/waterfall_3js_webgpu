// The mirror and pool use the same clock, scale and transforms as the models.
const MILL_HUB=vec3f(0.,3.58,1.1);
fn webTurn(a:f32)->mat2x2f{
 return mat2x2f(cos(a),sin(a),-sin(a),cos(a));
}
fn webShaft()->mat2x2f{return webTurn(-.13);}
fn webRotor()->mat2x2f{return webTurn(2.*PI*g.eye.w*g.webMotion.z+.57);}
fn webSpin()->f32{return 2.*PI*g.eye.w*g.webMotion.y;}
fn webOrb()->vec3f{
 let height=1.94+.46*max(0.,g.webShrine.w-.47)+.062*sin(2.*webSpin());
 return vec3f(g.webShrine.x,g.webShrine.z*height,g.webShrine.y);
}
fn webStudy()->vec3f{return vec3f(-.72,g.webStudy.z,g.webStudy.w);}
struct WebCraft { origin:vec3f,angle:f32,size:f32 }
fn webShip(i:f32)->WebCraft{
 let phi=2.*PI*(i+.09)/max(1.,round(g.webOrbit.x));
 let a=2.*PI*g.eye.w*g.webOrbit.z+phi;
 let center=vec3f(g.webOrbit.y*cos(a)-.72,g.webOrbit.w+.73*sin(phi*2.+a),-1.+.74*g.webOrbit.y*sin(a));
 return WebCraft(center,a,g.webStudy.x*(.78+.22*cos(3.*phi)));
}

// The broad pools of light interpolate over the simulation mesh. Even a
// full formation costs one sum per grid point, independent of output size.
fn webBeacons(p:vec3f)->f32{
 var amount=0.;
 if(g.webOrbit.x>0.&&g.webInk.y>0.){
   for(var i=0u;i<u32(clamp(round(g.webOrbit.x),0.,24.));i++){
     let ship=webShip(f32(i));
     let ray=ship.origin-p;
     let area=ship.size*ship.size;
     let beam=sat(ray.y*max(0.,ray.y)/(.1+dot(ray,ray)));
     amount+=area*beam*beam/(area+dot(ray,ray));
   }
 }
 return .51*g.webInk.y*amount;
}

// Trace the light back to the tilted rotor plane. Fold four sail
// quadrants onto the same cambered cloth outline.
fn webSailShadow(q:vec3f)->f32{
 let yaw=webTurn(-g.webMotion.w);
 let center=vec3f(yaw*q.xz,q.y).xzy-MILL_HUB;
 let light=vec3f(yaw*g.sun.xz,g.sun.y).xzy;
 let tilt=transpose(webShaft());
 let pos=vec3f(center.x,tilt*center.yz);
 let ray=vec3f(light.x,tilt*light.yz);
 if(abs(ray.z)<.035||pos.z*ray.z>=0.){return 0.;}
 let t=-pos.z/ray.z;
 let xy=transpose(webRotor())*(pos.xy+t*ray.xy);
 let uv=select(xy,vec2f(-xy.y,xy.x),abs(xy.x)>abs(xy.y));
 let blade=vec2f(uv.x*sign(uv.y),abs(uv.y));
 let edge=abs(blade-vec2f(.266,2.04))-vec2f(.27,.88);
 let penumbra=.045+.019*t;
 return 1.-smoothstep(-penumbra,penumbra,max(edge.x,edge.y));
}

// Soft projected shadows and contact shading. They follow settings and
// moving geometry without needing to re-render the terrain shadow map.
fn webPool(p:vec3f,n:vec3f,view:vec3f,beacons:f32,inputColor:vec3f)->vec3f{
 let sun=g.sun.xz/max(.2,g.sun.y);
 let hue=checkerTint(g.webInk.x);
 var shade=0.;
 var glow=beacons;
 let daylight=sat(g.droplet.w);
 if(g.webMill.z>0.){
   let q=(p.xz-g.webMill.xy)/g.webMill.z;
   let t=sat(-dot(q,sun)/max(.001,3.87*dot(sun,sun)));
   let r=mix(1.,.65,t);
   let tower=1.-smoothstep(.73*r,1.28*r,length(q+sun*3.87*t));
   let base=1.-smoothstep(1.16,1.96,length(q));
   let dock=abs(webTurn(.25*PI-g.webMotion.w)*q-vec2f(0.,2.41))-vec2f(.38,1.16);
   let deck=1.-smoothstep(-.06,.24,max(dock.x,dock.y));
   let sails=webSailShadow(vec3f(q.x,p.y/g.webMill.z,q.y));
   shade=max(shade,max(.58*max(base,deck),daylight*max(.42*tower,.37*sails)));
 }
 if(g.webShrine.z>0.){
   let s=g.webShrine.z;
   let q=(p.xz-g.webShrine.xy)/s;
   let base=1.-smoothstep(1.72,2.38,length(q));
   let roof=1.-smoothstep(1.48,2.22,length(q+3.75*sun));
   shade=max(shade,.63*max(base,.53*roof*daylight));
   let ray=(webOrb()-p)/s;
   let shine=pow(sat(dot(reflect(-view,n),normalize(ray+vec3f(.0001)))),26.);
   glow+=g.webMotion.x*g.webShrine.w*(.54+2.7*shine)/(1.+dot(ray,ray));
 }
 if(g.webStudy.y>0.){
   let span=webTurn(g.webMotion.w+webSpin())*vec2f(.91*g.webStudy.y,0.);
   let q=p.xz-webStudy().xz;
   let center=q+sun*(g.webStudy.z-p.y);
   let contact=min(length(q-span),length(q+span));
   let box=abs(webTurn(-g.webMotion.w-webSpin()+.31)*(center-span));
   let dist=min(max(box.x,box.y),length(center+span));
   let width=.72*g.webStudy.y;
   let softness=.19+.13*g.webStudy.z;
   let drop=1.-smoothstep(.74*width,width+softness,dist);
   let ambient=exp(-.54*g.webStudy.z-contact*contact/max(.0001,2.*width*width));
   shade=max(shade,(.5*drop*daylight+.49*ambient)*smoothstep(0.,.21,width));
 }
 if(g.webMill.w>0.){
   let row=clamp(round((p.z-g.webCity.w)/g.webInk.w),0.,max(0.,round(g.webMill.w)-1.));
   let side=select(-1.,1.,p.x>=-.52);
   let center=vec2f(side*g.webCity.y-.52,g.webCity.w+row*g.webInk.w);
   let q=abs(webTurn(-.14*row-g.webMotion.w)*(p.xz-center))/g.webCity.z;
   shade=max(shade,.65*(1.-smoothstep(.66,1.23,max(q.x,q.y))));
 }
 return inputColor*(1.-sat(shade)*g.detail.w*(1.-g.ambient.y))+hue*glow;
}
