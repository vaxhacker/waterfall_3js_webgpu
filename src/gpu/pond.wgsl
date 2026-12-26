fn pondTurn(a:f32)->mat2x2f{
  return mat2x2f(vec2f(cos(a),-sin(a)),vec2f(sin(a),cos(a)));
}

fn pondGrid(index:u32,columns:u32,rows:u32)->vec2f{
  return vec2f(f32(index/(rows+1u))/f32(columns),f32(index%(rows+1u))/f32(rows));
}

fn pondView(p:vec3f)->vec3f{
  return normalize(g.eye.xyz*vec3f(1.,1.-2.*g.detail.z,1.)-p);
}

fn pondLight(p:vec3f,normal:vec3f,paint:vec3f,rough:f32,ao:f32,transmit:f32)->vec3f{
  return pondLightAt(p,normal,paint,rough,ao,transmit,normalize(g.eye.xyz-p));
}

fn pondLightAt(p:vec3f,normal:vec3f,paint:vec3f,rough:f32,ao:f32,transmit:f32,v:vec3f)->vec3f{
  let n=normal*select(-1.,1.,dot(normal,v)>=0.);
  let facing=dot(n,g.sun.xyz);
  let mu=sat(dot(n,v));
  let day=lightColor()*shadow(p+n*.004);
  let bounce=vec3f(.158,.164,.134)*(.76+.24*n.y);
  let hemi=skyTint()*(.31+.15*n.y)*(.33+.67*g.ambient.x)+bounce*.87;
  let scatter=.31*max(.0,facing)+transmit*(.12+.22*max(0.,-facing));
  let light=paint*(hemi+day*scatter)+rig(p,n,v,paint,rough)+fireLight(p,n,v,paint,rough);
  let sky=environment(reflect(-v,n),rough);
  let shine=sky*schlick(.025,mu)*(.83-.53*rough)+day*ggx(n,v,rough,.029)*.57;
  return light*ao+shine*sqrt(ao);
}

// A frog depresses the middle of its leaf. The same displacement under
// the toes prevents them from skimming above a bent pad after a landing.
fn padLoad(i:u32)->vec2f{
  if(i>=12u||i%6u>=u32(g.pondLife.z)){return vec2f(0.);}
  let leap=g.pondLeaps[i%6u];
  let weight=select(1.-leap.x,leap.x,i>=6u)*(1.-smoothstep(.0,.068,abs(leap.z)));
  let pulse=max(0.,leap.w*select(1.,-1.,i>=6u));
  return vec2f(weight,pulse*pulse*sin((1.-pulse)*19.));
}

fn padLevel(r:f32,radius:f32,load:vec2f)->f32{
  let weight=load.x*(.012+.036*load.y);
  return .0046+radius*(.019+.014*smoothstep(.05,.36,r)-weight*(1.-.95*r));
}

// Use the same leaf shape for the blade and its rider's feet. Curl is
// negligible in the center and rises as the sixth power toward the edge.
fn padRotation(phase:f32)->f32{
  return phase*13.+.048*sin(1.17*g.eye.w+phase);
}

fn padExtent(phase:f32)->vec2f{
  return vec2f(.92+.09*sin(phase*4.),1.+.04*cos(phase*7.));
}

fn padSize(theta:f32,phase:f32)->f32{
  return 1.+.027*sin(theta*3.+phase)+.026*cos(theta*5.-phase)+.009*sin(theta*11.+phase*4.);
}

fn padGap(seed:f32,r:f32)->f32{
  return .016+(.028+.16*seed)*r+.213*pow(r,14.);
}

fn padBend(theta:f32,phase:f32,tuck:f32,r:f32)->f32{
  let ridges=.54*sin(theta*3.+phase)+.36*sin(theta*5.-phase)+.1*sin(12.*theta);
  let curl=g.pondLeaf.y*(.48+.52*sin(17.*phase)*sin(17.*phase));
  return curl*(.057+.051*ridges+.083*tuck)*pow(r,6.);
}

struct Pad {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec4f, // flat leaf coords, radius, polar angle
  @location(3) info:vec4f, // seed, orientation, side wall, frog weight
  @location(4) cargo:vec4f, // frog coordinates, sunlit displacement
}

@vertex fn padVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Pad{
  let root=g.pondSites[i];
  let rows=6u+3u*u32(g.pondFlower.w);
  let u=f32(id/(rows+1u))/g.pondFrog.w;
  let j=id%(rows+1u);
  // A cosine distribution adds rings at the tightest turn of the lobes.
  let r=sin(.5*PI*min(1.,f32(j)/f32(rows-1u)));
  let edge=select(0.,1.,j==rows);
  let seed=root.w;
  let phase=seed*2.*PI;
  let rotation=padRotation(phase);
  let turn=pondTurn(rotation);
  // The sinus reaches nearly to the petiole. Flare both lobes outwards
  // where the blade rounds the ends of the cleft.
  let gap=padGap(seed,r);
  let theta=(2.*u-1.)*(PI-gap);
  let radial=vec2f(sin(theta),cos(theta));
  let size=padSize(theta,phase);
  let tuck=smoothstep(2.45,PI,abs(theta));
  let extent=padExtent(phase);
  var local=vec2f(0.,-.154)+r*(radial*size*extent+vec2f(0.,.157+.157*tuck));
  let world=turn*local;
  let xz=root.xy+world*root.z;
  let swell=floatingSurface(xz);
  let bend=padBend(theta,phase,tuck,r);
  let load=padLoad(i);
  let y=padLevel(r,root.z,load)+root.z*(bend-.011*edge);
  let p=warp(vec3f(xz.x,swell.x+y,xz.y));
  // Angular slope of the ridges in padBend. Resolve the cross slope
  // at the curled rim without displacing the rider's contact points.
  let dr=1./max(.01,r);
  let wave=1.62*cos(theta*3.+phase)+1.8*cos(theta*5.-phase)+1.2*cos(12.*theta);
  let curl=g.pondLeaf.y*(.48+.52*sin(17.*phase)*sin(17.*phase));
  let lateral=.051*wave*curl*pow(r,5.);
  let slope=swell.yz+turn*(radial*(6.*bend*dr+.05*(1.-r))+vec2f(radial.y,-radial.x)*lateral);
  let n=normalize(vec3f(-slope.x,1.,-slope.y));
  let wall=vec3f(world.x,.18,world.y);
  let norm=normalize(mix(n,wall,edge));
  var frog=vec4f(0.);
  if(load.x>0.){
    let trip=g.pondLeaps[i%6u];
    let home=g.pondSites[i%6u];
    let away=g.pondSites[i%6u+6u];
    let toLocal=pondTurn(-trip.y);
    let rider=mix(home.xy,away.xy,trip.x)-root.xy;
    let fromBody=toLocal*(world*root.z-rider)/frogLength(home.w);
    let offset=toLocal*g.sun.xz*.161/max(.44,g.sun.y);
    frog=vec4f(fromBody,fromBody+offset);
  }
  var pos=clip(p);
  if(root.z<=0.){pos=vec4f(2.,2.,2.,1.);}
  return Pad(pos,p,norm,vec4f(local,r,theta),vec4f(seed,rotation,edge,load.x),frog);
}

fn veinWidth(distance:f32,width:f32,pixel:f32)->f32{
  return (1.-smoothstep(max(0.,width-pixel),width+pixel,abs(distance)))*min(1.,width/pixel);
}

// A bead's footprint darkens the wax. Its spherical cap reflects the sky
// and places a narrow caustic on the light-facing side of the footprint.
fn padDew(q:vec2f,pixel:f32,seed:f32)->vec4f{
  let f=q*5.64+seed*73.;
  let cell=floor(f);
  let pattern=textureSampleLevel(grain,linear,(cell+.5)/512.,0.);
  let radius=.048+.145*pattern.z*pattern.z;
  let d=(fract(f)-.26-.48*pattern.xy)*vec2f(.92+.19*pattern.y,1.07-.16*pattern.x)/radius;
  let r=length(d);
  let pitch=pixel*5.64/radius;
  let keep=smoothstep(.0,.15,g.pondLeaf.w-pattern.w)*(1.-smoothstep(.45,2.,pitch));
  let mask=(1.-smoothstep(1.-pitch,1.+pitch,r))*keep;
  return vec4f(d,mask,keep*exp(-2.3*dot(d-vec2f(.14,.48),d-vec2f(.14,.48))));
}

// At macro distances the free tips shade the pad independently. Each
// short segment runs from a knuckle to the flattened end of the digit.
fn toeShadow(d:vec2f,base:f32,tip:vec2f)->f32{
  let q=d-vec2f(base,0.);
  let v=q-tip*clamp(dot(q,tip)/dot(tip,tip),.0,.95);
  return dot(v,v);
}

fn frogFeet(p:vec2f)->f32{
  var distance2=1.;
  if(p.y>.214&&p.y<.47&&p.x>.13&&p.x<.50){
    let d=p-vec2f(.302,.255);
    distance2=min(min(toeShadow(d,-.0275,vec2f(-.085,.065)),toeShadow(d,-.009,vec2f(-.025,.144))),
                  min(toeShadow(d,.009,vec2f(.077,.16)),toeShadow(d,.0275,vec2f(.121,.046))));
  }else if(p.y>-.22&&p.y<.049&&p.x>.3&&p.x<.63){
    let d=p-vec2f(.418,-.17);
    distance2=min(toeShadow(d,-.0275,vec2f(-.04,.096)),
                  min(min(toeShadow(d,-.014,vec2f(-.004,.145)),toeShadow(d,.0,vec2f(.065,.178))),
                      min(toeShadow(d,.014,vec2f(.151,.144)),toeShadow(d,.0275,vec2f(.129,.028)))));
  }
  return 1.-smoothstep(.000046,.00094,distance2);
}

@fragment fn padFS(v:Pad)->ZonePixel{
  let q=v.local.xy;
  let r=v.local.z;
  let a=v.local.w;
  let seed=v.info.x;
  let view=normalize(g.eye.xyz-v.p);
  let turn=pondTurn(v.info.y);
  let px=max(.0002,max(length(dpdx(q)),length(dpdy(q)))*g.sampling.x*.69);
  let fine=1.-smoothstep(.015,.079,px);
  let age=g.pondLeaf.z*(.36+.93*hash(seed*63.+5.));
  let oldLeaf=smoothstep(.26,.8,age);
  let grainCoord=q+37.*seed;
  let marble=fbm(grainCoord*5.1);
  let marks=noise(grainCoord*18.);
  let speck=mix(.5,noise(grainCoord*51.),fine);
  // Weathering collects in uneven islands, with dark sunken centres
  // and dry margins. All coordinates stay attached to the blade.
  let surface=textureSampleLevel(grain,linear,grainCoord*131./512.,0.);
  let pores=(surface.x-.5)*(1.-smoothstep(.003,.013,px));
  let stain=.36*marks+.27*speck+.32*marble+.22*age+.18*pores;
  let rust=smoothstep(.731,.877,stain)*smoothstep(.0,.24,age);
  let edge=1.-r;
  let bite=smoothstep(.63,.89,.44*marks+.29*marble+.27*speck)*oldLeaf;
  if(edge<.051*bite||stain*age>1.02){discard;}
  // Ribs fan around the petiole. Each lane has its own branch spacing
  // and the small cross veins return to the network on either side.
  let count=12.+floor(5.*seed);
  let lane=a*count/(2.*PI)+.145*sin(4.*r+3.*a)+.14*sin(5.*a+seed*24.)+.096*(marble-.5);
  let rib=floor(lane+.5);
  let gap=lane-rib;
  let arc=2.*PI*r/count;
  let major=veinWidth(gap*arc,.0019+.0055*(1.-r),px);
  let curve=abs(gap)*1.76-.87*gap*gap;
  let spread=.083*sin(5.*a+18.*r)+.21*(marble-.5)+.068*(marks-.5);
  let rate=8.8+1.68*sin(19.*seed+rib*1.53);
  let limb=rate*r-curve+spread;
  let twig=fract(limb+.5)-.5;
  let fork=veinWidth(twig/rate,.0029,px);
  let cells=veinWidth((fract(3.4*gap+.38*twig+spread)-.5)*arc/3.4,.0016,px);
  let split=(fork+cells*.43)*smoothstep(.11,.39,r)*(1.-smoothstep(.318,.5,abs(gap)));
  let base=.76+.46*marble+.24*(marks-.5)+.21*(speck-.5)+.12*pores;
  let tint=g.pondLeaf.x+.44*(seed-.5)+.42*(marble-.5)-.27*oldLeaf;
  let pigment=pondHue(tint);
  let lightness=(.098+.084*hash(seed*78.4))*(.81+.15*r+.24*r*r);
  var paint=base*(vec3f(.032,.033,.022)+pigment*lightness);
  let amber=oldLeaf*smoothstep(.86,1.16,r+.15*marks);
  let oxidized=mix(vec3f(.245,.105,.023),vec3f(.053,.017,.009),smoothstep(.79,.87,stain));
  paint=mix(paint,oxidized*base,sat(rust*.91+amber));
  let hub=1.-smoothstep(.018,.092,r);
  paint+=vec3f(.103,.102,.034)*(major*(1.-.63*r)+.37*split+.27*hub);
  let rim=veinWidth(edge,.005+.004*age,px);
  paint+=vec3f(.134,.115,.037)*rim;
  let blade=1.-smoothstep(.1,.75,v.info.z);
  paint=mix(vec3f(.164,.065,.023),paint,blade);
  let carrier=turn*vec2f(cos(a),-sin(a));
  let radial=vec2f(-carrier.y,carrier.x);
  let slope3=(.079*sin(lane*2.*PI)+.116*major*sign(gap))*(1.-smoothstep(.03,.15,px));
  let rippled=carrier*slope3+radial*(.074*split*sign(twig)-.129*hub)+
    turn*vec2f(marks-.5,speck-.5)*.145*fine+vec2f(pores,surface.y-.5)*.053*fine;
  var n=normalize(v.normal+vec3f(rippled.x,0.,rippled.y));
  var rough=.268+.104*marble+.16*age+.23*(1.-fine)+.077*rust;
  let bead=padDew(q,px,seed);
  let cover=bead.z*smoothstep(.012,.15,edge);
  let cap=turn*bead.xy;
  n=normalize(mix(n,vec3f(cap.x,sqrt(max(.04,1.-dot(cap,cap))),cap.y),cover));
  rough=mix(rough,.116,cover);
  let meniscus=smoothstep(.42,1.,dot(cap,cap))*cover;
  paint*=1.-.29*bead.w-.15*cover-.31*meniscus;
  var ao=1.;
  if(v.info.w>0.){
    // Occlusion stays under both haunches, wrists and the webbed feet.
    // Only the broader cast shadow follows the azimuth of the sun.
    let frog=vec2f(abs(v.cargo.x),v.cargo.y);
    let chest=length(frog*vec2f(3.43,2.01));
    let thigh=length((frog-vec2f(.249,-.22))*vec2f(5.98,3.62));
    let arm=length((frog-vec2f(.309,.246))*vec2f(11.2,5.91));
    let foot=length((frog-vec2f(.409,-.194))*vec2f(10.6,4.45));
    let torso=1.-smoothstep(.48,1.38,min(chest,thigh));
    let feet=1.-smoothstep(.36,1.34,min(arm,foot));
    var digits=0.;
    if(px<.026){digits=frogFeet(frog)*(1.-smoothstep(.009,.026,px));}
    let thrown=1.-smoothstep(.64,1.34,length(v.cargo.zw*vec2f(2.89,1.87)));
    ao-=v.info.w*(max(.59*torso,.56*feet)+.21*thrown*smoothstep(.0,.27,g.sun.y));
    ao*=1.-.348*v.info.w*digits;
  }
  let lit=pondLight(v.p,n,paint,rough,ao,.072)+ao*cover*(skyTint()*.067+paint*(.21+bead.w));
  let glint=cover*pow(sat(dot(n,normalize(view+vec3f(-.48,.84,.23)))),47.);
  let color=gradeTarget(lit+skyTint()*glint*ao,g.plantGrade);
  return gradeSample(vec4f(atmospheric(v.p,color),38.),Z_PLANTS,v.p.y,1.,0.,v.pos.xy);
}

struct Blossom {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) norm:vec3f,
  @location(2) uv:vec2f,
  @location(3) @interpolate(flat) petal:vec3f, // whorl, individual seed, opening
}

// Three overlapping whorls, a crown of stamens and a short submerged stalk.
@vertex fn blossomVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Blossom{
  let root=g.pondSites[48u+i];
  let water=floatingSurface(root.xy);
  let seed=root.w;
  let late=hash(seed*14.1);
  let open=sat((g.pondFlower.z-.69*pow(late,4.))*(1.09+.11*seed));
  let tilt=water.yz*.42+.032*sin(g.eye.w*1.9+seed*2.*PI)*vec2f(1.,.47);
  let up=normalize(vec3f(-tilt.x,1.,-tilt.y));
  let xx=normalize(vec3f(1.,tilt.x,0.));
  let zz=cross(xx,up);
  let stalk=.076+.17*seed;
  let base=vec3f(root.x,water.x,root.y)+stalk*root.z*up;
  let detail=u32(g.pondFlower.w);
  let columns=4u+2u*detail;
  let rows=6u+4u*detail;
  let petal=(columns+1u)*(rows+1u);
  let stamenSize=(4u+detail)*(3u+detail);
  let pollen=24u*petal;
  let stem=pollen+24u*stamenSize;
  var q=vec3f(0.);
  var normal=up;
  var uv=vec2f(0.);
  var kind=0.;
  var variety=seed;
  if(id<pollen){
    let leaf=id/petal;
    uv=pondGrid(id%petal,columns,rows);
    let across=uv.x*2.-1.;
    let t=uv.y;
    kind=select(select(0.,1.,leaf>=9u),2.,leaf>=17u);
    let layer=.5*kind;
    variety=hash(seed*87.6+f32(leaf)*6.1);
    let count=9.-kind;
    let a=2.*PI*f32(leaf)/count+kind*2.39996+seed*27.+.12*(variety-.5);
    let out=xx*cos(a)+zz*sin(a);
    let side=-xx*sin(a)+zz*cos(a);
    // Broad, cupped blades surround a clear throat. The inner whorl
    // stands upright while the outer petals flatten on the water.
    let reach=(.842-.267*layer)*(.942+.116*variety);
    let elev=.133+.887*layer+.29*(1.-open)+.19*(variety-.5);
    let arch=sin(PI*t);
    let bell=pow(max(0.,arch),.52+.14*variety);
    let width=(.289-.111*layer)*bell*(.78+.37*t);
    let twist=(variety-.5)*.58*t;
    let cup=.298+.107*layer+.094*variety;
    let lip=width*across*(cup*across+twist);
    let flex=(.17+.17*variety-.49*layer)*reach;
    let recurved=(.026+.073*variety)*open;
    let fold=flex*t*(1.-t)+lip-recurved*t*t*t*t;
    let radial=.132+.043*layer+t*reach*cos(elev)-fold*sin(elev);
    let y=.023*layer+t*reach*sin(elev)+fold*cos(elev);
    let slope=elev+atan((flex*(1.-2.*t)-4.*recurved*t*t*t)/reach);
    let blade=out*radial+up*y+side*(width*across+.117*(variety-.5)*t*t);
    let flat=normalize(up*cos(slope)-out*sin(slope)-side*(2.*cup*across+twist));
    // Closed petals wrap a spindle without passing through its centre.
    // The outer sepals peel away ahead of the inner layers.
    let budRadius=.008+.088*(1.-t)+(.176-.065*layer)*bell;
    let budWidth=(.116-.029*layer)*bell;
    let bud=up*(.063*layer+(.849-.246*layer)*t)+
      out*(budRadius-.21*budWidth*across*across)+side*(budWidth*across);
    // Keep both sets of normals pointing into the cup during unfolding.
    let curved=normalize(-out-side*(.46*across)-up*(.112-.73*cos(PI*t)));
    let peel=smoothstep(.018+.074*layer,.566+.185*layer,open);
    q=mix(bud,blade,peel);
    normal=normalize(mix(curved,flat,peel));
  }else if(id<stem){
    kind=3.;
    let stamen=(id-pollen)/stamenSize;
    uv=pondGrid((id-pollen)%stamenSize,3u+detail,2u+detail);
    // Concentrate the final ring of vertices near the anther tip.
    let t=uv.y*(2.-uv.y);
    let ring=f32(stamen/12u);
    let a=2.*PI*f32(stamen)/12.+seed*36.+ring*.2618;
    let phi=uv.x*2.*PI;
    let out=xx*cos(a)+zz*sin(a);
    let side=-xx*sin(a)+zz*cos(a);
    variety=hash(f32(stamen)+seed);
    // Nested filaments splay outward as the bud opens, ending in
    // rounded pollen sacs. Keep them inside the innermost whorl.
    let splay=smoothstep(.21,.78,open);
    let height=(.285+.094*variety+.062*ring)*(.71+.29*splay);
    let radius=.048+.042*ring+splay*(.047*ring+.042+.045*t);
    let sheath=out*cos(phi)+side*sin(phi);
    normal=normalize(sheath+up*(smoothstep(.89,1.,t)*2.39-.12));
    q=out*radius+up*t*height+side*(.022*t*(variety-.5));
    let sac=(.013+.019*sin(PI*t*.83))*(1.-smoothstep(.94,1.,t));
    q+=sheath*sac*(.67+.33*splay);
  }else{
    let index=id-stem;
    let stalkEnd=13u*3u;
    uv=select(pondGrid(index-stalkEnd,12u,4u),pondGrid(index,12u,2u),index<stalkEnd);
    let a=uv.x*PI*2.;
    let out=xx*cos(a)+zz*sin(a);
    if(index<stalkEnd){
      kind=4.;
      normal=out;
      let tail=1.-uv.y;
      q=normal*(.044-.023*tail)+up*(-1.47*tail)+xx*(.27*tail*tail);
    }else{
      kind=5.;
      let lat=(uv.y-.5)*PI;
      normal=normalize(out*cos(lat)+up*(1.3*sin(lat)));
      q=out*(.147*cos(lat))+up*(.09+.113*sin(lat));
    }
  }
  let p=warp(base+root.z*q);
  var pos=clip(p);
  if(root.z<=0.){pos=vec4f(2.,2.,2.,1.);}
  return Blossom(pos,p,normal,uv,vec3f(kind,variety,open));
}

@fragment fn blossomFS(v:Blossom)->ZonePixel{
  let n=normalize(v.norm);
  let a=2.*v.uv.x-1.;
  let t=v.uv.y;
  let kind=v.petal.x;
  let seed=v.petal.y;
  let px=max(.0001,fwidth(a)*g.sampling.x);
  var color=vec3f(.94,.49,.035);
  var occlusion=.93;
  var trans=.09;
  var rough=.43;
  if(kind<=2.){
    let layer=.5*kind;
    let edge=smoothstep(.66,1.,abs(a));
    let rose=pondHue(g.pondFlower.x+.21*(seed-.5));
    // Pigment follows longitudinal fibres. The bands diverge from the
    // base and taper where the veins converge again near the tip.
    let fibre=a*(.74+.26*sin(PI*t))+.038*sin(4.*t+6.*seed);
    let tissue=textureSampleLevel(grain,linear,(vec2f(fibre*49.,t*7.)+seed*293.)/512.,0.);
    let fine=1.-smoothstep(.021,.113,px);
    let rib=exp(-abs(a)*22.);
    let flutes=sin(fibre*21.+.68*tissue.y);
    let vein=pow(.5+.5*flutes,6.)*fine;
    let lines=(tissue.x-.5)*fine;
    let flush=.53+.53*t+.16*edge+.23*(seed-.5)-.19*layer;
    let blush=sat(g.pondFlower.y*(flush+.122*lines+.046*vein-.072*rib));
    let ivory=vec3f(.91,.88,.821);
    let dye=mix(ivory,rose+.017,blush);
    let throat=1.-smoothstep(.04,.33+.12*layer,t);
    color=mix(dye,vec3f(.97,.49,.042),throat*(.61+.28*layer));
    color*=.77+.22*seed+.085*edge+.096*rib+.097*lines-.063*vein;
    // The curled edges catch light, while overlapping petals occlude
    // each other near the receptacle and inside a closed bud.
    occlusion=(.38+.62*smoothstep(.05,.82,t))*(.82+.18*v.petal.z+.13*edge);
    trans=.21+.18*edge+.089*t;
    rough=.393+.051*lines-.062*edge;
    if(kind==0.){
      let sepals=(1.-v.petal.z)*(1.-smoothstep(.21,.97,t));
      color=mix(color,vec3f(.076,.194,.027)*(.92+.31*lines+.25*rib),sepals*.91);
    }
  }else if(kind==3.){
    let grains=noise(v.uv*vec2f(11.,27.)+113.*seed);
    let groove=sin(4.*PI*v.uv.x);
    let anther=smoothstep(.4,.68,t);
    let gold=mix(vec3f(.82,.266,.004),vec3f(1.,.69,.047),seed);
    color=mix(vec3f(.716,.209,.021),gold,anther);
    color*=.79+.21*t+anther*(.26*(grains-.5)+.13*groove);
    occlusion=.44+.56*t;
    trans=.22;
    rough=.57;
  }else if(kind==4.){
    color=vec3f(.094,.179,.036)*(.74+.26*t);
  }else{
    let grain=noise(v.uv*47.);
    // The receptacle below a closed bud is green. Pollen covers the
    // upper face, which only becomes visible as the whorls open.
    let spokes=sin(36.*PI*v.uv.x);
    let pollen=vec3f(.91,.367,.009)*(.64+.59*grain+.13*spokes);
    color=mix(vec3f(.087,.148,.024),pollen,smoothstep(.49,.72,t));
  }
  let lit=pondLight(v.p,n,color,rough,occlusion,trans);
  return gradeSample(vec4f(atmospheric(v.p,gradeTarget(lit,g.plantGrade)),39.),Z_PLANTS,v.p.y,1.,0.,v.pos.xy);
}
