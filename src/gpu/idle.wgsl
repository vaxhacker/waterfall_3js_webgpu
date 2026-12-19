// Each line is a quad around two projected vertices. Draw only the
// touched pixels instead of testing hundreds of segments per fragment.
struct TraceLine {
  @builtin(position) pos:vec4f,
  @location(0) local:vec2f,
  @location(1) @interpolate(flat) ink:vec4f,
  @location(2) @interpolate(flat) reach:f32,
}
fn triangleTravel(i:u32,t:f32,bounds:vec2f)->vec2f {
  let key=g.ricochet.y*47.+f32(i)*13.46;
  let start=vec2f(hash(key+.3),hash(key+1.3));
  let velocity=vec2f(hash(key+5.7),hash(key+8.9))+.28;
  let u=fract(start+t*g.ricochet.z*velocity/(4.*bounds));
  return (abs(4.*u-2.)-1.)*bounds;
}
fn planePair(a:vec2f,theta:f32)->vec2f {
  return vec2f(a.x*cos(theta)-a.y*sin(theta),a.y*cos(theta)+a.x*sin(theta));
}
fn projectFour(i:u32,phase:f32)->vec3f {
  let bits=vec4u(i,i>>1u,i>>2u,i>>3u)&vec4u(1u);
  let q=vec4f(bits)*2.-1.;
  let xw=planePair(q.xw,phase*g.hyper.z);
  let yz=planePair(q.yz,phase*g.hyper.w);
  let wy=planePair(vec2f(xw.y,yz.x),phase*g.projection4.x);
  let xz=planePair(vec2f(xw.x,yz.y),g.projection4.z);
  let eye=g.projection4.y;
  // Project from W, then from Z. Combining the denominators keeps the
  // projected body finite even if both camera distances are small.
  let scale=g.hyper.y*eye/max(.38,eye-wy.x-.29*xz.y);
  return vec3f(vec2f(xz.x,wy.y)*scale,sat(.47+.23*wy.x+.13*xz.y));
}
@vertex fn traceVS(@builtin(vertex_index) id:u32,@builtin(instance_index) instance:u32)->TraceLine {
  let uv=array<vec2f,6>(vec2f(0.),vec2f(1.,0.),vec2f(0.,1.),vec2f(0.,1.),vec2f(1.,0.),vec2f(1.))[id];
  if(instance==0u){
    // Dim just once, before the phosphor and lens bloom.
    return TraceLine(vec4f(2.*uv-1.,0.,1.),uv,vec4f(0.,0.,0.,g.desktop.x),-1.);
  }
  let seconds=g.eye.w*g.enamel.w;
  let key=instance-1u;
  let aspect=vec2f(g.screen.x/g.screen.y,1.);
  let edges=select(u32(g.mystify.y),1u,g.mystify.y<2.5);
  let total=select(0u,edges*u32(g.mystify.z),g.mystify.x>0.);
  var a:vec2f;
  var b:vec2f;
  var shade:f32;
  var strength:f32;
  if(key<total){
    let echo=key/edges;
    let edge=key%edges;
    let age=g.mystify.z-1.-f32(echo);
    let phase=seconds-age*g.mystify.w;
    a=triangleTravel(edge,phase,.482*aspect);
    b=triangleTravel((edge+1u)%u32(g.mystify.y),phase,.482*aspect);
    shade=(.83*seconds+age*.172+.39*f32(edge))*g.oscillo.y;
    strength=g.mystify.x*exp(-2.72*g.ricochet.x*age/g.mystify.z);
  }else{
    // For each of four axes, enumerate the eight vertices with a zero
    // in that bit. Flip it to obtain the other end of the edge.
    let edge=key-total;
    let axis=edge/8u;
    let bit=1u<<axis;
    let k=edge%8u;
    let cornerIndex=(k&(bit-1u))|((k>>axis)<<(axis+1u));
    let p=projectFour(cornerIndex,seconds*6.283185);
    let q=projectFour(cornerIndex|bit,seconds*6.283185);
    a=p.xy;
    b=q.xy;
    shade=(f32(axis)*1.57+seconds*.4)*g.oscillo.y;
    strength=g.hyper.x*(.31+.51*(p.z+q.z));
  }
  a*=g.screen.y;
  b*=g.screen.y;
  let size=length(b-a);
  let tangent=(b-a)/max(.0001,size);
  let normal=vec2f(-tangent.y,tangent.x);
  let px=max(.62,g.projection4.w*g.screen.y/1080.);
  let border=1.2+px*(.6+3.8*g.soap.x);
  let local=vec2f(mix(-border,border+size,uv.x),(uv.y*2.-1.)*border);
  let coord=(a+local.x*tangent+local.y*normal)*2./g.screen.xy;
  let tint=terminalInk(g.oscillo.x+shade);
  return TraceLine(vec4f(coord,0.,1.),local,vec4f(tint,strength),size);
}
@fragment fn traceFS(v:TraceLine)->@location(0)vec4f{
  if(v.reach<0.){return v.ink;}
  let px=max(.62,g.projection4.w*g.screen.y/1080.);
  let d=length(vec2f(v.local.x-clamp(v.local.x,0.,v.reach),v.local.y));
  let core=1.-smoothstep(max(0.,.5*px-.52),.5*px+.52,d);
  let glow=g.soap.x*.24*exp(-1.1*d/px);
  let coverage=sat((core+glow)*min(1.,v.ink.w));
  return vec4f((v.ink.rgb+.036+.11*core)*max(1.,v.ink.w),coverage);
}

// Interference tint is driven by optical distance at three wavelengths.
// The transmitted image is the linear HDR waterfall behind each lens.
fn soapFilm(base:vec3f,p:vec2f,uv:vec2f,t:f32)->vec3f {
  var c=base;
  let aspect=vec2f(g.screen.y/g.screen.x,1.);
  for(var i=0;i<i32(g.soap.z);i++){
    let level=f32(i);
    let cellSize=g.soap.w*4.46/(1.+level*.49);
    let x=p.x/cellSize+.71*level;
    let col=floor(x);
    let seed=hash(col+level*76.3);
    let y=(p.y+g.lensFilm.x*t*(.63+.71*seed))/cellSize+seed;
    let k=101.*col+floor(y)*17.+514.*level;
    let rnd=hash(k+1.);
    let wobble=g.plasma.x*sin(t*1.47+k);
    let center=vec2f(.28+.44*rnd+.082*wobble,.26+.48*hash(k+4.));
    let radius=cellSize*(.106+.133*hash(k+.2));
    let q=(fract(vec2f(x,y))-center)*cellSize/radius*vec2f(1.+.047*wobble,1.-.047*wobble);
    let d=dot(q,q);
    if(d>=1.){continue;}
    let mu=sqrt(max(0.,1.-d));
    let shell=.021+.72*pow(1.-mu,3.);
    let thickness=g.lensFilm.w*(1.+.14*sin(t*.72+5.*q.y+rnd*12.)+.18*q.y);
    let bands=.5+.5*cos(16.713*thickness*sqrt(.44+.56*mu*mu)/vec3f(.65,.55,.45));
    let lens=sampleHDR(uv-g.lensFilm.y*q*aspect*radius*(.82-.41*mu));
    let sparkle=pow(sat(dot(vec3f(q,mu),normalize(vec3f(-.44,-.57,.67)))),194.);
    let highlight=exp(-81.*abs(mu-.37))*(.48-.42*q.y)+2.75*sparkle;
    let bent=mix(c,lens,.61+.32*abs(g.lensFilm.y));
    let film=bent*(1.-shell)+g.lensFilm.z*bands*(shell+.063)+highlight;
    c=mix(c,film,g.soap.y*smoothstep(0.,2.4/(g.screen.y*radius),1.-d));
  }
  return c;
}
fn plasmaField(base:vec3f,p:vec2f,uv:vec2f,t:f32)->vec3f {
  let phase=t*g.plasma.w*6.283185;
  let v=6.283185*g.plasma.z*p;
  let radius=6.283185*g.plasma.z*g.contours.y;
  let left=length(v-radius*vec2f(cos(phase*.61),.61*sin(phase*.79)));
  let right=length(v+radius*vec2f(cos(phase*.37),.61*sin(phase*.41)));
  let wave=.43*sin(left-phase)+.43*cos(right+phase)+.14*sin(.71*v.y+2.*cos(v.x*.19+phase));
  let quant=max(1.,g.contours.w);
  let ramp=.42*wave+.21*phase;
  let bands=select(ramp,round(quant*ramp)/quant,g.contours.w>0.);
  let ink=terminalInk(g.oscillo.x+6.283185*bands*g.oscillo.y);
  let gate=pow(sat(1.-abs(wave)),.41+8.*g.contours.x);
  var layer=base;
  if(g.contours.z>0.){
    let bend=vec2f(sin(left),cos(right))*g.contours.z*.045;
    layer=mix(base,sampleHDR(uv+bend),g.contours.z);
  }
  return layer+ink*gate*g.plasma.y*1.4;
}

// DDA through a closed 11 × 11 room. One ray per pixel, a maximum of
// twenty wall crossings, and no fixed-distance marching or texture atlas.
fn mazeView(base:vec3f,uv:vec2f)->vec3f{
  let eye=g.mazeCamera.xy;
  let look=g.mazeCamera.zw;
  let offset=(uv-.5)*vec2f(2.,2.*g.screen.y/g.screen.x)*g.maze.z;
  let ray=look+vec2f(-look.y,look.x)*offset.x;
  let steps=select(vec2i(-1),vec2i(1),ray>vec2f(0.));
  let stride=1./max(vec2f(.000001),abs(ray));
  var cell=vec2i(floor(eye));
  var margin=mix(fract(eye),1.-fract(eye),step(vec2f(0.),ray))*stride;
  var length2=0.;
  var east=false;
  for(var k=0;k<21;k++){
    east=margin.x<margin.y;
    length2=min(margin.x,margin.y);
    if(east){margin.x+=stride.x;cell.x+=steps.x;}
    else{margin.y+=stride.y;cell.y+=steps.y;}
    let row=u32(clamp(cell.y,0,10));
    let bits=u32(g.mazeWalls[row/4u][row%4u]);
    if((bits&(1u<<u32(clamp(cell.x,0,10))))!=0u){break;}
  }
  let height=g.mazeStock.z-offset.y*length2;
  var shade=vec3f(0.);
  let mortar=vec3f(.27,.216,.166);
  if(height>0.&&height<1.){
    let pos=eye+length2*ray;
    let along=select(pos.x,pos.y,east);
    let course=g.maze.w*height;
    let joint=vec2f(along*.5*g.maze.w+.5*floor(course),course);
    let key=floor(joint.x)+61.*floor(joint.y);
    let patina=hash(key+f32(cell.x+17*cell.y));
    let dist=abs(fract(joint)-.5);
    let fill=1.-smoothstep(.412,.478,max(dist.y,.5-2.*(.5-dist.x)));
    let clay=terminalInk(g.mazeStock.x*6.283185)+.042;
    let brick=mix(mortar,clay*(.35+.47*patina),fill);
    let sconce=exp(-4.5*abs(fract(along)-.5)-3.5*abs(height-.71));
    let shadeFactor=.45+.36*select(.53,1.,east)+1.18*sconce;
    shade=brick*shadeFactor*g.mazeStock.w/(1.+.28*length2*length2);
    if(g.maze.y>0.){
      let arch=vec2f(fract(along)-.5,max(0.,height-.61)*.84);
      let d=max(length(arch)-.287*g.maze.y,.21-height);
      let trim=1.-smoothstep(.014,.032,abs(d));
      shade=mix(shade,vec3f(.44,.27,.08)*(.31+.82*sconce),trim);
      shade=mix(shade,base,1.-smoothstep(-.006,.0,d));
    }
  }else{
    let below=height<=0.;
    let reach=select(1.-g.mazeStock.z,g.mazeStock.z,below)/max(.001,abs(offset.y));
    let tile=(eye+reach*ray)*2.;
    let squares=abs(fract(tile)-.5);
    let seam=1.-smoothstep(.44,.49,max(squares.x,squares.y));
    let bright=fract((floor(tile.x)+floor(tile.y))*.5)<.25;
    let albedo=select(.055,.38,bright&&below);
    shade=vec3f(.84,.86,.9)*(albedo*seam+.014)*g.mazeStock.w/(1.+reach*.37);
    if(below){
      let reflected=sampleHDR(vec2f(uv.x,1.-uv.y));
      shade+=g.mazeStock.y*(.26+.3*abs(offset.y))*reflected;
    }else{
      let lamp=1.-smoothstep(.15,.23,max(squares.x,squares.y*2.4));
      shade+=vec3f(.59,.79,1.)*lamp*g.mazeStock.w/(1.+reach*.25);
    }
  }
  return mix(base,shade,g.maze.x);
}
