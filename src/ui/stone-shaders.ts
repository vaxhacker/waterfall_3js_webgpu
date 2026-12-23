import { head, noise, relief } from './rock-shaders'

// Rocks drawn as portraits: the letters of the title and the stones on the
// shelf. The mesh, its worn faces and its color are those of a placed rock.

/** `uForm` turns and stretches the mesh into pixels from the top left. */
export const stoneVertex = `#version 300 es
layout(location=0) in vec3 at;layout(location=1) in vec3 normal;
uniform vec2 uSize;uniform vec4 uPlace;uniform mat3 uForm;
out vec3 vAt,vNormal;out float vHeight;
void main(){
  vec3 q=uForm*at;
  vAt=q/uPlace.w;vNormal=transpose(inverse(uForm))*normal;vHeight=q.y;
  gl_Position=vec4((uPlace.x+q.x)/uSize.x*2.-1.,1.-(uPlace.y-q.y)/uSize.y*2.,-(q.z+uPlace.z)/(1.2*uSize.y),1);
}`

export const stoneFragment = `${head}in vec3 vAt,vNormal;in float vHeight;
uniform vec3 uColor;uniform float uGloss,uOffset,uTall;
layout(location=0) out vec4 color;layout(location=1) out vec4 facing;${noise}${relief}
void main(){
  vec3 ps=vAt+uOffset*vec3(3.1,1.7,2.3),n=normalize(vNormal);vec2 e=vec2(.006,-.006);
  vec3 g=(e.xyy*fine(ps+e.xyy)+e.yyx*fine(ps+e.yyx)+e.yxy*fine(ps+e.yxy)+e.xxx*fine(ps+e.xxx))/(4.*e.x*e.x);
  n=normalize(n-.50*(g-n*dot(g,n)));
  vec3 L=normalize(vec3(-.55,.70,.55)),H=normalize(L+vec3(0,0,1)),B=normalize(vec3(.85,.25,-.10));
  float t=f3(ps*3.),grain=n3(ps*46.),bed=n3(ps*vec3(1.2,9.,1.2));
  float dif=max(0.,dot(n,L)),rim=pow(max(0.,dot(n,B)),1.4),low=vHeight/uTall;
  // Wet and dark where it turns under, dry and pale on top.
  float dry=smoothstep(-.75,.35,low+.30*(n3(ps*5.)-.5)+.25*n.y);
  float ao=.45+.55*crackle(ps);
  vec3 r=uColor*mix(.62,1.42,.5*t+.25*grain+.25*bed)*mix(.34,1.,dry)*(1.55*dif*vec3(1.,.965,.90)+(.5+.5*n.y)*.42*vec3(.72,.90,1.)+.10)*ao;
  float shine=pow(max(0.,dot(n,H)),mix(46.,24.,dry));
  r+=mix(vec3(.80,.92,1.),uColor*2.4,uGloss*.6)*shine*mix(.55,.13+.65*uGloss,dry)+vec3(.45,.68,.78)*rim*.20;
  color=vec4(sqrt(clamp(r,0.,1.)),1);facing=vec4(n.y*.5+.5,gl_FragCoord.z,low*.5+.5,1);
}`

/** Fits the stones of the title together: dark joints, moss in them, and a
 * shadow under each. Alpha is what the stones cover. */
export const joinFragment = `${head}uniform vec2 uSize,uHollow;uniform float uUnit;uniform sampler2D uStone,uFacing;out vec4 color;${noise}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize,p=vec2(uv.x,1.-uv.y)*uSize/uUnit;
  vec4 s=texture(uStone,uv),f=texture(uFacing,uv);
  float deep=0.,open=0.;
  for(int i=0;i<20;i++){
    float a=float(i)*2.39996,r=(1.+.42*float(i))*uUnit;vec2 o=vec2(cos(a),sin(a))*r;
    vec4 q=texture(uFacing,uv+o/uSize);
    deep+=q.a>.5?smoothstep(.004,.05,f.g-q.g):0.;open+=1.-q.a;
  }
  deep/=20.;open/=20.;
  vec3 c=s.rgb*s.rgb/max(.001,s.a*s.a);
  float crack=smoothstep(.12,.62,deep);
  // Small letters need even stones and shallow joints to be read.
  float large=smoothstep(.7,2.2,uUnit),light=dot(c,vec3(.3,.55,.15));
  c*=mix(1.,pow(.20/max(.03,light),.45),mix(.75,.30,large))*mix(1.25,1.,large);
  c*=mix(1.,mix(.45,.16,large),crack);
  // Moss grows in the joints and creeps out over the ledges.
  float up=f.r*2.-1.,patchy=f2(p*.075+3.),fuzz=n2(p*2.3)*.6+n2(p*5.1)*.4;
  float moss=smoothstep(.40,.62,patchy+.55*smoothstep(.03,.30,deep)*(1.-.5*crack)+.14*up-.25*open+.22*(fuzz-.5));
  moss*=smoothstep(.02,.16,deep+.10*max(0.,up));
  c=mix(c,mix(vec3(.030,.075,.012),vec3(.30,.46,.075),fuzz*fuzz*1.25)*(.55+.6*max(0.,up)),moss*mix(.60,.92,large));
  // A pothole that the river has ground into the O. Its far wall is lit.
  vec2 q=(p-uHollow)/vec2(17.,23.);q+=.10*(vec2(n2(p*.13),n2(p*.13+9.))-.5);
  float d=length(q),wall=smoothstep(1.04,.94,d),lit=clamp(dot(q/max(.01,d),vec2(.55,.75))*.5+.5,0.,1.);
  c=mix(c,(c*.55+.03)*mix(.05,1.05,lit*smoothstep(.35,1.,d)),wall);
  c*=1.+.8*smoothstep(.09,0.,abs(d-1.07))*(1.-lit)+.0;
  c=mix(c,vec3(.006,.013,.016),smoothstep(.92,.45,d-.16*lit));
  color=vec4(sqrt(clamp(c,0.,1.)),smoothstep(.25,.75,s.a));
}`

/** Water over the title. uMap holds, in units of the letters, how far a
 * point is below the top of its stones, below their foot, above the next
 * ones, and how near it is to any. */
export const wetFragment = `${head}uniform vec2 uSize;uniform float uUnit,uTime,uFlow;uniform sampler2D uJoined,uMap;out vec4 color;${noise}
float line(float x,float w){return smoothstep(w,w*.35,abs(x));}
void over(inout vec4 c,vec3 paint,float a){a=clamp(a,0.,1.);float all_=c.a+a*(1.-c.a);c=vec4((c.rgb*c.a*(1.-a)+paint*a)/max(.0001,all_),all_);}
void main(){
  vec2 uv=gl_FragCoord.xy/uSize,p=vec2(uv.x,1.-uv.y)*uSize/uUnit;
  vec4 s=texture(uJoined,uv),m=texture(uMap,vec2(uv.x,1.-uv.y));
  float crown=m.r*64.,under=m.g*40.,above=m.b*24.,near=m.a,t=uTime;
  // Plain color, with its cover in alpha until the end.
  vec4 c=vec4(.006,.010,.012,.88*smoothstep(.10,.75,near)*(1.-s.a));
  // The falls part at a letter and hurry past its sides.
  float large=smoothstep(.7,2.2,uUnit);
  float rush=n2(vec2(p.x*.62,p.y*.040-t*1.3)),veil=n2(vec2(p.x*.30+4.,p.y*.03-t*.8));
  float past=smoothstep(.02,.35,near)*smoothstep(.98,.55,near)*smoothstep(4.,12.,under+step(40.,under+.2)*20.);
  over(c,mix(vec3(.45,.72,.82),vec3(.96,1.,1.),rush),past*smoothstep(.45,.85,.45*rush+.65*veil)*.34*large*uFlow);
  // Stone.
  vec3 r=s.rgb*s.rgb;
  float bend=1.6*(n2(vec2(p.x*.16,p.y*.09))-.5),x=p.x+bend*2.;
  float run=n2(vec2(x*.60,p.y*.050-t*1.25)),thin=n2(vec2(x*2.1,p.y*.085-t*2.1)),fed=n2(vec2(p.x*.085+9.,t*.16));
  float film=smoothstep(.50,.88,.58*run+.24*thin+.44*fed-.0030*crown)*uFlow;
  r=mix(r,vec3(.74,.90,.97),film*mix(.26,.58,large));
  // It lands in some places more than in others, and boils there.
  float land=smoothstep(.34,.74,n2(vec2(p.x*.055+2.,t*.13))*.6+n2(vec2(p.x*.17,t*.5))*.5);
  float lap=1.+9.*land*(.35+.9*f2(vec2(p.x*.28,crown*.12-t*1.1)));
  float foam=smoothstep(lap,lap*.15,crown)*(.35+.75*f2(vec2(p.x*.55,crown*.42-t*2.4)))*uFlow;
  r=mix(r,vec3(.93,.985,1.),clamp(foam*(.35+.85*land),0.,.92)*mix(.6,1.,large));
  over(c,r,s.a);
  if(s.a<.98){
    float off=1.-s.a;
    // Splash thrown up from the tops.
    if(above<23.5){
      // A low mist, and drops thrown on arcs of their own.
      float puff=f2(vec2(p.x*.16+3.,above*.16+t*.9)),reach=1.5+10.*land*puff;
      float drop=0.;
      for(float i=0.;i<3.;i++){
        float cell=floor(p.x/5.2+i*.37),id=cell*3.+i,h=h1(vec2(id,5.)),k=h1(vec2(id,11.)),life=fract(t*(.8+.5*h)+k);
        vec2 at=vec2((cell-i*.37+.5+(h-.5)*1.1*life)*5.2,(9.+13.*k)*4.*life*(1.-life));
        drop=max(drop,smoothstep(.95,.30,length((vec2(p.x,above)-at)*vec2(1.,.72)))*(1.-life));
      }
      over(c,vec3(.90,.97,1.),off*uFlow*mix(.35,1.,large)*(smoothstep(reach,0.,above)*(.15+.75*land)*(.4+.8*puff)+drop*land*.95));
    }
    // Threads that hang from the foot of the stones, and break into drops.
    if(under<39.5&&under>0.){
      float wide=3.1,cell=floor(p.x/wide),q=0.;
      for(float i=-1.;i<2.;i++){
        float id=cell+i,h=h1(vec2(id,3.)),k=h1(vec2(id,8.)),live=step(.52,h)*step(.30,n2(vec2(id*.31,1.)));
        float at=(id+.25+.5*k)*wide+.35*sin(under*.45+t*(2.+k)+id),len=3.+30.*k*k*k*(.75+.25*sin(t*.9+id));
        q=max(q,live*line(p.x-at,mix(.85+.5*h,.16,sqrt(under/len)))*step(under,len)*(.60+.4*n2(vec2(id,under*.5-t*6.))));
        float fall=fract(t*(.55+.35*k)+h*7.),y=len*.7+(38.-len*.7)*fall*fall;
        q=max(q,live*smoothstep(.80,.25,length(vec2(p.x-at,(under-y)*.62)))*(1.-fall*fall)*.95);
      }
      over(c,vec3(.86,.97,1.),off*q*uFlow*mix(.6,1.,large));
    }
  }
  vec3 shown=pow(clamp(c.rgb*1.12,0.,1.),vec3(.80));
  color=vec4(shown*c.a,c.a);
}`
