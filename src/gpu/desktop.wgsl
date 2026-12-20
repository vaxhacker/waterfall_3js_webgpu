fn deskCorner(id:u32)->vec2f{
  return array<vec2f,6>(vec2f(0.,0.),vec2f(0.,1.),vec2f(1.,1.),vec2f(0.,0.),vec2f(1.,1.),vec2f(1.,0.))[id%6u];
}
// Prop effects live in the same opaque and reflected passes as the landscape.
// +Y is up. The shared water outlet is at BRINK in the channel module.
struct Metal {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec3f,
  @location(3) @interpolate(flat) info:vec2f,
}
@vertex fn manifoldVS(@location(0) point:vec3f,@location(1) normal:vec3f,@location(2) part:vec2f,@builtin(instance_index) i:u32)->Metal{
  let side=select(-1.,1.,i==1u);
  let span=.5*g.jetSection.x;
  var p=point;
  var n=normal;
  if(part.y==2.){
    let wheel=turnDish(side*g.eye.w*g.enamel.w*(g.oscillo.z+.11*g.pipes.x*sqrt(g.fluid.x)));
    let pivot=vec2f(2.15,-1.8);
    p=vec3f(pivot+wheel*(p.xy-pivot),p.z);
    n=vec3f(wheel*n.xy,n.z);
  }
  // Expand the bore along local normals, leaving the axes, elbows,
  // flange spacing, valve spindles and water opening in place.
  if(part.y==0.&&part.x<3.){
    p+=n*(g.pipes.z-.19)*.72;
  }
  // Keep the header and waterline couplers fixed. Only the straight
  // sections between assemblies stretch when fitting a tight gorge.
  if(part.y!=1.&&part.y!=4.){
    let fit=clamp(g.saver.z,.25,1.15);
    let height=select(.45,-1.24,part.y==2.||part.y==3.||point.y< -1.);
    let anchor=vec3f(0.,select(height,-6.23,point.y< -5.6),select(.45,3.85,point.z>1.84));
    p=anchor+(p-anchor)*fit;
  }
  p.x=side*select(span+p.x,span*p.x,part.y==1.);
  n.x*=side;
  let world=warp(BRINK+p);
  let dial=vec3f(side*(point.x-3.88),point.y+1.51,point.z);
  return Metal(clip(world),world,n,select(p,dial,part.x==6.),vec2f(part.x,side));
}
@fragment fn manifoldFS(v:Metal)->@location(0)vec4f{
  if(g.detail.z>0.&&v.world.y<0.){discard;}
  let n=normalize(v.normal);
  let eye=normalize(g.eye.xyz*vec3f(1.,1.-2.*g.detail.z,1.)-v.world);
  let kind=v.info.x;
  let grain=noise(v.local.xy*42.)-.5;
  let hue=g.oscillo.x+g.oscillo.y*.51*v.info.y;
  let copper=terminalInk(hue)*vec3f(.76,.44,.31)+vec3f(.05,.017,.007);
  var metal=copper;
  if(kind==1.){metal=vec3f(.98,.54,.145);}
  if(kind==2.){metal=vec3f(.023,.016,.02);}
  if(kind==3.){metal=vec3f(.119,.151,.179);}
  if(kind==4.){metal=vec3f(.68,.014,.008);}
  if(kind==5.){
    let stripes=fract((abs(v.local.x)/g.jetSection.x)*g.pipes.y*2.);
    let phase=g.eye.w*g.enamel.w*sqrt(g.fluid.x);
    let on=step(.15,stripes)*(.58+.42*cos(phase*3.1+abs(v.local.x)*6.))*sat(arrivalFlow(0.));
    return vec4f(.07+vec3f(.13,1.61,2.23)*on*g.pipes.x,101.);
  }
  if(kind==6.){
    // Both needles turn clockwise from zero to the 24 m³/s limit.
    let q=v.local.xy/.409;
    let angle=atan2(q.x,q.y+1e-6);
    let tick=smoothstep(.55,.7,cos(angle*16.))*smoothstep(.69,.75,length(q))*step(abs(angle),2.42);
    let dial=mix(vec3f(1.41,1.29,.92),vec3f(.09,.04,.012),tick);
    let flow=arrivalFlow(0.)*flowPulse(g.cascadePhase.x);
    let needle=turnDish(4.712*(sat(flow/24.)-.5))*q;
    let d=length(needle-vec2f(0.,clamp(needle.y,-.13,.68)));
    let pointer=1.-smoothstep(.054,.123,min(d,length(q)-.075));
    return vec4f(mix(dial,vec3f(.54,.008,.008),pointer),101.);
  }
  let patina=fbm(v.world.xy*8.+v.world.z);
  metal=mix(metal,vec3f(.058,.261,.218),smoothstep(.63,.82,patina)*select(.06,.78,kind==0.));
  let chrome=g.pipes.w*select(1.,.36,kind==2.||kind==4.);
  let r=reflect(-eye,n);
  let env=environment(r,.46-.39*chrome);
  let high=pow(sat(dot(r,normalize(vec3f(-.52,.84,.51)))),32.);
  let edge=pow(1.-sat(dot(n,eye)),3.);
  let strip=pow(sat(1.-abs(.2+r.y+.53*r.x)),14.);
  let fill=pow(sat(1.-abs(r.y-.31*r.x-.73)),8.);
  let base=metal*(.15+.6*sat(n.y*.75+.46*n.z-.51*n.x)+grain*.11);
  let polished=(metal+.28)*(.067+env+.93*strip+2.1*fill+.52*edge+high*4.);
  let color=base+chrome*polished+.74*rig(v.world,n,eye,metal,.29);
  return vec4f(atmospheric(v.world,color),101.);
}

// Rows of buildings stand behind the lip. Floor, crown, mast and aircraft
// lamp share a mesh. Only the office windows change as the clock advances.
struct Skyline {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) facade:vec2f,
  @location(2) @interpolate(flat) info:vec4f,
}
@vertex fn skylineVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->Skyline{
  let key=f32(i)*7.57;
  let row=f32(i/22u);
  let side=select(-1.,1.,i%2u==1u);
  let column=f32(i%22u/2u);
  let center=BRINK.x+side*(3.34+2.18*column+.85*row)*g.saver.z;
  let z=-5.91-3.1*row+1.81*(hash(key+11.)-.5);
  let lift=4.31+1.51*row+(3.72+row)*hash(key+1.);
  let width=1.43+.94*hash(key+2.);
  let part=id/36u;
  let face=id/6u%6u;
  let orient=f32(face%2u)*2.-1.;
  let uv=deskCorner(id);
  let panel=uv*2.-1.;
  var q=vec3f(panel.x,panel.y,orient);
  if(face>=2u){q=select(q.zyx,q.xzy,face>=4u);}
  let mast=select(.145,1.36,hash(key+4.)>.61);
  let local=array<vec4f,4>(
    vec4f(.5*width,.5*lift,.99,.5*lift),
    vec4f(.34*width,.38,.75,lift+.38),
    vec4f(.031,.5*mast,.031,lift+.76+.5*mast),
    vec4f(.046,.054,.046,lift+.76+mast))[part];
  let point=q*local.xyz*vec3f(g.saver.z,1.,1.)+vec3f(center,local.w,z);
  let p=warp(point);
  let cells=uv*vec2f(round(4.41*width),round(4.1*lift));
  return Skyline(clip(p),p,cells,vec4f(f32(part),f32(face),key,row));
}
@fragment fn skylineFS(v:Skyline)->@location(0)vec4f{
  let part=v.info.x;
  let key=v.info.z;
  let time=g.eye.w*g.enamel.w;
  let phase=hash(key+.72);
  var lit=vec3f(.012,.021,.054)*(.47+.48*phase);
  let power=g.desktop.z/(1.-.91*g.desktop.x);
  let aa=clamp(fwidth(v.facade)*.5,vec2f(.011),vec2f(.5));
  if(part==0.&&v.info.y<4.){
    let s=v.facade;
    let cell=floor(s);
    let id=dot(cell,vec2f(1.,101.))+key*67.;
    let t=time*.36+23.*hash(id+14.);
    let prev=hash(id+floor(t));
    let next=hash(id+floor(t)+1.);
    let lamp=mix(prev,next,smoothstep(.81,.98,fract(t)));
    let floorPower=hash(key+cell.y*1.73);
    let on=smoothstep(.52,.74,lamp)*(.39+.67*floorPower);
    let edge=abs(fract(s)-.5);
    let bounds=vec2f(.337,.221);
    let pane=1.-smoothstep(bounds-aa,bounds+aa,edge);
    let warm=vec3f(1.64,.78,.24);
    let cool=vec3f(.21,.67,1.42);
    let ink=mix(warm,cool,smoothstep(.37,.67,phase+.26*(hash(id+1.)-.5)));
    let shade=select(1.,.52,v.info.y>1.);
    lit+=ink*(.021+power*on)*pane.x*pane.y*shade;
    lit+=ink*.015*on;
  }
  if(part==1.&&v.info.y<4.){
    let strip=exp(-7.*abs(v.facade.y-3.));
    lit+=power*terminalInk(g.oscillo.x+phase*g.oscillo.y*2.1)*(.017+.52*strip);
  }
  if(part==3.){lit+=power*vec3f(4.17,.098,.023)*smoothstep(.23,.76,sin(time*6.7+key));}
  let fog=.31*v.info.w;
  return vec4f(atmospheric(v.p,mix(lit,vec3f(.051,.065,.12),fog)),102.);
}
