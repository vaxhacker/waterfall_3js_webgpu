// The same circuits drive each room, its spill onto the surrounding masonry
// and the reflected view. No screen-space light positions are needed.
fn stationColor(kelvin:f32)->vec3f{
  let rgb=glowColor(kelvin);
  return rgb/max(1.,max(rgb.g,rgb.b));
}
fn bayPower(id:f32)->vec3f{
  let level=g.stationLight;
  // A low-discrepancy order avoids losing a whole wing at half load.
  let start=.91*fract(id*.381966+.59);
  let on=smoothstep(start,start+.09,level.x);
  let variance=(hash(12.31*id)-.5)*level.z;
  let lamp=stationColor(level.y*exp(variance*1.04));
  let gain=1.+level.z*(hash(id+12.75)-.5)*1.16;
  return lamp*(g.drops.w*on*gain);
}

// Pixel coverage of a finite-width straight strip. Even a narrow mullion
// removes the right fraction of light as the camera draws back.
fn stationStrip(d:f32,width:f32,px:f32)->f32{
  let lo=max(-width*.5,d-px*.5);
  let hi=min(width*.5,d+px*.5);
  return sat((hi-lo)/px);
}
fn stationGrid(q:f32,pitch:f32,width:f32,px:f32)->f32{
  let d=(fract(q/pitch+.5)-.5)*pitch;
  let line=stationStrip(d,width,px);
  return mix(line,sat(width/pitch),smoothstep(.54,1.,px/pitch));
}

struct StationBay {
  pos:vec2f,       // x from axis of bay, y above sill
  size:vec2f,
  offset:f32,      // perpendicular distance from wall
  pitch:f32,
  id:f32,
  index:f32,
  extent:f32,
  right:vec3f,
  outward:vec3f,
}
fn stationBay(p:vec3f)->StationBay{
  let x=p.x-g.stationSite.x;
  let wing=abs(x)>6.77;
  let end=wing&&abs(x)>12.12&&p.z< -8.14&&p.z> -18.16;
  let rear=p.z< -14.&&!end;
  let row=select(select(0u,1u,p.y>10.78),2u,wing);
  let hall=g.stationHalls[row];
  let side=sign(x);
  let origin=select(0.,side*g.stationSite.y,wing);
  let plane=select(hall.w,-18.6,rear);
  let normal=select(vec3f(0.,0.,select(1.,-1.,rear)),vec3f(side,0.,0.),end);
  let right=vec3f(normal.z,0.,-normal.x);
  let delta=select(vec3f(x-origin,0.,p.z-plane),vec3f(x-origin-side*2.775,0.,p.z+13.16),end);
  let u=dot(delta,right);
  let k=round(u/hall.x);
  let seed=17.+f32(row)*20.+select(0.,side*9.,wing)+select(0.,67.,rear)+select(0.,128.,end);
  let extent=select(select(select(4.,2.,rear),3.,row==1u),select(2.,4.,end),wing);
  return StationBay(vec2f(u-k*hall.x,p.y-hall.y),vec2f(hall.x-.36,hall.z-hall.y),
    dot(delta,normal),hall.x,seed+k,k,extent,right,normal);
}

// Ray from the pane into a workshop. The ceiling, back wall, overhead
// crane, pendant and switchgear are at separate depths, so their relative
// positions change when the camera passes a window.
fn turbineRoom(b:StationBay,eye:vec3f,px:f32,haze:f32)->vec3f{
  let power=bayPower(b.id);
  if(max(power.r,power.b)<=0.){return vec3f(0.);}
  let height=b.size.y;
  let slope=-vec2f(dot(eye,b.right),eye.y)/max(.12,dot(eye,b.outward));
  let depth=g.stationGlass.x;
  let travel=min(depth,max(0.,select((b.pos.y+.18)/max(.001,-slope.y),
      (height+.16-b.pos.y)/max(.001,slope.y),slope.y>=0.)));
  let rear=b.pos+travel*slope;
  let wall=vec2f(rear.x,rear.y/height);
  let rhythm=hash(19.7*b.id);
  let falloff=exp(-4.5*abs(wall.y-.55));
  let texture=fbm(vec2f(rear.x*3.6,b.id+rear.y*.97));
  var radiance=.028+.26*falloff+.15*texture;
  radiance*=1.-.64*stationGrid(wall.x+.47,1.66,.113,px);
  if(travel<depth){
    let ribs=stationGrid(travel,.95,.092,px);
    radiance=mix(.23,.041+.056*rhythm,step(0.,slope.y))*(1.-.68*ribs);
  }

  // Pendant cut-off, porcelain shade and a bright strip inside the bell.
  let pendant=b.pos+.16*depth*slope-vec2f((rhythm-.5)*.33,(.7+.14*rhythm)*height);
  let a=pendant/vec2f(.32,.24);
  let pool=exp(-dot(a,a));
  let lampWidth=.091+.125*rhythm;
  let cap=stationStrip(pendant.y-.052,.093,px)*stationStrip(pendant.x,lampWidth+.087-.79*pendant.y,px);
  let lead=stationStrip(pendant.x,.019,px)*smoothstep(.08,.1,pendant.y);
  let bulb=stationStrip(pendant.x,lampWidth+.086,px)*stationStrip(pendant.y+.012,.036,px);
  let cone=smoothstep(-.18,.16,-pendant.y*.67-abs(pendant.x)+.09);
  let penumbra=cone*exp(-1.58*abs(pendant.y));
  radiance+=(pool*.83+2.45*penumbra)*(.74+.52*texture);
  radiance*=1.-.935*max(cap,lead)*(1.-.49*haze);

  // Moving the viewpoint reveals different portions of the girder, cable
  // drops, rails and alternator housings through neighbouring frames.
  let near=b.pos+.072*depth*slope;
  let q=vec2f(near.x+2.07*rhythm,near.y/height);
  let girder=near.y-.42*height;
  let rail=max(stationStrip(girder,.057,px),stationStrip(girder-.216,.026,px));
  let pipe=stationGrid(q.x,1.2,.072,px);
  let brace=abs(fract(q.x/.54)-.5)*.432;
  let tie=stationStrip(girder-brace,.028,px);
  let body=vec2f((fract(q.x/.92)-.5)*.92,near.y-.12);
  let radius=.18+.26*rhythm;
  let rim=length(body);
  let housing=1.-smoothstep(-px,px,rim-radius);
  let boxHeight=.37+.16*rhythm;
  let panel=(1.-smoothstep(.28-px,.28+px,abs(body.x)))*(1.-smoothstep(boxHeight-px,boxHeight+px,near.y));
  let cabinet=rhythm>.47;
  let machinery=max(max(pipe,max(tie,rail)),select(housing,panel,cabinet));
  let structure=1.-.94*machinery*(1.-.49*haze);
  let vapor=.42+1.08*exp(-dot(a,a)*.23);
  let diffuse=mix(radiance,vapor,haze*.78);
  // Catch the pendant in the rolled steel rims, the hub and the raised
  // edge of each relay cabinet. Keep the faces in silhouette.
  let pilot=stationGrid(body.x,.084,.019,px)*stationStrip(near.y-(boxHeight-.083),.017,px);
  let vents=stationGrid(near.y,.041,.009,px)*stationStrip(near.y-.19,.123,px);
  let trim=stationStrip(near.y-boxHeight+.01,.022,px)+.6*stationStrip(abs(body.x)-.267,.018,px);
  let lights=panel*(.45*pilot+.064*vents+.099*trim);
  let dial=stationStrip(rim-.83*radius,.018,px)+stationStrip(rim-.33*radius,.027,px);
  let dialRim=stationStrip(rim-radius+.012,.023,px);
  let wheel=housing*(.084*dial+.21*dialRim)*sat(.55+1.8*body.y);
  let indicators=select(wheel,lights,cabinet)*(1.-.71*haze);
  return (power*diffuse+sqrt(power)*bulb*6.8*(1.-haze*.81))*structure+sqrt(power)*indicators;
}

fn stationWindow(b:StationBay,eye:vec3f,px:f32,wet:f32)->vec3f{
  let width=b.size.x;
  let height=b.size.y;
  let radius=.5*width;
  let rise=min(.255,height*.17);
  let spring=height-rise;
  let stepX=width/select(4.,3.,width<.8);
  let stepY=spring/max(1.,round(spring/.395));
  let u=b.pos.x+radius;
  let sash=g.stationGlass.w;
  let up=stationGrid(u,stepX,sash,px);
  let across=stationGrid(b.pos.y,stepY,sash,px)*step(b.pos.y,spring+stepY*.51);
  let pane=vec2f(u/stepX,b.pos.y/stepY);
  let transom=stationStrip(b.pos.y-spring,1.63*sash,px);
  let bars=max(transom,1.-(1.-up)*(1.-across));
  let perimeter=min(radius-abs(b.pos.x),min(b.pos.y,height-rise*pow(abs(b.pos.x/radius),2.)-b.pos.y));
  let occlusion=.47+.53*smoothstep(.0,.092,perimeter);
  let seed=dot(floor(pane),vec2f(53.74,21.85))+b.id*7.6;
  let paneSeed=hash(seed);
  let tracks=fbm(vec2f(b.pos.x*22.,b.pos.y*1.46)+b.id);
  let ledge=smoothstep(.73,1.,abs(fract(pane.y)-.5)*2.);
  let grime=.12*paneSeed+.54*tracks+.16*noise(b.pos*126.)+.18*ledge;
  let haze=sat(g.stationGlass.y*(.46+grime*.94)+wet*.12*grime);
  let paneNormal=normalize(b.outward+b.right*(.093*(paneSeed-.5)+.052*(tracks-.5))+
                          vec3f(0.,.075*(hash(seed+.96)-.5),0.));
  let fresnel=schlick(.054,dot(paneNormal,eye));
  let dir=reflect(-eye,paneNormal);
  let sky=environment(dir,.064+.28*haze)+skyTint()*g.ambient.x*(.16+.23*sat(dir.y));
  let reflected=sat(fresnel*g.stationGlass.z*(.74+.61*wet+.96*grime));
  let room=turbineRoom(b,eye,px,haze);
  let transmission=(1.-reflected)*(.81+.37*paneSeed-.57*grime)*occlusion;
  return (sky*reflected+room*transmission)*(1.-.963*bars);
}

// Approximate each nearest luminous opening as a clipped rectangle. The
// next opening contributes across shared pillars, even if one room is dark.
fn stationSpill(b:StationBay,n:vec3f,albedo:vec3f)->vec3f{
  if(g.stationLight.w*g.drops.w<=0.||b.offset< -.12||b.offset>5.){return vec3f(0.);}
  let next=select(-1.,1.,b.pos.x>0.);
  var light=vec3f(0.);
  for(var i=0;i<2;i++){
    let shift=f32(i)*next;
    if(abs(b.index+shift)>b.extent){continue;}
    let q=b.pos-vec2f(b.pitch*shift,0.);
    let nearest=clamp(q,vec2f(-.39*b.size.x,.08),vec2f(.39*b.size.x,b.size.y-.14));
    let d=nearest-q;
    let v=b.right*d.x+vec3f(0.,d.y,0.)-b.outward*(b.offset+.012);
    let d2=dot(v,v);
    let facing=sat(dot(n,v)*inverseSqrt(.001+d2));
    let area=b.size.x*b.size.y;
    let falloff=area/(area+.5+5.8*d2);
    let local=.061/(1.+13.*d2);
    light+=bayPower(b.id+shift)*falloff*(local+albedo*(.36+2.35*facing));
  }
  let reach=smoothstep(-.12,-.07,b.offset)*(1.-smoothstep(4.45,5.,b.offset));
  return light*g.stationLight.w*reach;
}

// Hooded lamps on the piers and truss. A soft cone lights wet concrete
// and the aerated sheet. The virtual sources coincide with the mesh lenses.
fn sluiceLight(p:vec3f,n:vec3f,eye:vec3f,base:vec3f,rough:f32,water:bool)->vec3f{
  if(g.stationYard.x<=0.||p.y>g.stationSite.w+.35||p.z< -5.3||p.z>3.){return vec3f(0.);}
  let x=p.x-g.stationSite.x;
  let side=select(-1.,1.,x>0.);
  var light=vec3f(0.);
  for(var i=0u;i<3u;i++){
    let lamp=g.gateLamps[i];
    let v=vec3f(side*lamp.x-x,lamp.y-p.y,lamp.z-p.z);
    let d2=dot(v,v);
    let dir=v*inverseSqrt(max(.0001,d2));
    let spread=smoothstep(.38,.94,dir.y);
    let power=(spread+.052)*lamp.w*lamp.w/(.31+d2);
    let gloss=pow(sat(dot(reflect(-eye,n),dir)),mix(38.,4.,rough));
    let diffuse=select(base*(.154+sat(dot(dir,n))),.44*base+.082,water);
    light+=power*(diffuse+.19*gloss*(1.-rough))+.039*exp(-5.*d2);
  }
  let reach=smoothstep(-5.3,-4.53,p.z)*(1.-smoothstep(1.63,3.,p.z));
  let hood=1.-smoothstep(.03,.35,p.y-g.stationSite.w);
  return light*g.stationYard.x*stationColor(g.stationYard.y)*3.15*reach*hood;
}

struct StationFinish {
  base:vec3f,
  normal:vec3f,
  rough:f32,
  metalness:f32,
  glow:vec3f,
}
fn stationFinish(p:vec3f,n:vec3f,eye:vec3f,finish:i32,footprint:f32,wet:f32,fine:f32,blotch:f32)->StationFinish{
  let px=max(.0004,min(.38,footprint));
  if(finish==4){
    let b=stationBay(p);
    return StationFinish(vec3f(.009,.018,.025),n,.19,0.,stationWindow(b,eye,px,wet));
  }
  let deck=abs(n.y)>.72;
  let uv=select(vec2f(select(p.x,p.z,abs(n.x)>abs(n.z)),p.y),p.xz,deck);
  let streak=fbm(uv*select(vec2f(9.45,.52),vec2f(3.76,2.44),deck)+blotch*.37);
  let age=g.stationYard.w;
  let stain=age*smoothstep(.37,.81,streak+.12*blotch);
  let grit=noise(uv*78.);
  let grain=fine-.5;
  let detail=1.-smoothstep(.046,.19,px);
  var glow=vec3f(0.);
  var color=vec3f(.29,.272,.228);
  var rough=.72;
  var metalness=0.;
  var bevel=vec2f(0.);
  if(finish==1){
    let course=vec2f(.302,.125);
    let cell=(uv+vec2f(grain,grit-.5)*.007)/course;
    let block=cell+vec2f(.5*floor(cell.y),0.);
    let joint=(fract(block)-.5)*course;
    let distance=.5*course-abs(joint);
    let edge=min(distance.x,distance.y);
    let fired=hash(dot(floor(block),vec2f(1.57,29.43)));
    let mortar=detail*(1.-smoothstep(.001,.011+px*.4,edge));
    color=mix(vec3f(.083,.025,.016),vec3f(.338,.107,.047),.44+detail*(fired-.44));
    color=mix(color,vec3f(.23,.182,.129),mortar*.85);
    color*=1.-.41*stain;
    bevel=sign(joint)*(1.-smoothstep(vec2f(0.),vec2f(.017),distance))*.29*detail;
  }else if(finish==2){
    let form=uv/vec2f(1.52,.79);
    let panel=hash(dot(floor(form),vec2f(1.74,58.29)));
    let joints=max(stationGrid(uv.x,1.52,.017,px),stationGrid(uv.y,.79,.014,px));
    let ties=(abs(fract(form)-.5)-.34)*vec2f(1.52,.79);
    let hole=1.-smoothstep(.014,.026+px*.3,length(ties));
    let runs=fbm(uv*select(vec2f(37.,2.24),vec2f(23.,18.),deck)+streak);
    let boards=stationGrid(uv.y,.158,.012,px);
    color*=.81+.26*panel+.095*detail*grit;
    color*=1.-.42*joints-.49*hole*detail-.17*boards;
    color*=max(.12,1.-age*(runs-.34)*.71-.56*stain);
    color*=.37+.63*smoothstep(-.5,5.7,p.y+streak);
  }else if(finish==3||finish==9){
    let oxide=smoothstep(.34,.69,stain+.31*grain+.057*grit);
    let plate=select(vec3f(.034,.051,.059),vec3f(.41,.182,.046),finish==9);
    let rust=select(vec3f(.266,.079,.024),vec3f(.042,.153,.118),finish==9);
    color=mix(plate,rust,oxide);
    rough=.29+.4*oxide;
    metalness=.34*(1.-oxide);
  }else if(finish==5){
    let cap=g.stationSite.z-p.y;
    let band=stationGrid(p.y-12.73,1.28,.056,px);
    let soot=exp(-abs(cap)*1.98);
    color=vec3f(.49,.453,.382)*(1.-.36*stain)*(1.-.8*band)*(1.-.65*soot*age);
    let stack=select(7.54,5.61,p.z< -14.);
    let dx=abs(p.x-g.stationSite.x)-stack;
    glow=vec3f(.28,.006,.001)*g.stationYard.z*exp(-8.*abs(cap-.3)-22.*dx*dx);
  }else{
    color=vec3f(.007,.011,.013);
    if(finish==7){
      glow=stationColor(g.stationYard.y)*g.stationYard.x*(3.4+3.3*sat(dot(n,eye)));
    }else if(finish==8){
      glow=vec3f(9.,.105,.018)*g.stationYard.z;
    }
  }
  color*=max(.18,.75+.27*blotch+.25*fine+.18*(grit-.5)*detail-.23*wet);
  let tangent=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),abs(n.x)>abs(n.z));
  let normal=normalize(n+tangent*bevel.x+vec3f(.083*grain,bevel.y+.11*grain,.12*(streak-.5))*g.finishDetail.x);
  return StationFinish(color,normal,clamp(rough-.17*wet+g.finish.w,.09,1.),metalness,glow);
}
