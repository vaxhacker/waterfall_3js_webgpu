// Parameter patches use terrain samples gathered after the scan collision pass.
// Stalks, fronds and caps share the same tessellation and lighting pass.
struct Flora {
 @builtin(position) pos:vec4f,
 @location(0) p:vec3f,
 @location(1) uv:vec2f,
 @location(2) info:vec3f,
}
fn pigment(h:f32)->vec3f{return .52+.48*cos(h+vec3f(0.,-2.0944,2.0944));}
fn species(r:f32)->u32{return select(u32(g.caps.x),1u+u32(floor(6.*r)),g.caps.x==7.);}
@vertex fn floraVS(@builtin(vertex_index) id:u32,@builtin(instance_index) idx:u32)->Flora{
 let uv=(vec2f(f32(id/6u%10u),f32(id/60u))+corner(id))/vec2f(10.,20.);
 let t=uv.y;
 let a=2.*PI*uv.x;
 let ring=vec3f(cos(a),0.,sin(a));
 let pieces=1u+u32(g.crown.x);
 let palmCount=u32(g.wild.x)*pieces;
 let stem=idx%pieces;
 let palm=idx<palmCount;
 let j=select(idx-palmCount,idx/pieces,palm);
 let seed=13.71*f32(j)+.7;
 let r=hash(seed);
 let root=g.roots[select(16u+j%16u,j,palm)];
 let time=g.eye.w*select(1.,g.frond.w,palm);
 var p=root.xyz;
 var kind=0.;
 let gust=(sin(time*1.85+seed)+.47*sin(4.3*time+p.z))*g.forest.w*g.frond.z;
 if(palm){
  let h=(2.8+1.7*r)*g.wild.y;
  let v=select(1.,t,stem==0u);
  p+=vec3f(-root.w*h*g.wild.z*(v-.65*g.trunk.z*v*(1.-v))+.07*gust*v*v,h*v,.31*sin(4.*v+seed)*v);
  if(stem==0u){
   p+=ring*g.trunk.x*(.146*(1.-g.trunk.y*t)+.084*exp(-12.*t))*(1.+.054*g.trunk.w*sin(t*105.));
  }else{
   kind=1.;
   let angle=seed+f32(stem)*2.39996+g.leafColor.w;
   let axis=vec3f(cos(angle),0.,sin(angle));
   let side=vec3f(-axis.z,0.,axis.x);
   let arch=f32(stem)/g.crown.x;
   let u=uv.x*2.-1.;
   let reach=g.crown.y*g.wild.y*(1.18+.43*hash(angle)+.83*arch);
   let leaf=g.crown.z*sin(PI*t)*(.32+.14*arch);
   p+=axis*t*reach+side*u*leaf;
   p.y+=g.wild.y*(t*(1.95-.67*arch)-g.crown.w*t*t*(.96+1.48*arch))-.48*abs(u)*leaf;
   p+=vec3f(.14*gust,.1*sin(angle+time*3.)*g.forest.w*g.frond.z,.084*gust)*t*t;
  }
 }else{
  let scale=(.52+.84*r)*g.alien.y;
  let offset=hash(seed+7.)*6.28;
  p+=.064*floor(f32(j)/16.)*vec3f(cos(offset),0.,sin(offset));
  if(f32(j)<g.alien.x){
   kind=2.;
   let v=sat((t-.55)/.45);
   let cap=smoothstep(.55,.70,t);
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
    case 4u:{width=.48*(1.-u);rise=.21*cap-.21*u+.056*cos(a*6.+seed)*(1.-u);girth=.07;stalk=.45;}
    case 5u:{width=.235*edge;rise=.42*sin(u*PI*.5);girth=.032;stalk=.46;}
    case 6u:{width=.36*edge;rise=.13*sin(u*PI);stalk=.41;girth=.038;}
    default:{}
   }
   let wave=sin(a*5.+seed+time*1.34);
   let radius=mix(girth*(1.23-.35*t),width*g.caps.y,cap);
   p+=scale*(ring*radius*(1.+.047*sin(a*5.+seed))+vec3f(.096*sin(3.*min(.55,t)+seed)*min(.55,t),stalk*g.caps.z*min(1.,t/.55)+.07*cap+rise+.043*g.mycelium.y*wave*width*cap,0.));
  }else{
   kind=3.;
   let phase=seed+5.*t+time*1.1;
   let bulb=smoothstep(.76,.94,t)*(1.-smoothstep(.94,1.,t));
   p+=scale*(ring*(.046-.027*t+.111*bulb)+vec3f(.39*t*sin(phase),t*(1.32+r),.42*t*cos(phase)));
  }
 }
 p+=fanVelocity(p)*.028*t*select(.38,1.,kind==1.);
 p=warp(root.xyz+(p-root.xyz)*plantProgress(root.xyz,seed));
 return Flora(clip(p),p,uv,vec3f(kind,r,seed));
}
@fragment fn floraFS(v:Flora)->ZonePixel{
 let view=normalize(g.eye.xyz-v.p);
 let geom=cross(dpdx(v.p),dpdy(v.p));
 let normal=normalize(geom+vec3f(1e-10));
 let n=normal*select(-1.,1.,dot(normal,view)>0.);
 let t=v.uv.y;
 let x=abs(v.uv.x*2.-1.);
 let phase=(t-.094*x)*g.frond.y+x*.11*sin(t*63.);
 let ribPitch=fwidth(phase)*g.sampling.x;
 let bladePitch=max(.0001,fwidth(v.uv.x)*2.*g.sampling.x);
 let ribVisibility=1.-smoothstep(.13,.76,ribPitch);
 let kind=v.info.x;
 let fine=noise(v.uv*vec2f(57.,143.));
 let grain=fract(t*36.+fine*.11+.095*sin(v.uv.x*16.));
 var albedo=vec3f(.23,.14,.064)*max(.16,.98+g.trunk.w*(fine*.41+.63*grain-.54));
 var glow=vec3f(0.);
 if(kind==1.){
   let rib=fract(phase);
   if(x>.042 && (rib<(.025+.24*x*x)*ribVisibility*g.frond.x || t<.035)){discard;}
   albedo=mix(vec3f(.016,.094,.008),vec3f(.18,.37,.026),sat(.28*sqrt(t)+.32*v.info.y+.22*fine+.13*ribVisibility*cos(rib*6.28)));
   albedo*=.65+.42*abs(n.y)+.65*exp(-x*64.);
   let tint=g.leafColor.x;
   albedo*=vec3f(1.-.63*tint,1.,max(.1,1.+1.69*tint));
   let dry=smoothstep(1.07-g.leafColor.y*.91,1.18-g.leafColor.y*.63,t+.12*(fine-.5));
   albedo=mix(albedo,vec3f(.38,.174,.023)*(.46+.76*fine),dry);
   glow=albedo*lightColor()*.22*g.leafColor.z*sat(dot(-n,g.sun.xyz));
 }else if(kind>=2.){
   let hue=g.alien.z+.64*(v.info.y-.5)+t*.84;
   let gill=pow(abs(cos(v.uv.x*PI*g.caps.w)),5.);
   let pulse=.79+.21*sin(g.eye.w*1.84*g.mycelium.z+v.info.z);
   let speck=smoothstep(.75,.88,noise(v.uv*vec2f(41.,23.)+v.info.y));
   let cap=smoothstep(.51,.66,t);
   albedo=mix(vec3f(.19,.14,.124),pigment(hue)*.48,cap);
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
     default:{}
    }
    albedo=mix(vec3f(.62,.48,.34),paint,cap)*(.67+.4*fine+.11*gill)*(1.-.42*smoothstep(.61,.68,t)*(1.-smoothstep(.69,.72,t)));
   }
   let mark=select(.1+.58*gill*(1.-smoothstep(.68,.76,t))+.75*speck*g.mycelium.x+exp(-abs(t-.702)*85.),.15+smoothstep(.79,.91,t)*1.4,kind==3.);
   glow=g.alien.w*pigment(hue+.37)*pow(max(.001,mark),g.living.x)*cap*pulse;
 }
 let light=shadow(v.p+n*.02);
 let lit=albedo*(skyTint()*(.24+.16*n.y)+lightColor()*light*(.34*sat(dot(g.sun.xyz,n))+leafGlint(n,view)))+lightColor()*light*ggx(n,view,.37,.036);
 var surface=lit+glow;
 if(kind<2. && g.neonPalm.x>0.){
   // Blade edges live in leaf UVs. Bark rings live on the trunk, which
   // has a periodic UV seam and needs a view-dependent silhouette instead.
   let width=g.neonPalm.w;
   let edge=exp(-max(0.,(1.-x)/bladePitch-.24*width)/(.57*width));
   let spine=exp(-x/(.72*bladePitch*width));
   let thread=wireStroke(phase,ribPitch,.5*width)*g.neonPalm.z;
   let bark=sat(1.4-3.9*abs(dot(n,view))/width);
   let line=select(bark+.32*thread,edge+.61*spine+.48*thread,kind==1.);
   let ink=mix(phosphor(g.neonPalm.y),phosphor(g.neonHue.y),sat(edge));
   surface=luminous(surface,ink,.62*sat(line),g.neonPalm.x);
 }
 return gradeSample(vec4f(atmospheric(v.p,gradeTarget(surface,g.plantGrade)+rig(v.p,n,view,albedo,.42)+fireLight(v.p,n,view,albedo,.42)),34.+kind),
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
