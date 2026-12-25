// Parameter patches use terrain samples gathered after the scan collision pass.
// Stalks and caps share the same tessellation and lighting pass.
struct Flora {
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,
 @location(1) uv:vec2f,
 @location(2) info:vec3f,
}
fn pigment(h:f32)->vec3f{return .52+.48*cos(h+vec3f(0.,-2.0944,2.0944));}
fn species(r:f32)->u32{
 let chosen=u32(g.caps.x);
 if(chosen!=7u){return chosen;}
 // Mixed grove draws from the seven natural species, skipping the mix itself.
 let pick=1u+u32(floor(7.*r));
 return select(pick,8u,pick==7u);
}
@vertex fn floraVS(@builtin(vertex_index) id:u32,@builtin(instance_index) idx:u32)->Flora{
 // Only the SHROOMZ window draws close enough to need these extra faces.
 let closeUp=g.mycelium.w>.5;
 let sides=select(10u,30u,closeUp);
 let rows=select(20.,40.,closeUp);
 let uv=(vec2f(f32(id/6u%sides),f32(id/(6u*sides)))+corner(id))/vec2f(f32(sides),rows);
 let t=uv.y;
 let a=2.*PI*uv.x;
 let ring=vec3f(cos(a),0.,sin(a));
 let j=idx;
 let seed=13.71*f32(j)+.7;
 let r=hash(seed);
 let root=g.roots[16u+j%16u];
 let time=g.eye.w;
 var p=root.xyz;
 var kind=2.;
  let scale=(.52+.84*r)*g.alien.y;
  let offset=hash(seed+7.)*6.28;
  p+=min(.064*floor(f32(j)/16.),abs(root.w))*vec3f(cos(offset),0.,sin(offset));
  if(f32(j)<g.alien.x){
   var cap=smoothstep(.55,.70,t);
   let typeId=species(r);
   let u=sat((t-.70)/.3);
   let edge=cos(u*PI*.5);
   var width=.39*edge;
   var rise=.24*sin(u*PI*.5);
   var stalk=.61;
   var girth=.048;
   switch typeId {
    case 1u:{width=.38*edge; rise=.19*sin(u*PI*.5)+.038*pow(u,5.); girth=.046+.04*exp(-abs(t-.45)*96.);}
    case 2u:{width=.176*pow(max(0.,1.-u),.65);rise=.36*u+.062*pow(u,6.);girth=.022;stalk=.68;}
    case 3u:{width=.47*edge;rise=.31*sin(u*PI*.5);girth=.08+.055*exp(-8.*t);}
    // The chanterelle's folds start at the cap. Its foot must stay level
    // even when the crown is tall and the grove is breathing.
    case 4u:{width=.48*(1.-u);rise=.21*cap-.21*u+.056*cos(a*6.+seed)*(1.-u)*cap;girth=.07;stalk=.45;}
    case 5u:{width=.235*edge;rise=.42*sin(u*PI*.5);girth=.032;stalk=.46;}
    case 6u:{width=.36*edge;rise=.13*sin(u*PI);stalk=.41;girth=.038;}
    case 8u:{
     // A short fluted stem, then a folded skirt and a tapered crown.
     let top=sat((t-.60)/.40);
     cap=smoothstep(.55,.63,t);
     width=.20*sqrt(max(0.,1.-top*top))*(1.-.26*top)*(.97+.06*sin(3.*a+13.*t+seed));
     rise=.54*top+.016*cap*(1.-top)*sin(4.*a+seed);
     stalk=.32;girth=.073+.006*sin(4.*a+seed);
    }
    default:{}
   }
   let wave=sin(a*5.+seed+time*1.34);
   let crown=g.shroomCrown;
   let stem=g.shroomStem;
   let dance=g.shroomDance;
   // Ordinary caps skip the extra trigonometry and keep their exact profile.
   if(all(crown==vec4f(1.,0.,0.,0.))&&all(stem==vec4f(1.,0.,0.,0.))&&all(dance.xy==vec2f(0.))){
    let radius=mix(girth*(1.23-.35*t),width*g.caps.y,cap);
    p+=scale*(ring*radius*(1.+.047*sin(a*5.+seed))+vec3f(.096*sin(3.*min(.55,t)+seed)*min(.55,t),stalk*g.caps.z*min(1.,t/.55)+.07*cap+rise+.043*g.mycelium.y*wave*width*cap,0.));
   }else{
    let beat=time*dance.z+2.*PI*(r-.5)*(1.-dance.w);
    let breath=dance.y*sin(beat);
    let open=1.+.22*breath;
    let brim=width*g.caps.y*open*(1.+.24*crown.w*cos(3.*a+seed));
    let tube=girth*(1.23-.35*t)*stem.x*(1.+1.3*stem.w*(1.-smoothstep(0.,.24,t)));
    let radius=mix(tube,brim,cap);
    let height=stalk*g.caps.z;
    let along=min(1.,t/.55);
    // Bend the center line, leaving the foot fixed. All of the cap follows
    // the last point of the curve, even as the stem sways.
    let lean=.55*stem.y+.29*dance.x*sin(beat*1.37);
    let turn=2.*PI*along;
    let curl=vec2f(1.-cos(turn),sin(turn)*sign(stem.z))*.14*abs(stem.z);
    let shift=stalk*min(g.caps.z,1.4)*(vec2f(lean*along*along,0.)+curl);
    let joint=height*along;
    var y=joint+.07*cap+rise*crown.x*(1.-.18*breath)+.043*g.mycelium.y*wave*width*cap;
    var shell=ring*radius*(1.+.047*sin(a*5.+seed));
    if(crown.z!=0.||crown.y!=0.){
     let tilt=crown.z*cap;
     let lift=y-joint+.46*crown.y*brim*cap;
     y=joint+max(shell.x*sin(tilt)+lift*cos(tilt),-.84*height);
     shell.x=shell.x*cos(tilt)-lift*sin(tilt);
    }
    p+=scale*(shell+vec3f(.096*sin(3.*min(.55,t)+seed)*min(.55,t)+shift.x,y,shift.y));
   }
  }else{
   kind=3.;
   let phase=seed+5.*t+time*1.1;
   let bulb=smoothstep(.76,.94,t)*(1.-smoothstep(.94,1.,t));
   p+=scale*(ring*(.046-.027*t+.111*bulb)+vec3f(.39*t*sin(phase),t*(1.32+r),.42*t*cos(phase)));
  }
 p+=fanVelocity(p)*.028*t*.38;
 p=warp(root.xyz+(p-root.xyz)*plantProgress(root.xyz,seed));
 return Flora(clip(p),p,uv,vec3f(kind,r,seed));
}
// Rotate about the gray axis so the underlying species markings survive.
fn capColor(rgb:vec3f,angle:f32,saturation:f32)->vec3f{
 if(angle==0.&&saturation==1.){return rgb;}
 let gray=vec3f(dot(rgb,vec3f(1./3.)));
 let rotated=(rgb-gray)*cos(angle)+cross(vec3f(.57735),rgb)*sin(angle);
 return clamp(gray+rotated*saturation,vec3f(0.),vec3f(1.));
}
// Fade the thinnest bands away as they approach a pixel in width.
fn capBand(phase:f32,span:f32)->f32{
 return smoothstep(-.18,.72,cos(phase))*(1.-smoothstep(1.5,6.28,span));
}
@fragment fn floraFS(v:Flora)->ZonePixel{
 let view=normalize(g.eye.xyz-v.p);
 let geom=cross(dpdx(v.p),dpdy(v.p));
 let pixel=fwidth(v.uv);
 let normal=normalize(geom+vec3f(1e-10));
 var n=normal*select(-1.,1.,dot(normal,view)>0.);
 let t=v.uv.y;
 let kind=v.info.x;
 let fine=noise(v.uv*vec2f(57.,143.));
 let grain=fract(t*36.+fine*.11+.095*sin(v.uv.x*16.));
 var albedo=vec3f(.23,.14,.064)*max(.16,.98+g.trunk.w*(fine*.41+.63*grain-.54));
 var glow=vec3f(0.);
 if(kind>=2.){
   let hue=g.alien.z+.64*(v.info.y-.5)+t*.84;
   let gill=pow(abs(cos(v.uv.x*PI*g.caps.w)),5.);
   let pulse=.79+.21*sin(g.eye.w*1.84*g.mycelium.z+v.info.z);
   var shine=pigment(hue+.37);
   let speck=smoothstep(.75,.88,noise(v.uv*vec2f(41.,23.)+v.info.y));
   let cap=smoothstep(.51,.66,t);
   albedo=mix(vec3f(.19,.14,.124),pigment(hue)*.48,cap);
   var mark=select(.1+.58*gill*(1.-smoothstep(.68,.76,t))+.75*speck*g.mycelium.x+exp(-abs(t-.702)*85.),.15+smoothstep(.79,.91,t)*1.4,kind==3.);
   if(kind==2.){
    let k=species(v.info.y);
    var paint=pigment(hue)*.48;
    let dots=sat(speck*g.mycelium.x);
    switch k {
     case 1u:{paint=mix(vec3f(.71,.43,.17),vec3f(.28,.079,.012),smoothstep(.73,.99,t));}
     case 2u:{paint=mix(vec3f(.22,.085,.014),vec3f(.79,.58,.29),smoothstep(.64,.92,t));}
     case 3u:{paint=mix(vec3f(.68,.023,.009),vec3f(.95,.84,.64),dots);}
     case 4u:{paint=vec3f(.98,.35,.022);}
     case 5u:{paint=vec3f(.66,.61,.56)*(.18+smoothstep(.67,.82,t+.056*gill));}
     case 6u:{paint=vec3f(.34,.076,.44);}
     case 8u:{
      // Staggered cells, warped around a whole turn to hide the seam.
      let a=2.*PI*v.uv.x;
      let cells=2.+round(.5*g.caps.w);
      let q=vec2f(cells*v.uv.x,4.9*t)+.13*sin(vec2f(24.*t+3.*a,6.*a-9.*t)+v.info.z)
           +.053*sin(vec2f(7.*a-42.*t,11.*a+21.*t)-v.info.z);
      let h=fract(q)-.5;
      let cell=select(h,h-.5*sign(h),dot(abs(h),vec2f(1.,3.))>1.);
      let side=dot(abs(cell),vec2f(.5,1.5));
      let distance=max(abs(cell.x),side)+.047*(fine-.5);
      let rim=smoothstep(.32,.49,distance);
      // Tilt the light-facing walls and leave the recessed pockets in shade.
      let slope=sign(cell)*select(vec2f(1.,0.),vec2f(.5,.866),side>abs(cell.x));
      let wall=vec3f(-sin(a)*slope.x,slope.y,cos(a)*slope.x);
      n=normalize(n-wall*cap*(.18+2.5*rim*(1.-rim)));
      paint=mix(vec3f(.065,.025,.008),vec3f(.76,.52,.27),rim);
      mark=.045+.9*rim+.32*dots;
     }
     default:{}
    }
    let dye=g.shroomDye;
    let pattern=g.shroomPattern;
    let flow=g.shroomFlow;
    let shift=dye.x+dye.z*sin(v.info.z)+g.eye.w*flow.z;
    paint=capColor(paint,shift,dye.y);
    shine=capColor(shine,shift,dye.y);
    let stalk=mix(vec3f(.62,.48,.34),paint,dye.w);
    if(pattern.x>0.||pattern.y>0.){
     let count=round(pattern.z);
     let climb=(t-.55)/.45;
     let drift=g.eye.w*flow.y;
     let rings=capBand(PI*count*climb-drift*4.,PI*count*pixel.y/.45);
     let stripes=capBand(count*(2.*PI*v.uv.x+flow.x*climb-drift),count*(2.*PI*pixel.x+abs(flow.x)*pixel.y/.45));
     let ink=max(pattern.x*rings,pattern.y*stripes);
     let accent=pigment(pattern.w);
     paint=mix(paint,accent,ink);
     shine=mix(shine,accent,ink);
     mark+=.74*ink;
    }
    if(flow.w!=0.){
     let band=cos((t-.59)*14.-sign(flow.w)*g.eye.w*1.7);
     mark+=abs(flow.w)*smoothstep(-.3,.95,band);
    }
    albedo=mix(stalk,paint,cap)*(.67+.4*fine+.11*gill)*(1.-.42*smoothstep(.61,.68,t)*(1.-smoothstep(.69,.72,t)));
   }
   glow=g.alien.w*shine*pow(max(.001,mark),g.living.x)*cap*pulse;
 }
 let light=shadow(v.p+n*.02);
 let lit=albedo*(skyTint()*(.24+.16*n.y)+lightColor()*light*(.34*sat(dot(g.sun.xyz,n))+leafGlint(n,view)))+lightColor()*light*ggx(n,view,.37,.036);
 return gradeSample(vec4f(atmospheric(v.p,gradeTarget(lit+glow,g.plantGrade)+rig(v.p,n,view,albedo,.42)+fireLight(v.p,n,view,albedo,.42)),34.+kind),
   Z_PLANTS,v.p.y,gradeRain(v.p.y),0.,v.pos.xy);
}
@vertex fn sporeVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Particle{
 let k=f32(i)*13.39;
 let t=fract(g.eye.w*(.12+.14*hash(k))+hash(k+.37));
 let p=g.roots[16u+i%16u].xyz+vec3f(sin(k+4.*t)*.52+t*g.physics.y, .42+2.3*t,cos(k+5.*t)*.72);
 return billboard(id,warp(p),vec2f(.014+.017*hash(k+3.)),0.,sin(PI*t),k);
}
@fragment fn sporeFS(p:Particle)->ZonePixel{
 return gradeSample(vec4f(pigment(g.alien.z+sin(p.attrs.z))*g.alien.w*3.4,p.attrs.y*exp(-dot(p.uv,p.uv)*4.)),
   Z_PLANTS,p.world.y,0.,0.,p.pos.xy);
}

// Two swept membranes meet a spindle body. Each trailing lobe scallops
// between finger bones and lags the shoulder through a wingbeat.
@vertex fn batVS(@builtin(vertex_index) id:u32,@builtin(instance_index) bird:u32)->Flora{
 let seed=17.31*f32(bird)+.4;
 let clock=g.eye.w*g.nocturne.x;
 let t=seed+clock*(.48+.54*hash(seed));
 let c=vec3f(-.4+sin(t)*5.8,2.1+hash(seed+2.)*3.2+.51*sin(t*3.+seed),3.2+cos(t)*3.4);
 let forward=normalize(vec3f(5.8*cos(t),1.5*cos(t*3.+seed),-3.4*sin(t)));
 let transverse=normalize(cross(forward,vec3f(0.,1.,0.)));
 let up=cross(transverse,forward);
 let batPart=id/144u;
 let uv=(vec2f(f32(id/6u%12u),f32((id%144u)/72u))+corner(id))/vec2f(12.,2.);
 var offset=vec3f(0.);
 if(batPart<2u){
   let x=uv.x;
   let sign=select(-1.,1.,batPart==1u);
   let flap=sin(clock*(24.+hash(seed)*11.)+seed-1.37*x);
   let span=x*(.87+.13*flap);
   let edge=.12+.28*sin(x*3.5)-.27*x*x;
   let chord=(.51+.13*sin(x*PI)-.21*abs(sin(x*4.*PI)))*sqrt(1.-x);
   offset=sign*transverse*span+up*(.63*flap*x+.17*sin(PI*x)-.06*uv.y)+forward*(edge-uv.y*chord);
 }else{
   let angle=uv.x*2.*PI;
   offset=forward*(uv.y-.5)*.68+(.025+.102*sin(PI*uv.y))*(up*sin(angle)+transverse*cos(angle));
 }
 let pos=warp(c+offset*g.nocturne.y*(.24+.18*hash(seed+5.)));
 return Flora(clip(pos),pos,uv,vec3f(f32(batPart),seed,0.));
}
@fragment fn batFS(v:Flora)->ZonePixel{
 let n=normalize(cross(dpdx(v.p),dpdy(v.p))+vec3f(.0000001));
 let view=normalize(g.eye.xyz-v.p);
 let skin=vec3f(.036,.013,.019)*(.43+.45*abs(sin(PI*4.*v.uv.x)));
 let edge=pow(1.-abs(dot(n,view)),3.);
 let c=skin*(.31+abs(dot(n,g.sun.xyz))*lightColor()*.27)+rig(v.p,n,view,skin,.52)+fireLight(v.p,n,view,skin,.5);
 return gradeSample(vec4f(atmospheric(v.p,c+edge*vec3f(.19,.073,.026)),42.),
   Z_PROPS,v.p.y,0.,0.,v.pos.xy);
}
