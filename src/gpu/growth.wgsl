// Attach a shoot to the support used by the terrain, shadow and mirror passes.
// The material fraction is constant across a shoot, the join across a leaf.
fn creeperPoint(v:Geometry,kind:f32,speed:ptr<function,f32>)->vec3f {
  let priority=fract(v.kind.x);
  let hanging=v.kind.y>=4.;
  let building=(u32(v.kind.y)&2u)!=0u;
  let reach=select(g.hypha.w,g.climb.x,hanging)*select(g.support.y,g.support.x,building);
  let joint=fract(v.kind.y);
  if(priority>reach || (kind==15. && hash(priority*532.+joint*327.)>g.ivy.y)){
    return vec3f(0.,-80.,0.);
  }
  let stage=min(g.climb.y,plantProgress(v.n,priority*782.));
  let growth=smoothstep(max(0.,joint-.065),joint,stage);
  let opening=smoothstep(joint,min(1.,joint+.05),stage);
  let extent=select(growth,g.climb.z*opening,kind>=14.);
  if(extent==0.){return vec3f(0.,-80.,0.);}
  let offset=(v.p-v.n)*extent;
  var p=v.n+offset+rimRoot(v.n);
  if(kind>=14.&&g.climb.w>0.){
    // Flex the tip about the petiole, leaving the root on the same triangle.
    let bend=windSample(v.n,sat(length(offset)*5.),priority*6.);
    p+=bend.xyz*g.climb.w*.21;
    *speed=bend.w*g.climb.w*.21;
  }
  return warp(p);
}
fn leafPigment(angle:f32)->vec3f{
  let hue=.5+.5*cos(angle+vec3f(0.,-2.0944,2.0944));
  return hue*hue;
}
// Detailed hemp shares the original root, material and 32-byte stride.
// Flower offsets shrink around each branch tip before the wind bends it.
fn bractOffset(code:u32)->vec3f{
  let packed=vec3u(code>>14u,code>>7u,code)&vec3u(127u);
  return (vec3f(packed)-vec3f(64.,35.,64.))/vec3f(288.,240.,288.);
}
fn hempAxis(code:u32)->vec2f{
  let turn=f32((code>>10u)&63u)*PI/32.;
  return vec2f(cos(turn),sin(turn));
}

// Sample adjacent, offset slices of the grain atlas in object space so
// that the markings wrap around the flower even on an edge-on fold.
fn bractGrain(p:vec3f)->f32{
  let cell=floor(p);
  let f=fract(p);
  let q=f*f*(3.-2.*f);
  let stride=vec2f(113.,67.);
  let uv=cell.xy+stride*cell.z+q.xy+.5;
  return mix(noise(uv),noise(uv+stride),q.z);
}
// Fine pale grains converge to a broad, rough sheen with distance.
fn flowerPigment(part:f32,fine:f32,blotch:f32,span:f32,photo:bool)->vec4f{
  let ripe=smoothstep(.14,.93,g.hemp.y);
  let sage=vec3f(.087,.198,.042)*g.hempTone.rgb;
  if(part==2.){
    let gold=mix(vec3f(.64,.44,.19),vec3f(.56,.129,.017),ripe);
    let copper=mix(sage,gold,sat(g.hemp.w*.91));
    return vec4f(copper*(.85+g.hemp.w*.61*(fine-.32)),0.);
  }
  let leaf=part==3.;
  let pearl=1.-smoothstep(.0007,.0038,span);
  let crystals=mix(.115,smoothstep(.59,.83,fine),pearl);
  let pale=g.hemp.z*(.25+.75*ripe)*select(1.,.22,leaf);
  let resin=sat(pale*(.065+.41*crystals+.097*smoothstep(.48,.91,blotch)));
  let purple=sat(g.hempTone.w*1.47)*ripe*(1.-smoothstep(.26,.59,blotch));
  let pigment=mix(sage,vec3f(.128,.019,.132),purple);
  let base=select(pigment,sage*.76,leaf)*(.17+1.03*blotch+.59*fine);
  let color=mix(base,vec3f(.49,.58,.455),resin*select(.39,1.,photo));
  return vec4f(color,select(0.,resin,photo));
}
// Each site's pair of limits also clocks its sensor. Stem vertices store
// the corresponding point on the preceding ring. A blade waits until that
// ring has arrived, then unfolds about its petiole.
fn shootPoint(v:Geometry,kind:f32,speed:ptr<function,f32>)->vec3f{
  let site=u32(fract(v.kind.x)*128.);
  let pair=g.shoots[site>>1u];
  let limits=select(pair.xy,pair.zw,(site&1u)!=0u);
  let code=u32(v.kind.y);
  let age=limits.x-f32(code&31u);
  let gate=f32((code>>5u)&63u);
  let phase=select(age,min(age,limits.y-gate),gate>0.);
  if(phase<=0.){return vec3f(0.,-80.,0.);}
  if(kind==20.||kind==23.){return warp(mix(v.n,v.p,smoothstep(0.,1.,phase)));}
  let seed=dot(v.n,vec3f(413.,57.,729.));
  let flower=kind==22.;
  if(phase<=1. || (flower && hash(seed)>=g.ivy.y)){return vec3f(0.,-80.,0.);}
  let opening=smoothstep(select(1.,1.23,flower),1.89,phase);
  let arm=(v.p-v.n)*opening*select(g.climb.z,sqrt(g.climb.z),flower);
  let lengthM=length(arm);
  var p=v.n+arm;
  if(g.climb.w>0.){
    let wave=windSample(v.n,sat(lengthM*4.5),hash(seed)*6.28)*g.climb.w*.34;
    let tip=min(1.,.46*lengthM/max(.0001,length(wave.xyz)));
    *speed=wave.w*tip;
    p+=wave.xyz*tip;
  }
  p.y-=.58*lengthM*lengthM*(sqrt(g.physics.x/9.81)-1.);
  return warp(p);
}
fn shootUV(code:u32)->vec2f{
  return vec2f(f32((code>>11u)&63u)/63.,f32(code>>17u)/127.);
}
fn shootNormal(uv:vec2f)->vec3f{
  let xy=uv*2.-1.;
  let z=1.-abs(xy.x)-abs(xy.y);
  return normalize(vec3f(xy-sign(xy)*max(0.,-z),z));
}
// Long fissures follow the stem, even when its tangent turns beside a
// crack in the rock. Suppress fine fibers before they reach a pixel.
fn barkPigment(n:vec3f,t:vec3f,fine:f32,wet:f32,px:f32,root:bool)->vec3f{
  let light=vec3f(.251,.153,.079);
  let dark=vec3f(.043,.021,.009);
  let age=t.x*.76+t.y;
  let across=dot(n,vec3f(.78,.48,-.63))*6.9;
  let uv=vec2f(across+t.y+.31*sin(age*1.3),age);
  let grain=noise(uv);
  let ribs=vec3f(.092,.067,.047)*smoothstep(.27,.76,grain);
  var wood=mix(dark,light,sat(.24+.33*fine+.12*cos(t.y)))+ribs;
  let amount=1.-smoothstep(.003,.024,px);
  if(g.post.w>0. && amount>0.){
    let fibers=noise(uv*vec2f(4.8,1.36)+grain*.72);
    let seam=1.-smoothstep(.035,.134,abs(grain-.46));
    let split=smoothstep(.37,.58,noise(uv*.58))*seam;
    wood*=1.+amount*(.58*(fibers-.5)-.65*split);
    let damp=smoothstep(.53,.84,noise(uv*.29)*.69+.39*fine+.12*fibers)*wet;
    wood=mix(wood,vec3f(.031,.054,.013)*(.5+fibers),amount*.67*damp);
  }
  let young=mix(vec3f(.043,.06,.012),vec3f(.154,.177,.046),grain);
  return select(young,wood,root)*(1.-.36*wet);
}
// Veins and the edge of a petal live in the leaf's own coordinates. Fade
// detail as it approaches a pixel instead of letting it crawl in the wind.
fn bladePigment(uv:vec3f,flower:bool,px:f32)->vec3f{
  let t=uv.x;
  let w=abs(2.*uv.y-1.);
  let seed=uv.z-.5;
  let hue=select(g.ivy.x,g.ivy.z,flower);
  let pigment=leafPigment(hue+seed*.59+.16*t);
  let visible=1.-smoothstep(.001,.016,px);
  if(flower){
    let pollen=mix(vec3f(1.,.63,.079),vec3f(.61,.18,.018),smoothstep(.23,.38,t));
    let silk=sin(w*(23.-9.*t)+seed*4.)*.32+cos(w*12.+t)*.68;
    let petal=(.056+pigment*.81+.16*smoothstep(.42,.98,t))*(1.+silk*.13*visible);
    let throat=sin(35.*w+seed*3.-.68*t)*.095*(1.-smoothstep(.39,.8,t));
    let head=mix(pollen,petal,smoothstep(.31,.53,t))*(1.-.13*w+visible*throat);
    return mix(vec3f(.087,.16,.03),head,smoothstep(.08,.17,t));
  }
  let fresh=vec3f(.096,.081,.018)*sat(.43+seed+.4*t);
  var blade=(vec3f(.014,.017,.012)+.16*pigment+fresh)*(.62+.47*t+.13*w);
  if(visible>0.){
    let mid=(1.-smoothstep(.009,.041+px*6.,w))*(1.-.72*t);
    let rim=smoothstep(.87,.99,w);
    if(g.post.w==0.){
      blade+=visible*(mid+.29*rim)*(blade*.63+vec3f(.056,.043,.009));
      return mix(vec3f(.094,.138,.014),blade,smoothstep(.12,.24,t));
    }
    let spot=uv.xy*vec2f(15.,11.)+vec2f(seed*38.,seed*19.);
    let fleck=noise(spot);
    let stain=noise(spot*.34+.64*fleck);
    let phase=(t-.167*w-.048*w*w)*(7.+3.*seed)+.22*fleck+.18*sign(uv.y-.5);
    let side=(1.-smoothstep(.009,.047+px*5.,abs(fract(phase)-.5)))*(1.-.58*w);
    let twig=abs(fract(9.5*w+.08*fleck+.84*abs(fract(phase)-.5))-.5);
    let fine=(1.-smoothstep(.017,.085+px*5.,twig))*(1.-smoothstep(.0007,.004,px));
    let network=sat(mid+.48*side+.33*rim+.21*fine);
    let scar=smoothstep(.75,.92,fleck)*smoothstep(.35,.9,stain);
    blade*=1.+visible*(.39*(fleck-.5)+.34*(stain-.5));
    blade+=visible*network*(blade*.66+vec3f(.056,.043,.009));
    blade=mix(blade,vec3f(.115,.066,.019),scar*visible*.86);
  }
  return mix(vec3f(.094,.138,.014),blade,smoothstep(.12,.24,t));
}
// A pale midrib feeds the smaller oblique veins of a fan leaf. Rushes
// and bamboo have parallel veins. Remove each set of marks independently
// as the pixel footprint grows, retaining the lighter tip and edges.
fn bankPigment(uv:vec3f,kind:i32,px:vec2f,fine:f32,blotch:f32)->vec3f {
  let t=uv.x;
  let w=abs(uv.y);
  let seed=uv.z;
  if(seed<0.){
    let joint=(1.-smoothstep(.0,.05+px.x,min(t,1.-t)))*(1.-smoothstep(.06,.26,px.x));
    let grain=(1.-smoothstep(.06,.28,px.y))*(.39*(fine-.5)+.25*(blotch-.5));
    return mix(vec3f(.138,.207,.035),vec3f(.29,.26,.079),joint*.71)*(.98+grain);
  }
  let young=sat(.4+((seed-.8)*1.74+.72*(hash(round(seed*32768.))-.5))*g.living.z+.29*(blotch-.5));
  let warmth=smoothstep(.21,1.,t);
  var base=mix(vec3f(.023,.142,.038),vec3f(.144,.272,.041),young);
  if(kind==8){
    base=mix(vec3f(.088,.193,.036),vec3f(.215,.314,.073),young);
    base=mix(base,vec3f(.45,.261,.076),g.grove.z);
  }
  if(kind==9){base=vec3f(.43,.33,.18);}
  if(kind==11){base*=vec3f(.64,.93,1.29);}
  let resolved=1.-smoothstep(.15,.93,px.y);
  let rib=(1.-smoothstep(.012,.087+px.y*.48,w))*(1.-.71*t);
  let margin=smoothstep(.73,.98,w);
  let fan=kind==10;
  let phase=select(4.7*w+.08*blotch,(t-.09*w-.03*w*w)*10.+.12*blotch+.17*sign(uv.y),fan);
  let period=select(px.y*4.7,px.x*10.+1.5*px.y,fan);
  let side=(1.-smoothstep(.012,.072+period*.24,abs(fract(phase)-.5)))*(1.-smoothstep(.13,.65,period));
  let detail=resolved*(.39*(fine-.5)+.28*(blotch-.5)+.12*margin);
  let fibers=resolved*(.74*rib+.25*side+.17*margin);
  return base*(.81+.26*warmth+detail)+fibers*(base*.58+vec3f(.085,.078,.015));
}
struct Colonies {
  base:vec3f,
  normal:vec3f,
  rough:f32,
  glow:vec3f,
}
// `crust` is the lichen on this surface. Built things keep it where stone wears a new kind.
fn colonize(p:vec3f,n:vec3f,v:vec3f,wet:f32,footprint:f32,prop:bool,crust:f32,c:vec3f,rough:f32)->Colonies{
  var layer=Colonies(c,n,rough,vec3f(0.));
  let extra=select(max(0.,g.carpet.x-1.),g.carpet.x,prop);
  let cover=select(1.,g.lichens.w,prop);
  if(cover<=0. || g.season.x<=0. || extra+crust+g.spores.x+g.spores.w==0.){return layer;}
  let uv=p.xy+vec2f(.53,.74)*p.z+vec2f(.4*p.y,-.13*p.x);
  let moisture=mix(.55,sat(.13+wet+.42*n.y-.18*dot(g.sun.xyz,n)),g.season.w);
  // Turbulent, regularly scoured spillways do not carry a continuous carpet.
  let underFall=smoothstep(1.55,3.15,abs(p.x))+smoothstep(5.92,6.64,p.y)+smoothstep(.85,3.1,abs(p.z+3.4));
  let sheltered=mix(.065,1.,sat(underFall));
  let coat=cover*sheltered*smoothstep(-.14,.32,p.y)*plantProgress(p,2.38);
  let clump=fbm(uv/g.carpet.y);
  let grit=textureSampleLevel(grain,linear,uv*.123,0.).rgb;
  let small=1.-smoothstep(.004,.054,footprint);
  let rim=pow(1.-sat(dot(n,v)),3.);
  if(extra>0.){
    let cushion=coat*sat(extra*3.)*smoothstep(.72,.94,clump+.44*moisture+.19*n.y+.16*(grit.z-.5)+.36*(extra-.45));
    let pile=small*g.carpet.w;
    let velvet=vec3f(.024,.028,.008)+leafPigment(g.carpet.z)*(.115+.087*clump);
    layer.base=mix(layer.base,velvet*(.68+.36*clump+pile*(.76*(grit.y-.5)+rim*.73)),cushion);
    layer.normal=normalize(n+(grit-.5)*.74*pile*cushion);
    layer.rough=mix(rough,.84,cushion);
  }
  if(crust>0.){
    let cell=uv/g.lichens.y;
    let stripe=fbm(cell+vec2f(clump,-clump)*2.);
    let cut=stripe+.19*clump+.083*(grit.x-.5)*small+.41*crust-.92;
    let aa=.016+min(.19,footprint*.38/g.lichens.y);
    let cap=coat*smoothstep(-aa,aa,cut)*sat(crust*4.);
    let chalk=1.-smoothstep(.0,aa+.024,abs(cut));
    let pigment=leafPigment(g.lichens.z)*.35+.027;
    layer.base=mix(layer.base,pigment*(.51+.41*stripe+.36*small*(grit.g-.5))+.11*chalk,cap);
    layer.rough=mix(layer.rough,.89,cap);
  }
  if(g.spores.x>0.){
    let spores=fbm(uv*5.43-clump*.85)+.31*moisture+.22*small*(grit.r-.5);
    let stain=coat*smoothstep(.89,1.1,spores+.47*g.spores.x)*sat(4.*g.spores.x);
    let fuzz=g.spores.z*(.085*rim+.052*small*grit.y);
    layer.base=mix(layer.base,layer.base*.12+(.027+fuzz)*leafPigment(g.spores.y),stain);
    layer.rough=mix(layer.rough,.73,stain);
  }
  if(g.spores.w>0.){
    let field=uv/g.hypha.x;
    let warp=field+vec2f(clump,.5*noise(field*.44))*1.86;
    let branch=abs(fbm(warp)-.5);
    let filaments=abs(noise(warp*3.6)+.48*branch-.58);
    let band=clamp(footprint/g.hypha.x,.001,.22);
    let vein=(1.-smoothstep(.002,.017+band,branch))*.017/(.017+band);
    let fiber=(1.-smoothstep(.006,.043+band*2.,filaments))*(1.-smoothstep(.022,.113,branch))*.043/(.043+band*2.);
    let mycelium=coat*sat(3.*g.spores.w)*sat(vein+.8*fiber)*smoothstep(.45,.7,clump+.14*moisture+.56*(g.spores.w-.59));
    let glow=leafPigment(g.hypha.z);
    layer.base=mix(layer.base,vec3f(.38,.32,.23)+glow*.23,mycelium);
    layer.glow=glow*g.hypha.y*mycelium*(.28+.46*grit.z);
  }
  return layer;
}

// Sample in world space in both the rock and scan passes. The field is
// shared with the reflection. Surface moisture still gates each fragment.
@group(0) @binding(11) var wetField:texture_2d<f32>;
struct WetCoat {
  base:vec3f,
  rough:f32,
  glow:vec3f,
  height:f32,
}
fn wetCoat(p:vec3f,face:vec3f,wet:f32,footprint:f32,wall:bool,broad:f32,fine:f32,c:vec3f,rough:f32)->WetCoat{
  var coat=WetCoat(c,rough,vec3f(0.),0.);
  let mask=select(g.wetMask.x,g.wetMask.y,wall);
  let floor=max(0.,g.wetPattern.z-.12);
  let damp=smoothstep(floor,min(1.,g.wetPattern.z+.12),wet);
  let edge=.06+.08*g.wetPattern.w;
  let level=smoothstep(-.28,.1,p.y)*(1.-smoothstep(g.wetPattern.w-edge,g.wetPattern.w+edge,p.y));
  let span=footprint*g.wetPattern.y/g.wetPigments.z;
  let strength=mask*g.wetPattern.x*damp*level*(1.-smoothstep(2.,5.,span));
  if(strength<=0.){return coat;}

  // Cross-fade projections on convex faces. Vary the film slightly with
  // the underlying rock to leave the cells lodged in its pits.
  let q=(p+vec3f(.058*(broad-.5),.024*(fine-.5),0.))*g.wetPattern.y;
  let w=face*face;
  let weights=w*w/(dot(w,w)+.000001);
  let a=textureSampleLevel(wetField,linear,q.zy+vec2f(.19,.61),0.).yz;
  let b=textureSampleLevel(wetField,linear,q.xz+vec2f(.5,.5+1.7*g.wetPattern.y),0.).yz;
  let d=textureSampleLevel(wetField,linear,q.xy+vec2f(.5,.17),0.).yz;
  let cells=weights.x*a+weights.y*b+weights.z*d;

  let v=cells.x;
  let aa=.008+min(.09,span*.038);
  let fill=smoothstep(.09-aa,.16+aa,v);
  let rim=(1.-smoothstep(.003,.042+aa,abs(v-.162)))*.056/(.048+aa);
  let vein=(1.-smoothstep(.002,.024+aa,abs(v-.314)))*.04/(.032+aa);
  let contours=sat(rim+vein+.08*fill);
  let opacity=strength*mix(fill,contours,g.wetMask.z);
  let ink=mix(leafPigment(g.wetPigments.x),leafPigment(g.wetPigments.y),sat(rim+.17*vein));
  let texture=.5+.6*fine+.28*broad;
  coat.base=mix(c,c*.16+(ink*.38+.017)*texture,opacity);
  coat.rough=mix(rough,.23+.14*rim,opacity);
  coat.glow=ink*opacity*g.wetMask.w*texture*(.23+.25*rim+.5*cells.y);
  coat.height=g.wetPigments.w*opacity*smoothstep(.03,.38,v)*(1.-smoothstep(.9,3.,span));
  return coat;
}

// Recover the surface gradient from the same filtered height in both
// camera passes. Evaluate all derivatives before masking out a dry pixel.
// Bound the slope across silhouettes, tiny triangles and grazing angles.
fn wetNormal(p:vec3f,n:vec3f,h:f32)->vec3f{
  let dx=dpdx(p);
  let dy=dpdy(p);
  let slope=vec2f(dpdx(h),dpdy(h));
  if(h<=0.){return n;}
  let x=cross(dy,n);
  let y=cross(n,dx);
  let det=dot(dx,x);
  let gradient=x*slope.x+y*slope.y;
  let scale=max(max(abs(det),length(gradient)*3.),1e-9);
  return normalize(n-gradient*(sign(det)/scale));
}
