// Water curls around the blade and darkens in its penumbra. Only resolve
// the outline of the closest pad. The wide pass uses squared distances.
fn pondContact(p:vec2f,pixel:f32)->vec4f{
  var result=vec4f(0.);
  if(p.y<.7||p.y>12.){return result;}
  var best=vec4f(0.);
  var near=2.;
  for(var i=0u;i<u32(g.pondLife.x);i++){
    let pad=g.pondSites[i];
    let d=p-pad.xy;
    let rr=pad.z*pad.z;
    let distance2=dot(d,d);
    if(distance2<near*rr){
      near=distance2/rr;
      best=pad;
    }
  }
  if(best.z>0.){
    let phase=best.w*2.*PI;
    let rotation=phase*13.+.048*sin(1.17*g.eye.w+phase);
    let axis=vec2f(sin(rotation),cos(rotation));
    let d=(p-best.xy)/best.z;
    let uv=vec2f(dot(d,vec2f(axis.y,-axis.x)),dot(d,axis));
    let a=atan2(uv.x,uv.y+.154);
    let fold=smoothstep(2.45,PI,abs(a));
    let extent=vec2f(.92+.09*sin(phase*4.),1.+.04*cos(phase*7.));
    let radius=1.+.027*sin(a*3.+phase)+.026*cos(a*5.-phase)+.009*sin(a*11.+phase*4.);
    let distance=length((uv-vec2f(0.,.157*fold))/extent)-radius;
    let aa=min(.17,pixel/best.z);
    let rim=1.-smoothstep(.019,.153+aa,abs(distance));
    let shade=1.-smoothstep(-.06,.266+aa,distance);
    let outward=d/max(.01,length(d));
    let fringe=.078*rim*(1.-smoothstep(.006,.043,pixel));
    result=vec4f(outward*fringe,.42*shade,rim);
  }
  for(var i=0u;i<u32(g.pondLife.y);i++){
    let flower=g.pondSites[48u+i];
    let d=p-flower.xy+flower.z*.34*g.sun.xz;
    let radius=flower.z*(.77+.36*g.pondFlower.z);
    if(radius>0.){
      result.z=max(result.z,.49*(1.-smoothstep(.05,1.3,dot(d,d)/(radius*radius))));
    }
  }
  // The landing itself is in impactWakes. Only unsupported frogs
  // need the fine meniscus pass, starting with the first missing leaf.
  for(var i=u32(max(0.,g.pondLife.x-6.));i<u32(g.pondLife.z);i++){
    let trip=g.pondLeaps[i];
    // Without a supporting leaf the head parts the floating film.
    // A small wave from the throat runs through the meniscus.
    if(abs(trip.z)<.056){
      let site=mix(g.pondSites[i],g.pondSites[i+6u],trip.x);
      let afloat=select(trip.x,1.,i>=u32(g.pondLife.x));
      let delta=p-site.xy;
      let body=g.pondFrog.x;
      if(site.z>0.&&afloat>0.&&dot(delta,delta)<body*body*2.89){
        let forward=vec2f(sin(trip.y),cos(trip.y));
        let seed=g.pondSites[i].w;
        let d=vec2f(dot(delta,vec2f(forward.y,-forward.x)),dot(delta,forward))/frogLength(seed);
        let r=length((d-vec2f(0.,.059))*vec2f(1.77,.957));
        let strength=afloat*(1.-smoothstep(0.,.056,abs(trip.z)));
        let waterline=strength*(1.-smoothstep(.32,.654,r));
        let lip=1.-smoothstep(.0,.102,abs(r-.419));
        let wave=sin(19.*r-(8.1+2.7*seed)*g.eye.w-2.*PI*seed)*exp(-2.7*r)*g.pondFrog.z;
        let bend=strength*(.115*lip+.15*wave*(1.-smoothstep(.88,1.52,r)));
        let offset=delta*bend/max(.001,length(delta));
        result=vec4f(result.xy+offset,max(result.z,.42*waterline),max(result.w,4.8*waterline));
      }
    }
  }
  return result;
}

// A buoyant frond carries one smaller daughter. Filter both lobes before
// they disappear under a pixel, then use their average area in the raft.
fn duckweedPair(xz:vec2f,pixel:f32,density:f32)->vec3f{
  let cell=g.pondFilm.w*1.73;
  let pitch=pixel/cell;
  let mean=vec3f(.264*density,1.,0.);
  if(pitch>.58){return mean;}
  // Jitter each center by almost a full cell. Test all four candidates
  // that can cover this point, including leaves across lattice edges.
  let q=xz/cell;
  let aa=max(.045,1.94*pitch);
  var best=vec3f(0.,1.,0.);
  for(var i=0u;i<4u;i++){
    let index=floor(q)+vec2f(f32(i&1u),f32(i>>1u));
    let pattern=textureSampleLevel(grain,linear,(index+.5)/512.,0.);
    let d=q-index-.96*(pattern.xy-.5);
    if(dot(d,d)>.36){continue;}
    let angle=pattern.z*PI*2.;
    let turn=mat2x2f(vec2f(cos(angle),-sin(angle)),vec2f(sin(angle),cos(angle)));
    let local=turn*d/(.641+.592*pattern.w);
    // A narrower heel meets the daughter at a small crease. Bend its
    // axis to vary the angle and silhouette of each attached pair.
    let bend=.87*(pattern.y-.5);
    let mother=(local-vec2f(.107,0.))*vec2f(3.53,4.39);
    let daughter=(local+vec2f(.194,.021-.188*bend))*vec2f(5.46,6.23);
    let a=vec2f(mother.x,mother.y*(1.-.163*mother.x));
    let b=vec2f(daughter.x,daughter.y+bend*daughter.x);
    let da=length(a);
    let db=length(b);
    let r=min(da,db);
    // A sparse margin loses entire pairs. Farther out, its average
    // coverage takes over from the individual silhouettes.
    let threshold=.11+.78*fract(13.*pattern.z+17.*pattern.w);
    let present=smoothstep(threshold-.11,threshold+.11,density);
    let shape=present*(1.-smoothstep(1.-aa,1.+aa,r));
    if(shape<=best.x){continue;}
    let uv=select(b,a,da<db);
    let detail=1.-smoothstep(.06,.26,pitch);
    let veins=abs(uv.y)-.47*(1.-uv.x*uv.x);
    let midrib=(exp(-17.*abs(uv.y))+.52*exp(-25.*abs(veins)))*(1.-smoothstep(.29,.94,r))*detail;
    let light=turn*g.sun.xz;
    let tilt=dot(light,uv);
    let neck=1.-smoothstep(.61,1.22,max(da,db));
    let volume=1.25-.44*pattern.x+.38*tilt-.18*r+.31*midrib-.31*neck;
    let edge=exp(-43.*(r-1.)*(r-1.));
    let glint=uv-.35*light;
    let wax=exp(-14.*dot(glint,glint))*detail;
    best=vec3f(shape,volume+.11*edge,.48*edge+1.76*wax);
  }
  return mix(best,mean,smoothstep(.083,.58,pitch));
}

fn pondLayer(under:ZonePixel,p:vec3f,n:vec3f,pixel:f32,falloff:f32,
             light:f32,speed:f32,screen:vec2f)->ZonePixel{
  let xz=p.xz;
  let coverage=max(g.pondFilm.x,g.pondFilm.y);
  let offset=(xz-g.pondBed.xy)*vec2f(.214,.305)/g.pondBed.z;
  let extent=dot(offset,offset);
  if(extent>2.5||p.z<1.18||falloff<=.01){return under;}
  let t=g.eye.w*g.pondBed.w;
  let phase=vec2f(.052*sin(.35*t+xz.y),.074*cos(.26*t+xz.x));
  let origin=xz+g.pondLife.w*.137+phase;
  let curl=vec2f(fbm(origin*1.47),fbm(origin.yx*1.86+39.5))-.5;
  let q=origin+curl*.51;
  // Independent scales keep a transparent edge of scattered leaves and
  // narrow, curling strands outside the dense interior of each colony.
  let field=fbm(q*2.13);
  let cover=1.-smoothstep(.15,2.4,extent);
  let density=field+.19*(cover-.68)+.13*curl.y;
  if(density+.36*coverage<.459){return under;}
  let close=1.-smoothstep(.007,.061,pixel);
  let strand=fbm(q*vec2f(8.4,21.6));
  let fine=mix(.5,noise(q*161.),close);
  // Filaments follow the slow curl of each mat. Subpixel fibres blend
  // back into its average colour instead of scintillating in the distance.
  let sweep=218.*q.y+38.*strand+4.1*sin(14.*q.x);
  let flow=sin(sweep);
  var fibres=0.;
  if(g.pondFilm.x>0.&&pixel<.009){
    let line=sin(2.74*sweep+6.*fine);
    fibres=(line*line-.5)*(1.-smoothstep(.001,.009,pixel));
  }
  let threads=.52*strand+.34*fine+.14*(.5+.5*flow*close)+.116*fibres;
  let layer=density+.31*(threads-.5);
  var algae=0.;
  var leaves=vec3f(0.);
  if(g.pondFilm.x>0.){
    let threshold=.88-.397*g.pondFilm.x;
    algae=smoothstep(threshold-.073,threshold+.132,layer)*smoothstep(.0,.12,g.pondFilm.x);
  }
  if(g.pondFilm.y>0.){
    let fringe=smoothstep(.657,.814,density+.241*g.pondFilm.y+.31*(strand-.5));
    let broad=smoothstep(.73,.92,density+.216*g.pondFilm.y);
    let rafts=fringe*smoothstep(.0,.15,g.pondFilm.y);
    if(rafts>.003){
      let pair=duckweedPair(origin,pixel,rafts);
      var layer2=vec3f(0.);
      if(broad>.02){
        let turbid=mat2x2f(vec2f(.93,.83),vec2f(-.83,.93))*origin;
        layer2=duckweedPair(turbid,pixel*1.24,broad*rafts);
      }
      let overlap=layer2.x*(1.-pair.x);
      leaves=vec3f(pair.x+overlap,mix(pair.yz,layer2.yz,overlap/max(.001,pair.x+overlap)));
    }
  }
  let alpha=sat(leaves.x+algae*(1.-leaves.x))*falloff*cover*smoothstep(1.18,2.12,p.z);
  if(alpha<.004){return under;}
  let weed=vec3f(.043,.04,.014)+(.069+.155*threads)*pondHue(g.pondFilm.z-.096+.53*curl.x);
  let duck=vec3f(.084,.074,.029)+(.188+.145*strand)*pondHue(g.pondFilm.z+.473*curl.y+.217);
  let base=mix(weed*(.39+.94*threads),duck*leaves.y,leaves.x/max(.001,leaves.x+algae*(1.-leaves.x)));
  let shine=.047*leaves.z+.124*algae*smoothstep(.64,.88,threads);
  let lit=base*(skyTint()*.5*g.ambient.x+vec3f(.078,.069,.033)+lightColor()*.27*light*sat(n.y*g.sun.y))+
    skyTint()*shine+rig(p,n,normalize(g.eye.xyz-p),base,.43);
  let plant=gradeSample(vec4f(atmospheric(p,gradeTarget(lit,g.plantGrade)),40.),Z_PLANTS,p.y,1.,speed,screen);
  let tag=select(under.color.w,40.,alpha>.5);
  return ZonePixel(vec4f(mix(under.color.rgb,plant.color.rgb,alpha),tag),
    mix(under.dry,plant.dry,alpha),mix(under.wet,plant.wet,alpha),mix(under.matte,plant.matte,alpha));
}
