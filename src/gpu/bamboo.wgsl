// The parts and packed corners come from bamboo.ts: 1 culm, 2 twig, 3 leaf.
fn bambooPoint(v:Geometry,speed:ptr<function,f32>)->vec3f{return warp(bambooStand(v,speed));}
// Where it stands before an effect bends the scene around it.
fn bambooStand(v:Geometry,speed:ptr<function,f32>)->vec3f{
  let plant=fract(v.kind.x);
  let sprout=plantProgress(v.n,plant*731.);
  if(plant>=g.forest.x||sprout<=0.){return vec3f(0.,-80.,0.);}
  let code=u32(v.kind.y);
  var p=v.n+(v.p-v.n)*sprout;
  if((code&3u)==1u){
    let turn=f32((code>>2u)&63u)*PI/32.;
    p+=vec3f(cos(turn),0.,sin(turn))*bambooShoot(v,sprout);
  }
  // The culm is held at the foot and swings furthest at the tip. Its
  // branches ride along. Only the leaves flutter on their own.
  let h=p.y-v.n.y;
  let sway=windSample(vec3f(v.n.x,p.y,v.n.z),.05*h*h,plant*5.);
  // Bend at a constant length, or a gale would stretch it.
  let keep=inverseSqrt(1.+dot(sway.xz,sway.xz)/max(h*h,.0001));
  p+=vec3f(sway.x*keep,sway.y-h*(1.-keep),sway.z*keep);
  *speed=sway.w*keep;
  let corner=(code>>13u)&3u;
  if((code&3u)==3u&&corner!=0u){
    let flap=windSample(p,select(.3,.9,corner==3u)*sprout,f32(code>>19u));
    p+=flap.xyz;
    *speed+=flap.w;
  }
  return p;
}
// A shoot leaves the ground at its full thickness.
fn bambooShoot(v:Geometry,sprout:f32)->f32{
  return .045*sprout*(1.-sprout)*(1.-sat((v.p.y-v.n.y)*.14));
}
// The size of an output pixel at a point, in scene units.
fn bambooPixel(at:vec3f)->f32{
  return 2.*g.sampling.x/g.screen.y*clip(at).w/length(vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y));
}
fn bambooCulm(v:Geometry,p:vec3f,out:vec3f,tri:vec3f,speed:f32)->Varyings{
  let code=u32(v.kind.y);
  let foot=1.-.6*g.living.y*(1.-smoothstep(0.,.36,v.p.y-v.n.y));
  let local=vec3f(f32((code>>8u)&63u),dot(out.xz,vec2f(.78,.62)),-1.-f32((code>>14u)&15u)/15.);
  return Varyings(clip(p),p,out,vec2f(11.,foot),local,tri,speed,0.);
}
// The radius of a culm at this ring, for its soft outline. 0 without one.
fn bambooRadius(v:Geometry,size:f32)->f32{
  let r=f32(u32(v.kind.y)>>18u)*.14/63.;
  return select(0.,r*size+bambooShoot(v,size),r>0.&&bambooSoft());
}
fn bambooVertex(v:Geometry,at:vec3f,tri:vec3f,speed:f32)->Varyings{
  let code=u32(v.kind.y);
  let part=code&3u;
  let turn=f32((code>>2u)&63u)*PI/32.;
  let out=vec3f(cos(turn),0.,sin(turn));
  let size=plantProgress(v.n,fract(v.kind.x)*731.);
  let pixel=bambooPixel(at);
  if(part==1u){return bambooCulm(v,at-out*min(.75*pixel,.5*bambooRadius(v,size)),out,tri,speed);}
  let soft=bambooSoft();
  let pitch=(f32((code>>8u)&31u)/31.-.5)*PI;
  let dir=out*cos(pitch)+vec3f(0.,sin(pitch),0.);
  let flat=vec3f(-out.z,0.,out.x);
  let corner=(code>>13u)&3u;
  let view=normalize(scenePoint(g.eye.xyz)-at);
  let slant=cross(view,dir);
  let across=normalize(slant);
  let facing=dot(across,flat);
  var p=at;
  if(part==2u){
    let side=select(-1.,1.,(code&8192u)!=0u);
    let w=f32((code>>14u)&31u)*.0005*size;
    let wide=max(w/pixel,.001);
    // Without soft edges, draw at least a pixel and darken it by the share
    // that the twig leaves open.
    let rim=select(max(wide,.5),wide+1.2,soft);
    p+=side*(across*rim*pixel-flat*w);
    let shade=.62*select(mix(.2,1.,min(1.,2.*wide)),1.,soft);
    return Varyings(clip(p),p,normalize(vec3f(out.x,1.5,out.z)),vec2f(bambooSpan(wide),shade),vec3f(.5,side*rim/wide,-1.),tri,speed,0.);
  }
  let seed=f32(code>>19u)/31.;
  let w=f32((code>>15u)&15u)*.002*size;
  var local=vec3f(0.,0.,.66+.4*seed);
  let normal=normalize(vec3f(-dir.x*dir.y,1.-dir.y*dir.y,-dir.z*dir.y)+.35*flat*(seed-.5));
  if(soft){
    // The arch of a leaf shows when its blade is seen from the edge.
    let wide=max(w*sqrt(facing*facing+.07)/pixel,.001);
    let long=w/.076;
    let reach=pixel/max(length(slant),.2);
    if(corner==0u){p-=1.5*reach*dir;local.x=-1.5*reach/max(long,.001);}
    else if(corner==3u){p+=2.*reach*dir;local.x=1.+2.*reach/max(long,.001);}
    else{
      // Room for the round belly of the leaf and the soft pixel around it.
      let side=select(-1.,1.,corner==2u);
      let rim=1.5*wide+1.2;
      let up=vec3f(0.,cos(pitch),0.)-out*sin(pitch);
      p+=side*(across*select(-1.,1.,facing>0.)*rim*pixel-flat*w)-.041*long*up;
      local=vec3f(.34,side*rim/wide,local.z);
    }
    return Varyings(clip(p),p,normal,vec2f(bambooSpan(wide),local.z),local,tri,speed,0.);
  }
  // Never thinner than a pixel, or a leaf seen from its edge breaks up. Dim
  // the rim of one that is a few pixels wide, or it flickers in motion.
  let cover=min(1.,w*abs(facing)/(select(3.,.5,corner==0u)*pixel));
  if(corner==3u){local.x=1.;}
  else if(corner!=0u){
    local.x=.34;
    local.y=select(-1.,1.,corner==2u);
    p+=across*local.y*select(-1.,1.,facing>0.)*max(0.,.5*pixel-w*abs(facing));
  }
  return Varyings(clip(p),p,normal,vec2f(11.,local.z*mix(.5,1.,cover)),local,tri,speed,0.);
}
// The camera sees twigs and leaves with soft edges. The bank draws only the
// pixels they fill. The two passes in bamboo-edges.wgsl blend in the rest.
// Reflections and small views keep hard edges.
fn bambooSoft()->bool{return g.detail.z==0.&&(g.sampling.z<0.||g.sampling.z>1.);}
// Half the width in pixels travels with the kind.
fn bambooSpan(wide:f32)->f32{return 11.01+min(wide,31.)/64.;}
// The share of a soft pixel that lies left of an edge x pixels away.
fn bambooShare(x:f32)->f32{
  let u=clamp(x,-1.,1.);
  return .5+u-.5*u*abs(u);
}
// Pixels from the middle of a twig or leaf, and half its width there.
fn bambooSection(v:Varyings)->vec2f{
  let wide=(v.kind.x-11.01)*64.;
  if(v.local.z<0.){return vec2f(abs(v.local.y),1.)*wide;}
  let taper=sat(min(v.local.x/.34,(1.-v.local.x)/.66));
  return vec2f(abs(v.local.y),taper*(1.5-.5*taper*taper))*wide;
}
// The share of the pixel that lies on it.
fn bambooCover(at:vec2f)->f32{return bambooShare(at.y-at.x)-bambooShare(-at.y-at.x);}
// The drawn looks ink a line around whatever stands out in depth. A far leaf or
// twig, given its half width in pixels, is narrower than that line. It gets none.
fn bambooInk()->f32{
  if(g.style.x==8.){return 2.5*g.outline.x*max(1.,g.screen.y/840.);}
  return select(0.,1.,g.style.x>=12.);
}
// The bank draws this pixel, with depth.
fn bambooWhole(v:Varyings,at:vec2f)->bool{
  return bambooCover(at)>=.99&&(v.kind.x-11.01)*64.>bambooInk();
}
fn bambooGap(v:Varyings)->bool{return bambooSoft()&&!bambooWhole(v,bambooSection(v));}
// Green to straw-colored wood. Pale wax gathers under each node, above a
// dark scar.
fn bambooWood(local:vec3f,px:f32,fine:f32,wet:f32)->vec3f{
  let age=-1.-local.z;
  let below=1.-fract(local.x);
  let sharp=1.-smoothstep(.1,.5,px);
  let wax=(1.-smoothstep(.04,.2+px,below))*sharp;
  let scar=(1.-smoothstep(.008,.03+px,min(below,1.-below)))*sharp;
  var wood=mix(vec3f(.115,.215,.065),vec3f(.2,.23,.075),age*age);
  wood*=.86+.28*fine;
  wood=mix(wood,vec3f(.4,.45,.34),.6*wax*(1.-.6*wet));
  return wood*(1.-.45*scar)*(1.-.35*wet);
}
