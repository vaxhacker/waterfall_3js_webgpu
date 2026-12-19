// The sky, pool reflection and specular surfaces share this angular model.
// Globe coordinates are in radii, with +z toward the observer. The spin
// and pole controls use the same convention as the mapped planets.
fn globeRotate(n:vec3f,spin:f32)->vec3f {
  let s=sin(spin);
  let c=cos(spin);
  return vec3f(n.x*c+n.z*s,n.y,n.z*c-n.x*s);
}
fn globePoint(n:vec3f)->vec3f {
  let s=sin(g.globe.w);
  let c=cos(g.globe.w);
  return globeRotate(vec3f(n.x,n.y*c+n.z*s,n.z*c-n.y*s),g.orbit.x+g.globe.z);
}

// Interpolate adjacent slices of the shared RGBA noise texture. Sampling
// the sphere in 3D keeps even a fast wind seamless at the poles and date line.
fn globeNoise(p:vec3f)->vec3f {
  let layer=floor(p.z);
  let f=fract(p);
  let w=f*f*(3.-2.*f);
  let tile=vec2f(67.,151.);
  let uv=floor(p.xy)+w.xy+.5+layer*tile;
  return mix(textureSampleLevel(grain,linear,uv/512.,0.).rgb,
             textureSampleLevel(grain,linear,(uv+tile)/512.,0.).rgb,w.z);
}
fn globeTurbulence(coord:vec3f)->vec3f {
  var p=coord;
  var field=vec3f(0.);
  var weight=.52;
  for(var i=0;i<5;i++){
    field+=weight*globeNoise(p);
    p=p.yzx*2.07+vec3f(14.1,18.6,8.2);
    weight*=.49;
  }
  return field;
}

// Mercury. Blend the impact relief over three projections. Bright radial
// streaks lead back to two younger impact sites fixed in surface coordinates.
fn mercuryRays(p:vec3f,rim:f32)->f32 {
  let d=max(.0001,length(p));
  let rays=pow(noise(p.xy*19./d+rim),3.);
  return (.16+5.7*rays)*exp(-d*6.8)+.64*exp(-abs(d-.043)*160.);
}
fn mercuryRock(p:vec3f,sun:vec3f,detail:f32)->vec3f {
  let terrain=globeTurbulence(p*3.7);
  let dust=globeTurbulence(p*34.+1.86*terrain);
  let lava=smoothstep(.37,.64,.36*terrain.r+.44*terrain.b+.2*dust.g);
  let plain=mix(vec3f(.18,.174,.163),vec3f(.59,.49,.37),lava);
  var relief=.72*terrain.g+.71*dust.r+.43*dust.b;
  if(detail>0.){
    let side=sun-p*dot(p,sun);
    var weights=p*p;
    weights*=weights;
    weights/=dot(weights,vec3f(1.));
    var scale=2.9;
    for(var i=0;i<3;i++){
      let q=p*scale+vec3f(75.2,11.33,37.9);
      let bowls=vec3f(lunarBowl(q.yz,side.yz),lunarBowl(q.xz,side.xz),lunarBowl(q.xy,side.xy));
      relief+=detail*1.26*dot(weights,bowls)*g.celestial.z;
      scale*=2.74;
    }
    let rays=mercuryRays(p-normalize(vec3f(.15,.47,1.)),dust.r)
            +.51*mercuryRays(p-normalize(vec3f(-.32,-.53,1.)),dust.b);
    relief+=detail*(rays+.42*(globeNoise(p*195.).x-.5));
  }
  return plain*max(.06,relief);
}

// Venus has a continuous cloud deck. The latitude-dependent shear draws
// long, dark streaks through it. The giants have successively cooler belts.
fn globeGases(p:vec3f,kind:f32,detail:f32)->vec3f {
  let y=p.y;
  if(kind==9.){
    let front=globeRotate(p,1.14*abs(y)+.18*sin(7.6*y));
    let curl=globeTurbulence(front*2.84);
    let streak=globeTurbulence(front*vec3f(4.,11.,4.)+curl*2.24);
    let cream=smoothstep(.17,.73,streak.r*.63+curl.g*.37);
    return mix(vec3f(.31,.108,.027),vec3f(1.19,.83,.48),cream)*(.78+.36*streak.b);
  }
  let wave=globeNoise(p*6.);
  let v=y+.019*(wave.y-.5)+.006*sin(42.*y+wave.x*4.);
  let jets=noise(vec2f(v*17.,23.1));
  let zone=.62*jets+.38*noise(vec2f(v*48.,17.2));
  let fine=detail*(noise(vec2f(v*159.,14.7))-.5);
  if(kind==10.){
    let temperate=mix(vec3f(1.02,.77,.44),vec3f(.51,.35,.19),smoothstep(.04,.75,abs(y)));
    let bands=temperate*(.57+zone*.69+.21*fine);
    return mix(bands,vec3f(.19,.23,.29),smoothstep(.68,1.,abs(y))*.71);
  }
  if(kind==11.){
    let cap=smoothstep(.47,.84,y+.016*wave.x);
    let blue=mix(vec3f(.039,.36,.46),vec3f(.27,.82,.84),zone*.46+.16);
    return mix(blue,vec3f(.64,.87,.86),cap*.92)*(.94+.1*wave.y+.036*fine);
  }
  let sea=mix(vec3f(.013,.053,.29),vec3f(.039,.32,.68),zone);
  return sea*(.86+wave.z*.21+.14*fine+.2*cos(7.*y));
}

// Rotate the sampling point around an axis fixed to the spinning globe.
// The angle decays away from the eye so the outer filaments join the
// surrounding belts continuously.
fn globeClouds(p:vec3f,source:vec3f,light:f32,detail:f32)->vec3f {
  let setting=g.worldCloud;
  let bands=g.worldStorm.x;
  let wind=g.eye.w*setting.w;
  var samplePoint=p;
  var eye=0.;
  var wall=0.;
  if(g.worldStorm.y>0.){
    let lon=g.worldStorm.z;
    let lat=g.worldStorm.w;
    let axis=vec3f(sin(lon)*cos(lat),sin(lat),cos(lon)*cos(lat));
    let along=dot(axis,p);
    let north=vec3f(-sin(lon)*sin(lat),cos(lat),-cos(lon)*sin(lat));
    let vertical=dot(p,north);
    let radius=max(.001,2.*sin(.5*g.worldStorm.y));
    let shear=globeNoise(p*12.);
    let r=length(vec2f(distance(p,axis),1.26*vertical))*(.9+.2*shear.x)/radius;
    let twist=sign(lat+.0001)*(3.85*exp(-r*r*.84)+.72*sin(wind*2.)*exp(-r*r*.8));
    let center=axis*along;
    samplePoint=center+(p-center)*cos(twist)+cross(axis,p)*sin(twist);
    eye=1.-smoothstep(.28,.91,r);
    wall=(.31+.7*shear.y)*exp(-abs(r-.91)*5.);
  }
  let drift=wind+.062*bands*sin(samplePoint.y*18.+wind*2.1);
  let field=globeRotate(samplePoint,drift)/setting.z;
  let curl=globeTurbulence(field*4.43);
  let offset=(curl-.5)*vec3f(1.86,1.37,1.86);
  let streaks=globeTurbulence(field*vec3f(9.,10.+23.*bands,9.)+offset);
  let billow=mix(curl.g,.28*curl.g+.72*streaks.r,detail);
  let vapor=smoothstep(.78-.53*setting.x,1.02-.53*setting.x,billow+.14*wall);
  let opacity=sat(1.9*setting.x)*vapor;
  let shadow=sat(.88+1.6*(billow-.56)+.29*(streaks.b-.5));
  let tops=(.56+.59*veilColor(setting.y))*light*(.43+.87*shadow);
  let deck=mix(source,tops,opacity*(1.-eye));
  return deck*(1.-eye*sat(setting.x*2.)*.78);
}

// Evaluate a shared radial optical-depth profile for both the visible
// ring material and its shadow. Broaden the thin divisions in reflections.
fn ringDensity(radius:f32,px:f32)->f32 {
  let t=(radius-1.14)/g.worldRings.y;
  if(t<-.05||t>1.13){return 0.;}
  let w=min(.09,px/g.worldRings.y);
  // The upright Uranian rings are slender, separated strands.
  if(g.planet.w==11.){
    let width=.008+.51*w;
    let distanceToRing=min(min(abs(t-.32),abs(t-.49)),min(abs(t-.56),abs(t-.85)));
    let dim=.61*exp(-distanceToRing/width);
    return sat((dim+exp(-abs(t-.93)/(width+.006)))*.024/width);
  }
  let fine=1.-smoothstep(.005,.043,w);
  let b=smoothstep(-w,.28+w,t)*(.29+.71*smoothstep(.27-w,.31+w,t));
  let gap=smoothstep(.018-w,.029+w,abs(t-.686));
  let thin=smoothstep(.001-w,.009+w,abs(t-.904));
  let rings=b*gap*thin*(1.-smoothstep(1.-w,1.+w,t));
  let dust=.32*exp(-abs(t-1.05)*81.);
  let lines=noise(vec2f(t*126.,41.61));
  let texture=.73+.32*noise(vec2f(t*26.,71.4))+fine*(lines-.5)*.55;
  return sat(rings*texture+dust);
}
fn ringShadow(p:vec3f,sun:vec3f,pole:vec3f,px:f32)->f32 {
  let height=dot(pole,sun);
  if(abs(height)<.001){return 1.;}
  let t=-dot(p,pole)/height;
  if(t<0.){return 1.;}
  return 1.-.89*g.orbit.y*g.worldRings.w*ringDensity(length(p+t*sun),px);
}
fn ringSystem(q:vec2f,sun:vec3f,pole:vec3f,px:f32,source:vec3f)->vec3f {
  if(abs(pole.z)<.001){return source;}
  let point=vec3f(q,-q.y*pole.y/pole.z);
  if(dot(q,q)<1.&&point.z<0.){return source;}
  let radius=length(point);
  let width=px*mix(1.,1./abs(pole.z),abs(point.z)/max(1.,radius));
  let depth=ringDensity(radius,width);
  if(depth<=0.){return source;}
  let toSun=dot(point,sun);
  let clearance=length(point-min(0.,toSun)*sun);
  let shade=1.-.93*g.worldRings.w*(1.-smoothstep(.98,1.02,clearance));
  let tint=.33+.56*veilColor(g.worldRings.z);
  let lit=(.48+.76*abs(dot(pole,sun)))*shade;
  let albedo=tint*lit*(.37+.61*depth)*g.worldLight.x;
  return mix(source,albedo,depth*g.orbit.y*smoothstep(.001,.031,abs(pole.z)));
}

fn planetariumLight(dir:vec3f,rough:f32,bg:vec3f)->vec3f {
  let body=g.planet;
  if(body.x<=0.){return bg;}
  let power=g.worldLight.x;
  let air=g.worldAir;
  let rings=g.worldRings;
  var color=bg;
  if(body.w<8.){
    // Keep existing shots and their old ring profiles exact until edited.
    let ringEdit=g.orbit.y>0.&&any(abs(rings-vec4f(radians(16.),1.,radians(37.),0.))>vec4f(.00001));
    let edited=power!=1.||g.worldLight.z+g.worldLight.w+air.y+air.w+g.worldCloud.x>0.||ringEdit;
    color=planetLight(dir,body,g.orbit.w,select(g.orbit.y,0.,edited),bg);
    if(!edited){return color;}
  }
  let axis=vec3f(sin(body.y)*cos(body.z),sin(body.z),-cos(body.y)*cos(body.z));
  if(dot(axis,dir)<=0.){return bg;}
  let right=vec3f(cos(body.y),0.,sin(body.y));
  let up=cross(right,axis);
  let radius=max(.00001,sin(body.x));
  let co=cos(g.orbit.z);
  let si=sin(g.orbit.z);
  let q=mat2x2f(co,-si,si,co)*vec2f(dot(dir,right),dot(dir,up))/radius;
  let r=length(q);
  let px=min(.15,.71/max(1.,g.screen.y*radius)+rough*.29);
  let sun=normalize(vec3f(sin(g.orbit.w),.27,cos(g.orbit.w)));
  let pole=vec3f(0.,cos(rings.x),sin(rings.x));
  let scatter=.027+veilColor(air.x);
  let rimLight=sat(.43+.91*dot(q/max(r,1.),sun.xy)+.28*sun.z);
  if(r<1.+px){
    let n=normalize(vec3f(q,sqrt(max(0.,1.-r*r))));
    let geo=globePoint(n);
    let incidence=dot(n,sun);
    let day=smoothstep(-.085,.1,incidence)*sqrt(sat(incidence*.91+.09));
    let night=g.worldLight.w*(1.-day)*.29;
    let lighting=(day*1.26+.012+night)*(.67+.33*sqrt(n.z));
    let detail=1.-smoothstep(.009,.067,px/max(.22,n.z));
    var face=color;
    if(body.w>=8.){
      if(body.w==8.){face=mercuryRock(geo,globePoint(sun),detail);}
      else{face=globeGases(geo,body.w,detail);}
      face*=lighting;
    }else{
      face*=1.+night/(.012+day*1.26);
    }
    if(g.worldLight.z>0.){
      let value=dot(face,vec3f(.21,.72,.07));
      face=mix(face,value*(.084+1.67*veilColor(g.worldLight.y)),g.worldLight.z);
    }
    if(g.worldCloud.x>0.){face=globeClouds(geo,face,lighting,detail);}
    if(g.orbit.y*rings.w>0.){face*=ringShadow(n,sun,pole,px);}
    let edge=exp(-n.z*4.81/sqrt(air.z));
    let dusk=air.w*exp(-abs(incidence+.02)*18./sqrt(air.z));
    face+=scatter*(air.y*edge*(.026+.59*rimLight)+.24*dusk);
    color=mix(bg,face*power,1.-smoothstep(1.-px,1.+px,r));
  }else{
    color=bg+(color-bg)*power;
  }
  if(air.y>0.){
    let height=abs(1.-r)/air.z;
    let glow=.35*exp(-height*61.)+.077*exp(-height*13.);
    color+=scatter*glow*(.04+.96*rimLight)*air.y*power;
  }
  if(g.orbit.y>0.){color=ringSystem(q,sun,pole,px,color);}
  return color;
}

// A lower atmosphere in the observer's frame, in front of both globes.
// The horizon absorbs starlight. Local cloud banks catch the low sun.
fn planetariumSky(dir:vec3f,rough:f32,bg:vec3f)->vec3f {
  let air=g.worldHaze;
  if(air.x<=0.){return bg;}
  let elevation=asin(clamp(dir.y,-1.,1.));
  let depth=air.x*exp(-max(0.,elevation)/air.z);
  let sun=pow(sat(dot(dir,g.sun.xyz)),8.)*sat(g.droplet.w*2.);
  var cloud=0.;
  if(air.w>0.&&depth>.012&&rough<.4){
    let sky=globeRotate(dir,g.horizon.y);
    let p=sky*vec3f(6.,22.,6.);
    let drift=globeNoise(p*.63);
    let folds=globeTurbulence(p+drift*1.42);
    cloud=air.w*smoothstep(.012,.055,depth)*smoothstep(.32,.72,.75*folds.x+.25*folds.y)*(1.-smoothstep(.12,.4,rough));
  }
  let tint=.069+veilColor(air.y);
  let light=tint*(.29+.41*cloud+sun*.91)+vec3f(.25,.19,.15)*sun;
  return mix(bg,light,1.-exp(-depth*(.72+cloud)));
}
