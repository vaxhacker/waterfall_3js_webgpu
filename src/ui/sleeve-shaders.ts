// The record sleeve and the liquid on it. All lengths are CSS pixels, x to the
// right, y down and z out of the paper.

const ink = `const vec3 LAV=vec3(.733,.659,.953),INK=vec3(.102,.078,.165),PINK=vec3(1.,.196,.435),LEM=vec3(.945,1.,.514);
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
`
const head = `#version 300 es
precision highp float; precision highp sampler2D;
`

export const wholeVertex = `#version 300 es
void main(){ gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.); }`

/** The printed matter: a lemon sheet, the lavender square and the dark spine.
 * It is drawn once for each size. The orbs read it back. */
export const paperFragment = `${head}out vec4 o;
uniform vec2 size; uniform float density,spine,gridLeft,side,cell,quiet; uniform sampler2D letters;
${ink}
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float line(float a,float w){ return smoothstep(w+.5,w-.5,abs(a)); }
void main(){
  vec2 p=gl_FragCoord.xy/density; float k=cell/63.;
  float pulp=(n(p*.9)-.5)*.028+(n(p*vec2(.11,.5))-.5)*.016+(h(floor(p*2.))-.5)*.022;
  vec3 c=LEM; vec2 q=p-vec2(gridLeft+side,side);
  if(p.x<gridLeft){ c=LEM; }
  else if(max(q.x,q.y)>0.){ float sh=length(max(q-vec2(2.,4.)*k,0.)); c*=1.-.34*exp(-sh/(9.*k))-.10*exp(-sh/(34.*k)); }
  else {
    c=LAV; vec2 g=p-vec2(gridLeft,0.),a=abs(fract(g/cell+.5)-.5)*cell,id=floor(g/cell);
    c=mix(c,INK,max(line(a.x,.42),line(a.y,.42))*.62);
    // A coarse printed field, denser towards one corner.
    vec2 r=fract(g/(cell*.25))-.5; float den=smoothstep(.80,.06,length((g/side-vec2(.86,.80))*vec2(.92,1.15)))*quiet, sz=.46*den;
    if(den>.07) c=mix(c,INK,smoothstep(sz+.06,sz-.06,max(abs(r.x),abs(r.y)))*.90);
    if(id==vec2(1.,5.)||id==vec2(6.,2.)) c=mix(c,PINK,.94);
    if(id==vec2(2.,2.)) c=mix(c,LEM,.95);
    c=mix(c,INK,texture(letters,vec2(g.x/side,g.y/cell)).r*step(g.y,cell));
    c*=1.-.05*smoothstep(3.,0.,-q.y)-.05*smoothstep(3.,0.,-q.x);
  }
  if(p.x<spine){ c=INK*(1.+.10*smoothstep(spine-7.,spine,p.x)); if(p.x>spine-1.2) c=LAV*.6; }
  o=vec4(lin(clamp(c+pulp*(c.r*.6+.4),0.,1.)),1.);
}`

export const copyFragment = `${head}out vec4 o; uniform sampler2D paper; uniform float tall;
void main(){ o=vec4(pow(texelFetch(paper,ivec2(gl_FragCoord.x,tall-gl_FragCoord.y),0).rgb,vec3(1./2.2)),1.); }`

const table = `uniform sampler2D drops,forms; uniform vec2 size;
`
/** One quad around each form, or around each shadow when \`casting\` is set. */
export const formVertex = `#version 300 es
precision highp float; precision highp sampler2D;
${table}uniform float casting,unit; flat out int which; out vec2 at;
void main(){
  which=gl_InstanceID; vec2 u=vec2(gl_VertexID&1,gl_VertexID>>1); vec4 b;
  if(casting>0.){ vec4 d=texelFetch(drops,ivec2(0,which),0); vec2 m=d.xy+vec2(30.,48.)*unit; b=vec4(m-d.w*1.7-30.*unit,m+d.w*1.7+30.*unit); }
  else b=texelFetch(forms,ivec2(0,which),0);
  at=mix(b.xy,b.zw,u); vec2 c=at/size*2.-1.; gl_Position=vec4(c.x,-c.y,0.,1.);
}`

/** Contact shadow. The bright spill inside it follows Light beneath spheres. */
export const shadowFragment = `${head}${table}flat in int which; in vec2 at; out vec4 o;
uniform float unit,spine,caustic,edge;
void main(){
  if(at.x<spine||at.y>edge) discard;
  vec4 d=texelFetch(drops,ivec2(0,which),0); float r=d.w,big=smoothstep(8.*unit,50.*unit,r);
  float occ=mix(.26,.62,big)*smoothstep(1.45,.40,length((at-d.xy-vec2(26.,40.)*unit)/vec2(1.,1.06))/r);
  float spill=(.9*exp(-pow((length(at-d.xy-vec2(36.,54.)*unit)/r-.50)*4.2,2.))+.7*exp(-pow(length(at-d.xy-vec2(44.,66.)*unit)/r*3.4,2.)))*big*caustic;
  o=vec4(pow(mix(vec3(1.),vec3(.20,.13,.38),occ)+vec3(1.,.80,1.1)*spill*.15,vec3(1./2.2)),1.);
}`

/** Follow one ray through each form onto the paper. */
export const liquidFragment = `${head}${table}flat in int which; in vec2 at; out vec4 o;
uniform sampler2D paper; uniform vec4 near[32]; uniform int nearby;
uniform float density,unit,spine,edge,gap,clock,glint,scale;
uniform vec4 liquid,hue,finish,film; // index mirror absorption local | hue spread amount glow | rough ripple light split | strength thickness shimmer spacing
uniform vec4 band,turn; // width thickness major twist | tilt cos sin, heading cos sin
uniform float bandPhase; uniform vec2 spikes;
${ink}
int first,count,kind;
struct Drop{ vec3 c; vec3 ax; float soft; };
Drop drop(int i){ vec4 a=texelFetch(drops,ivec2(0,i),0),b=texelFetch(drops,ivec2(1,i),0); return Drop(a.xyz,vec3(a.w,b.x,a.w),b.w); }
float ball(vec3 p,Drop d){ return (length((p-d.c)/d.ax)-1.)*min(d.ax.x,d.ax.y); }
float smin(float a,float b,float q){ if(q<=0.) return min(a,b); float e=max(q-abs(a-b),0.)/q; return min(a,b)-e*e*q*.25; }
/** The strip of a hoop or a Möbius band, as the solver measures it. */
float strip(vec3 p,Drop d){
  vec3 q=(p-d.c)/d.ax; q.y=-q.y;
  float x=q.x*turn.z-q.z*turn.w,e=q.x*turn.w+q.z*turn.z,y=q.y*turn.x+e*turn.y,z=e*turn.x-q.y*turn.y;
  float radial=length(vec2(x,z)),off=radial-band.z,u=radial>1e-7?atan(z,x):0.,a=bandPhase+u*band.w,c=cos(a),s=sin(a);
  float f=c*off+s*y,g=c*y-s*off,ga=f/(band.x*band.x),gb=g/(band.y*band.y),m=sqrt(f*ga+g*gb);
  float gu=band.w*(ga*g-gb*f)/max(1e-4,radial),l=length(vec3(ga,gb,gu)),tube=length(vec2(off,y))-band.x;
  float height=0.;
  if(spikes.x>0. && off>0.){
    float v=atan(y,off),a=.5*spikes.y*u+(abs(v)>.523598776?1.570796327:0.);
    float left=max(0.,1.-length(sin(vec2(a,3.*v))));
    height=spikes.x*left*left;
  }
  float gap=l>1e-5?(m-1.-height)*m/l:-band.y;
  // The cone can be nearer than the smooth core, even in a valley.
  return max(tube-spikes.x*band.x,gap)*min(d.ax.x,d.ax.y);
}
// Same neck profile as dripBody in gpu/drips.wgsl. Sleeve Y points down.
// A subpixel thread gets a half-pixel radius so it cannot flicker in and out.
float attached(vec3 p,Drop b,int row){
  vec4 info=texelFetch(drops,ivec2(3,row),0);
  float gapToBall=ball(p,b);
  if(info.z<.5) return gapToBall;
  vec4 lineData=texelFetch(drops,ivec2(2,row),0);
  float reach=max(.001,lineData.x),down=p.y-b.c.y+reach,across=length(p.xz-b.c.xz);
  float t=clamp(down/reach,0.,1.),foot=lineData.y,flare=max(.001,info.x),least=.5/density;
  float widening=foot*exp(-max(0.,down)/flare)*(1.-t*t);
  float steep=widening/flare+2.*foot*t/max(reach,foot);
  float neck=(across-max(least,mix(lineData.z,lineData.w,t)+widening))/sqrt(1.+steep*steep);
  if(down<0.) neck=length(vec2(across,down))-max(least,lineData.z+foot);
  else if(down>reach) neck=length(vec2(max(0.,neck),down-reach));
  vec4 beads=texelFetch(drops,ivec2(4,row),0);
  for(int i=0;i<2;i++){
    vec2 bead=i==0?beads.xy:beads.zw;
    if(bead.y>0.){
      float r=max(least,bead.y);
      neck=smin(neck,.62*(length(vec2(across,(down-bead.x*reach)*.62))-r),.7*r);
    }
  }
  return smin(gapToBall,neck,min(.55*info.y,1.6*lineData.w+.02*info.y));
}
float map(vec3 p){
  Drop a=drop(first);
  float d=kind==2?strip(p,a):ball(p,a);
  for(int i=1;i<count;i++){ Drop b=drop(first+i); d=smin(d,attached(p,b,first+i),b.soft); }
  return d;
}
vec3 slope(vec3 p){ vec2 e=vec2(.35,0.); return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx))); }
vec2 chord(vec3 p,vec3 v,vec3 c,vec3 ax){ vec3 u=(p-c)/ax,w=v/ax; float a=dot(w,w),m=-dot(u,w)/a; vec3 q=u+w*m; float r=1.-dot(q,q); if(r<=0.) return vec2(1e6,-1e6); r=sqrt(r/a); return vec2(m-r,m+r); }

/** Softboxes, a black flag and two bright cards. Rough liquid blurs them. */
vec3 room(vec3 d){
  float y=-d.y,b=.05+finish.x*.42-.0193,dim=.05/b; b=max(b,.035); dim=min(1.,.05/b*1.2);
  vec3 c=mix(vec3(.10,.07,.20),vec3(.62,.60,.86),smoothstep(-.7,.9,y)); c=mix(c,vec3(.012,.008,.03),smoothstep(.25+b,.05,abs(y-.10+.12*d.x))*.96*mix(.5,1.,dim));
  float win=smoothstep(b,0.,abs(d.x+.52)-.21)*smoothstep(b,0.,abs(y-.62)-.20); win*=1.-.92*dim*smoothstep(.022,.010,abs(d.x+.52));
  c+=vec3(5.6,5.7,6.2)*win*dim*finish.z+vec3(3.2,3.1,3.9)*dim*finish.z*smoothstep(b,0.,abs(d.x-.80)-.055)*smoothstep(b*2.,0.,abs(y-.2)-.5);
  c=mix(c,lin(PINK)*1.7,smoothstep(b,0.,abs(d.x-.34)-.26)*smoothstep(b,0.,abs(y+.60)-.12)*dim);
  return mix(c,lin(LEM)*1.25,smoothstep(b,0.,abs(d.x+.44)-.20)*smoothstep(b,0.,abs(y+.42)-.07)*dim);
}
/** The paper along a ray. \`foot\` is how many pixels of it one pixel of liquid gathers. */
vec3 behind(vec3 p,vec3 d,float back,float foot){
  if(d.z<-.02){ vec2 q=p.xy+d.xy*max(0.,p.z-back)/-d.z;
    if(q.x>-60.&&q.x<size.x+60.&&q.y>-60.) return textureLod(paper,q/size,min(5.,log2(max(max(1.,finish.x*22.),foot*density)))).rgb*1.04; }
  return room(d);
}
vec3 rainbow(float c){ float f=6.2831*(film.y*2.*sqrt(1.-(1.-c*c)/1.77)*1.33); return .5+.5*cos(f/vec3(650.,540.,450.)+vec3(0.,.3,.8)); }
vec3 dye(float h){ return clamp(abs(fract(h+vec3(0.,2./3.,1./3.))*6.-3.)-1.,0.,1.)*.86+.14; }

void main(){
  if(at.x<spine||at.y>edge) discard;
  vec4 f=texelFetch(forms,ivec2(1,which),0); first=int(f.x); count=int(f.y); kind=int(f.z);
  vec4 box=texelFetch(forms,ivec2(0,which),0),more=texelFetch(drops,ivec2(1,first),0); Drop a=drop(first);
  float px=1./density,alpha=1.,t=0.,deep=max(box.z-box.x,box.w-box.y); vec3 d=vec3(0.,0.,-1.),p=vec3(at,a.c.z+deep),q,m;
  if(kind==0){
    vec2 e=(at-a.c.xy)/a.ax.xy; float r=length(e),w=fwidth(r); alpha=clamp((1.-r)/w,0.,1.); if(alpha<=0.) discard;
    e*=min(1.,.9995/max(r,1e-5)); q=a.c+vec3(e*a.ax.xy,a.ax.z*sqrt(max(0.,1.-dot(e,e)))); m=normalize((q-a.c)/(a.ax*a.ax));
  } else {
    float low=1e5,tl=0.,ease=kind==2?.7/(1.+spikes.x*min(6.,.44*spikes.y)):.9; bool hit=false;
    for(int i=0;i<(kind==2?120:80);i++){ float e=map(p+d*t); if(e<low){low=e;tl=t;} if(e<.08){hit=true;break;} t+=max(e*ease,.12); if(t>deep*2.) break; }
    if(!hit){ alpha=1.-low/px; if(alpha<=0.) discard; t=tl; } q=p+d*t; m=slope(q); if(m.z<.02) m=normalize(vec3(m.xy,.02));
  }
  float main_r=max(a.ax.x,a.ax.y); vec3 l=(q-a.c)/main_r; float ph=more.z;
  // Capillary waves tilt the skin and leave the outline alone.
  vec3 g=vec3(cos(l.x*5.3+l.y*3.1+ph+clock*1.3),cos(l.y*6.1-l.z*4.3+ph*2.+clock*1.7),cos(l.z*4.7+l.x*3.9-clock))+.6*vec3(sin(l.y*11.+clock*2.3+ph),sin(l.x*9.-clock*2.1),0.);
  m=m+g*finish.y*1.1;
  // Ridges finer than the picture can hold widen, and soften instead of breaking into dots.
  if(film.z>0.){ float fine=film.w*scale,w=6.2831/max(9.,fine*2.2); vec2 s=q.xy*w; m.xy+=film.z*mix(.045,.11,smoothstep(3.,14.,fine))*vec2(sin(s.x*.8+s.y*.6+glint)+sin(s.x*.3-s.y+glint*.8),sin(s.y*.9-s.x*.4-glint*.9)+sin(s.x+s.y*.2+glint*.7))*smoothstep(3.,14.,main_r); }
  // The last hit sends a ring away from where it landed.
  vec4 hitAt=texelFetch(drops,ivec2(2,first),0); if(hitAt.w>.002){ vec3 s=vec3(hitAt.x,-hitAt.y,hitAt.z); float an=acos(clamp(dot(normalize(l),s),-1.,1.)),age=texelFetch(drops,ivec2(3,first),0).x;
    m+=normalize(l-s*dot(l,s)+1e-4)*sin(an*15.-age*19.)*min(.5,hitAt.w*.4)*exp(-an*.7); }
  m=normalize(m); if(m.z<.01) m=normalize(vec3(m.xy,.01));

  float cs=max(0.,m.z),back=a.c.z-gap,fr=.025+.975*pow(1.-cs,5.); vec3 r=reflect(d,m),open=room(r),mir=open;
  // A second bounce where one orb mirrors another, or the paper.
  float u=1e6; vec3 mm; for(int i=0;i<nearby;i++){ vec4 b=near[i]; if(distance(b.xyz,q)<b.w*1.02) continue; vec2 h=chord(q,r,b.xyz,vec3(b.w)); if(h.x>1.&&h.x<u){ u=h.x; mm=normalize(q+r*u-b.xyz); } }
  if(u<1e5) mir=room(reflect(r,mm))*vec3(.82,.80,.92); else if(r.z<-.02) mir=behind(q,r,back,2.*max(0.,q.z-back)/(max(.05,-r.z)*main_r*max(.08,cs)))*.95;
  mir=mix(open,mir,liquid.w);

  // Through the liquid, and out again a little differently for each color.
  float ior=liquid.x; vec3 inn=refract(d,m,1./ior),s=q+inn*.8; u=.8;
  if(kind==0) u=max(.1,chord(q-inn*.01,inn,a.c,a.ax).y);
  else for(int i=0;i<60;i++){ float e=-map(q+inn*u); if(e<.12) break; u+=max(e*(kind==2?.7:.95),.25); if(u>deep*2.) break; }
  s=q+inn*u; mm=kind==0?-normalize((s-a.c)/(a.ax*a.ax)):-slope(s);
  vec3 ins; for(int w=0;w<3;w++){ vec3 b=refract(inn,mm,ior+(float(w)-1.)*finish.w); vec3 c=dot(b,b)<.01?room(reflect(inn,mm))*.8:behind(s,normalize(b),back,.45*(1./max(.06,cs)-1.)); ins[w]=c[w]; }
  vec3 tone=dye(hue.x+more.y*hue.y); float path=u/scale;
  ins*=exp(-vec3(.0016,.0021,.0007)*u/unit)*exp(-liquid.z*path*(1.-tone)*hue.z*1.6)*mix(vec3(1.),tone*1.12,hue.z*.42);
  ins+=lin(tone)*hue.w*(.35+.65*cs);
  float coat=mix(.36,.985,liquid.y); vec3 body=mix(ins,mir*mix(vec3(.94,.95,1.),tone,hue.z*liquid.y*.6),coat+(1.-coat)*fr);
  body=mix(body,body*(.55+.95*rainbow(cs)),clamp((.30+film.x*1.3)*pow(1.-cs,1.1)+.03+film.x*.34,0.,1.));
  body+=vec3(9.,9.,10.)*finish.z*pow(max(0.,dot(r,normalize(vec3(-.45,-.62,.62)))),mix(420.,12.,sqrt(finish.x)))*mix(1.2,.12,finish.x);
  body*=mix(.38,1.,smoothstep(0.,.22,cs));
  body=body/(1.+max(vec3(0.),body-.82)*.62);
  alpha*=smoothstep(edge,edge-14.,at.y);
  o=vec4(pow(clamp(body,0.,1.),vec3(1./2.2))*alpha,alpha);
}`
