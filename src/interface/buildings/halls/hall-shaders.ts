// The walkthrough uses the same tile, fixture, and sign IDs as poolHall.
// Instance 1 reflects the entire mesh in the pool. Decks and stairs closer
// to the eye occlude this virtual image in the same depth test.
export const roomVertex = `#version 300 es
layout(location=0) in vec4 vertex;
uniform vec3 eye;
uniform float aspect;
uniform vec2 heading;
out vec3 world;
flat out int finish;
flat out float reflected;
void main(){
  reflected=float(gl_InstanceID);
  world=vertex.xyz;
  finish=int(vertex.w);
  vec3 v=world*vec3(1.,1.-2.*reflected,1.)-eye;
  vec2 tilt=normalize(vec2(1.,.085));
  v.xz=mat2(heading,vec2(-heading.y,heading.x))*v.xz;
  v.yz=mat2(tilt,vec2(-tilt.y,tilt.x))*v.yz;
  gl_Position=vec4(v.x*1.45/aspect,v.y*1.45,-v.z*1.0003-.08,-v.z);
}`

const noise = `
float hash(vec2 p){
  vec3 t=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  t+=dot(t,t.yzx+33.33);
  return fract((t.x+t.y)*t.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
`

export const roomFragment = `#version 300 es
precision highp float;
in vec3 world;
flat in int finish;
flat in float reflected;
out vec4 result;
uniform vec3 eye;
uniform vec4 hall, ceramic, glaze, lamps, spill, ceiling;
uniform vec4 bank[24];
uniform vec3 average;
uniform float time;
${noise}
void main(){
  vec3 p=world;
  vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
  if(finish==115){
    float up=clamp((p.y-6.)*.08,0.,1.);
    float light=clamp(ceiling.z*.3,0.,1.);
    vec3 sky=mix(vec3(.11,.18,.21),vec3(.51,.69,.73),light);
    sky=mix(sky,vec3(.32,.52,.64),up*.71);
    result=vec4(sky,1.-reflected);
    return;
  }
  if(reflected>.5) normal=-normal;
  vec3 ray=eye*vec3(1.,1.-2.*reflected,1.)-p;
  float range=length(ray);
  vec3 view=ray/range;
  float row=clamp(p.z/hall.z,0.,hall.x-.001);
  int side=p.x<0.?0:1;
  int slot=int(row)*2+side;
  vec4 bulb=bank[slot];
  float axial=fract(row)-.5;
  int other=clamp(int(row)+(axial<0.?-1:1),0,int(hall.x)-1)*2+side;
  vec3 current=mix(bulb.rgb,bank[other].rgb,.5*smoothstep(.49-.37*spill.y,.5,abs(axial)));
  vec3 emitted=current*lamps.x;
  float lateral=abs(p.x)-hall.y;
  float roof=hall.w-p.y;
  float deltaX=lateral+ceiling.x*.5-.175;
  if(lateral>hall.z && ceiling.y>.5)
    deltaX=lateral-.24-hall.z*(clamp(floor(lateral/hall.z),1.,ceiling.y)+.5);
  vec3 toward=vec3(p.x<0.?deltaX:-deltaX,roof-.752,-sign(axial)*max(0.,abs(axial)-.24)*hall.z);
  float d=dot(toward,toward);
  vec3 toLight=toward*inversesqrt(max(.001,d));
  float facing=max(0.,dot(normal,toLight));
  float diffuse=(.16*lamps.w+.9*facing)*8./(1.+d/(lamps.z*lamps.z)+lamps.y*3.);
  float glint=max(0.,dot(normal,normalize(toLight+view)));
  float shine=pow(glint,mix(97.,18.,lamps.y))*spill.x*glaze.y;
  float sky=ceiling.z;
  float high=max(0.,1.-abs(roof)*.6);
  float foot=exp(-abs(p.y-glaze.w)*2.6);
  float opening=1.-smoothstep(sky-.05,sky+1.,abs(p.x));
  float sun=min(1.,sky)*(.22+.78*opening)*(.28+.72*max(0.,normal.y));
  float bays=abs(axial)*2.;
  float occlusion=.62+.38*smoothstep(0.,.47,abs(roof));
  occlusion*=1.-.33*foot;
  occlusion*=1.-.36*(1.-smoothstep(0.,.58,abs(abs(lateral-.24)-ceiling.x*.5)))*bays;
  vec3 base=vec3(.008,.015,.017)+vec3(.73,.82,.9)*sun;
  vec3 ambient=base+emitted*lamps.w*(.027+.065*high);
  vec3 pool=vec3(.002,.48,.5)*exp(-p.y*.71)*exp(-abs(lateral)*.44);
  ambient+=pool*(.26+lamps.x*.4*current.g);
  vec3 wash=(ambient+emitted*diffuse)*occlusion;
  // Planar UVs keep the grout pitch constant across every pillar face.
  vec3 axis=abs(normal);
  vec2 uv=axis.y>.78?p.xz:(axis.x>axis.z?p.zy:p.xy);
  float pitch=finish==101?1.16:ceramic.x;
  vec2 point=uv/pitch;
  vec2 size=max(fwidth(point),vec2(.002));
  vec2 edge=.5-abs(fract(point)-.5);
  float seam=finish==101?.015:ceramic.y;
  vec2 lines=clamp(1.-edge/size,0.,1.)*clamp(seam*1.5/size,0.,1.);
  float joint=max(lines.x,lines.y);
  float glazeEdge=max(0.,1.-17.*abs(min(edge.x,edge.y)-seam))*(1.-smoothstep(.06,.23,max(size.x,size.y)));
  float grit=noise(uv*vec2(4.8,.95));
  float wear=glaze.x*(.19+.51*foot+.30*joint+.27*grit);
  float band=(axis.y<.78 && floor(point.y)==floor((1.43+glaze.w)/pitch))?glaze.z:0.;
  vec3 dye=.5+.5*cos(ceramic.z+vec3(0.,-2.0944,2.0944));
  vec3 tile=mix(vec3(.79,.98,.94),dye*dye,ceramic.w);
  tile*=1.-wear*vec3(.54,.61,.74);
  tile*=(.85+.22*hash(floor(point)))*(1.-.72*joint)*(1.-.75*band);
  vec3 color=tile*wash+emitted*(shine*.48+.027*glaze.y+glazeEdge*.29*glaze.y);
  if(finish==101) color=wash*(.42+.25*grit)*(1.-joint*.58);
  if(finish==102 || finish==103 || finish==113){
    float chrome=finish==102?.54:.12;
    color=(wash+emitted*(.07+shine))*chrome;
    color+=chrome*vec3(.44,.73,.75)*pow(1.-max(0.,dot(view,normal)),4.);
  }
  if(finish==106) color=wash*vec3(.98,.6,.035);
  if(finish==107) color*=.33;
  if(finish==108) color*=.16+.04*cos(p.x*35.);
  if(finish==109) color*=.49;
  if(finish==112) color=wash*vec3(.43,.21,.1);
  if(finish==104 || finish==110 || finish==111){
    float tips=smoothstep(.155,.24,abs(axial))*float(finish==104);
    color=.02+lamps.x*(bulb.rgb*(1.-tips*spill.z*.92)*4.1+tips*bulb.w*vec3(1.,.15,.03));
  }
  if(finish==105){
    vec2 q=vec2(abs(p.x)-hall.y+1.12,p.y-hall.w+1.24);
    bool arrow=(abs(q.y)<.039 && abs(q.x)<.39) || (abs(abs(q.y)-.37+q.x)<.053 && q.x>.19);
    color=(.14+spill.w)*(arrow?vec3(.9,1.,.87):vec3(.002,.32,.115));
  }
  // A fixed illustrative cascade makes the spillway readable even when
  // the stage camera is outside the building.
  if(finish==114){
    float streak=noise(vec2(p.x*29.,p.y*.45+time*2.3));
    float spray=exp(-p.y*1.4);
    color=(.09+.31*streak+.42*spray)*(.32+average*lamps.x)*vec3(.42,.8,.81);
  }
  float air=1.-exp(-max(0.,range-3.)*.085*ceiling.w);
  vec3 mist=vec3(.018,.067,.087)+average*(.057+.049*lamps.x)*vec3(.61,1.,.92);
  color=mix(color,mist,air);
  result=vec4(sqrt(max(vec3(0.),color))*.51,1.-reflected);
}`

export const screenVertex = `#version 300 es
out vec2 uv;
void main(){
  uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`

export const screenFragment = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 result;
uniform sampler2D room;
uniform float time, brightness, specular;
${noise}
void main(){
  vec4 raw=textureLod(room,uv,0.);
  vec2 q=uv;
  float water=1.-raw.a;
  if(water>.0){
    float near=clamp(.49-q.y,0.,.54);
    vec2 u=q*vec2(16.,196.);
    float a=noise(u+vec2(time*.064,.43*time))-.5;
    float b=noise(2.7*u+vec2(.17*time,-.48*time))-.5;
    float wave=(a+.54*b)*near;
    q+=wave*vec2(.064,.21);
    vec3 mirror=textureLod(room,q,.42).rgb;
    vec3 pool=vec3(.008,.48,.49)*(.25+.44*brightness)*(.74+.53*wave);
    raw.rgb=mix(raw.rgb,mirror*(.94-near*.93)*vec3(.68,.97,.95)+pool*near,water);
    raw.rgb+=vec3(.21,.37,.37)*smoothstep(.21,.31,wave)*specular;
  }
  vec3 light=textureLod(room,q,2.).rgb*.44+textureLod(room,q,3.7).rgb*.33+textureLod(room,q,5.).rgb*.23;
  vec3 glow=light*light*(.34+1.48*light);
  vec3 color=raw.rgb*raw.rgb*3.52+glow;
  color=sqrt(color/(color+.74));
  color=clamp((color-.39)*1.19+.34,0.,1.);
  float peak=max(max(raw.r,raw.g),raw.b);
  color+=smoothstep(.63,1.,peak)*raw.rgb*.19;
  float vignette=1.-.96*dot(uv-.5,uv-.5);
  color*=vignette;
  color+=(hash(gl_FragCoord.xy)-.5)*.038;
  result=vec4(color,1.);
}`
