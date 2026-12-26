// One local animal per outcrop. The part index follows the bones of a
// limb, so the toe, joint rings and hairs travel together as it steps.
struct Resident {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) normal:vec3f,
  @location(2) paint:vec3f,
  @location(3) local:vec3f,
  @location(4) @interpolate(flat) kind:f32,
}

@vertex fn residentVS(@location(0) model:vec4f,@location(1) axis:vec4f,@location(2) home:vec4f)->Resident{
  let site=g.outcrops[u32(home.y)].xyz;
  let k=model.w;
  let part=axis.w;
  let t=g.eye.w*g.intertidal.y;
  let phase=t*.83+home.x*4.+home.z*3.;
  let flow=sin(phase+model.x*5.)+.32*cos(phase*2.7+model.z*10.);
  let nearHunter=1.-smoothstep(.87,1.25,distance(site,g.outcrops[13].xyz));
  let hunt=smoothstep(.56,.97,sin(.49*t-.79))*g.intertidal.z*nearHunter;
  let shell=vec3u(u32(home.w),u32(home.w)>>8u,u32(home.w)>>16u)&vec3u(255u);
  let albedo=vec3f(shell)/255.;
  var paint=albedo*albedo;
  var q=model.xyz;
  var n=axis.xyz;
  if(k<0.){
    if(k== -2.){
      q.x+=part*part*.06*flow;
      q.z+=.029*part*sin(phase+part*2.);
      n.y+=flow*part*.21;
    }
  }else if(k<2.){
    // A passing sculpin makes the crown fold from the rim inward.
    let reflex=select(0.,smoothstep(.58,.95,cos(.93*t+k*1.7-1.35)),g.intertidal.w>k+.5 && distance(site,g.outcrops[15u+u32(k)].xyz)<1.45);
    let tip=smoothstep(.09,.21,q.y);
    let fold=tip*reflex;
    q.x=q.x*(1.-.33*fold)+tip*.032*flow;
    q.z=q.z*(1.-.33*fold)+tip*.015*sin(phase+q.x*14.);
    q.y-=.058*fold;
    n.x-=.13*tip*flow;
  }else if(k<5.){
    let foot=sin(7.*t+q.x*58.);
    q.y+=.0045*(1.+foot)*exp(-q.y*36.);
    q.z+=.012*sin(phase+q.x*14.)+q.y*.18*flow;
    q.x+=.05*sin(.31*t+k)+q.y*.085*sin(phase*1.7+q.z*50.);
    paint+=vec3f(.014,.062,.093)*smoothstep(.04,.09,q.y)*(.5+.5*flow);
  }else if(k<10.){
    q.x+=.029*sin(.19*t+k);
    q.z+=.022*cos(.16*t+k);
    q.y+=.007*(.5+.5*sin(phase+q.x*18.))*smoothstep(.07,.24,length(q.xz));
  }else if(k<13.){
    let signOfSide=sign(part);
    let stride=phase*5.+PI*(abs(part)+select(0.,1.,part<0.));
    let alarm=select(.24*smoothstep(.72,.98,sin(phase*.71)),hunt,k==10.);
    let movement=.33+.67*abs(cos(phase));
    if(abs(part)>=1.&&abs(part)<=4.){
      let leg=movement*(1.-smoothstep(.03,.092,q.y));
      q.y+=leg*.021*max(0.,sin(stride));
      q.x+=leg*.022*cos(stride);
      q.z+=leg*.008*signOfSide*sin(stride);
    }else if(abs(part)==5.){
      q.y+=.022*alarm+.006*sin(stride*.4);
    }else if(abs(part)==6.){
      q.x+=.005*sin(.7*t+signOfSide);
      q.y-=.009*alarm;
    }else if(abs(part)==7.){
      q.x+=.028*flow*smoothstep(.04,.16,q.z);
    }
    q.x+=(1.-alarm)*.065*sin(phase);
    q.z-=.128*alarm;
  }else if(k==13.){
    // The two rows of suckers share their own arm's phase and curl.
    let reach=length(q.xz);
    let curl=t*1.87+part*2.4-reach*12.;
    let tip=smoothstep(.095,.37,reach);
    if(part>0.){
      q.y+=tip*.046*(1.+sin(curl))*(1.-hunt);
      q.x+=tip*(.044*cos(curl)+.107*hunt);
      q.z+=tip*(.036*sin(curl)+.087*hunt);
      n.y+=tip*.23*cos(curl);
    }else{
      q.y*=1.+.048*sin(t*2.6)*smoothstep(.056,.21,q.y);
      q.x*=1.+.032*cos(t*2.6);
    }
    q.x+=.077*hunt;
    q.z+=.051*hunt;
    paint=mix(paint,paint*vec3f(1.82,.52,.34),hunt);
  }else if(k==14.){
    let jump=smoothstep(.22,.94,hunt);
    let graze=sin(phase*4.);
    if(abs(part)==7.){q.x+=.018*flow; q.y+=.013*sin(t*3.+q.z*19.);}
    if(abs(part)<=5.&&part!=0.){q.y+=.008*abs(sin(phase*8.+part));}
    q.y+=.006*(1.+graze)+.091*jump;
    q.z+=.031*sin(phase)+.083*jump;
    q.x+=.13*jump;
  }else if(k<17.){
    let dart=pow(.5+.5*cos(.93*t+(k-15.)*1.7-1.35),4.);
    let fin=sin(8.*t+q.x*17.);
    q.z+=.035*smoothstep(.02,.19,q.x)*fin;
    q.y+=.012+.009*sin(phase)+.073*dart;
    q.x+=.043-.095*dart;
    q.z+=.19*dart;
    n.x-=.31*fin*smoothstep(.02,.19,q.x);
  }else if(k<20.){
    q.z+=.014*sin(t*.19+k);
    q.x+=.028*cos(t*.18+k);
  }else{
    q.x+=flow*q.y*.078;
  }
  let p=warp(q+site);
  return Resident(clip(p),p,n,paint,model.xyz,k);
}

fn reefLight(p:vec3f,t:f32)->f32{
  let uv=p.xz*3.6+p.y*1.2;
  let line=noise(uv+vec2f(.16*t,.13*t)+.52*sin(uv.yx+.21*t));
  let crossing=noise(uv*1.23-vec2f(.19*t,.09*t));
  return .86+.24*crossing+.64*exp(-24.*abs(line+.26*crossing-.63));
}

@fragment fn residentFS(v:Resident)->ZonePixel{
  let t=g.eye.w*g.intertidal.y;
  let view=normalize(g.eye.xyz-v.p);
  let face=normalize(cross(dpdx(v.p),dpdy(v.p))+vec3f(.00001));
  let local=v.local;
  let k=v.kind;
  let uv=local.xz+local.y*vec2f(.41,.68);
  let dx=dpdx(v.p);
  let dy=dpdy(v.p);
  // Three intersecting grain directions prevent streaks on the steep
  // sides of the outcrops as well as on the animal's flanks.
  let micro=noise(uv*413.)*.52+.48*noise((local.yz+.31*local.x)*371.);
  let grain=.48*noise(uv*168.)+.52*noise((local.yx-.54*local.z)*146.);
  let spots=.63*noise(uv*59.)+.37*noise((local.yz-.62*local.x)*41.);
  let patches=noise(uv*17.);
  let slope=vec3f(dpdx(grain),0.,dpdy(grain));
  let rough=k== -1.;
  var n=normalize(v.normal+.00001+select(.052,.36,rough)*slope);
  n=select(-n,n,dot(n,view)>0.);
  let relief=spots*.41+grain*.35+micro*.24;
  let rx=cross(dy,face);
  let ry=cross(face,dx);
  let grad=dpdx(relief)*rx+dpdy(relief)*ry;
  let det=dot(dx,rx);
  if(rough){
    let bump=normalize(max(1e-16,abs(det))*face-sign(det)*grad*.0049);
    n=normalize(.38*n+.62*bump);
  }
  let shell=k>=17.||(k>=10.&&k<=12.);
  let soft=(k>=0.&&k<5.)||k==13.||k== -2.;
  let edge=1.-sat(dot(view,n));
  let back=sat(dot(-n,g.sun.xyz));
  let halfDir=normalize(view+g.sun.xyz+vec3f(.00001));
  let gloss=pow(sat(dot(n,halfDir)),select(37.,72.,shell));
  var tint=v.paint*(.52+.29*spots+.38*grain+.24*micro);
  if(k==13.){
    tint*=.57+.42*patches+.34*micro;
    tint=mix(tint,tint*vec3f(.4,.29,.21),smoothstep(.58,.83,spots)*.64);
  }
  if(rough){
    let crust=smoothstep(.59,.73,.45*patches+.38*spots+.17*grain);
    let lichen=noise(local.yz*31.)*.44+noise(local.xy*35.)*.56;
    let iron=mix(vec3f(.044,.032,.027),vec3f(.105,.096,.079),lichen);
    tint=mix(tint,iron,.34)*(.23+.78*grain+.87*micro);
    tint=mix(tint,vec3f(.21,.084,.076)*micro,crust);
    tint+=vec3f(.17,.148,.105)*smoothstep(.82,.96,grain);
  }
  let sun=shadow(v.p);
  let caustic=reefLight(v.p,t);
  let wrap=.47+.53*dot(n,g.sun.xyz);
  let sky=skyTint()*(.31+.22*sat(n.y+.3));
  var lit=tint*(sky+.21+sun*lightColor()*wrap*.43)*caustic;
  if(soft){
    let scatter=back*.46+.24*edge+.13;
    lit+=tint*vec3f(1.03,.82,.76)*scatter*.62;
    lit+=vec3f(.11,.25,.31)*edge*edge*.19;
  }
  if(k>=2.&&k<5.){
    let sheen=.5+.5*cos(19.*edge+local.x*29.+vec3f(0.,2.,4.));
    lit+=sheen*edge*edge*.165;
  }
  lit+=gloss*sun*select(.31,.063,rough)+vec3f(.036,.079,.103)*edge*edge;
  if(rough){lit*=.71+.36*sat(n.y+.13);}
  if(k>=0.){lit*=.57+.56*smoothstep(-.008,.043,local.y);}
  let waterPath=distance(v.p,g.eye.xyz)*g.dive.w;
  lit=mix(lit,vec3f(.029,.122,.125),.42*smoothstep(.72,4.1,waterPath));
  return gradeSample(vec4f(atmospheric(v.p,lit),max(139.,140.+k)),Z_PROPS,v.p.y,1.,0.,v.pos.xy);
}

struct DriftPixel {
  @builtin(position) pos:vec4f,
  @location(0) p:vec3f,
  @location(1) data:vec4f,
}
@vertex fn planktonVS(@builtin(vertex_index) id:u32,@builtin(instance_index) i:u32)->DriftPixel{
  let seed=f32(i)+.42;
  let t=g.eye.w*g.intertidal.y;
  let uv=corner(id)*2.-1.;
  let bubble=i%11u==0u;
  let rise=fract(hash(seed)+t*select(.026,.29,bubble));
  let size=select(.001+.003*hash(seed+48.),.004+.009*hash(seed+26.),bubble);
  var p=vec3f(-.53+4.6*(hash(seed+5.)-.5)+.17*sin(.83*t+seed),-.97+.92*rise,
    g.intertidal.x+3.8*(hash(seed+17.)-.5)+.09*cos(t*.32+seed));
  let forward=normalize(g.eye.xyz-p);
  let right=normalize(cross(forward,vec3f(.0001,1.,0.)));
  p+=size*(uv.x*right+uv.y*cross(right,forward));
  return DriftPixel(clip(warp(p)),p,vec4f(uv,4.*rise*(1.-rise),select(0.,1.,bubble)));
}
@fragment fn planktonFS(v:DriftPixel)->ZonePixel{
  let r=length(v.data.xy);
  let glint=exp(-11.*length(v.data.xy-vec2f(-.43,.44)));
  let alpha=select(.47*exp(-3.*r*r),.53*exp(-17.*abs(r-.86))+glint,v.data.w>.5);
  return gradeSample(vec4f(atmospheric(v.p,vec3f(.58,.81,.79)+glint),alpha*v.data.z),Z_PROPS,v.p.y,1.,0.,v.pos.xy);
}
