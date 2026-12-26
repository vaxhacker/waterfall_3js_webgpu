// The drawing in Boulder's window. Lengths are meters, seen from the front.
const head = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform sampler2D N;uniform float T;uniform vec4 V,V2;uniform vec2 E;
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 uv=(i.xy+vec2(37.,239.)*i.z)+f.xy;vec2 rg=textureLod(N,(uv+.5)/256.,0.).yx;return mix(rg.x,rg.y,f.z);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return textureLod(N,(i+f+.5)/256.,0.).x;}
float fb(vec3 p){return .5*n3(p)+.25*n3(p*2.03+3.1)+.125*n3(p*4.1+7.7)+.0625*n3(p*8.3+1.3)+.03;}
float fb2(vec2 p){return .5*n2(p)+.25*n2(p*2.03+3.1)+.125*n2(p*4.1+7.7)+.0625*n2(p*8.3+1.3)+.03;}
float sat(float v){return clamp(v,0.,1.);}
// Fine grain on two turned grids, so that neither shows.
float grit(vec2 p){return .55*n2(mat2(.80,.60,-.60,.80)*p)+.45*n2(mat2(.47,-.88,.88,.47)*p*1.37+17.);}
float fallsZ(float y){return -1.04-.16*y;}
vec4 project(vec3 p){float w=(E.y-p.z)/E.y;vec2 s=vec2(V2.x+p.x/w*V.z,V.w-(E.x+(p.y-E.x)/w)*V.z);return vec4((s.x/V.x*2.-1.)*w,(1.-s.y/V.y*2.)*w,-p.z/9.*w,w);}
vec3 finish(vec3 c){c=max(c,0.);c=(c*(2.35*c+.05))/(c*(2.35*c+.62)+.10);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`
export const plainVS = `#version 300 es
layout(location=0) in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`

/** The parts that hold still: cliffs and ledge. Drawn once, as square roots. */
export const stillFS = head + `
uniform vec4 cliff,cliff2,ledge;uniform float seed;out vec4 o;
// Where a pixel of the drawing is, on the sheet of the falls or on the pool.
void where(out vec2 px,out vec2 p,out float brink,out float pool,out float z,out float u){
 px=vec2(gl_FragCoord.x/V2.w,V.y-gl_FragCoord.y/V2.w);u=(px.x-V2.x)/V.z;float v=(V.w-px.y)/V.z-E.x,w=1.09;
 for(int i=0;i<2;i++){w=(E.y-fallsZ(E.x+v*w))/E.y;}
 p=vec2(u*w,E.x+v*w);float bw=(E.y-fallsZ(3.8))/E.y;brink=E.x+((V.w-V2.z)/V.z-E.x)*bw;pool=v<0.?-E.x/v:9.;z=E.y*(1.-pool);}
vec2 h2(vec2 p){return vec2(textureLod(N,(floor(p)+.5)/256.,0.).x,textureLod(N,(floor(p)+vec2(91.5,37.5))/256.,0.).x);}
float f2(vec2 p){return .5*n2(p)+.26*n2(p*2.1+7.)+.14*n2(p*4.3+3.)+.1*n2(p*8.9);}
// Broken basalt, the slate the window has now.
vec2 cell(vec2 p){vec2 i=floor(p),f=p-i;float a=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=h2(i+g),k=g+.05+.9*r-f;float d=dot(k,k);if(d<a){a=d;id=r.x;}}return vec2(a,id);}
float wall(vec2 p,vec4 c4,float sd){float c=cos(c4.z*.3),n=sin(c4.z*.3);p.x+=sd*13.;p=mat2(c,-n,n,c)*p;p+=16.*(vec2(n2(p*.03),n2(p*.03+40.))-.5);
 vec2 a=cell(p*vec2(.0115/c4.y,.0085/c4.x)),b=cell(p*vec2(.030,.036)+9.),d=cell(p*vec2(.085,.11)+4.);float v=p.y*.026*c4.w+n2(p*.012)*2.2,bed=smoothstep(0.,.10,.5-abs(fract(v)-.5));
 return 66.*a.x+18.*b.x+5.*d.x+3.*bed+5.*f2(p*.11)+1.1*n2(p*.6);}
vec3 slate(vec2 p,vec4 c4,float sd,vec3 key,out vec3 n){float e=1.1,h=wall(p,c4,sd);vec2 g=vec2(wall(p+vec2(e,0),c4,sd)-h,wall(p+vec2(0,e),c4,sd)-h)/e;n=normalize(vec3(-g*.75,1.));
 float d=max(0.,dot(n,normalize(key))),q=pow(max(0.,dot(n,normalize(key+vec3(0.,0.,1.)))),26.);return vec3(.006,.008,.010)+vec3(.085,.098,.106)*d*d+vec3(.30,.40,.45)*q*.34;}
// Broken faces that share their edges: how near the edge, which face, and which way it leans.
vec4 facets(vec2 p){vec2 i=floor(p),f=p-i,lean=vec2(0.);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=h2(i+g),k=g+.05+.9*r-f;float d=dot(k,k);if(d<a){b=a;a=d;id=r.x;lean=k;}else b=min(b,d);}return vec4(sqrt(b)-sqrt(a),id,lean);}
vec3 cliffs(vec2 p,float light,out float glint){
 vec3 n;vec2 q=vec2(p.x,-p.y)*92.;vec3 c=slate(q,cliff,seed,vec3(-sign(p.x)*.42,-.66,.42),n)*(.25+2.6*light);
 // Ledges: each layer has a lit lip, and shade under it.
 float side=step(0.,p.x),lean_=p.y-cliff.z*.30*p.x+.10*(n2(vec2(p.x*1.9,p.y*.7+seed))-.5)+.05*(n2(vec2(p.x*7.,seed))-.5),v=lean_*1.5*cliff.w+side*.37+n2(vec2(floor(p.x*.8+side*5.),seed))*.35,f=fract(v),px_=1.5*cliff.w;
 float lip=smoothstep(1.-.085*px_*.6,1.-.02,f),under=smoothstep(.0,.30,f);
 c*=mix(.30,1.06,under);c=mix(c,vec3(.115,.140,.152)*(.30+3.*light)*(.55+.9*n2(p*21.)),.85*lip);
 float up=max(lip*.8,smoothstep(.10,.62,-n.y));
 c=mix(c,vec3(.030,.060,.012)*(.3+2.2*light),.62*up*smoothstep(.48,.64,f2(p*1.7+4.)));
 // Lime weeps from the lips: a few long streaks in a thin wash.
 float b=floor(p.x*7.+seed),h=n2(vec2(b*3.1,floor(v)*5.7+seed)),w=abs(fract(p.x*7.+seed)-.5+.30*(n2(vec2(p.y*2.3,b))-.5)),drop_=1.-f,long_=.3+.9*h;
 float run=smoothstep(.30*(1.-.8*drop_/long_),.02,w)*smoothstep(long_,long_-.35,drop_)*smoothstep(.45,.75,h),wash=smoothstep(.46,.80,n2(vec2(p.x*4.3,floor(v)*3.+seed))*.7+.3*n2(vec2(p.x*17.,p.y*2.)))*smoothstep(1.,.1,drop_);
 c=mix(c,vec3(.46,.49,.47)*(.18+1.7*light)*(.75+.5*n2(p*31.)),cliff2.x*sat(.80*run+.50*wash));
 // Crystals crust the rock in patches, in a band that climbs from the pool.
 float tide=smoothstep(cliff2.z*4.4+.10,cliff2.z*4.4-.55,p.y+.45*f2(p*2.))*step(.001,cliff2.z);vec4 gem=facets(p*vec2(13.,9.5)/cliff2.y+seed);
 float own=tide*smoothstep(.46,.56,f2(p*1.5+seed)),face=smoothstep(.03,.12,gem.x),tilt_=.5+.62*dot(gem.zw,vec2(-.6,.8))+.7*(gem.y-.5);
 c=mix(c,mix(vec3(.055,.090,.105),vec3(.50,.63,.67),smoothstep(.15,1.05,tilt_))*mix(.35,1.,face)*(.14+1.9*light),own*.88);
 glint=own*face*cliff2.w*(.25+light)*smoothstep(.55,1.1,tilt_);
 return c;}
vec3 shelf(vec2 px){
 // A level top that the boulders stand on, then the broken front of the ledge.
 float k=px.y-V2.y,ground=ledge.x-V2.y,b=k-ground-4.*(f2(vec2(px.x*.035,2.))-.5)*2.;vec3 n;
 float grain=.5*n2(px*1.7)+.5*n2(px*.7);
 vec3 front=mix(slate(px*.8+vec2(90.,310.),vec4(1.,1.05,.18,1.35),0.,vec3(-.55,-.62,.45),n)*.60,vec3(.0088,.0112,.0128)*(.7+.6*grain),mix(.62,.86,sat(b/26.)))*mix(1.12,.66,sat(b/200.));
 vec3 top=mix(slate(px*vec2(.7,2.0)+30.,vec4(1.,1.05,.18,1.35),0.,vec3(-.35,-.8,.5),n),vec3(.016,.021,.024)*(.6+.8*grain),.55)*(.55+1.1*smoothstep(0.,ground,k))+vec3(.004,.007,.009);
 // Water stands in its hollows.
 top+=vec3(.05,.08,.095)*smoothstep(.58,.76,n2(px*vec2(.030,.24)))*.45;
 vec3 c=mix(top,front,smoothstep(-1.,1.5,b));c+=vec3(.075,.095,.105)*exp(-abs(b)*.6)*(.4+1.1*f2(vec2(px.x*.09,1.)));
 for(int i=0;i<5;i++){vec2 q=(px-vec2(ledge.y+ledge.z*float(i),ledge.x-8.))/vec2(ledge.w,10.);c*=1.-.86*exp(-dot(q,q));}
 c*=mix(.30,1.,smoothstep(0.,14.,k));
 return c;}
void main(){
 vec2 px,p;float brink,pool,z,u,glint=0.;where(px,p,brink,pool,z,u);
 if(px.y>V2.y){o=vec4(sqrt(clamp(shelf(px),0.,1.)),0.);return;}
 if(z>fallsZ(0.)+.02&&p.y<0.){o=vec4(0.);return;}
 float glow=exp(-max(0.,abs(p.x)-2.3)*.75),light=.06+.46*glow*smoothstep(brink+.5,brink-1.4,p.y);
 vec3 c=cliffs(p,light,glint);
 // The word stands in the dark of the gorge.
 vec3 above=vec3(.0022,.0040,.0055);
 float beside=max(0.,abs(p.x)-2.78),rough=.16*(n2(vec2(p.x*2.3,seed))-.5)+.07*(n2(vec2(p.x*9.,seed+3.))-.5);
 float top=brink+.02+rough+(1.15*(cliff.x-1.)+.30*cliff.z*p.x)*smoothstep(0.,.75,beside),outer=2.95+1.45*cliff.y+.34*(n2(vec2(p.y*1.3,seed+7.))-.5)+.10*(n2(vec2(p.y*6.,seed))-.5);
 float ends=max(smoothstep(top-.02,top+.05,p.y),smoothstep(outer-.05,outer+.06,abs(p.x)));
 c+=vec3(.05,.07,.08)*light*2.*exp(-max(0.,top-p.y)*22.)*(1.-ends);
 c=mix(c,above,ends*.94);glint*=1.-ends;
 o=vec4(sqrt(clamp(c,0.,1.)),glint);}`

export const skyFS = head + `
uniform sampler2D K,L;uniform vec4 feet[8],rings[4],shed[9],logoAt;uniform int count,sheds;uniform float rightFlow[9],flowing;out vec4 o;
// Where a pixel of the drawing is, on the sheet of the falls or on the pool.
void where(out vec2 px,out vec2 p,out float brink,out float pool,out float z,out float u){
 px=vec2(gl_FragCoord.x/V2.w,V.y-gl_FragCoord.y/V2.w);u=(px.x-V2.x)/V.z;float v=(V.w-px.y)/V.z-E.x,w=1.09;
 for(int i=0;i<2;i++){w=(E.y-fallsZ(E.x+v*w))/E.y;}
 p=vec2(u*w,E.x+v*w);float bw=(E.y-fallsZ(3.8))/E.y;brink=E.x+((V.w-V2.z)/V.z-E.x)*bw;pool=v<0.?-E.x/v:9.;z=E.y*(1.-pool);}
float strands(float x,float fall,float px){
 // Drawn out as it speeds up, like a long exposure.
 float s=2.3*sqrt(fall+.22)-1.9*T,q=x+.075*(n2(vec2(x*1.7,s*.8))-.5)+.022*(n2(vec2(x*7.,s*1.6))-.5);
 float a=n2(vec2(q*3.3,s*.42)),b=n2(vec2(q*11.,s*.8)),c=n2(vec2(q*29.,s*1.3)),d=mix(.5,n2(vec2(q*71.,s*1.9)),sat(1.4-px*70.)),m=n2(vec2(q*2.1+7.,s*2.1));
 return .30*a+.25*b+.21*c+.14*d+.10*m;}
vec3 fallsColor(float x,float y,float brink,float px,out float whole){
 float fall=max(0.,brink-y),hw=2.76+.16*smoothstep(0.,3.6,fall),st=strands(x*2.75/hw,fall,px);
 float edge=min((hw-abs(x))/.34+1.5*(st-.5)+.7*(n2(vec2(x*9.,fall*1.3-1.6*T))-.5),(hw+.10-abs(x))*7.);
 float lobe=.6*n2(vec2(x*1.15+4.,fall*.15+.05*T))+.4*n2(vec2(x*2.9,fall*.3));
 float gap=smoothstep(.43,.30,.62*st+.38*lobe)*smoothstep(3.4,.5,fall);
 whole=smoothstep(.0,.85,edge)*(1.-.62*gap);
 float t=smoothstep(.30,.74,st+.16*(lobe-.5)+.04*smoothstep(0.,3.2,fall)),hair=n2(vec2(x*38.*2.75/hw,2.3*sqrt(fall+.22)*1.1-2.1*T));
 vec3 c=mix(vec3(.060,.105,.135),vec3(.30,.40,.455),smoothstep(0.,.5,t));c=mix(c,vec3(.66,.76,.81),smoothstep(.38,1.,t));
 c*=(.74+.52*hair*(1.-.5*t))*(.90+.22*smoothstep(1.4,0.,y)+.55*exp(-fall*4.5));
 return c;}
void main(){
 vec2 px,p;float brink,pool,z,u,pix=1./(V.z*V2.w),k=V.z/92.;where(px,p,brink,pool,z,u);vec3 c;
 vec4 kept=texelFetch(K,ivec2(gl_FragCoord.xy),0);kept.rgb*=kept.rgb;
 if(px.y>V2.y){float d=px.y-V2.y;c=kept.rgb+vec3(.10,.17,.20)*exp(-d*.55)*(.3+n2(vec2(px.x*.07-T*.8,2.)));o=vec4(finish(c),1.);return;}
 if(z>fallsZ(0.)-.02&&p.y<0.){
  // The pool: dark and clear, white where the falls and the boulders beat it.
  vec2 g=vec2(u*pool,z);float back=z-fallsZ(0.);
  vec2 q=g*vec2(1.,1.7)-vec2(0.,.55*T);
  float wave=fb2(q*2.2+.6*n2(g*1.3+T*.4)),fine=grit(q*8.+wave*3.);
  float ringd=0.;
  for(int i=0;i<4;i++){float age=T-rings[i].w;if(age<0.||age>2.4)continue;float d=length((g-rings[i].xy)*vec2(1.,1.35)),r=.35+1.9*age;ringd+=rings[i].z*exp(-pow((d-r)*5.,2.))*exp(-age*2.)*1.5;}
  float smear=strands(g.x+.10*(wave-.5)*back,3.2+.5*back,pix*3.);
  vec3 deep=mix(vec3(.004,.030,.038),vec3(.018,.085,.095),smoothstep(.35,.65,wave));
  c=deep*.55+flowing*vec3(.60,.76,.82)*pow(smoothstep(.25,.75,smear),1.5)*smoothstep(3.3,.6,abs(g.x))*(.60*exp(-back*.85)+.07)*(.5+1.*wave);
  float froth=1.15*smoothstep(1.7,-.35,back+1.5*(wave-.5))*smoothstep(3.35,2.4,abs(g.x)+.5*(wave-.5));
  for(int i=0;i<8;i++){if(i>=count)break;vec4 f=feet[i];vec2 q2=(g-f.xy)/(f.zw+.02);float d=length(q2)+.22*(fine-.5)+.18*(wave-.5);
   froth=max(froth,smoothstep(1.42,1.02,d)*.95);froth=max(froth,.62*smoothstep(1.9,1.,d)*smoothstep(-.2,.6,q2.y));}
  float lace=smoothstep(.30,.62,.55*wave+.45*fine+.42*froth-.10);
  c=mix(c,vec3(.58,.69,.74)*(.60+.55*fine),sat(froth*lace)*flowing);
  c+=ringd*vec3(.62,.80,.86)*(.5+fine);
  c*=mix(1.,.55,smoothstep(1.2,3.4,z));
 }else{
  vec3 wall=kept.rgb+kept.a*vec3(.75,.92,.97)*pow(sat(.5+.5*sin(T*1.7+p.x*9.+p.y*7.)),4.);
  c=wall;
  // The edge the river comes over is broken, and the water swells on it.
  float lip=V2.z+k*(5.*(n2(vec2(px.x*.045/k,3.))-.5)+1.6*(n2(vec2(px.x*.03/k,T*.9))-.5)),over=px.y-lip,edge_=brink-(lip-V2.z)/V.z*1.13;
  if(over>0.&&flowing>0.){
   float whole;vec3 f=fallsColor(p.x,min(p.y,edge_),edge_,pix,whole);float st=strands(p.x,max(0.,edge_-p.y),pix);
   // What each boulder catches leaves by its shoulders.
   for(int i=0;i<9;i++){if(i>=sheds)break;vec4 s=shed[i];float y=p.y/max(.2,s.z);if(y>.95)continue;
    bool right=p.x>.5*(s.x+s.y);float side=right?s.y:s.x,fallen=.8-y,g=exp(-pow((p.x-side)/(.045+.05*sat(fallen)),2.))*smoothstep(.86,.62,y)*(right?rightFlow[i]:s.w)*smoothstep(.34,.62,st+.12*n2(vec2(p.x*23.,p.y*2.+3.*T)));
    f=mix(f,vec3(.70,.80,.85),.75*g);whole=max(whole,.92*g);}
   vec3 behind=wall*.55+vec3(.012,.022,.028)*smoothstep(edge_+.02,edge_-.6,p.y);
   c=mix(behind,f,whole);
  }else if(flowing>0.){
   // The river behind the edge, seen almost along its surface.
   float rise=-over/(14.*k),band=smoothstep(1.,.35,rise+.5*(n2(vec2(px.x*.05/k,5.))-.5))*smoothstep(2.86,2.50,abs(p.x)+.25*(n2(vec2(px.x*.11/k,8.))-.5));
   float run=n2(vec2(px.x*.09/k,rise*2.+1.3*T))*.55+n2(vec2(px.x*.31/k,rise*3.+2.2*T))*.45;
   vec3 r=mix(vec3(.36,.46,.52)*(.55+.9*run),vec3(.030,.060,.075)*(.6+.8*run),smoothstep(0.,.85,rise));
   c=mix(c,r,band);
  }
  // Mist off the foot of the falls.
  float mist=exp(-max(0.,p.y)*1.55)*smoothstep(3.7,1.2,abs(p.x))*(.55+.9*fb2(vec2(p.x*1.1,p.y*1.5-.55*T)));
  c=mix(c,vec3(.46,.57,.63),sat(.42*mist)*flowing);
 }
 c*=1.-.35*pow(abs(px.x/V.x-.5)*2.,4.);
 vec3 shown=finish(c);
 if(logoAt.z>0.){
  // The word stands in the river, on the edge.
  vec2 at=(px-logoAt.xy)/logoAt.zw;
  if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.){
   vec4 l=textureLod(L,vec2(at.x,1.-at.y),0.);shown=shown*(1.-l.a)+l.rgb;
   // White water breaks on its feet.
   float feet_=logoAt.y+logoAt.w*(1.-.128),near_=0.;for(int i=-2;i<=2;i++)near_=max(near_,textureLod(L,vec2((px.x+float(i)*2.5*k-logoAt.x)/logoAt.z,1.-(feet_-5.*k-logoAt.y)/logoAt.w),0.).a*(1.-.16*abs(float(i))));
   float rise=(feet_-px.y)/k,boil=.55*grit(vec2(px.x*.19/k,px.y*.15/k-3.2*T))+.45*grit(vec2(px.x*.5/k,px.y*.38/k-4.8*T)),h=(3.+9.*n2(vec2(px.x*.10/k,1.2*T)))*near_;
   float foam=smoothstep(h+2.,h-5.,rise)*near_*smoothstep(-7.,-1.,rise+3.*boil)*smoothstep(.28,.62,boil+.12);
   shown=mix(shown,vec3(.90,.95,.97)*(.80+.25*boil),sat(foam)*flowing);
  }
 }
 o=vec4(shown,1.);}`

export const rockVS = head.replace('uniform sampler2D N;', '') .replace(/float n3[\s\S]*?float sat/, 'float sat').replace(/\/\/ Fine grain[\s\S]*?\nfloat grit.*\n/, '') + `
layout(location=0) in vec3 p0;layout(location=1) in vec3 n0;layout(location=2) in vec3 p1;layout(location=3) in vec3 n1;
uniform vec3 at,by;uniform vec4 turn;uniform float cut,hull;out vec3 P,Nn,O,On;
void main(){
 vec3 p=mix(p0,p1,cut),n=normalize(mix(n0,n1,cut));
 vec3 s=vec3(turn.x*p.x+turn.y*p.z,p.y,turn.x*p.z-turn.y*p.x)*by,m=normalize(vec3(turn.x*n.x+turn.y*n.z,n.y,turn.x*n.z-turn.y*n.x)/by);
 vec2 r=s.xy+vec2(0.,by.y);r=vec2(turn.z*r.x-turn.w*r.y,turn.w*r.x+turn.z*r.y);s.xy=r-vec2(0.,by.y);m.xy=vec2(turn.z*m.x-turn.w*m.y,turn.w*m.x+turn.z*m.y);
 P=at+s;Nn=m;O=p*vec3(1.,mix(1.,1.9,cut),1.);On=n;
 vec3 q=P;if(hull>0.)q+=m*hull/V.z*(E.y-P.z)/E.y;
 gl_Position=project(q);}`

export const rockFS = head + `
in vec3 P,Nn,O,On;uniform vec3 at,by;uniform vec4 span,look,turn,route;uniform float wet[16],crown[16],outlets[16],hull,seed,fade;uniform vec4 ink;uniform int bed;uniform lowp sampler3D R;out vec4 o;
float c16(float a[16],float x){float q=clamp((x-span.x)/(span.y-span.x),0.,1.)*15.;int i=int(min(q,14.));return mix(a[i],a[i+1],smoothstep(0.,1.,q-float(i)));}
float scoop(vec3 p){vec3 i=floor(p),f=p-i;float a=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z),c=i+g;vec3 r=vec3(n2(c.xy+c.z*17.+.5),n2(c.yz+c.x*13.+5.5),n2(c.zx+c.y*11.+9.5));vec3 q=g+r-f;a=min(a,dot(q,q));}return a;}
// Each stone breaks in its own way: how deep its chips are, and what is laid over them.
float bumps(vec3 p){
 float lay=p.y;p=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60)*p;
 if(bed==1)return .06*fb(p*13.);
 if(bed==2)return .024*sin(lay*21.+4.*fb(p*1.2))+.014*n3(p*44.);
 if(bed==4)return .0022*sin(scoop(p*1.7)*34.);
 if(bed==8)return .030*n3(p*26.);
 if(bed==10)return -.115*smoothstep(.60,.78,n3(p*11.))-.055*smoothstep(.60,.8,n3(p*24.));
 return .006*n3(p*40.);}
float chips(){return bed==0?.62:bed==1?.66:bed==2?.42:bed==3?.34:bed==4?.50:bed==5?.52:bed==6?.40:bed==7?.34:bed==8?.44:bed==9?.36:bed==10?.40:.10;}
vec3 stone(vec3 p,vec3 n,out float gloss,out float metal){
 float a=fb(p*2.3+seed),b=fb(p*7.1+2.),c=n3(p*31.);gloss=.35;metal=0.;
 if(bed==0){gloss=.60;return mix(vec3(.030,.040,.049),vec3(.095,.116,.130),a*.7+b*.5)*(.82+.36*c)+vec3(.030,.018,.006)*smoothstep(.58,.72,a);}
 if(bed==1){float moss=smoothstep(.10,.62,n.y+.9*(a-.45));gloss=mix(.45,.12,moss);return mix(mix(vec3(.040,.045,.043),vec3(.115,.120,.108),b)*(.8+.4*c),mix(vec3(.030,.075,.012),vec3(.13,.24,.035),b+.25*c),moss);}
 if(bed==2){float s=p.y*7.+3.*fb(p*1.2);gloss=.22;return mix(vec3(.40,.215,.095),vec3(.66,.43,.22),.5+.5*sin(s+1.7*sin(s*.47)))*(.72+.40*b+.16*c);}
 if(bed==3){float v=abs(fb(p*1.7+seed)-.5)*2.,w=abs(fb(p*3.7+9.)-.5)*2.;gloss=.75;return mix(vec3(.20,.23,.25),vec3(.74,.77,.76),smoothstep(.0,.11,v))*mix(.80,1.,smoothstep(.0,.06,w))*(.93+.12*b);}
 if(bed==4){gloss=1.;return vec3(.010,.012,.016)+.012*a;}
 if(bed==5){gloss=.95;float v=smoothstep(.06,.0,abs(fb(p*2.6)-.5));return mix(vec3(.16,.42,.54),vec3(.62,.84,.92),a*.8+.25*b)+.30*v;}
 if(bed==6){gloss=.75;metal=1.;float g=smoothstep(.50,.66,fb(p*2.9+4.));metal=1.-g;return mix(vec3(.62,.255,.115),vec3(.095,.30,.235),g)*(.75+.4*b);}
 if(bed==7){gloss=.70;metal=1.;return vec3(.50,.54,.57)*(.72+.35*n2(vec2(p.y*70.,p.x*2.+p.z*2.))+.12*b);}
 if(bed==8){gloss=.18;return mix(vec3(.30,.115,.062),vec3(.52,.235,.135),a*.6+b*.5)*(.88+.2*c);}
 if(bed==9){gloss=.95;return mix(vec3(.022,.175,.095),vec3(.20,.52,.33),smoothstep(.28,.74,a))+.10*smoothstep(.60,.75,b);}
 if(bed==10){gloss=.25;vec3 r=mat3(.36,.48,-.80,-.80,.60,0.,.48,.64,.60)*p;return mix(vec3(.050,.034,.032),vec3(.150,.092,.078),b)*(.55+.7*(1.-smoothstep(.60,.78,n3(r*11.))));}
 gloss=.62;return vec3(.62,.050,.026)*(.92+.10*a);}
void main(){
 if(hull!=0.){if(look.x>-1.&&P.y<-.02)discard;o=vec4(ink.rgb*ink.a,ink.a)*fade*(ink.r>0.?1.:smoothstep(.04,.55,P.y));return;}
 vec3 face=normalize(Nn);float size=by.x,pix=1./(V.z*V2.w);
 // Its own grain, turned with it.
 float e=.012;vec3 q=O;float b0=bumps(q);vec3 g=(vec3(bumps(q+vec3(e,0,0)),bumps(q+vec3(0,e,0)),bumps(q+vec3(0,0,e)))-b0)/e;
 vec4 chip=texture(R,q*.5+vec3(.31,.17,.23)*seed);float seen=sat(.25+1.6*dot(face,normalize(vec3(0.,E.x,E.y)-P)));g+=(chip.rgb*2.-1.)*2.2*chips();g*=seen;
 g=vec3(turn.x*g.x+turn.y*g.z,g.y,turn.x*g.z-turn.y*g.x);vec3 n=normalize(face-(g-face*dot(g,face)));
 float gloss,metal;vec3 base=stone(q,n,gloss,metal);
 // Water, after an earlier rock-water.wgsl: a plainer look for a small window.
 float coarse=n3(vec3(P.xy*3.1,P.z*2.3))-.5,grain=n3(vec3(P.xy*11.,P.z*9.))-.5;
 float here=c16(crown,P.x),fallen=max(0.,here-P.y);vec3 away=vec3(P.x-.5*(span.x+span.y),0.,P.z-(at.z-.45*size));
 // The same crown and exit channels that drive the scene's water.
 float travel=smoothstep(.02,.72,fallen/size+.42*max(0.,face.z));
 float shift=(route.x+route.y*clamp(away.x/size,-1.,1.))*travel*size;
 float across=atan(away.x-shift+.05*coarse,max(.05,away.z))*size,run=.55*length(away.xz)+fallen,far=sat(fallen/(1.45*size));
 float mid=.5*(span.x+span.y),width=span.y-span.x;
 float drain=sat(c16(outlets,mid+(P.x-mid)*width/(width+.32)));
 float source=c16(wet,mix(mid,P.x-shift,.82)+.06*coarse);
 float fed=mix(source,drain,.94*travel)*span.w,landed=c16(wet,P.x)*span.w;
 float holds=smoothstep(-.42,-.08,face.y+.16*coarse)*smoothstep(-.75,-.1,face.z+.5*max(0.,face.y)+.3),film=holds*smoothstep(.02,.3,fed);
 float u=across+.17*(n2(vec2(across*1.9+9.,run*1.5))-.5)+.05*(n2(P.xy*5.7)-.5),slow=.30*T;
 float wide=1.-abs(2.*n2(vec2(u*9.7,run*1.3-slow))-1.),narrow=1.-abs(2.*n2(vec2(u*27.+4.,run*2.3-slow))-1.);
 float edge=sat(1.6-fwidth(across)*24.),channel=edge*sat(.6*smoothstep(.72,1.,wide)*smoothstep(.3,.65,n2(vec2(u*4.1+7.,run*3.1)))+.55*smoothstep(.7,1.,narrow)*smoothstep(.35,.7,n2(vec2(u*7.+2.,run*4.3))));
 float down=3.1*sqrt(run+.05)-4.2*T,du=max(pix,fwidth(across)),lump=mix(.5,n2(vec2(u*8.3,down*1.3)),sat(1.5-du*7.)),strand=mix(.5,n2(vec2(u*41.+3.,down*1.1)),sat(1.4-du*31.)),thread=mix(.5,n2(vec2(u*101.+7.,down*1.7)),sat(1.4-du*75.));
 float streak=.36*lump+.36*strand+.28*thread;
 float facing=smoothstep(.0,.6,dot(face,normalize(vec3(0.,1.,-.28)))+.25*grain),struck=facing*landed*(1.-smoothstep(.01,.24,fallen/size+.24*coarse));
 float churn=grit(vec2(P.x*8.+2.*coarse,P.z*8.-P.y*6.-5.5*T)),bubble=grit(vec2(P.x*27.,P.z*25.-P.y*20.-9.*T));
 float boil=struck*smoothstep(.24,.74,.55*churn+.35*bubble+.4*struck);
 float lip=smoothstep(.05,.34,n.y-face.y+.1*(lump-.5))*(1.-smoothstep(.25,.6,face.y)),patch_=n2(vec2(u*5.3+3.,run*2.6-2.1*T));
 float air=exp(-7.5*far)*(.6+.4*fed),torn=smoothstep(.42,.78,.62*streak+.52*patch_+.22*air-.06),veil=air*smoothstep(.26,.74,streak+.22*air+.25*(patch_-.5));
 float white=film*smoothstep(.10,.86,.92*veil+torn*(.10*air+.66*channel+.16*lip));
 float lap=P.y-route.w-.02-.11*n2(vec2(P.x*3.1,1.9*T))-.05*churn,seated=step(-1.,look.x);
 float froth=seated*(1.-smoothstep(-.06,.15,lap+.16*(bubble-.5)))*smoothstep(.22,.66,.55*bubble+.45*churn+.16);
 // The threads gather into the actual outlets as the water curls over the top.
 // Keep a thinner film on the rounded rocks and a broad curtain at a flat lip.
 float threads=smoothstep(.44,.76,streak+.11*channel+.08*(bubble-.5));
 float fan=mix(1.,.34+1.14*smoothstep(.23,.90,abs(P.x-at.x)/size),smoothstep(.20,.54,route.y));
 float ribbon=mix((.10+.60*threads)*fan,.20+.30*lump+.09*strand,route.z);
 float sheet=drain*holds*travel*ribbon;
 float foam=sat(max(max(.68*white,.78*boil),max(sheet,.72*froth*sat(2.*(fed+landed)))));
 // Light: the gap above, the white falls behind, and a dark gorge in front.
 vec3 view=normalize(vec3(0.,E.x,E.y)-P),key=normalize(vec3(-.42,.78,.46));
 float damp=max(look.w,.85*film),nl=max(0.,dot(n,key)),soft=.5+.5*dot(n,normalize(vec3(-.2,1.,.1)));
 base*=mix(1.,.66,damp*(1.-metal));gloss=mix(gloss,1.,damp*.72);
 float ao=mix(.42,1.,smoothstep(.10,.62,chip.a));vec3 amb=mix(vec3(.05,.08,.10),vec3(.62,.80,.92),soft*soft)*.60*ao;
 vec3 c=base*(1.-.72*metal)*(amb*.72+nl*ao*vec3(1.75,1.70,1.60));
 vec3 r=reflect(-view,n);float fres=mix(.045,1.,pow(1.-sat(dot(n,view)),5.));
 float sky=smoothstep(-.12,.72,r.y)*(.65+.35*n2(r.xy*7.))+.30*smoothstep(.55,.0,abs(r.y))*smoothstep(-.1,.6,-r.z);
 vec3 f0=mix(vec3(fres),base*1.5,metal);
 c+=f0*sky*ao*mix(.12,.95,gloss)*vec3(.70,.88,.98);
 vec3 h=normalize(view+key);c+=mix(vec3(.05),base*1.3,metal)*gloss*pow(max(0.,dot(n,h)),mix(14.,140.,gloss))*mix(1.,6.,gloss)*ao*step(0.,dot(face,key)+.15);
 if(bed==5||bed==9)c+=base*.42*pow(1.-sat(dot(n,view)),1.5)*(bed==5?1.4:.7);
 c+=base*vec3(.55,.75,.85)*pow(1.-sat(dot(face,view)),2.5)*.7;
 // Where it stands, and where its neighbors stand before it, it is darker.
 c*=mix(1.,mix(.40,.92,smoothstep(-.05,.60,P.y)),seated);
 vec3 milk=vec3(.62,.73,.79)*mix(.52+.62*streak+.16*churn,.80+.40*churn+.14*bubble,sat(boil))*(.72+.40*soft);
 c=mix(c,milk,foam);
 // Mist hangs between the rows and parts them.
 float veil2=seated*look.z*smoothstep(2.0,.1,P.y+.5*(fb(vec3(P.xy*1.3,T*.25))-.5));c=mix(c,vec3(.20,.275,.32),.42*veil2);
 c=mix(c,c*.45,look.y);
 // Leave submerged stones visible for selection, behind the pool's surface.
 float under=seated*smoothstep(-.025,.04,route.w-P.y+.035*(bubble-.5));
 c=mix(c,c*vec3(.18,.44,.50)+vec3(.004,.052,.068)*(.7+.5*churn),under);
 float a=mix(1.,smoothstep(-.10,.0,P.y-.03+.05*(bubble-.5)),seated)*fade;
 a*=mix(1.,.24+.12*churn,under);
 if(a<.01)discard;
 o=vec4(finish(c)*a,a);}`

export const dropVS = head + `
uniform float wet[144],crown[144];uniform vec4 span[9],rings[4];uniform int count;out vec4 C;out vec2 D;
float h(float n){return fract(sin(n*91.3458+.7)*47453.5453);}
void main(){
 int id=gl_VertexID;float k=float(id)*1.371;C=vec4(0.);D=vec2(0.,1.);gl_Position=vec4(0.,0.,-2.,1.);gl_PointSize=1.;
 vec3 p,vel;float age,life,big,a;bool mist=false;
 if(id<480){
  // A landing: a crown of drops from around the foot.
  vec4 r=rings[id/120];age=T-r.w;life=.55+.5*h(k);if(age<0.||age>life)return;
  float w=6.2832*h(k+2.),s=.35+.65*h(k+5.);p=vec3(r.x+cos(w)*.62*r.z,.04,r.y+sin(w)*.45*r.z);vel=vec3(cos(w)*1.5*s,(1.4+3.1*h(k+3.))*r.z,sin(w)*1.1*s+.4);big=.010+.030*h(k+7.)*h(k+8.);a=.95;
  mist=h(k+11.)<.16;if(mist){big=.24+.25*h(k);vel*=.45;a=.26;}
 }else{
  int m=(id-480)%count;vec4 s=span[m];mist=h(k)<.34;life=(mist?1.15:.55)*(.7+.6*h(k+1.));float cl=T/life+h(k+2.),round_=floor(cl);age=(cl-round_)*life;
  float q=h(k+round_*.73),e=h(k+round_*1.19+4.),f=h(k+round_*.37+9.);int c=int(q*15.99);float w=wet[m*16+c];if(e>w)return;
  float x=mix(s.x,s.y,(float(c)+.5*h(k+round_*2.1))/15.),side=(q-.5)*2.;p=vec3(x,crown[m*16+c]+.01,s.z+s.w*(.55*f-.05));
  if(crown[m*16+c]<.03)return;
  vel=vec3(1.9*side+(e-.5)*1.5,.7+2.2*f*f,.4+.6*e);big=.007+.022*f*f*h(k+6.);a=.85;
  if(mist){big=.15+.20*h(k+3.);vel*=.42;a=.095*w;}
 }
 float drag=mist?2.4:1.1,gone=(1.-exp(-drag*age))/drag,grav=mist?.9:9.81;p+=vel*gone-vec3(0.,.5*grav*age*age,0.);
 if(p.y<-.03)return;
 vec3 now=vel*exp(-drag*age)-vec3(0.,grav*age,0.);float t=age/life;
 vec4 at=project(p+vec3(0.,0.,.25));vec4 to=project(p+now*.018+vec3(0.,0.,.25));vec2 d=(to.xy/to.w-at.xy/at.w)*vec2(V.x,V.y)*.5;float len=length(d);
 float r=mist?big*(1.+1.8*t):big;float px=r*V.z/at.w;
 C=vec4(a*(mist?smoothstep(0.,.15,t)*(1.-t)*(1.-t)*2.:smoothstep(1.,.7,t)),mist?1.:0.,0.,h(k+9.));
 float full=mist?px*2.:max(px*2.,1.3)+len;C.z=mist?1.:max(px*2.,1.3)/full;D=len>.01&&!mist?d/len:vec2(0.,1.);
 gl_PointSize=clamp(full*V2.w,1.,240.);gl_Position=at;}`

export const dropFS = head + `
in vec4 C;in vec2 D;out vec4 o;
void main(){
 vec2 q=gl_PointCoord*2.-1.;q.y=-q.y;float a;
 if(C.y>.5){float r=dot(q,q);if(r>1.)discard;a=(1.-r)*(1.-r)*(.35+1.1*n2(q*2.4+C.w*40.));}
 else{vec2 z=vec2(dot(q,vec2(D.y,-D.x)),dot(q,D));z.x/=max(.08,C.z);a=smoothstep(1.,.2,length(z));}
 a*=C.x;if(a<.004)discard;o=vec4(vec3(.82,.90,.94)*a,a);}`


/** One slice of a block of chipped stone that repeats every two units: its slope, and its depth. */
export const chipFS = `#version 300 es
precision highp float;uniform float z;uniform vec2 size;out vec4 o;
float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973)+.13);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
vec3 wrap(vec3 i,float n){return mod(i,n);}
float scoop(vec3 q,float n){vec3 i=floor(q),f=q-i;float a=9.;for(int z=-1;z<2;z++)for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec3 g=vec3(x,y,z),c=wrap(i+g,n);vec3 r=g+.05+.9*vec3(h(c),h(c+7.3),h(c+13.1))-f;a=min(a,dot(r,r));}return a;}
float n3(vec3 q,float n){vec3 i=floor(q),f=q-i;f=f*f*(3.-2.*f);float s=0.;for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,k>>2);vec3 w=mix(1.-f,f,g);s+=h(wrap(i+g,n))*w.x*w.y*w.z;}return s;}
float crackle(vec3 q){return smoothstep(0.,.030,abs(n3(q*2.,4.)+.16*n3(q*9.,18.)-.60));}
float fine(vec3 q){vec3 w=q+.09*(vec3(n3(q*5.,10.),n3(q*5.+3.,10.),n3(q*5.+6.,10.))-.5);return .17*scoop(w*2.,4.)+.050*scoop(w*5.,10.)+.012*scoop(w*13.,26.)+.030*crackle(q)+.012*n3(q*17.,34.);}
void main(){vec3 p=vec3(gl_FragCoord.xy/size,z)*2.;vec2 e=vec2(.010,0.);float a=fine(p);vec3 g=vec3(fine(p+e.xyy)-fine(p-e.xyy),fine(p+e.yxy)-fine(p-e.yxy),fine(p+e.yyx)-fine(p-e.yyx))/.02;
 o=vec4(clamp(g/2.2*.5+.5,0.,1.),clamp((a-.02)*4.2,0.,1.));}`
