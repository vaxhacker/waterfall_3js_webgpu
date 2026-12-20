// The photosphere clips at the horizon and behind nearer bodies per
// pixel. Spill includes the CPU's visible fraction of the stellar disc.
fn companionSky(dir:vec3f)->vec3f {
 var sum=vec3f(0.);
 if(g.stars[0].w+g.stars[3].w==0.){return sum;}
 for(var i=0u;i<6u;i+=3u){
    let light=g.stars[i];
    if(light.w==0.){continue;}
    let tint=g.stars[i+1u];
    let radius=2.*sin(.5*tint.w);
    let r=length(dir-light.xyz)/radius;
    let aa=max(.006,1.36/(g.screen.y*radius));
    let limb=.41+.59*sqrt(sat(1.-r*r));
    let sun=limb*4.65*(1.-smoothstep(1.-aa,1.+aa,r));
    let halo=g.stars[i+2u].x;
    let corona=halo*(1.26*exp(-max(0.,r-1.)*3.1)+.61*exp(-r/(1.+halo*.94)));
    let edge=max(.00001,1./g.screen.y);
    sum+=tint.rgb*light.w*(sun+corona*g.stars[i+2u].w)*smoothstep(-edge,edge,dir.y);
 }
 return sum;
}
fn companionSpill(n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
 var sum=vec3f(0.);
 if(g.stars[0].w+g.stars[3].w==0.){return sum;}
 for(var i=0u;i<6u;i+=3u){
    let light=g.stars[i];
    if(light.w==0.){continue;}
    let tint=g.stars[i+1u];
    let power=g.stars[i+2u].y;
    let nl=sat(dot(n,light.xyz));
    let spread=max(.026,rough*rough+tint.w*.63);
    let highlight=sat(dot(reflect(-v,n),light.xyz));
    let spec=(1.-rough)*pow(highlight,clamp(2./(spread*spread),2.,2048.))*.48/(.15+spread);
    sum+=power*tint.rgb*(c*.87*nl+vec3f(spec));
 }
 return sum;
}

// Randomly oriented crystals make a ring at fixed angular distance.
// Horizontal plates concentrate two rays at the source's elevation.
// Their deviation is in azimuth, not great-circle distance from the sun.
fn icePath(dir:vec3f,axis:vec3f,radius:f32,plate:vec4f,rough:f32)->vec3f {
  let blur=g.halo.w+rough*.24;
  let width=sqrt(blur*blur+.36*radius*radius);
  let theta=acos(clamp(dot(dir,axis),-1.,1.));
  let spread=vec3f(-.0053,0.,.0079)*g.iceLight.x;
  let band=(theta-g.halo.z-spread)/width;
  var light=.108*g.halo.y*exp(-1.8*band*band);
  if(g.iceLight.w>0.){
    let outer=(theta-.80285-2.8*spread)/(width*1.25);
    light+=.056*g.iceLight.w*exp(-outer*outer);
  }
  if(g.halo.x+g.iceLight.z>0.){
    let height=asin(clamp(dir.y,-1.,1.))-plate.w;
    let horizontal=length(axis.xz);
    let cosAz=dot(dir.xz,axis.xz)/max(.000001,horizontal*length(dir.xz));
    let az=acos(clamp(cosAz,-1.,1.));
    light+=.38*g.iceLight.z*exp(-az*65.-abs(height)*6.);
    if(g.halo.x>0.){
      let vertical=height/length(vec2f(g.iceLight.y,radius*.65));
      let across=(az-plate.xyz)*horizontal;
      let dx=across/width;
      // A sharp red inner edge and a dimmer tail away from the source.
      // Ease to zero at the 120° limit of the refracted ray.
      let core=exp(-dx*dx*1.85);
      let tail=.17*exp(-abs(across)*11.)*smoothstep(vec3f(0.),vec3f(1.2),dx);
      let transmission=1.-smoothstep(vec3f(1.35),vec3f(2.094395),plate.xyz);
      light+=g.halo.x*transmission*exp(-vertical*vertical)*(core+tail);
    }
  }
  // Conserve the horizontal integral as roughness or a larger disc
  // spreads the highlight. Reflections also lose contrast with roughness.
  return light*(g.halo.w/width)/(1.+rough*23.);
}

fn iceOptics(dir:vec3f,rough:f32)->vec3f {
  var light=vec3f(0.);
  if(g.droplet.w>0.){
    let radius=select(.0212*g.ambient.z,g.orrery.x,g.orrery.x>0.);
    let horizon=select(smoothstep(-radius,radius,g.sun.y),1.,g.orrery.x>0.);
    light+=solarColor()*g.droplet.w*horizon*icePath(dir,g.sun.xyz,radius,g.parhelia[0],rough);
  }
  for(var j=0u;j<2u;j++){
    let i=3u*j;
    let spill=g.stars[i+2u].y;
    if(spill<=0.){continue;}
    let tint=g.stars[i+1u];
    light+=tint.rgb*spill*4.*icePath(dir,g.stars[i].xyz,tint.w,g.parhelia[j+1u],rough);
  }
  return light*smoothstep(-.021,.007,dir.y);
}
