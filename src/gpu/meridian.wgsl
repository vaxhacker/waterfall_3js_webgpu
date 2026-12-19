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
fn clockMotion(v:vec3f, part:f32, point:bool)->vec3f {
  if(part==5.9375){return skiffMotion(v,point);}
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
  if(finish==10){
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
