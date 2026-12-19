// One inspection lamp or a pair, mirrored about the actual water axis.
// The pulse is shared by the emitter, its reflection and bounced light.
fn machineRadiance()->vec3f{
  let phase=g.eye.w*2.*PI*g.machineLight.w;
  let level=g.machineLight.y*(.84+.16*cos(phase));
  return cityColor(g.machineLight.x)*level;
}
fn machineSpill(p:vec3f,n:vec3f,v:vec3f,c:vec3f,rough:f32)->vec3f{
  if(g.machineLight.y*g.machineLight.z<=0.){return vec3f(0.);}
  let plan=g.machinePlan;
  let pos=vec3f(-.72-plan.x,plan.yz);
  var light=yardLight(warp(pos)-p,n,v,c,rough,.67);
  if(plan.w>.5){
    light+=yardLight(warp(pos+vec3f(2.*plan.x,0.,0.))-p,n,v,c,rough,.67);
  }
  return light*machineRadiance()*g.machineLight.z*6.3;
}
fn machineFinish(local:vec3f,p:vec3f,n:vec3f,v:vec3f,finish:i32,wet:f32,px:f32)->FoundrySurface{
  let paint=cityColor(g.machineSkin.x);
  let oil=g.machineSkin.z;
  let q=local.xy+vec2f(.62,-.27)*local.z;
  let detail=1.-smoothstep(.019,.076,px);
  let grain=noise(q*96.);
  let stain=noise(q*vec2f(6.1,1.7));
  let rust=noise(q*13.+stain);
  let corrosion=smoothstep(.58,.82,.45*rust+.33*grain+.22*stain+.71*(g.machineSkin.y-.52));
  let ridge=sin(51.*(q.x+.42*q.y)+stain*3.);
  let grooves=detail*g.machineSkin.w;
  let bump=vec3f(grain-.5,rust-.5,stain-.5)*detail;
  let rim=1.-sat(dot(n,v));
  let f=finish;
  if(f<140){
    // Raised enamel with narrow parallel cuts. Vary the film thickness
    // over the shell to break up grazing reflections on polished tips.
    let bands=sin(56.*q.y+2.8*stain);
    var base=vec3f(.145,.167,.173)+.059*paint;
    if(f==121||f==125){base=vec3f(.007,.008,.011);}
    if(f==122){base=vec3f(.031,.038,.041);}
    if(f==123){base=vec3f(.41,.39,.341)+.125*paint;}
    if(f==126){base=vec3f(.16,.108,.067)+.17*paint;}
    let relief=select(.42*ridge,bands,f==121||f==126)*grooves;
    let etch=select(.08,.47,f==121);
    base*=.74+.43*stain+.18*grain+etch*relief;
    base=mix(base,vec3f(.124,.064,.03),.52*corrosion);
    let normal=normalize(n+bump*.091+vec3f(.113,.061,.027)*relief);
    let film=.69+.31*cos(13.*rim+5.*stain+vec3f(.1,2.1,4.2));
    let reflected=reflect(-v,normal);
    let streak=pow(sat(.98*reflected.y-.17*reflected.x),8.);
    var emission=oil*film*(.073*rim*rim+streak*(.09+.31*rim));
    if(f==124){emission+=machineRadiance()*3.41;}
    if(f==125){emission+=machineRadiance()*.39*rim;}
    let rough=.35+.13*corrosion-.153*oil-.06*wet;
    return FoundrySurface(base,normal,rough,.78,emission);
  }
  var base=vec3f(.058,.074,.082);
  var glow=vec3f(0.);
  var rough=.39;
  let uv=select(select(local.xy,local.zy,abs(n.x)>abs(n.z)),local.xz,abs(n.y)>.81);
  if(f==141){base=.64*paint+.044;}
  if(f==142){base=vec3f(.39,.428,.47);rough=.23;}
  if(f==143){base=vec3f(.008,.011,.013)*(.84+.36*grooves*ridge);}
  if(f==144){
    let stripe=smoothstep(-.07,.07,sin(dot(uv,vec2f(17.,-14.))));
    base=mix(vec3f(.011,.009,.005),vec3f(.83,.49,.032),mix(.5,stripe,detail));
  }
  if(f==145){glow=machineRadiance()*5.27;}
  if(f==146){glow=g.machineLight.y*vec3f(2.79,.037,.006);}
  if(f==147){base=vec3f(.71,.674,.543);}
  if(f==148){base*=.63+.42*grooves*sin(36.*uv.y);}
  if(f==149){base=vec3f(.021,.052,.076);rough=.15;glow=machineRadiance()*.28;}
  if(f==150){base=vec3f(.69,.034,.008);}
  if(f==151){base*=.72+.31*grooves*sin(54.*uv.x);}
  if(f==152){base=vec3f(.91,.138,.017);rough=.57;}
  if(f==153){base=vec3f(.016,.036,.044);rough=.16;}
  let chipped=select(corrosion,.14*corrosion,f==142||f==143||f==149||f>=152);
  base=mix(base,vec3f(.19,.052,.014)*(.4+stain),chipped);
  base*=.48+.51*stain+.28*grain;
  let film=oil*sat(.27+wet+.2*rust);
  let normal=normalize(n+bump*(.08+.26*chipped));
  return FoundrySurface(base,normal,rough+.26*chipped-.09*film,.57,glow);
}
