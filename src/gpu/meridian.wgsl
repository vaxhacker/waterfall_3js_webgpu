// Materials 5.25 to 5.9375 are model-space vertices. Use one transform
// for the camera, the reflection, the shadow and the associated normals.
fn isleTurn(q:vec2f, a:f32)->vec2f {
  let c=cos(a);
  let s=sin(a);
  return vec2f(c*q.x+s*q.y,c*q.y-s*q.x);
}
fn isleWater(p:vec2f)->f32 {
  let amplitude=g.waves.x*(1.-g.crystal.w*smoothstep(.35,.96,g.ice.x));
  return poolSwell(p).x*amplitude+whirlSurface(p).x;
}
// Fit one rigid frame through four points on the waterline. Short waves
// cancel across the hull. A broad crest lifts, pitches and rolls the boat.
fn skiffMotion(v:vec3f, point:bool)->vec3f {
  let site=g.isleSkiff;
  let side=isleTurn(vec2f(1.,0.),site.w);
  let keel=isleTurn(vec2f(0.,1.),site.w);
  let fore=isleWater(site.xy-1.13*site.z*keel);
  let aft=isleWater(site.xy+1.13*site.z*keel);
  let port=isleWater(site.xy-.49*site.z*side);
  let starboard=isleWater(site.xy+.49*site.z*side);
  let rise=(fore+aft+port+starboard)*.25;
  let slope=clamp(vec2f(starboard-port,aft-fore)/(max(.01,site.z)*vec2f(.98,2.26)),vec2f(-.24),vec2f(.24));
  let beam=normalize(vec3f(side.x,slope.x,side.y));
  let up=normalize(cross(vec3f(keel.x,slope.y,keel.y),beam));
  let q=mat3x3f(beam,up,cross(beam,up))*v;
  return select(q,vec3f(site.x,rise,site.y)+site.z*q,point);
}
// Sample the time since a paddle lip passed a given release angle. Keep
// the velocity tangent to the wheel, then let gravity pull the bead down.
fn paddleDrop(v:vec3f, point:bool)->vec3f {
  let bearing=g.isleTurn.x;
  if(!point){
    let normal=isleTurn(v.xz,bearing);
    return vec3f(normal.x,v.y,normal.y);
  }
  let drive=g.isleTurn.z;
  let speed=abs(drive);
  let hub=g.wheelHub;
  let hidden=vec3f(0.,-80.,0.);
  if(speed<.004||g.ice.x>=1.||hub.w<=0.){return hidden;}
  let id=round(v.x);
  let radius=1.79*hub.w;
  let direction=sign(drive);
  let release=acos(sat(hub.y/radius))+.06+.74*hash(18.2+id*2.37);
  let pitch=2.*PI/24.;
  let arc=vec2f(sin(release),cos(release))*radius;
  let lift=arc.x*speed;
  // Give each drop enough whole paddle periods to land before reusing
  // it, even on fast wheels or in low gravity. The lip leads by .034 rad.
  let flight=(lift+sqrt(lift*lift+2.*g.physics.x*(hub.y-arc.y+.14)))/g.physics.x;
  let periods=max(1.,ceil(flight*speed/pitch));
  let slot=floor(hash(41.7+id)*periods);
  let phase=(speed*g.eye.w-.034*direction-release)/pitch;
  let age=fract((phase+slot)/periods)*periods*pitch/speed;
  let height=hub.y-arc.y+age*(lift-.5*g.physics.x*age);
  if(height<-.14){return hidden;}
  let lateral=hash(82.4+id*9.63)-.5;
  let x=direction*(arc.x+age*speed*(arc.y+.36*hub.w*hash(12.5+id)));
  let z=lateral*(.76+.93*age*speed)*hub.w;
  let size=hub.w*sat(speed*6.)*(1.-g.ice.x)*smoothstep(-.14,.02,height);
  let offset=(v-vec3f(id,0.,0.))*size;
  let xz=hub.xz+isleTurn(vec2f(x,z)+offset.xz,bearing);
  return vec3f(xz.x,height+offset.y*(1.+.31*abs(lift-g.physics.x*age)),xz.y);
}
fn clockMotion(v:vec3f, part:f32, point:bool)->vec3f {
  if(part==5.9375){return skiffMotion(v,point);}
  if(part==5.28125){
    // Hold the dock end of the line still. Only the far end follows the
    // moving brass cleat on the skiff, through both roll and heave.
    let site=g.isleSkiff;
    let xz=isleTurn(v.xz,site.w);
    let rest=vec3f(xz.x,v.y,xz.y);
    if(!point){return rest;}
    let across=(v.x+.28)*site.z/(.31+.44*site.z);
    let dock=vec3f(site.x,0.,site.y)+site.z*rest;
    return mix(dock,skiffMotion(v,true),smoothstep(-.95,-.05,across));
  }
  if(part==5.265625){return paddleDrop(v,point);}
  let wheel=part==5.25;
  let hub=select(g.orreryHub,g.wheelHub,wheel);
  let bearing=select(g.isleTurn.y,g.isleTurn.x,wheel);
  let a=g.eye.w*g.isleTurn.z;
  var q=v;
  if(wheel){
    q=vec3f(isleTurn(q.xy,-a),q.z);
  }else if(part==5.375){
    let u=isleTurn(q.xz,a*.68);
    q=vec3f(u.x,q.y,u.y);
  }else if(part==5.5){
    q=vec3f(isleTurn(q.xy,-a*1.13),q.z);
  }else if(part==5.3125){
    q=vec3f(isleTurn(q.xy,a),q.z);
  }else if(part==5.4375){
    // The 24-tooth sun drives a fixed 48-tooth annulus. The carrier
    // makes one revolution per three of the sun and the pinions reverse.
    q=vec3f(isleTurn(q.xy,a/3.),q.z);
  }else if(part>=5.5625&&part<=5.59375){
    let pivot=a/3.+(part-5.5625)*64.*2.*PI/3.;
    let offset=select(vec2f(0.),.81*vec2f(sin(pivot),cos(pivot)),point);
    q=vec3f(isleTurn(q.xy,-a)+offset,q.z);
  }else if(part==5.625){
    q=vec3f(isleTurn(q.xy,g.isleTurn.w),q.z);
  }else if(point){
    q.y+=select(-.298,.298,part==5.75)*g.isleSignal.w;
  }
  let xz=isleTurn(q.xz,bearing);
  let rotated=vec3f(xz.x,q.y,xz.y);
  return select(rotated,hub.xyz+hub.w*rotated,point);
}

struct IslandSurface {
  base:vec3f,
  normal:vec3f,
  rough:f32,
  metalness:f32,
  glow:vec3f,
}

fn islandFinish(local:vec3f,p:vec3f,n:vec3f,v:vec3f,finish:i32,wet:f32,px:f32)->IslandSurface {
  // Grain stays attached to the paddles and planets as they turn.
  let uv=local.xy+vec2f(.73,.57)*local.z;
  let mottling=fbm(uv*2.7);
  let fine=noise(uv*153.);
  let detail=1.-smoothstep(.012,.085,px);
  let patina=g.isleSignal.z;
  let signal=abs(fract(g.isleSignal.x/(2.*PI)+vec3f(0.,.66667,.33333))*6.-3.)-1.;
  let lamp=(.046+.954*pow(clamp(signal,vec3f(0.),vec3f(1.)),vec3f(1.65)))*g.isleSignal.y;
  let facing=sat(dot(n,v));
  var color=vec3f(.017,.043,.059);
  var rough=.36;
  var metal=.19;
  var glow=vec3f(0.);
  if(finish==26||finish==27){
    // Split oak runs along each paddle, then radially through the
    // spokes and around the curved cheeks. Worn edges show lighter wood.
    let radius=length(local.xy);
    let angle=atan2(local.x,local.y);
    let shaft=radius<1.35;
    let radialGrain=vec2f(radius,.5*atan2(sin(12.*angle),cos(12.*angle))/6.);
    let rimGrain=vec2f(angle,radius);
    let timber=select(select(rimGrain,radialGrain,shaft),vec2f(local.z,radius),finish==26);
    let grain=fbm(timber*vec2f(2.3,52.)+mottling*2.8);
    let pits=smoothstep(.53,.87,fine)*smoothstep(.2,.81,grain)*detail;
    let tone=sat(.63*grain+.34*mottling+.23*detail*sin(32.*grain)-.34*pits);
    let wash=select(.16,.94,finish==26);
    let damp=sat(wash*wet+.31*(1.-smoothstep(.06,1.4,p.y)));
    color=mix(vec3f(.055,.011,.005),vec3f(.58,.245,.062),tone)*(1.-.37*damp);
    rough=.59-.32*damp;
    metal=0.;
  }else if(finish==28){
    color=mix(vec3f(.012,.027,.033),vec3f(.105,.146,.177),mottling);
    metal=.68;
    rough=.31+.11*fine;
  }else if(finish==29){
    let rings=sin(211.*length(local.xy))*detail;
    glow=lamp*(1.15+2.25*facing*facing+.54*rings);
    rough=.12;
  }else if(finish==30){
    color=.55*skyTint()+.18*g.tint.rgb;
    glow=skyTint()*(.33+.69*(1.-facing));
    metal=.08;
    rough=.14;
  }else if(finish==10){
    // Staggered limestone, cut into diminishing courses on the tower.
    let side=select(local.x,local.z,abs(n.x)>abs(n.z));
    let pos=select(vec2f(side,local.y),local.xz,abs(n.y)>.7);
    let units=pos/vec2f(.78,.34)+.013*(fine-.5);
    let grid=units+vec2f(.5*floor(units.y),0.);
    let edge=abs(fract(grid)-.5);
    let joint=smoothstep(.449,.5,max(edge.x,edge.y))*detail;
    let block=hash(dot(floor(grid),vec2f(37.4,67.2)));
    color=mix(vec3f(.24,.176,.123),vec3f(.6,.486,.342),.52*block+.48*mottling);
    color*=1.-.61*joint;
    rough=.72;
    metal=0.;
  }else if(finish==11||finish==12){
    let gilt=finish==11;
    let tarnish=smoothstep(.52,.77,mottling+.14*fine+.46*patina-select(.22,.48,gilt))*patina;
    let alloy=select(vec3f(.55,.188,.057),vec3f(.97,.563,.172),gilt);
    let oxide=mix(vec3f(.011,.092,.089),vec3f(.103,.35,.22),mottling);
    color=mix(alloy*(.63+.47*mottling),oxide,tarnish);
    rough=.22+.34*tarnish;
    metal=.59-.45*tarnish;
    // Warm grazing returns keep the thin strips legible in shade.
    glow=color*(.049+.29*pow(1.-facing,2.))*(.3+g.ambient.x);
  }else if(finish==14||finish==18){
    let grain=fbm(vec2f(local.x*1.54,local.z*32.+local.y*17.)+mottling*4.);
    let fibers=sin(local.x*6.+grain*24.)*detail;
    let oak=mix(vec3f(.091,.031,.012),vec3f(.427,.194,.076),grain);
    color=select(oak,vec3f(.44,.29,.147),finish==18)*(.81+.17*fibers+.33*mottling);
    rough=.72;
    metal=0.;
  }else if(finish==15){
    color=vec3f(.037,.032,.024);
    metal=.42;
  }else if(finish==16||finish==17){
    color=vec3f(.024,.047,.052);
    rough=.129;
    metal=.12;
    let lens=finish==17;
    let glass=1.2+.42*mottling+.26*detail*sin(116.*local.y);
    glow=lamp*select(glass,3.4+5.8*g.isleSignal.w,lens)*(.54+1.33*facing*facing);
  }else if(finish==19){
    color=vec3f(.88,.725,.474);
    metal=.1;
  }else if(finish==20){
    color=mix(vec3f(.006,.042,.146),vec3f(.03,.427,.479),mottling);
    rough=.13;
    glow=color*.41;
  }else if(finish==21){
    // A recessed celestial chart behind the gears. Calculate the
    // engraving in the clock's frame so it follows the jetty heading.
    let scale=max(.01,g.orreryHub.w);
    let d=(local-g.orreryHub.xyz)/scale;
    let xz=isleTurn(d.xz,-g.isleTurn.y);
    let p2=vec2f(xz.x,d.y);
    let r=length(p2);
    let aa=clamp(px/scale,.002,.05);
    color=mix(vec3f(.004,.012,.028),vec3f(.018,.066,.122),mottling);
    rough=.39;
    if(xz.y<0.){
      let track=abs(r-.81);
      let ecliptic=abs(length(p2-vec2f(.12,-.326))-.695);
      let meridian=abs(length(p2+vec2f(.217,-.301))-.656);
      let arcs=1.-smoothstep(.002,.006+aa,min(track,min(ecliptic,meridian)));
      let cell=p2*7.;
      let seed=dot(floor(cell),vec2f(31.62,747.22));
      let shift=.23+.54*vec2f(hash(seed),hash(seed+16.));
      let star=1.-smoothstep(.018,.066+aa*7.,length(fract(cell)-shift));
      let flecks=star*smoothstep(.51,.99,hash(seed+5.));
      let etched=detail*min(1.,.012/aa);
      glow=vec3f(.009,.039,.075)*(.36+.74*mottling);
      glow+=(vec3f(.27,.137,.043)*arcs+vec3f(1.,.83,.46)*flecks)*etched;
    }
  }else if(finish==22){
    color=vec3f(.83,.661,.402);
    glow=color*(.21+.14*g.ambient.x);
    metal=.1;
    rough=.43;
  }else if(finish==23){
    let oxide=smoothstep(.39,.77,mottling+.32*(fine-.5))*patina;
    color=mix(vec3f(.271,.099,.028),vec3f(.013,.133,.111),oxide);
    rough=.26+.28*oxide;
    metal=.63-.34*oxide;
    glow=color*(.05+.39*pow(1.-facing,2.));
  }else if(finish==24){
    color=vec3f(.008,.026,.041);
    rough=.11;
    glow=lamp*(.12+2.85*pow(facing,6.)+1.9*g.isleSignal.w);
  }else if(finish==25){
    color=mix(vec3f(.21,.007,.003),vec3f(.78,.065,.024),mottling);
    rough=.18;
    glow=color*.26;
  }
  if(g.orreryHub.w>0.&&finish!=17){
    let d=(g.orreryHub.xyz-p)/g.orreryHub.w;
    let d2=dot(d,d);
    let l=d*inverseSqrt(.002+d2);
    let gloss=pow(sat(dot(l,reflect(-v,n))),mix(57.,6.,rough));
    let spill=g.isleSignal.w*(.043+sat(dot(n,l))+.31*gloss)/(.2+d2);
    glow+=lamp*(color+.09)*spill;
  }
  let surface=normalize(n+vec3f(fine-.5,mottling-.5,.32-fine)*.128*detail*rough);
  color*=max(.15,1.+.49*(mottling-.5)+.31*detail*(fine-.5)-.23*wet);
  return IslandSurface(color,surface,max(.13,rough+g.finish.w-.17*wet),metal,glow);
}
