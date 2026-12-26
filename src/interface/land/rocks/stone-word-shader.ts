// The word BOULDER in fitted stones, marched through their distance field.
export const wordFS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler3D;
uniform sampler2D S,N;uniform sampler3D R;uniform vec2 res,span,cell;uniform float t;uniform vec4 view,lean[32];out vec4 o;
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 uv=(i.xy+vec2(37.,239.)*i.z)+f.xy;vec2 rg=textureLod(N,(uv+.5)/256.,0.).yx;return mix(rg.x,rg.y,f.z);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return textureLod(N,(i+f+.5)/256.,0.).x;}
float fb(vec3 p){return .5*n3(p)+.25*n3(p*2.03+3.1)+.125*n3(p*4.1+7.7)+.0625*n3(p*8.3+1.3)+.03;}
float sat(float v){return clamp(v,0.,1.);}
float h1(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
vec4 S4(vec2 p){return textureLod(S,(p+cell.x)/span,0.);}
int sid(vec2 p){ivec2 z=textureSize(S,0);vec2 u=clamp((p+cell.x)/span,0.,1.);return int(floor(texelFetch(S,min(ivec2(u*vec2(z)),z-1),0).g+.5));}
vec3 own(vec3 p,float id){return p*.0205+vec3(.31,.57,.13)*id;}
float map(vec3 p){
 vec4 s=S4(p.xy);int i=sid(p.xy);float id=float(i);vec3 q=own(p,id);
 float chip=textureLod(R,q,0.).a,big=n3(vec3(p.xy*.050,id*3.+p.z*.03))-.5;
 // How far inside its own stone, and the round shoulder that gives.
 float in_=12.5*(s.r-.43);in_+=1.3*big+.8*(chip-.45);
 float u=sat((s.r-.42)/.57+.05*big),dome=sqrt(max(0.,1.-(1.-u)*(1.-u)));
 float T=20.,face=T*mix(-.10,1.,dome)-T*.25+3.2*(chip-.45)*dome+2.4*big;
 if(i>0)face+=dot(p.xy-lean[i].xy,lean[i].zw)*dome+3.*(h1(id*3.1)-.5);
 return max(-in_*.8,max((p.z-face)*.55,-p.z-T));}
vec3 nor(vec3 p){vec2 e=vec2(.30,0);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float shade(vec3 p,vec3 l){float r=1.,k=1.4;for(int i=0;i<30;i++){float d=map(p+l*k);r=min(r,7.*d/k);k+=clamp(d,.7,5.);if(r<.01||k>80.)break;}return sat(r);}
float occ(vec3 p,vec3 n){float a=0.,w=1.;for(int i=1;i<=5;i++){float k=1.9*float(i);a+=w*max(0.,k-map(p+n*k));w*=.62;}return sat(1.-.085*a);}
float strands(vec2 p,float v){float y=p.y*.016+t*v;return .5*n2(vec2(p.x*.42,y*1.3))+.32*n2(vec2(p.x*1.1+9.,y*2.1))+.18*n2(vec2(p.x*2.6+5.,y*3.));}
vec4 look(vec2 f){
 vec2 c=vec2(span.x*.5-cell.x,50.);float half_=view.x;
 vec2 q=(f-.5)*vec2(2.*half_,2.*half_*res.y/res.x);
 // The eye stands a little above the word and far enough back to keep it calm.
 float D=900.,tilt=view.y;vec3 ro=vec3(c.x,c.y+view.z+D*sin(tilt),D*cos(tilt)),rd=normalize(vec3(q,-D));
 float cs=cos(tilt),sn=sin(tilt);rd=vec3(rd.x,rd.y*cs+rd.z*sn,rd.z*cs-rd.y*sn);
 float k=(30.-ro.z)/rd.z;bool hit=false;vec3 p;
 for(int i=0;i<110;i++){p=ro+rd*k;float d=map(p);if(d<.04){hit=true;break;}k+=d*.8;if(p.z<-26.)break;}
 if(!hit)return vec4(0.);
 float id=float(sid(p.xy));
 // The same light, slate and water as the boulders below.
 vec3 n=nor(p),face=n,key=normalize(vec3(-.42,.78,.46)),view_=-rd,O=own(p,id)*3.1;
 vec4 fine_=texture(R,own(p,id)*2.7+.37);n=normalize(n+(fine_.rgb*2.-1.-face*dot(fine_.rgb*2.-1.,face))*-.75);
 float ao0=occ(p,face),ao=ao0*ao0,sh=shade(p+face*.7,key),nl=max(0.,dot(n,key))*sh,soft=.5+.5*dot(n,normalize(vec3(-.2,1.,.1)));
 float a=fb(O*2.3+id),b=fb(O*7.1+2.),g=n3(O*31.);
 vec3 base=mix(vec3(.024,.033,.041),vec3(.088,.108,.122),a*.7+b*.5)*(.82+.36*g)+vec3(.020,.013,.005)*smoothstep(.58,.74,a);
 base*=mix(.74,1.32,h1(id*1.7+.3))*mix(vec3(1.07,1.,.92),vec3(.94,1.,1.07),h1(id*9.1));
 float cav=mix(.40,1.,smoothstep(.10,.60,fine_.a));ao*=cav;
 vec3 amb=mix(vec3(.05,.08,.10),vec3(.62,.80,.92),soft*soft)*.62*ao;
 vec3 col=base*(amb*.85+nl*vec3(3.3,3.2,3.0)+ao*vec3(.24,.36,.46)*max(0.,dot(face,normalize(vec3(.9,-.2,.35)))));
 vec3 r=reflect(-view_,n);float fres=mix(.045,1.,pow(1.-sat(dot(n,view_)),5.)),wet=smoothstep(.28,.62,fb(vec3(p.xy*.035,9.)));
 col+=fres*(smoothstep(-.12,.72,r.y)*(.65+.35*n2(r.xy*7.)))*mix(.7,1.35,wet)*ao*vec3(.80,.96,1.06);
 vec3 h=normalize(view_+key);col+=.05*mix(.6,1.,wet)*(pow(max(0.,dot(n,h)),120.)*26.+pow(max(0.,dot(n,h)),24.)*3.)*ao*sh;
 col+=base*vec3(.55,.75,.85)*pow(1.-sat(dot(face,view_)),2.5)*.9;
 // A thin sheet where the river washes over, never a cap of snow.
 {float up=smoothstep(.55,.92,face.y),run=n2(vec2(p.x*.11,t*.4+id))*.7+.3*n2(vec2(p.x*.31,p.z*.2+t));
  col=mix(col,vec3(.42,.52,.58)*(.55+.6*max(nl,.3)),.30*up*smoothstep(.40,.72,run));
  float thread=smoothstep(.74,.86,n2(vec2(p.x*.16+3.,id)))*smoothstep(.45,.75,strands(p.xy,.9))*smoothstep(.2,.7,face.z);col=mix(col,vec3(.52,.63,.69),.42*thread);
 }
 col=max(col,0.);col=(col*(2.35*col+.05))/(col*(2.35*col+.62)+.10);
 return vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}
void main(){vec4 s=look(gl_FragCoord.xy/res);o=vec4(s.rgb*s.a,s.a);}`
