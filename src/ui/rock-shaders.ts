// Boulder's drawing of the falls. Lengths are CSS pixels from the top left
// of the drawing unless a name says otherwise.

export const noise = `
// Whole numbers, so that neighboring cells agree on their shared corners.
float h1(vec2 p){uvec2 q=uvec2(ivec2(p*8.))*1664525u+1013904223u;q.x+=q.y*1664525u;q.y+=q.x*1664525u;q^=q>>16;q.x+=q.y*1664525u;return float((q.x^(q.x>>16))>>8)/16777216.;}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.7));}
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f2(vec2 p){return .5*n2(p)+.26*n2(p*2.1+7.)+.14*n2(p*4.3+3.)+.1*n2(p*8.9);}
float f3(vec3 p){return .5*n3(p)+.26*n3(p*2.1+7.)+.14*n3(p*4.3+3.)+.1*n3(p*8.9);}
`
/** Needs the noise above it. */
export const relief = `
// Stone breaks in shallow scoops that meet in sharp ridges.
float scoop(vec3 q){vec3 i=floor(q),f=q-i;float a=9.;
  for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z),o=g+.05+.9*vec3(h3(i+g),h3(i+g+7.3),h3(i+g+13.1))-f;a=min(a,dot(o,o));}
  return a;}
float crackle(vec3 q){float a=abs(n3(q*1.7+vec3(3,1,0))+.16*n3(q*9.)-.60);return smoothstep(0.,.022,a);}
float fine(vec3 q){vec3 w=q+.09*(n3(q*5.)-.5);
  return .17*scoop(w*vec3(1.7,2.0,1.7)+3.)+.046*scoop(w*vec3(4.6,5.6,4.6)+11.)+.013*scoop(w*13.)+.030*crackle(q)+.016*f3(q*17.);}
`
export const head = '#version 300 es\nprecision highp float;precision highp int;\n'

export const screenVertex = '#version 300 es\nvoid main(){gl_Position=vec4(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1,0,1);}'

// Broken basalt, for the cliffs and for the slab the controls are cut into.
const basalt = `
vec2 cell(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,id=0.;
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=h2(i+g),o=g+.05+.9*r-f;float d=dot(o,o);if(d<a){a=d;id=r.x;}}
  return vec2(a,id);}
float wall(vec2 p,vec4 cliff,float seed){
  float c=cos(cliff.z*.3),s=sin(cliff.z*.3);
  p.x+=seed;p=mat2(c,-s,s,c)*p;p+=16.*(vec2(n2(p*.03),n2(p*.03+40.))-.5);
  vec2 a=cell(p*vec2(.0115/cliff.y,.0085/cliff.x)),b=cell(p*vec2(.030,.036)+9.),d=cell(p*vec2(.085,.11)+4.);
  float v=p.y*.026*cliff.w+n2(p*.012)*2.2,bed=smoothstep(0.,.10,.5-abs(fract(v)-.5));
  return 66.*a.x+18.*b.x+5.*d.x+3.*bed+5.*f2(p*.11)+1.1*n2(p*.6);
}
vec3 stone(vec2 p,vec4 cliff,float seed){
  float e=1.1,h=wall(p,cliff,seed);
  vec2 g=vec2(wall(p+vec2(e,0),cliff,seed)-h,wall(p+vec2(0,e),cliff,seed)-h)/e;
  vec3 n=normalize(vec3(-g*.75,1.));
  float d=max(0.,dot(n,normalize(vec3(-.55,-.62,.45)))),s=pow(max(0.,dot(n,normalize(vec3(-.35,-.55,1.)))),26.);
  return vec3(.016,.021,.025)+vec3(.24,.27,.29)*d*d+vec3(.55,.72,.80)*s*.42;
}
const vec4 slabCliff=vec4(1.,1.05,.18,1.35);
/** The slab from its broken upper edge down. Alpha is its cover. */
vec4 slab(vec2 p,float top,float k){
  float lip=top+7.*k*(f2(vec2(p.x*.035/k,2.))-.5)*2.+2.5*(n2(vec2(p.x*.3,9.))-.5),b=p.y-lip;
  if(b<-13.*k)return vec4(0.);
  float grain=n2(p*1.7)*.5+n2(p*.7)*.5;
  vec3 c=mix(stone(p/k*.8+vec2(90,310),slabCliff,0.)*.62,vec3(.040,.046,.050)*(.70+.6*grain),.55);
  c*=mix(1.18,.62,clamp(b/340.,0.,1.));
  c+=vec3(.16,.19,.20)*exp(-abs(b-1.)*.55);
  if(b<0.){c=stone(p*vec2(1.,3.)/k+30.,slabCliff,0.)*1.725+vec3(.05,.08,.09);
    c+=vec3(.5,.66,.72)*smoothstep(.66,.8,n2(p*vec2(.05,.5)/k))*.55;}
  return vec4(c,smoothstep(-13.*k-1.,-13.*k+1.,b+4.*k*(n2(vec2(p.x*.09/k,4.))-.5)*2.));
}
`
const finish = `
vec3 finished(vec3 c,vec2 p,float width,float dpr){
  c*=1.-.42*pow(abs(p.x/width*2.-1.),3.);
  c=pow(clamp(c*1.06,0.,1.),vec3(.86));
  return c+(h1(p*dpr)-.5)*.022;
}`

export const slabFragment = `${head}uniform vec2 uSize;uniform float uDpr,uScale;out vec4 color;${noise}${basalt}${finish}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y*uDpr-gl_FragCoord.y)/uDpr;
  color=vec4(finished(slab(p+vec2(0,14),0.,uScale).rgb,p,uSize.x,uDpr),1);
}`

/** The parts of the drawing that hold still: cliffs, and the slab's edge in
 * alpha. Colors are stored as square roots, for detail in the darks. */
export const cliffFragment = `${head}uniform vec2 uSize;uniform float uDpr,uSeed;uniform vec4 uCliff,uLay;out vec4 color;${noise}${basalt}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y*uDpr-gl_FragCoord.y)/uDpr;float k=uLay.w;
  vec4 s=slab(p,uSize.y-14.,k);
  float side=abs(p.x-uLay.y)/uLay.z;
  vec3 c=stone(p/k+vec2(0,40),uCliff,uSeed)*1.15*smoothstep(.55/uCliff.y,1.25,side+.25)*mix(.55,1.05,smoothstep(0.,uSize.y*.5,p.y));
  c+=vec3(.012,.035,.045);
  color=vec4(sqrt(clamp(mix(c,s.rgb,s.a),0.,1.)),s.a);
}`

/** One placed rock, drawn from the mesh that stands in the scene. */
export const rockVertex = `#version 300 es
layout(location=0) in vec3 at;layout(location=1) in vec3 normal;
uniform vec2 uSize;uniform vec4 uRock;uniform float uHalf;
out vec3 vAt,vNormal;out float vHeight;
void main(){
  float c=cos(uRock.w),s=sin(uRock.w);
  vec2 q=vec2(c*at.x+s*at.y,-s*at.x+c*at.y);
  vec2 p=uRock.xy+vec2(q.x,-q.y)*uRock.z;
  vAt=at;vNormal=normal;vHeight=q.y/uHalf;
  gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,-at.z*.3,1);
}`
export const rockFragment = `${head}in vec3 vAt,vNormal;in float vHeight;
uniform vec4 uRock;uniform vec3 uColor;uniform float uGloss,uOffset,uPicked;
layout(location=0) out vec4 color;layout(location=1) out vec4 facing;${noise}
${relief}void main(){
  vec3 ps=vAt+uOffset*vec3(3.1,1.7,2.3),n=normalize(vNormal);vec2 e=vec2(.006,-.006);
  vec3 g=(e.xyy*fine(ps+e.xyy)+e.yyx*fine(ps+e.yyx)+e.yxy*fine(ps+e.yxy)+e.xxx*fine(ps+e.xxx))/(4.*e.x*e.x);
  n=normalize(n-.62*(g-n*dot(g,n)));
  float c=cos(uRock.w),s=sin(uRock.w);
  n.xy=vec2(c*n.x+s*n.y,-s*n.x+c*n.y);
  vec3 L=normalize(vec3(-.62,.66,.50)),H=normalize(L+vec3(0,0,1)),B=normalize(vec3(.75,.55,-.12));
  float t=f3(ps*4.),grain=n3(ps*60.),wet=.55+.45*n3(ps*3.+2.);
  float dif=max(0.,dot(n,L)),rim=pow(max(0.,dot(n,B)),1.5),sheen=pow(1.-max(0.,n.z),3.);
  float shine=pow(max(0.,dot(n,H)),38.)*1.25*wet+pow(max(0.,dot(n,H)),8.)*.15;
  float ao=(.30+.70*crackle(ps))*(.50+.75*min(1.,scoop((ps+.09*(n3(ps*5.)-.5))*vec3(1.7,2.0,1.7)+3.)*1.6));
  vec3 r=uColor*mix(.45,1.35,t*.7+grain*.3)*(2.5*dif*vec3(1.,.97,.9)+(max(0.,n.y)*.5+.12)*vec3(.6,.85,1.)+.10)*ao;
  r+=mix(vec3(.86,.95,1.),uColor*3.,uGloss*.6)*shine*mix(.62,1.1,uGloss)+vec3(.42,.70,.82)*(rim*.34+sheen*.24*max(0.,n.y+.4));
  color=vec4(sqrt(clamp(r,0.,1.)),1);facing=vec4(n.y*.5+.5,clamp(vHeight,-1.2,1.2)/2.4+.5,uPicked,1);
}`

export const rockSlots = 8
const water = `uniform vec2 uSize;uniform float uDpr,uTime,uFlow,uBreak;uniform int uCount;
uniform vec4 uRocks[${rockSlots}];  // center, half width and half height, the highest first
uniform vec4 uLay;                 // pool, middle and half width of the falls at the pool, scale
uniform vec2 uTop;                 // the same middle and half width at the top
vec2 span(float y){return mix(uTop,uLay.yz,clamp(y/uLay.x,0.,1.));}
`
export const fallsFragment = `${head}${water}uniform sampler2D uCliffs,uStone,uFacing;out vec4 color;${noise}${finish}
// How far a rock has pushed the water aside at this height. It closes again below.
float gapOf(vec4 r,float y){
  float s=(y-(r.y-r.w))/r.z;
  return r.z*1.04*sqrt(smoothstep(-.16,.55,s))*mix(1.,.80,smoothstep(.7,3.6,s));
}
vec4 falls(vec2 p){
  float k=uLay.w,x=p.x,pile=0.,thin=1.,own=0.,wob=7.*k*(f2(vec2(p.x*.05/k,uTime*1.4))-.5);
  // Follow the water back up, from the lowest rock to the highest.
  if(uBreak>0.)for(int i=uCount-1;i>=0;i--){
    vec4 c=uRocks[i];if(p.y<c.y-c.w*1.5)continue;
    float g=gapOf(c,p.y+wob),X=x-c.x;
    if(g<1.)continue;
    float e=abs(X)/g;
    if(e<1.){
      // A little finds its way behind the stone, and below it runs off its front.
      own=1.;thin=min(thin,mix(.45,.80,smoothstep(.2,.9,(p.y-c.y)/c.w)));x=c.x+X*.85;pile+=.25;continue;
    }
    float far=max(1.,X*X-g*g*.93);x=c.x+sign(X)*sqrt(far);pile+=clamp(abs(X)/sqrt(far)-1.,0.,1.1);
  }
  pile=min(pile,1.2);
  vec2 at=span(p.y);
  float u=(x-at.x)/k,fall=max(0.,p.y+24.)/k,V=sqrt(fall+18.)*1.55-uTime*3.2;
  u+=5.*(n2(vec2(u*.02,V*.22))-.5)+.7*(n2(vec2(u*.2,V*1.1))-.5);
  float air=smoothstep(0.,1.,fall/(uSize.y*.8/k));
  float wide=n2(vec2(u*.040,V*.07+3.)),rib=n2(vec2(u*.15,V*.16)),thread=n2(vec2(u*.52,V*.30)),hair=n2(vec2(u*1.5,V*.85)),silk=n2(vec2(u*3.6,V*1.3+9.)),fr=n2(vec2(u*.8,V*3.1));
  float tone=.17*wide+.23*rib+.26*thread+.22*hair+.14*silk,wing=at.y/k*(1.+.05*sin(V*.6));
  float edge=(wing-abs(u))/(wing*.24)+(rib-.5)*1.7+(thread-.5)*1.2,a=smoothstep(-.1,.75,edge);
  a*=mix(1.,smoothstep(.16,.42,.5*rib+.34*thread+.22*hair+.3*pile+.10),.70);
  a*=mix(1.,smoothstep(.30,.60,.4*rib+.35*thread+.25*hair),own)*thin;
  float w=smoothstep(.30,.68,tone+.17*(fr-.5)+.13*pile+.13*air+.34*(.6*n2(vec2(p.x*.34/k,V*.5))+.4*n2(vec2(p.x*1.1/k,V*.9))-.5)*min(1.,pile*2.));
  vec3 c=mix(vec3(.055,.20,.27),vec3(.36,.62,.72),smoothstep(0.,.45,w));
  c=mix(c,vec3(.93,.985,1.),smoothstep(.35,.95,w));
  c*=.80+.34*smoothstep(.45,.75,rib);
  c*=mix(1.06,.80,clamp((u/wing)*.5+.5,0.,1.));
  return vec4(c,a*uFlow);
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uSize.y*uDpr-gl_FragCoord.y)/uDpr,uv=gl_FragCoord.xy/(uSize*uDpr);
  float k=uLay.w,pool=uLay.x,middle=uLay.y,wing=uLay.z;
  vec4 still=texture(uCliffs,uv);still.rgb*=still.rgb;
  if(still.a>=1.){color=vec4(finished(still.rgb,p,uSize.x,uDpr),1);return;}
  vec3 c=still.rgb;
  vec4 w=falls(p);
  c=mix(c,w.rgb,w.a);
  float dy=p.y-pool;
  if(dy>-3.){
    float z=1./(.05+max(0.,dy)*.012/k),wav=f2(vec2((p.x-middle)*.012*sqrt(z)/k,z*3.4+uTime*.5));
    float rip=n2(vec2((p.x)*.03/k,dy*.36/k+uTime*1.2+wav*3.));
    vec3 q=mix(vec3(.008,.035,.05),vec3(.09,.27,.34),smoothstep(.42,.72,wav)*.8);
    q+=vec3(.55,.78,.86)*smoothstep(.60,.80,rip)*smoothstep(wing*1.5,wing*.1,abs(p.x-middle))*.75;
    c=mix(c,q,smoothstep(-3.,2.,dy));
  }
  for(int n=0;n<uCount;n++){vec4 r=uRocks[n];
    c*=mix(.45,1.,smoothstep(.75,1.35,length((p-r.xy)/r.zw-vec2(.10,.12))));}
  vec4 s=texture(uStone,uv),seen=vec4(0);
  if(s.a>0.){
    vec4 f=texture(uFacing,uv)/s.a;vec3 r=s.rgb/s.a;r*=r;
    // Rocks show through the water, the picked one most of all.
    seen=vec4(r*1.7+vec3(.030,.040,.046),mix(.50,.85,f.z)*s.a);
    float up=f.x*2.-1.,hgt=f.y*2.4-1.2,wet=uBreak*uFlow*smoothstep(span(p.y).y*1.1,span(p.y).y*.75,abs(p.x-span(p.y).x));
    float run=n2(vec2(p.x*.24/k+3.*n2(p*.03/k),p.y*.025/k-uTime*1.6)),runs=smoothstep(.60,.84,run+.16*max(0.,hgt)-.03);
    r=mix(r,vec3(.70,.88,.95),runs*.40*smoothstep(-1.1,.5,hgt)*wet);
    float crown=smoothstep(.40,.95,up+.34*(f2(p*.12/k-vec2(0,uTime*2.))-.5)*2.)*smoothstep(.10,.60,hgt+.25*(f2(p*.07/k)-.5));
    r=mix(r,vec3(.90,.97,1.)*(.72+.42*f2(p*.16/k)),crown*.92*wet);
    r*=mix(1.,.28,smoothstep(pool-20.*k,pool+4.,p.y));
    float cover=1.-smoothstep(pool+1.,pool+9.*k,p.y+5.*k*(f2(vec2(p.x*.08/k,uTime))-.5));
    c=mix(c,r,cover*s.a);
  }
  // Spray thrown off each crown.
  if(uBreak*uFlow>0.)for(int n=0;n<uCount;n++){
    vec4 r=uRocks[n];float S=max(r.z*.8,r.w),nn=float(n)*11.;
    vec2 d=vec2((p.x-r.x)/r.z,(p.y-r.y+r.w)/(S*.8)),at=span(r.y);
    if(abs(d.x)>1.4||abs(d.y)>1.6)continue;
    float on=smoothstep(at.y*1.15,at.y*.8,abs(r.x-at.x)),high=-d.y-.18*d.x*d.x,xs=d.x/(1.+.75*max(high,0.));
    xs+=.05*(n2(vec2(xs*9.,high*6.-uTime*2.+float(n)*5.))-.5);
    float reach=(.08+.42*n2(vec2(xs*4.6+2.+nn,uTime*.8))+.34*n2(vec2(xs*13.+nn,uTime*1.4))+.20*n2(vec2(xs*41.,uTime*2.)))*exp(-xs*xs*1.2);
    float jet=.55*n2(vec2(xs*30.+nn,high*7.-uTime*3.))+.45*n2(vec2(xs*80.,high*15.-uTime*5.)),puff=f2(p*.055/k+vec2(nn,-uTime*.6));
    float up=smoothstep(reach,reach*.05,high)*smoothstep(-.14-.16*puff,.02,high);
    float burst=up*(.30+.62*jet+.42*puff)+exp(-abs(high-.04)*8.)*exp(-xs*xs*1.6)*puff*.95;
    burst*=smoothstep(1.12,.55,abs(d.x)+.22*(puff-.5));
    c=mix(c,mix(vec3(.60,.83,.91),vec3(1.),smoothstep(.30,.85,burst)),clamp(burst*1.05,0.,.96)*on*uFlow);
  }
  float X=(p.x-middle)/wing,yy=dy/k,roll=f2(vec2(p.x*.045/k,yy*.06-uTime*.5));
  c=mix(c,vec3(.80,.92,.96),uFlow*clamp(smoothstep(1.35,.3,abs(X))*exp(-max(0.,-yy)*.034)*smoothstep(38.,-4.,yy)*(roll*1.9-.18),0.,.94));
  float foam=smoothstep(1.4,.5,abs(X))*exp(-abs(yy-3.)*.085)*(n2(vec2(p.x*.13/k,yy*.34+uTime))+roll);
  c=mix(c,vec3(.97,1.,1.),uFlow*smoothstep(.50,1.0,foam)*.94);
  c=mix(c,seen.rgb,seen.a);
  c=mix(c,still.rgb,still.a);
  color=vec4(finished(c,p,uSize.x,uDpr),1);
}`

/** Drops as thin quads. Each flies the same arc over and over, so a frame
 * depends on nothing but the time. */
export const dropVertex = `${head}${water}out float vFade;
float hash(float n){return fract(sin(n)*43758.5453);}
void main(){
  float i=float(gl_InstanceID),k=uLay.w,a=hash(i+.31),b=hash(i*1.7+4.),c=hash(i*2.3+9.),d=hash(i*3.1+2.),side=hash(i*4.7+5.)>.5?1.:-1.;
  float life=fract(a+uTime*(.55+.4*b));vec2 at,v;
  if(gl_InstanceID%5<3&&uCount>0&&uBreak>0.){
    vec4 r=uRocks[gl_InstanceID%uCount];vec2 falls=span(r.y);float S=max(r.z*.7,r.w)*.9,bias=b-.5;
    v=vec2((.15+.95*d)*side*1.55,0.)*(.35+.95*c*c+.2*d)*S;v.y=-(.35+.95*c*c+.2*d)*S*(1.2-.5*(.15+.95*d));
    vec2 from=vec2(r.x+bias*r.z*1.7,r.y-r.w*(1.-1.6*bias*bias));
    at=from+v*life+vec2(0,1.75*S*life*life);v.y+=3.5*S*life;
    vFade=(1.-life)*(.35+.65*c)*step(abs(from.x-falls.x),falls.y);
  }else{
    v=vec2((d-.5)*110.,-(40.+170.*c*c*c))*k;
    at=vec2(uLay.y+side*uLay.z*b,uLay.x+4.)+v*life+vec2(0,190.*k*life*life);v.y+=380.*k*life;
    vFade=(1.-life*.8)*(.35+.6*c);
  }
  float r=(.35+1.3*pow(hash(i*5.3+1.),9.)+.42*hash(i*5.3+1.))*(k<1.?.75:1.),l=max(1.,length(v)),q=min(7.,l*.018)*r*.5+r*.6;
  vec2 along=v/l,corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  vec2 p=at+along*corner.y*q+vec2(-along.y,along.x)*corner.x*r*.7;
  vFade*=uFlow*step(at.y,uLay.x+14.*k);
  gl_Position=vFade>0.?vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,0,1):vec4(2,2,0,1);
}`
export const dropFragment = `${head}in float vFade;out vec4 color;void main(){color=vec4(.93,.98,1.,1.)*vFade;}`
