// Mangroves and palm roots. See tree-roots.ts for the packed vertex:
// v.n is the foot of the tree, kind.x its part and number, kind.y a code.
struct Rooted {
  @builtin(position) pos:vec4f,
  @location(0) world:vec3f,
  @location(1) normal:vec3f,
  @location(2) local:vec3f,
  @location(3) uv:vec3f,
  @location(4) @interpolate(flat) part:u32,
  @location(5) motion:f32,
}
fn treePoint(v:Geometry,speed:ptr<function,f32>)->vec3f{
  let tree=f32(u32(v.kind.x)&63u);
  let code=u32(v.kind.y);
  let flex=f32(code&63u)/63.;
  // Palm roots grow in with their own trunk, seeded as in floraVS.
  let grown=plantProgress(v.n,13.71*tree+.7);
  if(grown<=0.){return vec3f(0.,-80.,0.);}
  var p=v.n+(v.p-v.n)*grown;
  if(flex>0.){
    let sample=windSample(p,flex,tree*1.7);
    p+=sample.xyz;
    *speed=sample.w;
  }
  return warp(p);
}
@vertex fn treeSun(v:Geometry)->@builtin(position) vec4f{var ignore=0.;return g.light*vec4f(treePoint(v,&ignore),1.);}
@vertex fn treeVS(v:Geometry)->Rooted{
  var speed=0.;
  let p=treePoint(v,&speed);
  let code=u32(v.kind.y);
  let part=u32(v.kind.x)>>6u;
  let normal=shootNormal(vec2f(f32((code>>12u)&63u),f32(code>>18u))/63.);
  let aux=(code>>6u)&63u;
  var uv=vec3f(f32(aux)/63.,0.,f32(u32(v.kind.x)&63u)*.37);
  if(part==1u){uv=vec3f(f32(aux&15u)/15.,f32(aux>>4u)-1.,fract(v.kind.x));}
  return Rooted(clip(p),p,normal,v.p-v.n,uv,part,speed);
}
@fragment fn treeFS(v:Rooted)->ZonePixel{
  let p=v.world;
  let sheet=cross(dpdx(p),dpdy(p));
  let footprint=max(length(dpdx(p)),length(dpdy(p)))*g.sampling.x;
  // The shorter pixel edge is the same on every side of a tube, so the
  // bark does not change strength where two flat sides meet.
  let fine=min(length(dpdx(p)),length(dpdy(p)))*g.sampling.x;
  if(g.detail.z>0. && p.y<poolStage()){discard;}
  let view=normalize(scenePoint(g.eye.xyz)-p);
  let facet=sheet*inverseSqrt(max(1e-20,dot(sheet,sheet)));
  let face=select(facet,-facet,dot(facet,view)<0.);
  let leaf=v.part==1u;
  var n=normalize(v.normal);
  let above=dot(n,face)>0.;
  let moisture=waterField(p.xz);
  let rain=g.fx.x*max(g.weather.z*.83,.8*moisture.w*(1.-smoothstep(.4,2.2,p.y)));
  var wet=rain;
  var color=vec3f(0.);
  var rough=.8;
  var film=0.;
  var shade=1.;
  let height=p.y-poolStage();
  if(leaf){
    n=select(-n,n,above);
    let t=v.uv.x;
    let w=abs(v.uv.y);
    let seed=v.uv.z;
    let clear=1.-smoothstep(.002,.016,footprint);
    let young=sat(.25+.75*seed+.3*(noise(p.xz*2.1+v.uv.z*9.)-.5));
    color=mix(vec3f(.018,.066,.014),vec3f(.098,.182,.024),young);
    // A leaf about to drop turns yellow. One in eight is enough.
    color=mix(color,vec3f(.42,.31,.035),step(.8,seed)*.62);
    let rib=(1.-smoothstep(.03,.16,w))*(1.-.6*t);
    color*=1.+clear*(.55*rib+.12*w)-.12*(1.-t);
    color=select(color*vec3f(1.35,1.24,1.05)+vec3f(.012,.014,.004),color,above);
    rough=.34-.12*wet;
    shade=mix(.62,1.,sat(.35+.65*t));
  }else{
    // Grain follows the wood: outward along an arch, then down.
    let along=length(v.local.xz)-v.local.y;
    let around=dot(n,vec3f(.78,.31,-.63));
    let clear=(1.-smoothstep(.003,.022,fine))*smoothstep(.02,.5,dot(n,view));
    let grain=noise(vec2f(around*7.+v.uv.z,along*3.1));
    let fiber=noise(vec2f(around*26.+v.uv.z*3.,along*9.));
    let blotch=noise(vec2f(along*4.7+v.uv.z*5.,around*2.3+11.));
    let age=v.uv.x;
    if(v.part==0u){
      // Pale grey-brown stilts with cracked rings and corky pores.
      color=mix(vec3f(.115,.083,.058),vec3f(.265,.212,.162),sat(.2+.6*grain+.4*(blotch-.4)));
      color=mix(color,vec3f(.17,.083,.047),.42*age);
      let rings=smoothstep(.72,.96,noise(vec2f(along*38.+3.*grain,around*1.3)));
      let pores=smoothstep(.74,.9,noise(vec2f(around*15.+31.,along*21.)));
      color*=1.+clear*(.55*(fiber-.5)-.42*rings);
      color+=clear*pores*vec3f(.09,.078,.06);
    }else{
      // Palm roots start as dull straw and redden toward the living tip.
      color=mix(vec3f(.118,.075,.043),vec3f(.225,.152,.09),grain);
      color=mix(color,vec3f(.2,.079,.043),.65*smoothstep(.35,.95,age));
      color*=1.+clear*.8*(fiber-.5);
      // The crown of the roots shares the warm fibre of the trunk above.
      color=mix(color,mix(vec3f(.2,.105,.045),vec3f(.31,.17,.07),grain)*(1.+clear*.6*(fiber-.5)),1.-smoothstep(.16,.32,age));
      shade=mix(.84,1.,smoothstep(.0,.26,length(v.local.xz)-.12));
    }
    n=normalize(n+clear*(vec3f(grain,fiber,blotch)-.5)*.42);
    // Three bands meet at the water: a fresh film that rides the waves,
    // a dark tide mark above it, and a green coat of algae underneath.
    let wave=moisture.x*g.waves.x;
    let wick=.045+.09*blotch+.03*fiber+.05*sat(moisture.y*.5)*g.waves.x;
    let liquid=openWater();
    film=g.fx.x*liquid*(1.-smoothstep(wick,wick+.045+2.*footprint,height-wave));
    let tide=liquid*(1.-smoothstep(.13+.13*blotch,.3+.17*grain,height));
    color=mix(color,color*vec3f(.53,.51,.43),.8*tide);
    let coat=liquid*(1.-smoothstep(-.03,.12+.1*blotch,height))*smoothstep(.22,.7,.6*blotch+.55*grain);
    color=mix(color,vec3f(.034,.055,.016)*(.7+.8*fiber),.72*coat);
    wet=max(max(wet,film),.35*tide*g.fx.x);
    color*=1.-.27*film;
    rough=mix(.82,.2,sat(wet));
    // Clear shallow water throws moving light on the wood.
    if(height<0.){
      let flow=p.xz*3.+g.eye.w*.39;
      let caustic=abs(fbm(flow)+fbm(flow.yx*1.2-g.eye.w*.6)-1.);
      color*=1.+g.river.y*2.6*exp(-caustic*30.);
    }
  }
  if(g.style.x==FANTASY){color=patina(color,p,n,true);}
  if(g.style.x==GUILD){n=normalize(mix(n,face,g.guild.x));color=guildPaint(color,p,true);}
  let snow=unmelted(p)*g.ice.z*smoothstep(.45,.9,n.y+.2*noise(p.xz*9.))*smoothstep(-.01,.2,height);
  color=mix(color,vec3f(.79,.89,1.),snow);
  rough=clamp(rough+g.finish.w,.06,1.);
  let variance=(dot(dpdx(n),dpdx(n))+dot(dpdy(n),dpdy(n)))*g.sampling.x*g.sampling.x;
  rough=sqrt(rough*rough+min(.12,variance*.14));
  let l=shadow(p+n*mix(.019,.006,g.stability.w));
  let rim=pow(1.-sat(dot(n,view)),3.);
  let sky=select(g.ambient.x*skyTint()*(.22+.17*n.y)+vec3f(.011,.026,.028),skyTint()*(.3+.16*n.y),leaf);
  let sun=sat(dot(n,g.sun.xyz));
  var lit=color*shade*(sky+lightColor()*l*.36*sun)+rim*skyTint()*.012*shade;
  lit+=lightColor()*l*ggx(n,view,rough,.04)*select(.7,.42,leaf);
  if(leaf){
    // Thin leaves pass some light on to those behind them.
    let through=mix(.22,1.,l);
    lit+=color*lightColor()*through*(leafGlint(n,view)+.07*sat(-dot(n,g.sun.xyz)))*(1.-snow);
  }else{
    let bounce=max(0.,dot(n,normalize(vec3f(-.4,.9,.2))));
    lit+=color*shade*lightColor()*bounce*.09;
    let dir=reflect(-view,n);
    lit+=environment(dir,rough)*max(0.,dir.y+.3)*schlick(.04,sat(dot(view,n)))*.5*sat(wet);
  }
  if(g.style.w==2.){lit*=.34;}
  if(finishShare(5.)>0.){lit+=lavaBounce(p,n,view,color,rough)*finishShare(5.);}
  if(g.style.w==12.){lit+=sluiceLight(p,n,view,color,rough,false);}
  lit+=rig(p,n,view,color,rough)+strike(p,n,view,color)+fireLight(p,n,view,color,rough);
  if(modelView()){lit=modelSurface(p,n,view,color,lit,vec3f(1.));}
  return gradeSample(vec4f(atmospheric(p,gradeTarget(lit,g.plantGrade)),select(38.,39.,leaf)),
    Z_PLANTS,p.y,wet,v.motion,v.pos.xy);
}
