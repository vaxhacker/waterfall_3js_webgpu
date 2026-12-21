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

// A box sample of a very fine wire still jumps between pixels. Integrate
// a smooth kernel across its two edges, conserving its width at any phase.
fn stationWire(d:f32,width:f32,px:f32)->f32{
  return smoothstep(-px,px,d+.5*width)-smoothstep(-px,px,d-.5*width);
}

// Include the neighbouring bar when a filter spans both sides of a
// narrow slot. Past Nyquist keep the blocked fraction at every phase.
fn stationGrid(q:f32,pitch:f32,width:f32,px:f32)->f32{
  let d=(fract(q/pitch+.5)-.5)*pitch;
  let line=stationWire(d,width,px)+stationWire(pitch-abs(d),width,px);
  let unresolved=smoothstep(.29,.5,px/pitch);
  return mix(line,sat(width/pitch),unresolved);
}

fn stationPixel(center:vec3f)->f32{
  let forward=vec3f(g.vp[0].w,g.vp[1].w,g.vp[2].w);
  let up=vec3f(g.vp[0].y,g.vp[1].y,g.vp[2].y);
  let depth=dot(center,forward)+g.vp[3].w;
  // Reject the off-axis film shift before measuring the focal length.
  let focal=.5*g.screen.y*length(cross(up,forward))/g.photoUV.y;
  return depth/max(1.,focal);
}

// All the vertices of a ladder use the same projected scale. Recess the
// steel into the flue while its 28 mm rungs are still several pixels high.
// Only rockVS moves the steel. The cached sunlight pass stays camera-free.
fn stationRecess(p:vec3f)->f32{
  if(g.detail.z>0.){return 1.;}
  let front=p.z> -14.;
  let x=g.stationSite.x+sign(p.x-g.stationSite.x)*select(5.61,7.54,front);
  let center=vec3f(x,.5*(11.61+g.stationSite.z),select(-17.32,-10.24,front)+.8);
  return smoothstep(.005,.014,stationPixel(center));
}

// The rung count, half-pitch at each end and stringer centres match the
// physical ladder. Up close, project the steel along the eye ray so the
// edge coverage lands just behind the real bars, including their depth.
fn stationLadder(p:vec3f,eye:vec3f,pos:vec2f,y:f32,run:f32,span:vec2f)->f32{
  let recess=stationRecess(p);
  let parallax=smoothstep(.38,.75,eye.z)*(1.-smoothstep(.58,.87,recess));
  let shift=eye.xy*(parallax/max(.34,eye.z+eye.y*.235/run));
  let gap=max(0.,.918-.235*y/run-.19*recess-pos.y);
  let at=vec2f(pos.x,y)+shift*gap;
  let pitch=run/round(run/.31);
  let offset=(fract(at.y/pitch)-.5)*pitch;
  let bar=stationWire(offset,.028+.03*abs(shift.y),span.y*1.32);
  // At Nyquist a moving grid must already have its mean transmittance.
  let rung=mix(bar,.028/pitch,smoothstep(.23,.5,span.y/pitch));
  let width=.042*sqrt(1.+shift.x*shift.x);
  let rail=stationWire(at.x-.16,width,span.x)+stationWire(at.x+.16,width,span.x);
  let exposure=max(parallax,smoothstep(.43,.56,recess));
  return exposure*(rail+(1.-rail)*stationWire(at.x,.32,span.x)*rung);
}

fn stackOffset(p:vec3f)->vec2f{
  let x=p.x-g.stationSite.x;
  let rear=p.z< -14.;
  return vec2f(x-sign(x)*select(7.54,5.61,rear),p.z+select(10.24,17.32,rear));
}
fn stackLamp(p:vec3f)->vec3f{
  let side=sign(p.x-g.stationSite.x);
  return bayPower(select(17.+4.*side,84.+2.*side,p.z< -14.));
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
  let cap=stationWire(pendant.y-.052,.093,px)*stationWire(pendant.x,max(0.,lampWidth+.087-.79*pendant.y),px);
  let lead=stationWire(pendant.x,.019,px)*smoothstep(.08,.1,pendant.y);
  let bulb=stationWire(pendant.x,lampWidth+.086,px)*stationWire(pendant.y+.012,.036,px);
  let cone=smoothstep(-.18,.16,-pendant.y*.67-abs(pendant.x)+.09);
  let penumbra=cone*exp(-1.58*abs(pendant.y));
  radiance+=(pool*.83+2.45*penumbra)*(.74+.52*texture);
  radiance*=1.-.935*max(cap,lead)*(1.-.49*haze);

  // Moving the viewpoint reveals different portions of the girder, cable
  // drops, rails and alternator housings through neighbouring frames.
  let near=b.pos+.072*depth*slope;
  let q=vec2f(near.x+2.07*rhythm,near.y/height);
  let girder=near.y-.42*height;
  let rail=max(stationWire(girder,.057,px),stationWire(girder-.216,.026,px));
  let pipe=stationGrid(q.x,1.2,.072,px);
  let brace=abs(fract(q.x/.54)-.5)*.432;
  let tie=stationWire(girder-brace,.028,px);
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
  let pilot=stationGrid(body.x,.084,.019,px)*stationWire(near.y-(boxHeight-.083),.017,px);
  let vents=stationGrid(near.y,.041,.009,px)*stationWire(near.y-.19,.123,px);
  let trim=stationWire(near.y-boxHeight+.01,.022,px)+.6*stationWire(abs(body.x)-.267,.018,px);
  let lights=panel*(.45*pilot+.064*vents+.099*trim);
  let dial=stationWire(rim-.83*radius,.018,px)+stationWire(rim-.33*radius,.027,px);
  let dialRim=stationWire(rim-radius+.012,.023,px);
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
  let transom=stationWire(b.pos.y-spring,1.63*sash,px);
  let bars=max(transom,1.-(1.-up)*(1.-across));
  let perimeter=min(radius-abs(b.pos.x),min(b.pos.y,height-rise*pow(abs(b.pos.x/radius),2.)-b.pos.y));
  let occlusion=.47+.53*smoothstep(.0,.092,perimeter);
  let seed=dot(floor(pane),vec2f(53.74,21.85))+b.id*7.6;
  // Dust flecks disappear before the rain trails. Keep broad streaks
  // visible after their fine edges and the individual panes fall away.
  let resolved=1.-smoothstep(.029,.136,px);
  let paneSeed=mix(.5,hash(seed),resolved);
  let tracks=mix(fbm(vec2f(b.pos.x*22.,b.pos.y*1.46)+b.id),.5,smoothstep(.011,.049,px));
  let grit=mix(noise(b.pos*126.),.5,smoothstep(.002,.009,px));
  let ledge=stationGrid(b.pos.y,stepY,stepY*.136,px);
  let grime=.12*paneSeed+.54*tracks+.16*grit+.18*ledge;
  let haze=sat(g.stationGlass.y*(.46+grime*.94)+wet*.12*grime);
  let paneNormal=normalize(b.outward+b.right*(.093*(paneSeed-.5)+.052*(tracks-.5))+
                          vec3f(0.,.075*(hash(seed+.96)-.5)*resolved,0.));
  let fresnel=schlick(.054,dot(paneNormal,eye));
  let dir=reflect(-eye,paneNormal);
  // Cool skylight in the rolled glass still picks out the sash and the
  // changing pane angles when the room behind it is unlit.
  let dome=skyTint()*g.ambient.x*vec3f(.57,.92,1.26)*(.36+.42*smoothstep(-.16,.2,dir.y));
  let sky=environment(dir,.064+.28*haze)+dome;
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
fn stationFinish(p:vec3f,n:vec3f,eye:vec3f,finish:i32,footprint:f32,span:vec2f,wet:f32,fine:f32,blotch:f32)->StationFinish{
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
  let grit=mix(noise(uv*78.),.5,smoothstep(.004,.032,px));
  let grain=(fine-.5)*(1.-smoothstep(.025,.091,px));
  let detail=1.-smoothstep(.046,.19,px);
  var glow=vec3f(0.);
  var color=vec3f(.29,.272,.228);
  var rough=.72;
  var metalness=0.;
  var bevel=vec2f(0.);
  var face=n;
  if(finish==1){
    // Alternate exposed ends and long faces of stock bricks. Fade the
    // course relief first, leaving broad fired patches and soot runoff.
    let q=uv+vec2f(grain,grit-.5)*.006;
    let header=fract(q.y/.18)<.5;
    let course=vec2f(select(.247,.1235,header),.09);
    let block=q/course+vec2f(select(0.,.5,header),0.);
    let joint=(fract(block)-.5)*course;
    let distance=.5*course-abs(joint);
    let fired=hash(dot(floor(block),vec2f(1.57,29.43)));
    let resolve=1.-smoothstep(.021,.089,px);
    let mortar=max(stationWire(distance.x,.009,px),stationWire(distance.y,.009,px));
    let tone=.42+.23*(blotch-.45)+.86*resolve*(fired-.44);
    color=mix(vec3f(.114,.054,.035),vec3f(.31,.139,.074),tone);
    color=mix(color,vec3f(.19,.151,.104),mix(.14,mortar,resolve));
    color*=1.-.41*stain+.39*grain;
    bevel=sign(joint)*(1.-smoothstep(vec2f(0.),vec2f(.014),distance))*.34*resolve;
    if(p.y>9.16&&p.y<11.53){
      let tower=abs(stackOffset(p));
      let depth=max(tower.x,tower.y);
      let facing=smoothstep(1.19,1.36,depth)*(1.-smoothstep(1.55,1.74,depth));
      let edge=1.-smoothstep(.98,1.52,min(tower.x,tower.y));
      let pool=exp(-1.76*abs(p.y-10.62));
      glow=stackLamp(p)*g.stationLight.w*facing*edge*pool*(color+.031)*.59;
    }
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
    // White and oxide-red staff gauges on the two gate piers. Higher
    // marks survive the waterline better than paint in the splash zone.
    let u=abs(p.x-g.stationSite.x)-3.984;
    if(abs(u)<.21&&n.z>.92&&p.z> -2.89&&p.y<6.6&&p.y>0.){
      let plate=stationWire(u,.18,span.x);
      let major=stationGrid(p.y,1.,.085,span.y);
      let half=stationGrid(p.y,.5,.044,span.y)*stationWire(u-.026,.117,span.x);
      let tick=stationGrid(p.y,.1,.026,span.y)*stationWire(u-.047,.075,span.x);
      let paint=mix(vec3f(.66,.587,.391),vec3f(.258,.033,.013),max(major,max(half,tick)));
      let wear=sat(1.-.94*stain+.32*grain-.44*wet);
      color=mix(color,paint,plate*wear);
    }
  }else if(finish==3||finish==9){
    let oxide=smoothstep(.26,.75,stain+.31*grain+.057*grit);
    let plate=select(vec3f(.052,.075,.086),vec3f(.41,.182,.046),finish==9);
    let rust=select(vec3f(.176,.058,.025),vec3f(.042,.153,.118),finish==9);
    color=mix(plate,rust,oxide);
    rough=.4+.32*oxide;
    metalness=.27*(1.-oxide);
  }else if(finish==10){
    let oxide=smoothstep(.42,.79,stain+.17*grain);
    color=mix(vec3f(.04,.055,.06),vec3f(.18,.059,.018),oxide);
    rough=.63;
    metalness=.068;
    // Warm reflected light along the rolled edges of each tread.
    let run=g.stationSite.z-12.96;
    let pitch=run/round(run/.31);
    let y=p.y-12.15;
    let rim=smoothstep(.006,.014,abs(fract(y/pitch)-.5)*pitch);
    let tread=1.-smoothstep(.12,.144,abs(stackOffset(p).x));
    let edge=mix(.21+.32*abs(n.x),.08+.92*rim,tread);
    glow=sqrt(stackLamp(p)*g.stationLight.w)*edge*(.04+.125*exp(-1.77*y/run));
  }else if(finish==11){
    // Oxidised zinc roofs, standing seams and staggered transverse laps.
    let x=p.x-g.stationSite.x;
    let seam=stationGrid(x,.411,.032,px);
    let lap=stationGrid(p.z+.74*floor(x/.411),2.31,.036,px);
    let sheet=hash(floor(x/.411));
    color=mix(vec3f(.052,.081,.097),vec3f(.133,.228,.184),stain);
    color*=(.83+.33*sheet)*(1.+.82*seam-.34*lap);
    rough=.54;
    metalness=.13;
  }else if(finish==12){
    let pos=stackOffset(p);
    let central=p.y>12.;
    let center=select(select(pos.x,pos.y,abs(n.x)>.7),p.x-g.stationSite.x,central);
    let height=p.y-select(10.39,12.19,central);
    // Narrow slots in the chimney plinths sit behind the stepped brick
    // fins. Their louvres block some light even at full load.
    let slot=select(stationGrid(center,.4,.159,px),1.-stationGrid(center,.187,.081,px),central);
    let air=stationGrid(height,.169,.053,span.y);
    let open=smoothstep(-px,px,height);
    let light=select(.73*stackLamp(p),.41*bayPower(37.),central);
    color=mix(vec3f(.018,.023,.025),vec3f(.132,.083,.052),air);
    let pool=exp(-1.54*abs(height-.18))*(.58+streak*.71);
    let beam=open*(.43+pool)*(1.-.91*stationWire(height-.54,.031,span.y));
    let shade=select(.54*(1.-.58*air),.83,central);
    glow=light*slot*shade*(beam+.16*pool*(1.-air));
    rough=.48;
  }else if(finish==14){
    // The taller lanterns sit above the central hall. The two roofs of
    // each lantern share their room beneath the ridge.
    let central=p.y>11.;
    let x=p.x-g.stationSite.x;
    let offset=select(x-sign(x)*g.stationSite.y,x,central);
    let h=p.y-select(9.322,12.352,central);
    let row=round((-p.z-select(12.93,10.94,central))/select(2.208,3.05,central));
    let id=select(57.+sign(x)*9.,37.,central)+round(offset/1.26)+row*6.;
    let bars=max(stationGrid(offset,.396,.047,px),stationGrid(h,.241,.026,span.y));
    let scatter=.34+.5*stain+.15*g.stationGlass.y;
    let reflection=environment(reflect(-eye,n),.12+.46*scatter)*g.stationGlass.z;
    let light=bayPower(id)*(.21+.14*scatter);
    glow=(1.-.944*bars)*(light+reflection*(.071+.13*wet));
    color=vec3f(.016,.024,.033);
    rough=.43;
  }else if(finish==15){
    let cable=stationGrid(p.x-g.stationSite.x,.04,.012,span.x);
    color=vec3f(.25,.221,.166)*(1.-.74*cable)*(1.-.38*stain);
    rough=.46;
    metalness=.29;
  }else if(finish==16){
    let vertical=stationGrid(p.x-g.stationSite.x,.092,.036,span.x);
    let frame=stationGrid(p.y,.864,.127,span.y);
    color=mix(vec3f(.013,.018,.022),vec3f(.084,.122,.129),max(vertical,frame));
    color=mix(color,vec3f(.157,.07,.031),stain*.67);
    rough=.57;
    metalness=.12;
  }else if(finish==5||finish==13){
    let cap=g.stationSite.z-p.y;
    let pos=stackOffset(p);
    let radial=normalize(pos);
    let run=g.stationSite.z-12.96;
    let y=p.y-12.15;
    let up=sat(y/run);
    let soot=exp(-abs(cap)*1.63);
    let lamp=stackLamp(p)*g.stationLight.w;
    let angle=atan2(radial.x,radial.y);
    let spots=.27*exp(-11.*up)*cos(angle*8.);
    let wash=(.044+.69*exp(-2.91*up)+spots)*sqrt(lamp);
    // Runoff gathers in the grooves beneath the rim. Sample around
    // the axis so no texture seam appears on the reverse of the stack.
    let tracks=mix(noise(radial*13.2+p.y*.259),.5,smoothstep(.02,.117,px));
    let runoff=age*smoothstep(.41,.87,tracks+.14*streak)*exp(-.89*cap);
    let scuff=max(.18,1.-.28*stain-.6*soot*age-.53*runoff);
    color=vec3f(.61,.585,.507)*scuff;
    if(finish==5){
      // Broad cast flutes, with the form joints and runoff on a much
      // finer scale. Suppress the normal corrugation before it can beat
      // against the pixel grid in the distant or reflected view.
      let a=angle*36.;
      let turn=px*(36./(2.*PI))/length(pos);
      let grooves=1.-smoothstep(.14,.48,turn);
      let edge=pow(sat(.5+.5*cos(a)),5.)*grooves;
      let slope=sin(a)*(.105+.29*edge)*grooves;
      let normal=radial+vec2f(radial.y,-radial.x)*slope;
      face=normalize(vec3f(normal.x,.235/run,normal.y));
      let joint=stationWire((fract(y/.436+.5)-.5)*.436,.018,1.3*span.y);
      let flutes=1.-.2*edge-.084*grooves*cos(a)-.23*joint;
      color*=flutes;
      if(radial.y>0.&&abs(pos.x)<.48+span.x){
        color*=1.-.92*stationLadder(p,eye,pos,y,run,span);
      }
      glow=wash*color;
    }else if(y<0.){
      // A dark bracketed course directly under the pale base collar.
      let supports=stationGrid(angle,2.*PI/24.,.093,px/length(pos));
      let collar=smoothstep(-.19-px,-.19+px,y);
      color*=mix(.045+.23*supports,.96,collar);
      glow=wash*color+(.012+.19*collar)*lamp;
    }else{
      let bead=stationWire(cap-.676,.067,span.y)+stationWire(cap-.326,.067,span.y);
      let shade=stationWire(cap-.74,.061,span.y)+stationWire(cap-.39,.061,span.y);
      color*=1.+.27*bead-.59*shade;
      glow=wash*color+.071*bead*lamp;
    }
    let dx=pos.x-.33*sign((p.x-g.stationSite.x)*pos.y);
    glow+=vec3f(.32,.006,.001)*g.stationYard.z*exp(-8.*abs(cap-.3)-22.*dx*dx);
  }else{
    color=vec3f(.007,.011,.013);
    if(finish==7){
      glow=stationColor(g.stationYard.y)*g.stationYard.x*(3.4+3.3*sat(dot(n,eye)));
    }else if(finish==8){
      let ribs=stationGrid(p.y-g.stationSite.z,.031,.009,span.y);
      glow=vec3f(9.,.105,.018)*g.stationYard.z*(.93+.29*sat(dot(n,eye))-.44*ribs);
    }
  }
  color*=max(.18,.875+.27*blotch+.25*grain+.18*(grit-.5)*detail-.23*wet);
  let tangent=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),abs(n.x)>abs(n.z));
  let normal=normalize(face+tangent*bevel.x+vec3f(.083*grain,bevel.y+.11*grain,.12*(streak-.5))*g.finishDetail.x);
  return StationFinish(color,normal,clamp(rough-.17*wet+g.finish.w,.09,1.),metalness,glow);
}
