// The scene and the tank draw the same 288 quads per animal. Keep the
// swimming circuit and the body envelopes in step with tank-monitor.ts.
// Points are in the animal's frame: +Z forward, +Y toward its back.
struct MarinePoint {
  p:vec3f,
  normal:vec3f,
  skin:vec3f,
  part:f32,
}
struct MarinePixel {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) skin:vec3f,
  @location(3) @interpolate(flat) info:vec3f,
}

fn seaGrid(cell:u32,cornerUV:vec2f,across:u32,rows:u32)->vec2f{
  return (vec2f(f32(cell%across),f32(cell/across))+cornerUV)/vec2f(f32(across),f32(rows));
}

// A narrow wrist behind the belly and a higher shoulder behind the eye.
fn fishProfile(t:f32)->f32{
  return .146*(1.-t)+(.32+.98*t)*pow(max(0.,sin(PI*t)),.63);
}

fn reefFish(cell:u32,vertex:vec2f,phase:f32,seed:f32)->MarinePoint{
  let height=.113+.014*seed;
  var p=vec3f(0.);
  var n=vec3f(1.,0.,0.);
  var skin=vec3f(0.);
  var part=0.;
  if(cell<168u){
    let uv=seaGrid(cell,vertex,12u,14u);
    let t=uv.y;
    let a=2.*PI*uv.x;
    let section=vec2f(sin(a),cos(a));
    let width=fishProfile(t);
    let slope=(fishProfile(min(1.,t+.025))-fishProfile(max(0.,t-.025)))/.05;
    p=vec3f(section*vec2f(.074,height)*width,.62*t-.274);
    // Flex the operculum around its forward hinge with each breath.
    let breath=(.5+.5*sin(phase*.49))*exp(-pow(abs(t-.662)*14.,2.));
    p.x*=1.+.073*breath;
    n=normalize(vec3f(section.x,.074*section.y/height,-.074*slope/.62));
    skin=vec3f(t,p.y,p.x);
  }else if(cell<198u){
    // Two flexible lobes share a short caudal peduncle.
    let uv=seaGrid(cell-168u,vertex,10u,3u);
    let span=2.*uv.x-1.;
    p=vec3f(0.,span*(.018+.111*uv.y),-.246-uv.y*(.087+.075*span*span));
    skin=vec3f(uv,span);
    part=1.;
  }else if(cell<246u){
    // The dorsal and anal fins grow out of the moving spine.
    let dorsal=cell<222u;
    let uv=seaGrid((cell-198u)%24u,vertex,12u,2u);
    let root=mix(select(.47,.74,dorsal),.12,uv.x);
    let crest=sin(PI*uv.x)*select(.026,.041,dorsal);
    let h=height*fishProfile(root)*(.82+.18*uv.y)+crest*uv.y;
    p=vec3f(.009*uv.y*sin(phase+uv.x*3.),select(-h,h,dorsal),.62*root-.274-.053*uv.y);
    skin=vec3f(uv,0.);
    part=2.;
  }else{
    let uv=seaGrid((cell-246u)%21u,vertex,7u,3u);
    let side=select(-1.,1.,cell<267u);
    let flex=sin(.52*phase+1.3*uv.y);
    let reach=uv.y*(.081+.057*uv.x+.017*sin(PI*uv.x));
    let vane=(uv.x-.5)*(.031+.029*sin(PI*uv.y))*(1.-.36*uv.y);
    p=vec3f(side*(.059+uv.y*(.044+.019*flex)),vane-.011-.053*uv.y+.023*uv.y*uv.y,
      .134-reach-.016*uv.x);
    skin=vec3f(uv,0.);
    part=3.;
  }
  // The tip lags the base. The head barely moves on the return stroke.
  let weight=sat((.241-p.z)*1.57);
  let wave=phase+6.1*p.z;
  p.x+=.108*weight*weight*sin(wave);
  n.z-=n.x*.108*weight*(6.1*weight*cos(wave)-3.14*sin(wave));
  return MarinePoint(p,n,skin,part);
}

// A closed, lenticular wing section. The wave runs out to each tip while
// the leading edge rises ahead of the trailing edge.
fn mantaSection(s:f32,a:f32,phase:f32)->vec3f{
  let w=abs(s);
  let shoulder=smoothstep(.12,.46,w);
  let thickness=(.093-.055*shoulder)*(1.-w*w);
  let chord=(.462-.161*shoulder)*(1.-w*w);
  let mid=.062-.261*w*w;
  let rise=.315*w*w*sin(phase-2.36*w+.37*cos(a));
  return vec3f(1.072*s,rise+thickness*sin(a)+.031*(1.-w),mid+chord*cos(a));
}

fn mantaRay(cell:u32,vertex:vec2f,phase:f32)->MarinePoint{
  if(cell<192u){
    let uv=seaGrid(cell,vertex,24u,8u);
    let s=2.*uv.x-1.;
    let a=2.*PI*uv.y;
    let p=mantaSection(s,a,phase);
    let across=mantaSection(s+.009,a,phase)-mantaSection(s-.009,a,phase);
    let around=mantaSection(s,a+.03,phase)-mantaSection(s,a-.03,phase);
    let n=normalize(cross(across,around)+vec3f(0.,.0000001*sin(a),.0000001*cos(a)));
    return MarinePoint(p,n,vec3f(s,cos(a),sin(a)),0.);
  }
  if(cell<228u){
    let uv=seaGrid(cell-192u,vertex,6u,6u);
    let a=2.*PI*uv.x;
    let t=uv.y;
    let radius=.005+.025*(1.-t)*(1.-t);
    let n=vec3f(cos(a),sin(a),0.);
    let p=vec3f(.084*t*sin(phase-5.*t),.025-.071*t*t,-.34-.756*t);
    return MarinePoint(p+radius*n,n,vec3f(uv,0.),1.);
  }
  if(cell<276u){
    // The curled cephalic lobes are open channels either side of the mouth.
    let uv=seaGrid((cell-228u)%24u,vertex,6u,4u);
    let side=select(-1.,1.,cell<252u);
    let roll=uv.x*4.1-.86+.36*uv.y;
    let n=vec3f(side*cos(roll),-sin(roll),0.);
    let p=vec3f(side*(.166-.038*uv.y),.037-.074*uv.y,.394+.224*uv.y);
    return MarinePoint(p+n*(.065-.038*uv.y),n,vec3f(uv,0.),2.);
  }
  let uv=seaGrid(cell-276u,vertex,4u,3u);
  let p=vec3f(0.,.018+(.085+.051*sin(PI*uv.x))*uv.y,-.17-.183*uv.x-.085*uv.y);
  return MarinePoint(p,vec3f(1.,0.,0.),vec3f(uv,0.),3.);
}

fn moonJelly(cell:u32,vertex:vec2f,phase:f32,seed:f32)->MarinePoint{
  let pulse=sin(phase);
  let width=.311+.033*pulse;
  let height=.181-.029*pulse;
  var p=vec3f(0.);
  var n=vec3f(0.,1.,0.);
  var skin=vec3f(0.);
  var part=0.;
  if(cell<144u){
    let uv=seaGrid(cell,vertex,24u,6u);
    let a=2.*PI*uv.x;
    let along=1.86*uv.y;
    let radial=vec2f(cos(a),sin(a));
    let fold=cos(8.*a)*uv.y*uv.y;
    let radius=width*sin(along)*(1.+.023*fold);
    p=vec3f(radial.x*radius,height*cos(along)+.013*fold,radial.y*radius);
    n=normalize(vec3f(radial.x*height*sin(along),width*cos(along),radial.y*height*sin(along)));
    skin=vec3f(radial*sin(along),uv.y);
  }else if(cell<240u){
    // Four ruffled oral arms twist separately under the bell.
    let uv=seaGrid((cell-144u)%24u,vertex,4u,6u);
    let a=f32((cell-144u)/24u)*.5*PI;
    let t=uv.y;
    let curl=phase-6.*t+a;
    let angle=a+.81*t+.32*sin(curl);
    let spread=.039+.069*t+.026*sin(curl);
    let edge=2.*uv.x-1.;
    let frill=edge*(.044+.02*sin(15.*t+a))*(1.-t);
    p=vec3f(spread*cos(angle)-frill*sin(angle),.085-t*(.414+.061*cos(a)),
      spread*sin(angle)+frill*cos(angle)-.082*t*t);
    n=vec3f(cos(angle),0.,sin(angle));
    skin=vec3f(edge,t,angle);
    part=1.;
  }else{
    let strand=(cell-240u)/6u;
    let uv=seaGrid((cell-240u)%6u,vertex,1u,6u);
    let a=f32(strand)*.25*PI;
    let t=uv.y;
    let sway=.042*t*sin(phase-6.1*t+a);
    let radius=width*.982*(1.-.63*t)+sway;
    let band=(uv.x-.5)*(.006-.005*t);
    p=vec3f(radius*cos(a)+band,-.032-t*(.34+.32*hash(a+seed)),radius*sin(a)+band*cos(a)-.096*t*t);
    skin=vec3f(uv,t);
    part=2.;
  }
  // The current rocks the umbrella. Its trailing arms stay below it.
  let turn=(seed-.5)*1.58+.21*cos(.45*phase+4.*seed);
  let tilt=mat2x2f(cos(turn),sin(turn),-sin(turn),cos(turn));
  let bend=tilt*p.yz;
  let axis=tilt*n.yz;
  p=vec3f(p.x,bend.x,mix(bend.y,p.z,smoothstep(.08,.44,-p.y)));
  return MarinePoint(p,vec3f(n.x,axis),skin,part);
}

fn marineVertex(id:u32,i:u32)->MarinePixel{
  let k=f32(i)*4.71+.81;
  let r=hash(k);
  let time=g.eye.w*g.school.w;
  let kind=select(select(0.,1.,f32(i)>=g.school.x),2.,f32(i)>=g.school.x+g.school.y);
  let scale=g.diving.x*(.77+.46*r);
  let speed=select(.39+.23*r,.15+.04*r,kind==2.);
  let t=hash(k+13.)*2.*PI+time*speed*g.reef.w;
  let center=vec3f(-.53,g.diving.z*(-.84-.54*hash(k+3.)),g.diving.w);
  let path=vec3f(.77+1.59*hash(k+2.),0.,1.24+1.11*hash(k+4.))*g.diving.y;
  var p=center+path*vec3f(cos(t),0.,sin(t));
  p.y=min(-.16,p.y+.085*sin(t*3.+k));
  p.y=min(p.y,-.02-scale*select(.17,.36,kind>0.));
  let forward=normalize(path*vec3f(-sin(t),0.,cos(t)));
  let side=vec3f(forward.z,0.,-forward.x);
  let beat=g.reef.z*time;
  var body:MarinePoint;
  if(kind==0.){
    body=reefFish(id/6u,corner(id),beat*(6.3+3.*r)+k,r);
  }else if(kind==1.){
    body=mantaRay(id/6u,corner(id),beat*2.62+k);
  }else{
    body=moonJelly(id/6u,corner(id),beat*2.6+k,r);
  }
  let roll=select(.137*sin(t*2.+k),0.,kind>0.);
  let basis=mat3x3f(side*cos(roll)+vec3f(0.,sin(roll),0.),vec3f(0.,cos(roll),0.)-side*sin(roll),forward);
  p=warp(p+scale*(basis*body.p));
  return MarinePixel(clip(p),p,basis*body.normal,body.skin,vec3f(kind,r,body.part));
}

@vertex fn marineVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->MarinePixel{
  return marineVertex(id,i);
}
@vertex fn jellyVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->MarinePixel{
  return marineVertex(id,i+u32(g.school.x+g.school.y));
}

// Scale rows overlap and alternate by half a scale. Fade fine detail at
// tank size, where a single pixel may already contain several rows.
fn fishSkin(s:vec3f,part:f32,tint:vec3f,pixel:f32,glint:f32)->vec3f{
  let x=s.x;
  let y=s.y;
  let fin=tint*vec3f(1.04,1.19,.91)+vec3f(.044,.061,.022);
  if(part>0.){
    let rays=.76+.24*cos(68.*x+2.1*y);
    let thin=smoothstep(.68,1.,y);
    let strength=select(.48,1.,part==1.);
    return mix(vec3f(.26,.337,.354),fin,strength)*mix(.84,rays,1.-smoothstep(.016,.07,pixel))
      *(.84+.34*y)*(1.-.34*thin);
  }
  let backbone=.007+.021*sin(PI*x);
  let row=(y-.36*backbone)*86.;
  let cell=vec2f(x*49.+.5*floor(row),row);
  let scale=fract(cell)-.5;
  let arc=abs(length((scale+vec2f(.21,0.))*vec2f(1.,.81))-.48);
  let detail=(1.-smoothstep(.004,.022,pixel))*smoothstep(.1,.28,x)*(1.-smoothstep(.61,.71,x));
  let fleck=noise(floor(cell)*2.);
  let shimmer=(.27*fleck+.33*exp(-arc*18.)-.211)*detail;
  let back=smoothstep(-.07,.109,y+.012*cos(5.*x));
  let silver=mix(vec3f(.52,.67,.74),vec3f(.019,.063,.104),back);
  let streak=exp(-abs(y-backbone)*144.);
  let bars=cos(53.*x+.9*sin(24.*y));
  var paint=silver*(1.+shimmer+.055*bars)+tint*(.029+.101*streak);
  paint=mix(paint,fin,.89*(1.-smoothstep(.03,.24,x))+.08*back);
  let gill=x-(.642+.062*cos(23.*y));
  paint*=1.-.62*exp(-abs(gill)*133.)*(1.-smoothstep(.044,.084,abs(y)));
  let lip=abs(y+.012-.094*(x-.94));
  paint*=1.-.81*smoothstep(.87,.941,x)*exp(-lip*313.);
  let eye=vec2f(.62*(x-.827),y-.028);
  let radius=length(eye);
  let aa=clamp(pixel*.29,.0008,.011);
  let iris=mix(vec3f(.18,.104,.043),vec3f(.98,.78,.34),sat(.5-20.*eye.y));
  let pupil=mix(vec3f(.003,.008,.013),iris,smoothstep(.015-aa,.015+aa,radius));
  let socket=mix(pupil,vec3f(.014,.031,.038),smoothstep(.021-aa,.021+aa,radius));
  paint=mix(socket,paint,smoothstep(.026-aa,.026+aa,radius));
  let sparkle=exp(-220.*length(eye-vec2f(.006,.008)));
  return paint+vec3f(1.7)*sparkle+vec3f(.54,.76,.86)*glint*(.29+.85*detail*fleck);
}

fn mantaSkin(s:vec3f,part:f32,seed:f32,pixel:f32)->vec3f{
  let slate=vec3f(.014,.032,.057);
  let cream=vec3f(.59,.65,.62);
  if(part>0.){
    return mix(slate,cream,select(0.,.77*smoothstep(.32,.86,s.x),part==2.));
  }
  let w=abs(s.x);
  let front=s.y;
  let grain=noise(s.xy*vec2f(142.,43.)+seed);
  let freckles=noise(s.xy*vec2f(59.,19.)+seed*29.);
  let fleck=smoothstep(.75,.91,freckles)*(1.-smoothstep(.009,.046,pixel));
  let band=abs(front-.46+.48*w);
  let shoulder=smoothstep(.1,.195,w)*(1.-smoothstep(.24,.57,w))*(1.-smoothstep(.08,.37,band));
  let dorsal=mix(slate,vec3f(.39,.52,.53),.76*shoulder+.13*fleck);
  let chin=1.-smoothstep(.19,.87,w-.09*front);
  let gill=abs(fract(5.3*(front+.33*w*w))-.5);
  let slits=(1.-smoothstep(.031,.14,gill))*smoothstep(.035,.085,w)
    *(1.-smoothstep(.12,.172,w))*(1.-smoothstep(.42,.52,abs(front-.1)));
  let belly=mix(slate,cream,chin*(1.-.68*slits-.69*fleck));
  var paint=mix(belly,dorsal,smoothstep(-.22,.05,s.z));
  let lip=length(vec2f(w*7.3,(s.z+.21)*2.94));
  let mouth=smoothstep(.79,.94,front);
  paint=mix(paint,cream,mouth*(1.-smoothstep(1.,1.21,lip)));
  paint=mix(paint,vec3f(.005,.009,.016),mouth*(1.-smoothstep(.81,.96,lip)));
  let eye=length(vec2f(1.1*(w-.192),.105*(s.z-.08)));
  paint=mix(paint,vec3f(.004,.009,.015),smoothstep(.78,.93,front)*(1.-smoothstep(.012,.024,eye)));
  return paint*(.87+.23*grain);
}

// The horseshoe organs and radial canals show through the dome.
fn moonSkin(s:vec3f,part:f32,tint:vec3f,edge:f32,pixel:f32)->vec3f{
  if(part==2.){return mix(tint,vec3f(.45,.76,1.),.57)*(.22-.14*s.z);}
  if(part==1.){
    let lace=noise(vec2f(s.x*4.+s.z,s.y*58.));
    let fringe=exp(-6.*(1.-abs(s.x)));
    return mix(tint,vec3f(.57,.85,1.),.61)*(.078+.137*lace+.18*fringe)*(1.-.58*s.y);
  }
  let radius=length(s.xy);
  let a=atan2(s.y,s.x+1e-6);
  let quarters=abs(s.xy);
  let tube=vec2f(max(quarters.x,quarters.y),min(quarters.x,quarters.y));
  let organ=length((tube-vec2f(.27,0.))*vec2f(.86,1.));
  let rings=exp(-abs(organ-.134)*39.)*smoothstep(.099,.177,tube.x);
  let canals=pow(abs(cos(16.*a+.48*sin(9.*radius+8.*a))),12.);
  let forks=pow(abs(cos(48.*a+1.21*sin(5.*radius+16.*a))),8.);
  let veins=(.093*canals+.081*forks*smoothstep(.58,.89,radius))
    *smoothstep(.18,.59,radius)*(1.-smoothstep(.025,.14,pixel));
  let rim=exp(-abs(s.z-.953)*46.);
  let dust=noise(s.xy*88.);
  let gel=vec3f(.014,.048,.081)+tint*(.023+.086*edge+.03*dust);
  let pearl=mix(tint,vec3f(.77,.92,1.),.49);
  return gel+pearl*(.57*rings+.053*exp(-organ*5.)+veins+.37*rim+.15*edge*edge);
}

fn marineLight(v:MarinePixel,transmit:bool)->ZonePixel{
  let view=normalize(g.eye.xyz-v.p);
  let pixel=max(fwidth(v.skin.x),fwidth(v.skin.y));
  let kind=v.info.x;
  let seed=v.info.y;
  let part=v.info.z;
  let surface=normalize(cross(dpdx(v.p),dpdy(v.p))+vec3f(1e-10));
  let normal=normalize(v.normal+vec3f(1e-8));
  let facing=select(normal,surface,kind==0.&&part>0.);
  let n=select(-facing,facing,dot(facing,view)>0.);
  let edge=1.-sat(dot(n,view));
  let halfVector=normalize(view+g.sun.xyz+vec3f(.0001));
  let shine=pow(sat(dot(n,halfVector)),37.);
  let tint=pigment(g.reef.x+.47*(seed-.5));
  let shade=shadow(v.p);
  let sky=skyTint()*(.19+.21*sat(n.y+.44));
  let sun=lightColor()*shade*(.064+.19*sat(dot(n,g.sun.xyz)));
  var lit=vec3f(0.);
  if(kind==0.){
    let scales=fishSkin(v.skin,part,tint,pixel,shine);
    let iridescence=.5+.5*cos(vec3f(1.9,3.7,5.8)+edge*17.+v.skin.x*35.);
    lit=iridescence*edge*edge*.085+scales*(sky+sun+.12)+vec3f(.061,.102,.117)*edge*edge;
    lit+=g.reef.y*(scales*.16+tint*(.024+.079*edge));
  }else if(kind==1.){
    let hide=mantaSkin(v.skin,part,seed,pixel);
    lit=hide*(sky+sun+.15)+vec3f(.11,.18,.21)*(.51*edge*edge+.48*shine);
    lit+=g.reef.y*tint*(.024+.19*edge*edge+.055*hide.b);
  }else{
    let gel=moonSkin(v.skin,part,tint,edge,pixel);
    lit=gel*(.38*sky+.18*sun+.37+.53*g.reef.y)+.094*shine;
  }
  var coverage=44.+kind;
  if(transmit){
    // The scene pass blends over fish, reef and lake bed. The tank has
    // its own opaque ID pass and composites against a separate backdrop.
    let density=sat(dot(lit,vec3f(.34,.58,.08))*2.9);
    coverage=select(.21+.31*edge+.46*density,.51+.38*density,part>0.);
    lit*=1.36;
  }
  return gradeSample(vec4f(atmospheric(v.p,lit),coverage),Z_PROPS,v.p.y,1.,0.,v.pos.xy);
}
@fragment fn marineFS(v:MarinePixel)->ZonePixel{
  return marineLight(v,false);
}
@fragment fn jellyFS(v:MarinePixel)->ZonePixel{
  return marineLight(v,true);
}
