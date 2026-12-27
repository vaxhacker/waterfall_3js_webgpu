/** Lighting is worked out at each corner and blended across the face, as the
 * geometry engines of the time did. The last step rounds the colours through
 * a 4 by 4 dither. */
const light = `
uniform vec3 sun,eye,lampColor; uniform float gloss; uniform vec4 lampAt;
void shade(vec3 p,vec3 n,out vec3 lit,out vec3 spark){
 vec3 v=normalize(eye-p);
 if(dot(n,v)<0.)n=-n;
 float d=max(0.,dot(n,sun)),f=max(0.,dot(n,normalize(vec3(-.8,.25,.5))));
 vec3 toLamp=lampAt.xyz-p;
 float near=lampAt.w*max(0.,.24+dot(n,normalize(toLamp+vec3(.0001))))/(.52+dot(toLamp,toLamp));
 lit=vec3(.27,.26,.38)+vec3(.86,.82,.72)*d+vec3(.12,.17,.33)*f+lampColor*near;
 spark=vec3(1.,.96,.86)*pow(max(0.,dot(n,normalize(sun+v))),14.)*gloss;
}`
const finish = `
uniform float fog;
float bayer(vec2 p){vec2 a=mod(floor(p),4.),b=mod(a,2.),q=floor(a/2.);float i=b.x*2.+b.y*3.-4.*b.x*b.y,j=q.x*2.+q.y*3.-4.*q.x*q.y;return(4.*i+j+.5)/16.;}
vec4 print(vec3 c,float w){vec3 k=mix(c,vec3(.7255,.6549,.7882),clamp((w-9.)*fog,0.,.62));return vec4(floor(k*24.+bayer(gl_FragCoord.xy))/24.,1.);}`

export const plainVS = `#version 300 es
precision highp float;
layout(location=0)in vec3 P;layout(location=1)in vec3 N;layout(location=2)in vec4 T;
uniform mat4 camera;out vec3 c;out float w;${light}
void main(){vec3 lit,spark;shade(P,normalize(N),lit,spark);c=mix(T.rgb*lit+spark,T.rgb,T.a);gl_Position=camera*vec4(P,1.);w=gl_Position.w;}`
export const plainFS = `#version 300 es
precision highp float;in vec3 c;in float w;out vec4 o;${finish}
void main(){o=print(c,w);}`

/** Banded evening sky. */
export const skyVS = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,.9999,1.);}`
export const skyFS = `#version 300 es
precision highp float;uniform vec2 size;out vec4 o;${finish}
void main(){float t=min(1.,(1.-gl_FragCoord.y/size.y)/.62);
 vec3 a=vec3(.1725,.1647,.4471),b=vec3(.698,.5608,.7765),d=vec3(1.,.8118,.6118);
 vec3 k=t<.6?mix(a,b,t/.6):mix(b,d,(t-.6)/.4);
 o=vec4(floor(k*20.+bayer(gl_FragCoord.xy))/20.,1.);}`

/** The scene's own models in the places archiveVS (web-worlds.wgsl) puts
 * them. Change the two together. */
export const modelVS = `#version 300 es
precision highp float;
layout(location=0)in vec3 P;layout(location=1)in vec3 N;layout(location=2)in vec2 F;
uniform mat4 camera;
uniform vec3 origin;uniform float scale,heading,bank,orb,spin,rotor,cover,belly,reach,floors,breeze;uniform bool icon,flatly,deltaWing;
flat out vec2 kind;out vec3 local,world,lit,spark;out float w;${light}
const float PI=3.14159265;
vec2 turn(vec2 p,float a){return vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
void main(){
 vec3 p=P,n=N;float g=F.y,yaw=heading;bool gone=false;
 if(g==1.||g==2.){
  float a=g==1.?spin:-.63*spin;
  p.xz=turn(p.xz,a);n.xz=turn(n.xz,a);
  p=p*orb+vec3(0.,1.94+.46*max(0.,orb-.47)+.062*sin(2.*spin),0.);
 }else if(g==11.){
  if(F.x==12.||F.x==13.){
   bool side=abs(P.x)>abs(P.y);
   vec2 uv=side?vec2(-P.y,P.x):P.xy;
   uv=vec2(uv.x*sign(uv.y),abs(uv.y));
   float f=(uv.y-.72)/2.2,wide=.5+.057*f,u=clamp((uv.x/wide-.04)/.94,0.,1.);
   vec2 dir=side?vec2(0.,-sign(P.x)):vec2(sign(P.y),0.);
   float push=.61+.17*sin(f*4.9-1.5*breeze)+.22*dot(turn(dir,rotor),vec2(.6,.8));
   float x=wide*(.04+.94*cover*u);
   p=vec3(P.xy+dir*(x-uv.x),x*(.26-.24*f)+.028+sin(PI*u)*cover*.151*push*belly);
   gone=cover<.001;
  }
  p.xy=turn(p.xy,rotor);n.xy=turn(n.xy,rotor);
  p.yz=turn(p.yz,-.13);n.yz=turn(n.yz,-.13);
  p+=vec3(0.,3.58,1.1);
 }else if(g==12.){
  vec2 q=turn(p.xz,PI*.25);
  p.xz=turn(vec2(q.x,1.4+(q.y-1.4)*reach),-PI*.25);
  gone=icon;
 }else if(g==20.){
  if(deltaWing){float a=.41+.15*cos(2.*yaw);p.yz=turn(p.yz,a);n.yz=turn(n.yz,a);}
  p.xy=turn(p.xy,bank);n.xy=turn(n.xy,bank);
 }else if(g==41.){
  p.y+=.19+.683*floors;
 }else if(g>30.&&g<49.){
  gone=g>floors+30.;
 }
 p.xz=turn(p.xz,yaw);n.xz=turn(n.xz,yaw);
 world=origin+p*(gone?0.:scale);
 local=P;kind=F;
 shade(world,normalize(n),lit,spark);
 gl_Position=camera*vec4(world,1.);w=gl_Position.w;
}`
export const modelFS = `#version 300 es
precision highp float;
flat in vec2 kind;in vec3 local,world,lit,spark;in float w;out vec4 o;
uniform vec4 coat;uniform vec3 inks[19];uniform float glow,brick,age,patina;uniform bool flatly;uniform int ghost;${light}${finish}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
void main(){
 if(ghost>0&&mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)>0.)discard;
 float ink=kind.x,g=kind.y;vec3 tint=inks[int(ink)];
 if(g>=10.&&g<15.){
  if(ink==10.&&length(local.xz)<1.01&&local.y<3.12){
   vec2 row=vec2(23.*atan(local.z,local.x)/6.2831853,local.y*11.);row.x+=.5*floor(row.y);
   vec2 cell=abs(fract(row)-.5);
   float px=max(fwidth(row.y),.001),joint=smoothstep(.36-px,.48,max(cell.x*.98,cell.y))*(1.-smoothstep(.3,.8,px));
   float worn=noise(vec2(local.x-local.z,local.y*.76)*6.1),loss=brick*(.39+.64*worn+.54*(1.-smoothstep(.52,2.4,local.y)));
   vec3 course=mix(mix(vec3(.55,.24,.17),vec3(.75,.38,.27),hash(floor(row))),vec3(.82,.72,.64),joint*.8);
   tint=mix(tint*mix(1.,.72,worn*age),course,smoothstep(.3,.62,loss));
  }else if(g==13.&&ink==11.){
   float streak=noise(11.*vec2(local.x-.58*local.z,local.y*.33));
   tint=mix(tint,vec3(.28,.56,.53),clamp(patina+.4*streak-.2,0.,1.));
  }else if(ink==9.||ink==16.||ink==18.){
   tint*=1.-age*.42*noise(vec2((local.x+local.z)*17.,local.y*4.));
  }else if(ink==12.||ink==13.){
   tint*=1.-.26*age*noise(local.xy*7.);
  }else if(g==14.||ink==1.||ink==15.||ink==2.){
   float grain=noise(vec2(local.x+local.z,local.y)*12.);
   tint=mix(tint,vec3(.3,.38,.2),.62*age*(1.-smoothstep(.01,.3,local.y+.1*grain)));
  }
 }
 // Preview in display space, using the same model-local pattern axes.
 if(coat.x>0.&&ink!=5.&&ink!=6.&&ink!=12.&&ink!=13.){
   vec2 q=vec2(local.x+.73*local.z,local.y-.27*local.z)/coat.z;
   float grain=noise(q*vec2(9.,5.));
   float seam=1.-smoothstep(.06,.4,abs(sin(11.*(q.y+.65*q.x+.46*grain))));
   vec3 gold=vec3(.98,.72,.28);
   vec3 c=vec3(.85,.88,.84);
   if(coat.x==1.){
     if(ink==2.||ink==14.||ink==15.||ink==18.)c=vec3(.06,.24,.46);
     c=mix(c,vec3(.18,.41,.48),seam*.81);
   }else if(coat.x==2.)c=mix(vec3(.01,.22,.16),vec3(.32,.85,.61),.12+.52*grain+.36*seam);
   else if(coat.x==3.){
     vec2 grid=abs(fract(q*vec2(6.,7.92))-.5);
     c=mix(vec3(.06,.33,.7),gold,smoothstep(.42,.5,max(grid.x,grid.y)));
   }else if(coat.x==4.)c=mix(vec3(.105,.069,.17),vec3(.55,.29,.61),seam);
   else if(coat.x==5.)c=mix(vec3(.9,.48,.27),vec3(.16,.58,.48),smoothstep(.57,.83,grain));
   else c=mix(vec3(.39,.47,.69),vec3(.93,.98,1.),.5+.5*sin(18.*q.y));
   if(ink==3.)c=mix(c,gold,coat.w);
   tint=mix(tint,c,coat.y);
 }
 vec3 a=lit,b=spark;
 if(flatly)shade(world,normalize(cross(dFdx(world),dFdy(world))),a,b);
 vec3 c=mix(tint*a+b,tint*mix(.42,1.,ink==6.?glow:1.),ink==5.?.55:ink==6.?.9:0.);
 if(ink==6.&&g==50.){
   vec2 uv=local.xy/vec2(.3225,.645)+vec2(0.,.55/.645);
   float y=uv.y-.83;
   float disc=length(vec2(uv.x,2.*y-.42));
   vec2 lines=abs(fract(vec2(1.5*uv.x,2.)/max(.025,abs(y)))-.5);
   float grid=(1.-smoothstep(0.,.08,min(lines.x,lines.y)))*smoothstep(.08,.3,-y);
   c=vec3(.25,.15,.46)+tint*glow*(grid+.6*exp(-6.*abs(y)))+vec3(1.,.8,.52)*(1.-smoothstep(.5,.55,disc));
 }
 if(ghost>0)c=mix(c,vec3(1.,.88,.22),.9);
 o=print(c,w);
}`
